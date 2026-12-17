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

        // scenarios は保存済みの設定を反映した仕様書。levels と paths は分類名と、分類名の数に揃えた各シナリオの分類。
        // defaults は C# の定義どおりの値（業務のグループは呼び出し先の機能のグループ）。
        app.MapGet("/api/project", () =>
        {
            lock (gate)
            {
                return Json(new
                {
                    title,
                    levels = settings.Levels,
                    paths = plans.ToDictionary(p => p.Id, settings.PathOf),
                    scenarios = plans.Select(p => RunRecord.From(settings.Apply(p))),
                    defaults = new
                    {
                        levels = settings.DefaultLevels,
                        paths = plans.ToDictionary(p => p.Id, settings.DefaultPathOf),
                        groups = plans.ToDictionary(p => p.Id, settings.DefaultGroupsOf),
                        calls = plans.ToDictionary(p => p.Id, p => p.Calls.Select(c => c.Settings))
                    }
                });
            }
        });
        app.MapPost("/api/settings", (SettingsRequest request) =>
        {
            var plan = plans.FirstOrDefault(p => p.Id == request.Scenario);
            if (plan == null) return Results.NotFound();
            if (plan.Given == null) return Results.BadRequest("機能の単独実行は、事前処理と事後処理をすべて行います。");
            if (request.Calls != null && request.Calls.Length != plan.Calls.Count) return Results.BadRequest("呼び出しの数が定義と異なります。");
            lock (gate) settings.SaveCalls(plan.Id, request.Calls, plan.Calls.Select(c => c.Settings));
            return Results.Ok();
        });
        app.MapPost("/api/groups", (GroupsRequest request) =>
        {
            var plan = plans.FirstOrDefault(p => p.Id == request.Scenario);
            if (plan == null) return Results.NotFound();
            if (request.Groups != null && request.Groups.Length != plan.Calls.Sum(c => c.Feature.Steps.Count))
                return Results.BadRequest("手順の数が定義と異なります。");
            var groups = request.Groups?.Select(g => string.IsNullOrWhiteSpace(g) ? null : g.Trim()).ToArray();
            lock (gate) settings.SaveGroups(plan.Id, groups, settings.DefaultGroupsOf(plan));
            return Results.Ok();
        });
        app.MapPost("/api/layout", (LayoutRequest request) =>
        {
            var defaults = new RunSettings.Layout(settings.DefaultLevels, plans.ToDictionary(p => p.Id, settings.DefaultPathOf));
            if (request.Levels == null)
            {
                lock (gate) settings.SaveLayout(null, defaults);
                return Results.Ok();
            }
            var levels = request.Levels.Select(l => l.Trim()).ToArray();
            if (levels.Length == 0 || levels.Any(l => l == "") || levels.Distinct().Count() != levels.Length)
                return Results.BadRequest("分類名は1つ以上、空白や同じ名前にしないでください。");
            if (request.Paths == null || plans.Any(p => request.Paths.GetValueOrDefault(p.Id)?.Length != levels.Length))
                return Results.BadRequest("すべてのシナリオの分類を、分類名と同じ数だけ指定してください。");
            var paths = plans.ToDictionary(p => p.Id, p => request.Paths[p.Id].Select(v => v.Trim()).ToArray());
            lock (gate) settings.SaveLayout(new(levels, paths), defaults);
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
            var plan = settings.Apply(found).With(request.Settings);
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

    internal sealed record StartRequest(string Scenario, string Mode, CallSettings[]? Settings);
    internal sealed record SettingsRequest(string Scenario, CallSettings[]? Calls);
    internal sealed record GroupsRequest(string Scenario, string?[]? Groups);
    internal sealed record LayoutRequest(string[]? Levels, Dictionary<string, string[]>? Paths);
    internal sealed record JudgeRequest(string Target, bool Passed, string? Comment);
}
