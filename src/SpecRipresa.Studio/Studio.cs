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
internal sealed class Studio<TSystem>(string title, List<ScenarioPlan<TSystem>> plans, ISystemFactory<TSystem> factory, string runs)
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
        var site = new PhysicalFileProvider(Path.Combine(AppContext.BaseDirectory, "SpecRipresaStudio"));
        app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = site });
        app.UseStaticFiles(new StaticFileOptions { FileProvider = site });
        app.UseStaticFiles(new StaticFileOptions { FileProvider = new PhysicalFileProvider(runs), RequestPath = "/runs" });

        app.MapGet("/api/project", () => Json(new { title, scenarios = plans.Select(RunRecord.From) }));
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
        var plan = plans.FirstOrDefault(p => p.Id == request.Scenario);
        if (plan == null) return Results.NotFound();
        if (request.Mode is not (Runner.Auto or Runner.Guided)) return Results.BadRequest("モードは auto か guided です。");
        lock (gate)
        {
            if (current?.FinishedAt == null && current != null) return Results.Conflict("別のシナリオを実行中です。");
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

    internal sealed record StartRequest(string Scenario, string Mode);
    internal sealed record JudgeRequest(string Target, bool Passed, string? Comment);
}
