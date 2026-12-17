using System.Diagnostics;
using System.IO;
using System.Text.Json;
using Codeer.Friendly.Dynamic;
using Codeer.Friendly.Windows;
using RM.Friendly.WPFStandardControls;

// 使い方: Phase3 <PurchaseApp.exe> <出力フォルダー> [pass|fail|crash]
//   pass  : F-01 → 判定待ち → F-04 がすべて合格する。動画と画像は残さない。
//   fail  : F-04 の承認後に「差し戻す」が表示される、という誤った期待値で不合格にする。
//   crash : F-04 の承認の直前に PurchaseApp を強制終了する。
var exe = Path.GetFullPath(args[0]);
var output = Directory.CreateDirectory(args[1]).FullName;
var mode = args.ElementAtOrDefault(2) ?? "pass";

WindowsAppFriend.SetCustomSerializer<FriendlySerializer>();
using var process = Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true })!;
while (process.MainWindowHandle == IntPtr.Zero) { Thread.Sleep(100); process.Refresh(); }
var app = new WindowsAppFriend(process);
dynamic view = app.Type("System.Windows.Application").Current.MainWindow.Content;

var recorder = new Recorder(process.MainWindowHandle, Path.Combine(output, "run.mkv"));
var steps = new List<StepRecord>();
var calls = new List<CallRecord>();
string? failure = null;
var watch = Stopwatch.StartNew();

void Call(string id, Action body)
{
    var call = new CallRecord(id, recorder.Seconds);
    calls.Add(call);
    try { body(); }
    finally { call.End = recorder.Seconds; }
}

void Step(string owner, string title, Action operate, Func<Observation[]> expect)
{
    int number = steps.Count + 1;
    var step = new StepRecord(number, owner, title, recorder.Seconds);
    steps.Add(step);
    step.Before = $"{number:00}-before.png";
    recorder.SaveStill(Path.Combine(output, step.Before));
    long operated = Stopwatch.GetTimestamp();
    operate();
    recorder.WaitForFrameAfter(operated);
    step.After = $"{number:00}-after.png";
    recorder.SaveStill(Path.Combine(output, step.After));
    step.Observed = expect();
    step.End = recorder.Seconds;
    step.Passed = step.Observed.All(o => o.Expected == o.Actual);
    if (step.Passed == false) throw new StepFailed($"{owner} 手順 {number}　{title}");
}

Observation Value(string name, string expected, string actual) => new(name, expected, actual);

try
{
    recorder.WaitForFrameAfter(0, 3000);
    Call("F-01", () =>
    {
        Step("F-01", "品名を入力する", () => new WPFTextBox(view.Item).EmulateChangeText("27インチ 液晶モニター"),
            () => [Value("品名", "27インチ 液晶モニター", (string)view.Item.Text)]);
        Step("F-01", "金額を入力する", () => new WPFTextBox(view.Amount).EmulateChangeText("38500"),
            () => [Value("金額", "38500", (string)view.Amount.Text)]);
        Step("F-01", "購入理由を入力する", () => new WPFTextBox(view.Purpose).EmulateChangeText("会議室で資料を共有するため"),
            () => [Value("購入理由", "会議室で資料を共有するため", (string)view.Purpose.Text)]);
        Step("F-01", "「申請する」を押す", () => new WPFButtonBase(view.Submit).EmulateClick(),
            () => [Value("申請番号", "申請番号　REQ-001", (string)view.Number.Text), Value("状態", "承認待ち", (string)view.Status.Text)]);
    });
    // 伴走モードの判定待ちを模擬する。この間は録画を止める。
    recorder.Pause();
    Thread.Sleep(2000);
    recorder.Resume();
    Call("F-04", () =>
    {
        Step("F-04", "承認者に切り替える", () => new WPFButtonBase(view.SwitchRole).EmulateClick(),
            () => [Value("利用者", "森 健太", (string)view.Person.Text)]);
        if (mode == "crash") process.Kill();
        Step("F-04", "「承認する」を押す", () => new WPFButtonBase(view.Approve).EmulateClick(),
            () => [Value("状態", "承認済み", (string)view.Status.Text),
                   Value("差し戻すボタン", mode == "fail" ? "Visible" : "Collapsed", view.SendBack.Visibility.ToString())]);
    });
}
catch (Exception e)
{
    failure = e is StepFailed ? e.Message : $"{e.GetType().Name}: {e.Message.Split('\n')[0]}";
}
finally
{
    recorder.Dispose();
    if (!process.HasExited) process.Kill();
}

// 全件合格なら動画と画像を削除する。失敗したら、失敗した呼び出しの開始から停止までを残す。
var failedCall = failure == null ? null : calls.Last();
foreach (var step in steps.Where(s => s.Owner != failedCall?.Id))
{
    File.Delete(Path.Combine(output, step.Before!));
    if (step.After != null) File.Delete(Path.Combine(output, step.After));
    step.Before = step.After = null;
}
string? movie = null;
if (failedCall != null)
{
    movie = failedCall.Id + ".webm";
    Recorder.Cut(recorder.Path, failedCall.Start, failedCall.End ?? recorder.Seconds, Path.Combine(output, movie));
}
var record = new
{
    mode, status = failure == null ? "合格" : "不合格", failure, elapsedSeconds = watch.Elapsed.TotalSeconds,
    recordedSeconds = recorder.Seconds, windowClosed = recorder.WindowClosed, movie, calls, steps
};
File.Delete(recorder.Path);
File.WriteAllText(Path.Combine(output, "record.json"), JsonSerializer.Serialize(record,
    new JsonSerializerOptions { WriteIndented = true, IncludeFields = true, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }));
Console.WriteLine($"{mode}: {record.status} {failure} 録画 {recorder.Seconds:0.00}秒 / 経過 {watch.Elapsed.TotalSeconds:0.00}秒");

sealed class StepFailed(string message) : Exception(message);
sealed record Observation(string Name, string Expected, string Actual);
sealed class CallRecord(string id, double start)
{
    public string Id { get; } = id;
    public double Start { get; } = start;
    public double? End { get; set; }
}
sealed class StepRecord(int number, string owner, string title, double start)
{
    public int Number { get; } = number;
    public string Owner { get; } = owner;
    public string Title { get; } = title;
    public double Start { get; } = start;
    public double? End { get; set; }
    public string? Before { get; set; }
    public string? After { get; set; }
    public bool? Passed { get; set; }
    public Observation[]? Observed { get; set; }
}
