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
/// </summary>
public sealed class WindowRecorder : IEvidenceRecorder
{
    public const int Fps = 20;
    private readonly Direct3D11CaptureFramePool pool;
    private readonly GraphicsCaptureSession session;
    private readonly Process encoder;
    private readonly Thread writer;
    private readonly object gate = new();
    private readonly int width, height;
    private byte[]? latest;
    private long latestTicks;
    private long frames;
    private volatile bool paused, stopping;

    private readonly string path;
    private bool stopped;

    public double Seconds => Interlocked.Read(ref frames) / (double)Fps;

    /// <summary>directory に recording.mkv を書く。Dispose で削除する。</summary>
    public WindowRecorder(IntPtr window, string directory)
    {
        path = System.IO.Path.Combine(directory, "recording.mkv");
        var device = CreateDevice();
        var item = CreateItem(window);
        // yuv420p は偶数の幅と高さが必要。
        width = item.Size.Width & ~1;
        height = item.Size.Height & ~1;
        pool = Direct3D11CaptureFramePool.CreateFreeThreaded(device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 2, item.Size);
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
        byte[] pixels;
        var watch = Stopwatch.StartNew();
        // 録画開始の直後は最初のフレームが届くまで待つ。
        while (Volatile.Read(ref latest) == null && watch.ElapsedMilliseconds < 3000) Thread.Sleep(10);
        lock (gate) pixels = latest ?? throw new InvalidOperationException("ウィンドウの画面を取得できません。");
        var bitmap = BitmapSource.Create(width, height, 96, 96, PixelFormats.Bgra32, null, pixels, width * 4);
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
        // ウィンドウの大きさが変わっても、録画開始時の大きさに切り詰めるか余白を付ける。
        var pixels = new byte[width * height * 4];
        int rows = Math.Min(height, bitmap.PixelHeight), bytes = Math.Min(width, bitmap.PixelWidth) * 4;
        for (int y = 0; y < rows; y++) Buffer.BlockCopy(source, y * bitmap.PixelWidth * 4, pixels, y * width * 4, bytes);
        lock (gate) latest = pixels;
        Interlocked.Exchange(ref latestTicks, Stopwatch.GetTimestamp());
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
