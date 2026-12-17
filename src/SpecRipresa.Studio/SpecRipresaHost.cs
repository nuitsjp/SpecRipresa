using System.Diagnostics;
using System.Reflection;

namespace SpecRipresa;

/// <summary>
/// テストプロジェクトの Main から呼ぶ。実行ファイルと同じアセンブリのシナリオを読み込む。
///   引数なし            : Studio を起動してブラウザーを開く（--port で待ち受けるポート、--no-browser で起動のみ）
///   run &lt;ID&gt; [--mode auto] : 無人実行する。終了コードは 0（合格）、1（不合格）、2（中断・実行エラー）
/// 実行記録はカレントフォルダーの runs に保存する。
/// </summary>
public static class SpecRipresaHost
{
    public static int Run<TSystem>(string[] args, ISystemFactory<TSystem> factory)
    {
        var assembly = Assembly.GetEntryAssembly()!;
        var plans = assembly.GetTypes()
            .Where(t => !t.IsAbstract && typeof(IScenario<TSystem>).IsAssignableFrom(t))
            .Select(t => ((IScenario<TSystem>)Activator.CreateInstance(t)!).Describe())
            .OrderBy(p => p.Id, StringComparer.Ordinal)
            .ToList();
        string runs = Path.GetFullPath("runs");
        string title = assembly.GetCustomAttribute<AssemblyProductAttribute>()?.Product ?? assembly.GetName().Name!;

        if (args is ["run", var id, ..])
        {
            string mode = Option(args, "--mode") ?? Runner.Auto;
            if (mode != Runner.Auto)
            {
                Console.Error.WriteLine("コマンドラインでは自動モード（--mode auto）だけを実行できます。伴走モードは Studio で実行してください。");
                return 2;
            }
            var plan = plans.FirstOrDefault(p => p.Id == id);
            if (plan == null)
            {
                Console.Error.WriteLine($"シナリオ {id} が見つかりません。");
                return 2;
            }
            var record = Runner.Create(plan, mode, runs);
            Runner.Run(record, plan, factory, Path.Combine(runs, record.Id!), null, CancellationToken.None);
            Report(record);
            return record.Status switch { "合格" => 0, "不合格" => 1, _ => 2 };
        }

        int port = int.Parse(Option(args, "--port") ?? "5280");
        var studio = new Studio<TSystem>(title, plans, factory, runs);
        string url = $"http://127.0.0.1:{port}/";
        if (!args.Contains("--no-browser"))
            studio.Started += () => Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
        Console.WriteLine($"SpecRipresa Studio: {url}　（Ctrl+C で終了）");
        studio.Serve(url);
        return 0;
    }

    private static string? Option(string[] args, string name)
    {
        int index = Array.IndexOf(args, name);
        return index >= 0 && index + 1 < args.Length ? args[index + 1] : null;
    }

    private static void Report(RunRecord record)
    {
        static string Mark(string? status) => status switch { "ok" => "合格", "ng" => "不合格", _ => "未実行" };
        Console.WriteLine($"{record.Scenario}　{record.Title}");
        foreach (var p in record.Before) Console.WriteLine($"  {Mark(p.Status),-4} {p.Title}{(p.Error == null ? "" : "　" + p.Error)}");
        foreach (var s in record.Steps)
        {
            Console.WriteLine($"  {Mark(s.Status),-4} {s.Number}. {s.Title}{(s.Error == null ? "" : "　" + s.Error)}");
            foreach (var o in s.Observations?.Where(o => !o.Passed) ?? [])
                Console.WriteLine($"         {o.Name}: 期待値 {o.Expected}　実際 {o.Actual}");
            if (record.Database is { } db && db.AfterStep == s.Number && db.Status != null)
                Console.WriteLine($"  {Mark(db.Status),-4} {db.Title}　差分 {db.Comparison?.Differences ?? 0} 件");
        }
        foreach (var p in record.After) Console.WriteLine($"  {Mark(p.Status),-4} {p.Title}{(p.Error == null ? "" : "　" + p.Error)}");
        Console.WriteLine($"結果: {record.Status}{(record.Failure == null ? "" : "　" + record.Failure)}");
        Console.WriteLine($"記録: {Path.Combine("runs", record.Id!)}");
    }
}
