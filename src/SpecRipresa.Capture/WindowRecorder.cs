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
/// Windows Graphics Capture でアプリの画面を録画する。動画は一定のフレームレートで書き、
/// 一時停止中はフレームを書かないため、伴走モードの判定待ちは動画に含まれない。
/// 録画中に異常終了しても途中まで再生できるよう、Matroska（mkv）に書く。
/// 指定したメインウィンドウに加え、同じプロセスの表示中のウィンドウ（ダイアログ、子ウィンドウ、ドロップダウンなど）も録画し、
/// 画面上の位置と重なり順のとおりにメインウィンドウの画面へ重ねる。範囲はメインウィンドウで、はみ出した部分は切れる。
/// ほかのアプリのウィンドウは映らない。
/// ウィンドウの大きさが変わったら受け取るフレームの大きさを合わせ、動画は録画開始時の大きさの枠に縮小して収める。
/// 画像はその時点のメインウィンドウの大きさで保存する。
/// </summary>
public sealed class WindowRecorder : IEvidenceRecorder
{
    public const int Fps = 20;
    private const int DiscoverMilliseconds = 100;
    private readonly IntPtr window;
    private readonly uint processId;
    private readonly IDirect3DDevice device;
    private readonly WindowCapture main;
    // メインウィンドウ以外のウィンドウ。order は前面から順に並ぶ。
    private readonly Dictionary<IntPtr, WindowCapture> others = [];
    private List<IntPtr> order = [];
    private readonly object discovery = new();
    private readonly Process encoder;
    private readonly Thread writer;
    private readonly object gate = new();
    private readonly int width, height;
    private byte[]? latest;
    private Picture? still;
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
        GetWindowThreadProcessId(window, out processId);
        path = System.IO.Path.Combine(directory, "recording.mkv");
        device = CreateDevice();
        main = new WindowCapture(window, device, Compose);
        // yuv420p は偶数の幅と高さが必要。
        width = main.Size.Width & ~1;
        height = main.Size.Height & ~1;
        var start = new ProcessStartInfo("ffmpeg") { UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true };
        foreach (var arg in $"-hide_banner -loglevel error -y -f rawvideo -pixel_format bgra -video_size {width}x{height} -framerate {Fps} -i pipe:0 -an -pix_fmt yuv420p -c:v libx264 -preset ultrafast -crf 20 -g {Fps}".Split(' '))
            start.ArgumentList.Add(arg);
        start.ArgumentList.Add(path);
        encoder = Process.Start(start)!;
        Discover();
        main.Start();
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
    // 操作で開いたダイアログを取りこぼさないよう、ウィンドウを調べ直し、新しいウィンドウは最初のフレームまで待つ。
    public void WaitForChange(long ticks)
    {
        const int limitMilliseconds = 1000;
        var watch = Stopwatch.StartNew();
        while (Interlocked.Read(ref latestTicks) <= ticks && watch.ElapsedMilliseconds < limitMilliseconds) Thread.Sleep(10);
        if (Discover())
        {
            watch.Restart();
            while (watch.ElapsedMilliseconds < limitMilliseconds)
            {
                lock (gate) if (others.Values.All(c => c.Frame != null)) break;
                Thread.Sleep(10);
            }
        }
        Thread.Sleep(1000 / Fps * 2);   // 書き込みスレッドがそのフレームを動画に書くまで
    }

    public void SaveStill(string path)
    {
        Picture frame;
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

    /// <summary>同じプロセスの表示中のウィンドウを調べ、録画を始めたり終えたりする。ウィンドウが増えたら true。</summary>
    private bool Discover()
    {
        lock (discovery)
        {
            var found = new List<IntPtr>();
            EnumWindows((handle, _) =>
            {
                if (handle != window && IsWindowVisible(handle) && !IsIconic(handle) && !Cloaked(handle)
                    && GetWindowThreadProcessId(handle, out var id) != 0 && id == processId && Bounds(handle) is { Width: > 0, Height: > 0 })
                    found.Add(handle);
                return true;
            }, IntPtr.Zero);
            List<WindowCapture> closed;
            List<IntPtr> added;
            lock (gate)
            {
                closed = [.. others.Where(o => !found.Contains(o.Key)).Select(o => o.Value)];
                foreach (var c in closed) others.Remove(c.Handle);
                added = [.. found.Where(h => !others.ContainsKey(h))];
            }
            foreach (var c in closed) c.Dispose();
            var captures = added.Select(Open).OfType<WindowCapture>().ToList();
            bool reordered;
            lock (gate)
            {
                foreach (var c in captures) others[c.Handle] = c;
                reordered = !order.SequenceEqual(found);
                order = found;
            }
            foreach (var c in captures) c.Start();
            if (closed.Count > 0 || reordered) Compose();
            return captures.Count > 0;
        }
    }

    // 見つけてから録画を始めるまでに閉じたウィンドウは録画できないため飛ばす。
    // 表示された直後は録画を始められないことがあるため、0.5 秒まで試し直す。
    private WindowCapture? Open(IntPtr handle)
    {
        var watch = Stopwatch.StartNew();
        while (true)
        {
            try { return new WindowCapture(handle, device, Compose); }
            catch (ArgumentException) when (!IsWindowVisible(handle)) { return null; }
            catch (ArgumentException e) when (watch.ElapsedMilliseconds >= 500)
            {
                var name = new System.Text.StringBuilder(256);
                GetClassName(handle, name, name.Capacity);
                var title = new System.Text.StringBuilder(256);
                GetWindowText(handle, title, title.Capacity);
                throw new InvalidOperationException(
                    $"ウィンドウ（クラス {name}、タイトル「{title}」、範囲 {Bounds(handle)}、スタイル 0x{GetWindowLong(handle, -16):X8}、拡張スタイル 0x{GetWindowLong(handle, -20):X8}）を録画できません。", e);
            }
            catch (ArgumentException) { Thread.Sleep(50); }
        }
    }

    // DWM が表示していないウィンドウ（別の仮想デスクトップ、表示前のアプリなど）。
    private static bool Cloaked(IntPtr handle)
    {
        const int cloaked = 14;
        return DwmGetWindowAttribute(handle, cloaked, out int value, sizeof(int)) == 0 && value != 0;
    }

    // メインウィンドウの画面に、ほかのウィンドウを背面から順に重ねる。
    private void Compose()
    {
        lock (gate)
        {
            if (main.Frame is not { } frame) return;
            var canvas = (byte[])frame.Pixels.Clone();
            int w = frame.Width, h = frame.Height;
            var origin = Bounds(window);
            for (int i = order.Count - 1; i >= 0; i--)
            {
                if (!others.TryGetValue(order[i], out var other) || other.Frame is not { } top) continue;
                var bounds = Bounds(other.Handle);
                int left = bounds.Left - origin.Left, upper = bounds.Top - origin.Top;
                int x0 = Math.Max(0, left), x1 = Math.Min(w, left + top.Width);
                if (x1 <= x0) continue;
                for (int y = Math.Max(0, upper); y < Math.Min(h, upper + top.Height); y++)
                    Buffer.BlockCopy(top.Pixels, ((y - upper) * top.Width + x0 - left) * 4, canvas, (y * w + x0) * 4, (x1 - x0) * 4);
            }
            latest = w >= width && h >= height && w - width <= 1 && h - height <= 1 ? Crop(canvas, w) : Fit(canvas, w, h);
            still = new(canvas, w, h);
            Interlocked.Exchange(ref latestTicks, Stopwatch.GetTimestamp());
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
        long written = 0, discovered = 0;
        var input = encoder.StandardInput.BaseStream;
        while (!stopping)
        {
            if (clock.ElapsedMilliseconds - discovered >= DiscoverMilliseconds)
            {
                Discover();
                discovered = clock.ElapsedMilliseconds;
            }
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
        lock (discovery)
        {
            main.Dispose();
            foreach (var c in others.Values) c.Dispose();
        }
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

    /// <summary>BGRA の画素。別のスレッドから読むため、参照ごと差し替える。</summary>
    private sealed record Picture(byte[] Pixels, int Width, int Height);

    /// <summary>1つのウィンドウの録画。最新のフレームを、ウィンドウの見えている範囲の大きさで持つ。</summary>
    private sealed class WindowCapture : IDisposable
    {
        private readonly IDirect3DDevice device;
        private readonly Direct3D11CaptureFramePool pool;
        private readonly GraphicsCaptureSession session;
        private readonly Action changed;
        private Windows.Graphics.SizeInt32 poolSize;

        public WindowCapture(IntPtr handle, IDirect3DDevice device, Action changed)
        {
            Handle = handle;
            this.device = device;
            this.changed = changed;
            var item = CreateItem(handle);
            Size = poolSize = item.Size;
            pool = Direct3D11CaptureFramePool.CreateFreeThreaded(device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 2, poolSize);
            pool.FrameArrived += OnFrame;
            session = pool.CreateCaptureSession(item);
            session.IsCursorCaptureEnabled = true;
            session.IsBorderRequired = false;
        }

        public IntPtr Handle { get; }
        public Windows.Graphics.SizeInt32 Size { get; }
        public Picture? Frame { get; private set; }

        public void Start() => session.StartCapture();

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
            Frame = new(region, w, h);
            changed();
            // 次のフレームからウィンドウの大きさで受け取る。
            if (content.Width != poolSize.Width || content.Height != poolSize.Height)
            {
                poolSize = content;
                sender.Recreate(device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 2, poolSize);
            }
        }

        public void Dispose()
        {
            session.Dispose();
            pool.Dispose();
        }
    }

    // DWM が描く、影を除いたウィンドウの範囲。WGC のフレームと同じ範囲になる。
    private static (int Left, int Top, int Width, int Height) Bounds(IntPtr handle)
    {
        const int extendedFrameBounds = 9;
        DwmGetWindowAttribute(handle, extendedFrameBounds, out Rect r, Marshal.SizeOf<Rect>());
        return (r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top);
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Rect { public int Left, Top, Right, Bottom; }

    private delegate bool EnumWindowsProc(IntPtr handle, IntPtr parameter);

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr parameter);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr window, System.Text.StringBuilder text, int capacity);

    [DllImport("user32.dll")]
    private static extern int GetWindowLong(IntPtr window, int index);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr window, System.Text.StringBuilder name, int capacity);

    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out Rect value, int size);

    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out int value, int size);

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
