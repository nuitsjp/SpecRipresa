namespace SpecRipresa;

/// <summary>
/// 実行記録。runs/&lt;開始日時&gt;-&lt;シナリオID&gt;/record.json に保存する。
/// 未実行の記録（Status が null）は仕様書の表示にも使う。
/// </summary>
public sealed class RunRecord
{
    public string? Id { get; set; }
    public required string Scenario { get; init; }
    public required string Title { get; init; }
    public required string[] Path { get; init; }
    public required string Goal { get; init; }
    public string? Mode { get; set; }
    public string? Status { get; set; }
    public DateTimeOffset? StartedAt { get; set; }
    public DateTimeOffset? FinishedAt { get; set; }

    /// <summary>後続に進めなくなった理由。</summary>
    public string? Failure { get; set; }

    /// <summary>伴走モードで判定を待っている行。"step-3" または "database"。</summary>
    public string? Waiting { get; set; }

    public required List<ProcedureRecord> Before { get; init; }
    public required List<StepRecord> Steps { get; init; }
    public DatabaseRecord? Database { get; init; }
    public required List<ProcedureRecord> After { get; init; }
    public object? Output { get; set; }

    /// <summary>失敗したときだけ残す動画。手順の Start・End はこの動画内の秒数。</summary>
    public string? Movie { get; set; }

    public static RunRecord From<TSystem>(ScenarioPlan<TSystem> plan)
    {
        var verified = plan.Steps.FirstOrDefault(s => s.Database != null);
        return new()
        {
            Scenario = plan.Id, Title = plan.Title, Path = plan.Path, Goal = plan.Goal,
            Before = [.. plan.Preparations.Select(p => new ProcedureRecord(p.Kind, p.Title)), new("given", plan.Given.Text)],
            Steps = [.. plan.Steps.Select(s => new StepRecord(s.Number, s.Title, s.Action, s.Expected, s.Group))],
            Database = verified == null ? null : new DatabaseRecord(verified.Number, verified.Database!.Title,
                string.Join("・", verified.Database.Tables.Select(t => t.Name)) + "の行と各列の値が一致する。"),
            After = [new("then", plan.Then.Text), .. plan.Cleanups.Select(p => new ProcedureRecord(p.Kind, p.Title))]
        };
    }
}

/// <summary>Kind は initialize・account・given・then・cleanup。Status は ok・ng・null（未実行）。</summary>
public sealed class ProcedureRecord(string kind, string title)
{
    public string Kind { get; } = kind;
    public string Title { get; } = title;
    public string? Status { get; set; }
    public Observation[]? Observations { get; set; }
    public string? Error { get; set; }
}

public sealed class StepRecord(int number, string title, string action, string expected, string? group)
{
    public int Number { get; } = number;
    public string Title { get; } = title;
    public string Action { get; } = action;
    public string Expected { get; } = expected;
    public string? Group { get; } = group;
    public string? Status { get; set; }
    public Observation[]? Observations { get; set; }
    public Judgment? Judgment { get; set; }
    public string? Error { get; set; }
    public string? Before { get; set; }
    public string? After { get; set; }
    public double? Start { get; set; }
    public double? End { get; set; }
}

public sealed class DatabaseRecord(int afterStep, string title, string expected)
{
    public int AfterStep { get; } = afterStep;
    public string Title { get; } = title;
    public string Expected { get; } = expected;
    public string? Status { get; set; }
    public DatabaseComparison? Comparison { get; set; }
    public Judgment? Judgment { get; set; }
}

public sealed record Judgment(bool Passed, string? Comment);
