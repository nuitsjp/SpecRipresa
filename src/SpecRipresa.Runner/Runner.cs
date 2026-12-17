using System.Diagnostics;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace SpecRipresa;

/// <summary>伴走モードで、指定した行（"step-3" または "database"）の判定を待つ。</summary>
public delegate Judgment Judge(string target, CancellationToken token);

/// <summary>
/// 機能を単独で実行する。順序は 事前処理 → 前提条件 → 手順（自動確認・判定）→ DB 照合 → 事後条件 → 事後処理。
/// 記録の変更は record をロックして行うため、実行中の記録を別のスレッドから読める。
/// </summary>
public static class Runner
{
    public const string Auto = "auto", Guided = "guided";

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    public static RunRecord Create<TSystem>(ScenarioPlan<TSystem> plan, string mode, string runs)
    {
        var record = RunRecord.From(plan);
        record.Mode = mode;
        record.Status = "実行中";
        record.StartedAt = DateTimeOffset.Now;
        record.Id = $"{record.StartedAt:yyyyMMdd-HHmmss}-{plan.Id}";
        Directory.CreateDirectory(System.IO.Path.Combine(runs, record.Id));
        return record;
    }

    public static void Run<TSystem>(RunRecord record, ScenarioPlan<TSystem> plan, ISystemFactory<TSystem> factory,
        string directory, Judge? judge, CancellationToken token)
    {
        void Update(Action change) { lock (record) change(); }
        string File(string name) => System.IO.Path.Combine(directory, name);

        TSystem system = default!;
        IEvidenceRecorder? recorder = null;
        bool started = false, cancelled = false, error = false;
        double end = 0;

        Judgment Wait(string target)
        {
            recorder!.Pause();
            Update(() => record.Waiting = target);
            try { return judge!(target, token); }
            finally
            {
                Update(() => record.Waiting = null);
                recorder.Resume();
            }
        }

        void Procedure(ProcedureRecord r, Action run, string failure)
        {
            try
            {
                run();
                Update(() => r.Status = "ok");
            }
            catch (Exception e) when (e is not OperationCanceledException)
            {
                Update(() => { r.Status = "ng"; r.Error = Message(e); });
                throw new StopRun(failure, infrastructure: true);
            }
        }

        void Condition(ProcedureRecord r, Check<TSystem> check, string failure)
        {
            Observation[] observations;
            try { observations = check.Run(system); }
            catch (Exception e)
            {
                Update(() => { r.Status = "ng"; r.Error = Message(e); });
                throw new StopRun(failure);
            }
            Update(() => { r.Observations = observations; r.Status = observations.All(o => o.Passed) ? "ok" : "ng"; });
            if (r.Status == "ng") throw new StopRun(failure);
        }

        try
        {
            try
            {
                system = factory.Start();
                started = true;
                recorder = factory.Record(system, directory);
            }
            catch (Exception e)
            {
                throw new StopRun("アプリを起動できませんでした。" + Message(e), infrastructure: true);
            }
            for (int i = 0; i < plan.Preparations.Count; i++)
            {
                token.ThrowIfCancellationRequested();
                var preparation = plan.Preparations[i];
                Procedure(record.Before[i], () => preparation.Run(system), $"事前処理「{preparation.Title}」を実行できませんでした。");
            }
            Condition(record.Before[^1], plan.Given, "前提条件を満たしていません。");

            foreach (var step in plan.Steps)
            {
                token.ThrowIfCancellationRequested();
                var r = record.Steps[step.Number - 1];
                string before = $"{step.Number:00}-before.png", after = $"{step.Number:00}-after.png";
                recorder.SaveStill(File(before));
                Update(() => { r.Start = recorder.Seconds; r.Before = before; });
                Observation[] observations;
                try
                {
                    long operated = Stopwatch.GetTimestamp();
                    step.Do(system);
                    recorder.WaitForChange(operated);
                    recorder.SaveStill(File(after));
                    observations = step.Check(system);
                }
                catch (Exception e)
                {
                    Update(() => { r.Status = "ng"; r.Error = Message(e); r.End = recorder.Seconds; });
                    throw new StopRun($"手順 {step.Number} の操作または確認ができませんでした。");
                }
                bool automatic = observations.All(o => o.Passed);
                Update(() => { r.After = after; r.End = recorder.Seconds; r.Observations = observations; });
                // 伴走モードでは判定を受け取るまで結果を確定しない。
                var judgment = record.Mode == Guided ? Wait("step-" + step.Number) : null;
                Update(() => { r.Judgment = judgment; r.Status = automatic && judgment?.Passed != false ? "ok" : "ng"; });

                if (step.Database is { } verification && record.Database is { } db)
                {
                    DatabaseComparison comparison;
                    try { comparison = DatabaseComparison.Compare(verification.Tables, verification.Expected(system), verification.Actual(system)); }
                    catch (Exception e) { throw new StopRun("DB 照合を実行できませんでした。" + Message(e), infrastructure: true); }
                    Update(() => db.Comparison = comparison);
                    var dbJudgment = record.Mode == Guided ? Wait("database") : null;
                    Update(() =>
                    {
                        db.Judgment = dbJudgment;
                        db.Status = comparison.Differences == 0 && dbJudgment?.Passed != false ? "ok" : "ng";
                    });
                    // 差分があれば、目視の判定にかかわらず後続に進まない。
                    if (comparison.Differences > 0) throw new StopRun($"DB 照合で差分が {comparison.Differences} 件ありました。");
                }
            }

            Condition(record.After[0], plan.Then, "事後条件を満たしていません。");
            var output = plan.Output(system);
            Update(() => record.Output = output);
        }
        catch (OperationCanceledException)
        {
            cancelled = true;
            Update(() => record.Failure = "実行を中断しました。");
        }
        catch (StopRun e)
        {
            error = e.Infrastructure;
            Update(() => record.Failure = e.Message);
        }
        catch (Exception e)
        {
            error = true;
            Update(() => record.Failure = "実行エラー: " + Message(e));
        }

        // 停止・中断しても、事後処理は1回だけ必ず実行する。失敗しても残りの後処理は続ける。
        end = recorder?.Seconds ?? 0;
        if (started)
        {
            for (int i = 0; i < plan.Cleanups.Count; i++)
            {
                var cleanup = plan.Cleanups[i];
                var r = record.After[i + 1];
                try { cleanup.Run(system); Update(() => r.Status = "ok"); }
                catch (Exception e) { error = true; Update(() => { r.Status = "ng"; r.Error = Message(e); }); }
            }
        }
        recorder?.Stop();
        if (started)
        {
            try { factory.Stop(system); }
            catch (Exception e) { error = true; Update(() => record.Failure ??= "アプリを終了できませんでした。" + Message(e)); }
        }

        bool passed = !cancelled && !error && record.Failure == null &&
            record.Steps.All(s => s.Status == "ok") && record.Database?.Status is null or "ok";
        string status = cancelled ? "中断" : error ? "エラー" : passed ? "合格" : "不合格";

        // 全件合格なら画像と動画を残さない。それ以外は実行済みの区間を残す。
        string? movie = null;
        if (passed)
        {
            foreach (var s in record.Steps)
            {
                if (s.Before != null) System.IO.File.Delete(File(s.Before));
                if (s.After != null) System.IO.File.Delete(File(s.After));
            }
        }
        else if (recorder != null && end > 0)
        {
            movie = plan.Id + ".webm";
            recorder.SaveClip(0, end, File(movie));
        }
        recorder?.Dispose();

        Update(() =>
        {
            if (passed) foreach (var s in record.Steps) s.Before = s.After = null;
            record.Movie = movie;
            record.Status = status;
            record.FinishedAt = DateTimeOffset.Now;
            System.IO.File.WriteAllText(File("record.json"), JsonSerializer.Serialize(record, Json));
        });
    }

    private static string Message(Exception e) => $"{e.GetType().Name}: {e.Message.Split('\n')[0].Trim()}";

    private sealed class StopRun(string message, bool infrastructure = false) : Exception(message)
    {
        public bool Infrastructure { get; } = infrastructure;
    }
}
