using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Runtime.InteropServices;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;
using Windows.Graphics.DirectX.Direct3D11;
using Windows.Graphics.Imaging;
using WinRT;

namespace SpecRipresa.Capture;

/// <summary>
/// Windows Graphics Capture で1つのウィンドウを録画する。動画は一定のフレームレートで書き、
/// 一時停止中はフレームを書かないため、伴走モードの判定待ちは動画に含まれない。
/// 録画中に異常終了しても途中まで再生できるよう、Matroska（mkv）に書く。
/// ウィンドウの大きさが変わったら受け取るフレームの大きさを合わせ、動画は録画開始時の大きさの枠に縮小して収める。
/// 画像はその時点のウィンドウの大きさで保存する。録画するのは指定したウィンドウだけで、ダイアログなどの別ウィンドウは映らない。
/// </summary>
public sealed class WindowRecorder : IEvidenceRecorder
{
    public const int Fps = 20;
    private readonly IntPtr window;
    private readonly IDirect3DDevice device;
    private readonly Direct3D11CaptureFramePool pool;
    private readonly GraphicsCaptureSession session;
    private readonly Process encoder;
    private readonly Thread writer;
    private readonly object gate = new();
    private readonly int width, height;
    private Windows.Graphics.SizeInt32 poolSize;
    private byte[]? latest;
    private (byte[] Pixels, int Width, int Height)? still;
    private long latestTicks;
    private long frames;
    private volatile bool paused, stopping;

    private readonly string path;
    private bool stopped;

    public double Seconds => Interlocked.Read(ref frames) / (double)Fps;

    /// <summary>directory に recording.mkv を書く。Dispose で削除する。</summary>
    public WindowRecorder(IntPtr window, string directory)
    {
        this.window = window;
        path = System.IO.Path.Combine(directory, "recording.mkv");
        device = CreateDevice();
        var item = CreateItem(window);
        // yuv420p は偶数の幅と高さが必要。
        width = item.Size.Width & ~1;
        height = item.Size.Height & ~1;
        poolSize = item.Size;
        pool = Direct3D11CaptureFramePool.CreateFreeThreaded(device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 2, poolSize);
        pool.FrameArrived += OnFrame;
        session = pool.CreateCaptureSession(item);
        session.IsCursorCaptureEnabled = true;
        session.IsBorderRequired = false;
        var start = new ProcessStartInfo("ffmpeg") { UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true };
        foreach (var arg in $"-hide_banner -loglevel error -y -f rawvideo -pixel_format bgra -video_size {width}x{height} -framerate {Fps} -i pipe:0 -an -pix_fmt yuv420p -c:v libx264 -preset ultrafast -crf 20 -g {Fps}".Split(' '))
            start.ArgumentList.Add(arg);
        start.ArgumentList.Add(path);
        encoder = Process.Start(start)!;
        session.StartCapture();
        writer = new Thread(Write) { IsBackground = true };
        writer.Start();
    }

    public void Pause() => paused = true;
    public void Resume() => paused = false;

    public void Restore()
    {
        if (!IsIconic(window)) return;
        long restored = Stopwatch.GetTimestamp();
        const int restore = 9;
        ShowWindow(window, restore);
        WaitForChange(restored);
    }

    // 操作の後、画面の変化を反映したフレームが届くまで待つ。変化がなければ上限で打ち切る。
    public void WaitForChange(long ticks)
    {
        const int limitMilliseconds = 1000;
        var watch = Stopwatch.StartNew();
        while (Interlocked.Read(ref latestTicks) <= ticks && watch.ElapsedMilliseconds < limitMilliseconds) Thread.Sleep(10);
        Thread.Sleep(1000 / Fps * 2);   // 書き込みスレッドがそのフレームを動画に書くまで
    }

    public void SaveStill(string path)
    {
        (byte[] Pixels, int Width, int Height) frame;
        var watch = Stopwatch.StartNew();
        // 録画開始の直後は最初のフレームが届くまで待つ。
        while (Volatile.Read(ref latest) == null && watch.ElapsedMilliseconds < 3000) Thread.Sleep(10);
        lock (gate) frame = still ?? throw new InvalidOperationException("ウィンドウの画面を取得できません。");
        var bitmap = BitmapSource.Create(frame.Width, frame.Height, 96, 96, PixelFormats.Bgra32, null, frame.Pixels, frame.Width * 4);
        var png = new PngBitmapEncoder();
        png.Frames.Add(System.Windows.Media.Imaging.BitmapFrame.Create(bitmap));
        using var file = File.Create(path);
        png.Save(file);
    }

    private void OnFrame(Direct3D11CaptureFramePool sender, object args)
    {
        using var frame = sender.TryGetNextFrame();
        if (frame == null) return;
        using var bitmap = SoftwareBitmap.CreateCopyFromSurfaceAsync(frame.Surface, BitmapAlphaMode.Premultiplied).AsTask().GetAwaiter().GetResult();
        var source = new byte[bitmap.PixelWidth * bitmap.PixelHeight * 4];
        bitmap.CopyToBuffer(source.AsBuffer());
        // ウィンドウの内容はフレームの左上にある。大きさが変わった直後のフレームは、内容とフレームの重なる範囲だけを使う。
        var content = frame.ContentSize;
        int w = Math.Min(content.Width, bitmap.PixelWidth), h = Math.Min(content.Height, bitmap.PixelHeight);
        var region = new byte[w * h * 4];
        for (int y = 0; y < h; y++) Buffer.BlockCopy(source, y * bitmap.PixelWidth * 4, region, y * w * 4, w * 4);
        var pixels = w >= width && h >= height && w - width <= 1 && h - height <= 1 ? Crop(region, w) : Fit(region, w, h);
        lock (gate)
        {
            latest = pixels;
            still = (region, w, h);
        }
        Interlocked.Exchange(ref latestTicks, Stopwatch.GetTimestamp());
        // 次のフレームからウィンドウの大きさで受け取る。
        if (content.Width != poolSize.Width || content.Height != poolSize.Height)
        {
            poolSize = content;
            sender.Recreate(device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 2, poolSize);
        }
    }

    // 録画開始時と同じ大きさ。yuv420p のために奇数の幅と高さを1ピクセル切り詰める。
    private byte[] Crop(byte[] region, int w)
    {
        var pixels = new byte[width * height * 4];
        for (int y = 0; y < height; y++) Buffer.BlockCopy(region, y * w * 4, pixels, y * width * 4, width * 4);
        return pixels;
    }

    // 録画開始時の大きさの枠に、縦横比を保って縮小して中央に置く。枠より小さければそのままの大きさで置く。余白は黒。
    private byte[] Fit(byte[] region, int w, int h)
    {
        double scale = Math.Min(1, Math.Min((double)width / w, (double)height / h));
        var scaled = new TransformedBitmap(BitmapSource.Create(w, h, 96, 96, PixelFormats.Bgra32, null, region, w * 4), new ScaleTransform(scale, scale));
        int sw = Math.Min(scaled.PixelWidth, width), sh = Math.Min(scaled.PixelHeight, height);
        var buffer = new byte[sw * sh * 4];
        scaled.CopyPixels(new System.Windows.Int32Rect(0, 0, sw, sh), buffer, sw * 4, 0);
        var pixels = new byte[width * height * 4];
        for (int i = 3; i < pixels.Length; i += 4) pixels[i] = 255;
        int left = (width - sw) / 2, top = (height - sh) / 2;
        for (int y = 0; y < sh; y++) Buffer.BlockCopy(buffer, y * sw * 4, pixels, ((top + y) * width + left) * 4, sw * 4);
        return pixels;
    }

    private void Write()
    {
        var clock = Stopwatch.StartNew();
        long written = 0;
        var input = encoder.StandardInput.BaseStream;
        while (!stopping)
        {
            long due = (long)(clock.Elapsed.TotalSeconds * Fps);
            for (; written < due; written++)
            {
                byte[]? pixels;
                lock (gate) pixels = latest;
                if (paused || pixels == null) continue;
                input.Write(pixels);
                Interlocked.Increment(ref frames);
            }
            Thread.Sleep(5);
        }
    }

    public void Stop()
    {
        if (stopped) return;
        stopped = true;
        stopping = true;
        writer.Join();
        session.Dispose();
        pool.Dispose();
        encoder.StandardInput.Close();
        encoder.WaitForExit();
        if (encoder.ExitCode != 0) throw new InvalidOperationException($"FFmpeg が終了コード {encoder.ExitCode} を返しました。");
    }

    public void Dispose()
    {
        Stop();
        encoder.Dispose();
        File.Delete(path);
    }

    // 動画の一部を切り出して、ブラウザーで再生できる WebM にする。
    public void SaveClip(double start, double end, string destination)
    {
        var source = path;
        var info = new ProcessStartInfo("ffmpeg") { UseShellExecute = false, CreateNoWindow = true };
        foreach (var arg in new[] { "-hide_banner", "-loglevel", "error", "-y", "-ss", F(start), "-to", F(end), "-i", source,
                     "-an", "-c:v", "libvpx-vp9", "-crf", "32", "-b:v", "0", "-deadline", "realtime", "-cpu-used", "8", destination })
            info.ArgumentList.Add(arg);
        using var process = Process.Start(info)!;
        process.WaitForExit();
        if (process.ExitCode != 0) throw new InvalidOperationException("動画を切り出せませんでした。");
        static string F(double value) => value.ToString("0.000", System.Globalization.CultureInfo.InvariantCulture);
    }

    [ComImport, Guid("3628E81B-3CAC-4C60-B7F4-23CE0E0C3356"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IGraphicsCaptureItemInterop
    {
        IntPtr CreateForWindow([In] IntPtr window, [In] ref Guid iid);
        IntPtr CreateForMonitor([In] IntPtr monitor, [In] ref Guid iid);
    }

    private static GraphicsCaptureItem CreateItem(IntPtr window)
    {
        var interop = GraphicsCaptureItem.As<IGraphicsCaptureItemInterop>();
        var iid = new Guid("79C3F95B-31F7-4EC2-A464-632EF5D30760");   // IGraphicsCaptureItem
        var pointer = interop.CreateForWindow(window, ref iid);
        try { return GraphicsCaptureItem.FromAbi(pointer); }
        finally { Marshal.Release(pointer); }
    }

    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr window);

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr window, int command);

    [DllImport("d3d11.dll")]
    private static extern int D3D11CreateDevice(IntPtr adapter, int driverType, IntPtr software, uint flags, IntPtr levels,
        uint count, uint sdkVersion, out IntPtr device, out int level, out IntPtr context);

    [DllImport("d3d11.dll")]
    private static extern int CreateDirect3D11DeviceFromDXGIDevice(IntPtr dxgiDevice, out IntPtr graphicsDevice);

    private static IDirect3DDevice CreateDevice()
    {
        const int hardware = 1;
        const uint bgraSupport = 0x20;
        Marshal.ThrowExceptionForHR(D3D11CreateDevice(IntPtr.Zero, hardware, IntPtr.Zero, bgraSupport, IntPtr.Zero, 0, 7, out var device, out _, out var context));
        Marshal.Release(context);
        var dxgiGuid = new Guid("54ec77fa-1377-44e6-8c32-88fd5f44c84c");
        Marshal.ThrowExceptionForHR(Marshal.QueryInterface(device, in dxgiGuid, out var dxgi));
        Marshal.ThrowExceptionForHR(CreateDirect3D11DeviceFromDXGIDevice(dxgi, out var inspectable));
        Marshal.Release(dxgi);
        Marshal.Release(device);
        try { return MarshalInterface<IDirect3DDevice>.FromAbi(inspectable); }
        finally { Marshal.Release(inspectable); }
    }
}
