using System.Diagnostics;
using System.IO;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Unicode;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace PurchaseApp;

// サンプル専用。画面をデスクトップに出さず、コントロールへの操作と描画を順に行う。
internal static class DemoExport
{
    private record Scenario(string Id, string[] Steps);
    private record Step(string From, string To, string[][] Script);
    private record Spec(int SecondsPerStep, Scenario[] Scenarios, Dictionary<string, Step> Steps,
                        Dictionary<string, Screen> Views);

    public static int Run(string[] args)
    {
        try
        {
            var data = JsonSerializer.Deserialize<Spec>(File.ReadAllText(args[1]), JsonSerializerOptions.Web)!;
            bool export = args[0] == "--export";
            var observations = new SortedDictionary<string, object>(StringComparer.Ordinal);
            if (export) Directory.CreateDirectory(args[2]);
            foreach (var scenario in data.Scenarios)
            {
                var view = new PurchaseView();
                view.LoadScreen(data.Views[data.Steps[scenario.Steps[0]].From]);
                view.Measure(new Size(view.Width, view.Height));
                view.Arrange(new Rect(0, 0, view.Width, view.Height));
                view.UpdateLayout();
                using var movie = export ? new Movie(Path.Combine(args[2], scenario.Id + ".webm")) : null;
                var cursor = new Point(view.Width - 52, view.Height - 28);
                foreach (string name in scenario.Steps)
                {
                    var step = data.Steps[name];
                    Check(view, data.Views[step.From], name);
                    if (export) SaveStill(view, args[2], step.From);
                    foreach (var action in step.Script)
                    {
                        var control = (Control)view.FindName(action[0]);
                        if (control.Visibility != Visibility.Visible || !control.IsEnabled || control.ActualWidth == 0)
                            throw new InvalidOperationException($"操作できません: {action[0]}");
                        var point = control.TranslatePoint(new Point(control.ActualWidth * .62, control.ActualHeight * .56), view);
                        int frames = Movie.Fps * data.SecondsPerStep / step.Script.Length;
                        var before = movie == null ? null : Render(view);
                        switch (control)
                        {
                            case TextBox box when !box.IsReadOnly:
                                box.Text = action[1];
                                break;
                            case Button button:
                                button.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
                                break;
                            default:
                                throw new InvalidOperationException($"操作の定義に誤りがあります: {action[0]}");
                        }
                        view.UpdateLayout();
                        movie?.Write(before!, Render(view), cursor, point, frames);
                        cursor = point;
                    }
                    Check(view, data.Views[step.To], name);
                    observations[name] = new
                    {
                        after = view.ReadScreen(),
                        number = view.Number.Text,
                        editable = !view.Item.IsReadOnly,
                        canReview = view.Approve.Visibility == Visibility.Visible
                    };
                    if (export) SaveStill(view, args[2], step.To);
                }
                Console.WriteLine($"{scenario.Id}  OK  {scenario.Steps.Length}");
            }
            var options = new JsonSerializerOptions(JsonSerializerDefaults.Web)
            {
                Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
                NewLine = "\n",
                WriteIndented = true
            };
            var destination = Path.Combine(args[2], "observations.js");
            var evidence = "// WPF サンプルから生成した操作後の値です。\nglobalThis.observations = " +
                JsonSerializer.Serialize(observations, options) + ";\n";
            if (export)
                File.WriteAllText(destination, evidence);
            else if (File.ReadAllText(destination).ReplaceLineEndings("\n") != evidence)
                throw new InvalidOperationException("保存された画面の値が実行結果と異なります。");
            return 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e);
            return 1;
        }
    }

    private static void Check(PurchaseView view, Screen expected, string step)
    {
        var actual = view.ReadScreen();
        bool review = expected.Role == "承認者" && expected.Status == "承認待ち";
        bool edit = expected.Role == "申請者" && expected.Status is "下書き" or "差し戻し";
        bool showComment = review || expected.Status == "差し戻し";
        if (actual != expected ||
            (view.Submit.Visibility == Visibility.Visible) != edit ||
            (view.SendBack.Visibility == Visibility.Visible) != review ||
            (view.Approve.Visibility == Visibility.Visible) != review ||
            (view.CommentPanel.Visibility == Visibility.Visible) != showComment ||
            view.Comment.IsReadOnly == review || view.Item.IsReadOnly == edit ||
            view.Amount.IsReadOnly == edit || view.Purpose.IsReadOnly == edit ||
            view.Number.Text != (expected.Status == "下書き" ? "" : "申請番号　REQ-001"))
            throw new InvalidOperationException($"{step} 期待値 {expected} 実際 {actual}");
    }

    private const int Width = 1140, Height = 720;

    private static RenderTargetBitmap Render(Visual visual)
    {
        var bitmap = new RenderTargetBitmap(Width, Height, 144, 144, PixelFormats.Pbgra32);
        bitmap.Render(visual);
        bitmap.Freeze();
        return bitmap;
    }

    private static void SaveStill(PurchaseView view, string path, string key)
    {
        var png = new PngBitmapEncoder();
        png.Frames.Add(BitmapFrame.Create(Render(view)));
        using var file = File.Create(Path.Combine(path, key + ".png"));
        png.Save(file);
    }

    // 動画のポインターはコントロールの実際の位置から合成する。OS のマウスや他のウィンドウは撮影しない。
    private sealed class Movie : IDisposable
    {
        public const int Fps = 20;
        private readonly Process encoder;
        private readonly byte[] pixels = new byte[Width * Height * 4];
        private readonly Geometry pointer = Geometry.Parse("M0,0 L2,22 8,16 12,25 17,23 13,14 21,14 Z");

        public Movie(string path)
        {
            var start = new ProcessStartInfo("ffmpeg")
            {
                UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true
            };
            foreach (string arg in $"-hide_banner -loglevel error -y -f rawvideo -pixel_format bgra -video_size {Width}x{Height} -framerate {Fps} -i pipe:0 -an -pix_fmt yuv420p -c:v libvpx-vp9 -threads 4 -row-mt 1 -crf 21 -b:v 0 -speed 4 -g {Fps}".Split(' '))
                start.ArgumentList.Add(arg);
            start.ArgumentList.Add(path);
            encoder = Process.Start(start)!;
        }

        public void Write(BitmapSource before, BitmapSource after, Point start, Point end, int count)
        {
            var surface = new DrawingVisual();
            var frame = new RenderTargetBitmap(Width, Height, 144, 144, PixelFormats.Pbgra32);
            for (int i = 0; i < count; i++)
            {
                double progress = (double)i / count;
                double delta = Math.Min(1, progress / .42);
                Point position = start + (end - start) * (delta * delta * (3 - 2 * delta));
                using (var context = surface.RenderOpen())
                {
                    context.DrawImage(progress < .5 ? before : after, new Rect(0, 0, 760, 480));
                    if (progress >= .42 && progress < .75)
                    {
                        double pulse = (progress - .42) / .33;
                        context.PushOpacity(1 - pulse);
                        context.DrawEllipse(null, new Pen(Brushes.DodgerBlue, 3), end, 9 + pulse * 21, 9 + pulse * 21);
                        context.Pop();
                    }
                    context.PushTransform(new TranslateTransform(position.X, position.Y));
                    context.DrawGeometry(Brushes.MidnightBlue, new Pen(Brushes.White, 1.6), pointer);
                    context.Pop();
                }
                frame.Render(surface);
                frame.CopyPixels(pixels, Width * 4, 0);
                encoder.StandardInput.BaseStream.Write(pixels);
            }
        }

        public void Dispose()
        {
            encoder.StandardInput.Close();
            encoder.WaitForExit();
            int exit = encoder.ExitCode;
            encoder.Dispose();
            if (exit != 0) throw new InvalidOperationException($"FFmpeg が終了コード {exit} を返しました。");
        }
    }
}
