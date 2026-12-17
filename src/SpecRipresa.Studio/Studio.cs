using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace SpecRipresa;

/// <summary>ブラウザーで仕様書の閲覧、実行、伴走モードの判定、実行履歴の確認を行うローカルサーバー。実行は同時に1件。</summary>
internal sealed class Studio<TSystem>(string title, List<ScenarioPlan<TSystem>> plans, RunSettings settings,
    ISystemFactory<TSystem> factory, string runs)
{
    private readonly object gate = new();
    private RunRecord? current;
    private CancellationTokenSource? stop;
    private (string Target, TaskCompletionSource<Judgment> Answer)? waiting;

    public event Action? Started;

    public void Serve(string url)
    {
        Directory.CreateDirectory(runs);
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.UseUrls(url);
        builder.Logging.SetMinimumLevel(LogLevel.Warning);
        var app = builder.Build();
        var site = new EmbeddedFileProvider(typeof(Studio<>).Assembly, "SpecRipresa.Studio.wwwroot");
        app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = site });
        app.UseStaticFiles(new StaticFileOptions { FileProvider = site });
        app.UseStaticFiles(new StaticFileOptions { FileProvider = new PhysicalFileProvider(runs), RequestPath = "/runs" });

        // scenarios は保存済みの実行設定を反映した仕様書、defaults は C# の定義どおりの実行設定。
        app.MapGet("/api/project", () =>
        {
            lock (gate)
            {
                return Json(new
                {
                    title,
                    scenarios = plans.Select(p => RunRecord.From(Effective(p))),
                    defaults = plans.ToDictionary(p => p.Id, p => p.Calls.Select(c => c.Settings))
                });
            }
        });
        app.MapPost("/api/settings", (SettingsRequest request) =>
        {
            var plan = plans.FirstOrDefault(p => p.Id == request.Scenario);
            if (plan == null) return Results.NotFound();
            if (plan.Given == null) return Results.BadRequest("機能の単独実行は、事前処理と事後処理をすべて行います。");
            if (request.Calls != null && request.Calls.Length != plan.Calls.Count) return Results.BadRequest("呼び出しの数が定義と異なります。");
            lock (gate) settings.Save(plan.Id, request.Calls, plan.Calls.Select(c => c.Settings));
            return Results.Ok();
        });
        app.MapGet("/api/runs", History);
        app.MapGet("/api/runs/current", () => current == null ? Results.NoContent() : Snapshot(current));
        app.MapGet("/api/runs/{id}", (string id) =>
        {
            if (current?.Id == id) return Snapshot(current);
            string file = Path.Combine(runs, Path.GetFileName(id), "record.json");
            return File.Exists(file) ? Results.Text(File.ReadAllText(file), "application/json") : Results.NotFound();
        });
        app.MapPost("/api/runs", (StartRequest request) => Start(request));
        app.MapPost("/api/runs/current/judgment", (JudgeRequest request) =>
        {
            lock (gate)
            {
                if (waiting is not { } w || w.Target != request.Target) return Results.Conflict("判定を待っている行ではありません。");
                waiting = null;
                w.Answer.SetResult(new(request.Passed, string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim()));
            }
            return Results.Ok();
        });
        app.MapPost("/api/runs/current/stop", () =>
        {
            stop?.Cancel();
            return Results.Ok();
        });
        app.Lifetime.ApplicationStarted.Register(() => Started?.Invoke());
        app.Run();
    }

    private IResult Start(StartRequest request)
    {
        var found = plans.FirstOrDefault(p => p.Id == request.Scenario);
        if (found == null) return Results.NotFound();
        if (request.Mode is not (Runner.Auto or Runner.Guided)) return Results.BadRequest("モードは auto か guided です。");
        if (request.Settings != null && request.Settings.Length != found.Calls.Count) return Results.BadRequest("呼び出しの数が定義と異なります。");
        lock (gate)
        {
            if (current?.FinishedAt == null && current != null) return Results.Conflict("別のシナリオを実行中です。");
            // 再実行では記録時の実行設定を使う。指定がなければ保存済みの設定。
            var plan = request.Settings != null ? found.With(request.Settings) : Effective(found);
            var record = Runner.Create(plan, request.Mode, runs);
            var cancel = new CancellationTokenSource();
            current = record;
            stop = cancel;
            new Thread(() => Runner.Run(record, plan, factory, Path.Combine(runs, record.Id!), Judge, cancel.Token))
            {
                IsBackground = true, Name = "SpecRipresa run " + record.Id
            }.Start();
            return Results.Json(new { id = record.Id });
        }
    }

    // 判定を受け取るまで実行スレッドを止める。停止ボタンで中断する。
    private Judgment Judge(string target, CancellationToken token)
    {
        var answer = new TaskCompletionSource<Judgment>(TaskCreationOptions.RunContinuationsAsynchronously);
        lock (gate) waiting = (target, answer);
        try { return answer.Task.WaitAsync(token).GetAwaiter().GetResult(); }
        finally { lock (gate) if (waiting?.Answer == answer) waiting = null; }
    }

    private ScenarioPlan<TSystem> Effective(ScenarioPlan<TSystem> plan) => plan.With(settings.Calls.GetValueOrDefault(plan.Id));

    private IResult History()
    {
        var items = new List<JsonNode>();
        foreach (var file in Directory.EnumerateFiles(runs, "record.json", SearchOption.AllDirectories))
        {
            var node = JsonNode.Parse(File.ReadAllText(file))!;
            items.Add(new JsonObject
            {
                ["id"] = node["id"]?.GetValue<string>(), ["scenario"] = node["scenario"]?.GetValue<string>(),
                ["title"] = node["title"]?.GetValue<string>(), ["mode"] = node["mode"]?.GetValue<string>(),
                ["status"] = node["status"]?.GetValue<string>(), ["startedAt"] = node["startedAt"]?.GetValue<string>(),
                ["finishedAt"] = node["finishedAt"]?.GetValue<string>()
            });
        }
        return Json(items.OrderByDescending(n => n["id"]!.GetValue<string>(), StringComparer.Ordinal));
    }

    private static IResult Snapshot(RunRecord record)
    {
        lock (record) return Json(record);
    }

    private static IResult Json(object value) => Results.Text(JsonSerializer.Serialize(value, Runner.Json), "application/json");

    internal sealed record StartRequest(string Scenario, string Mode, CallSettings[]? Settings);
    internal sealed record SettingsRequest(string Scenario, CallSettings[]? Calls);
    internal sealed record JudgeRequest(string Target, bool Passed, string? Comment);
}
