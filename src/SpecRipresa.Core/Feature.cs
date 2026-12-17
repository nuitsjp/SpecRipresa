namespace SpecRipresa;

/// <summary>入力を持たない機能の入力型。</summary>
public sealed record None
{
    public static readonly None Value = new();
}

/// <summary>前提条件。仕様書に表示する文と、実行時の自動確認。</summary>
public sealed record Condition<TSystem, TInput>(string Text, Func<TSystem, TInput, Observation[]> Check);

/// <summary>事後条件。自動確認を満たしたときだけ出力を確定する。</summary>
public sealed record Outcome<TSystem, TInput, TOutput>(
    string Text, Func<TSystem, TInput, Observation[]> Check, Func<TSystem, TInput, TOutput> Output);

/// <summary>
/// 機能のシナリオ。事前処理、前提条件、手順、事後条件と出力、事後処理を持つ。
/// 定義を読むときは各メソッドで文言と処理を集めるだけで、処理は実行時にだけ呼ぶ。
/// </summary>
public abstract class Feature<TSystem, TInput, TOutput> : IScenario<TSystem>
{
    public abstract string Id { get; }
    public abstract string Title { get; }
    public abstract string[] Path { get; }
    public abstract string Goal { get; }

    protected abstract void Prepare(Preparations<TSystem> p);
    protected abstract Condition<TSystem, TInput> Given();
    protected abstract void Steps(Steps<TSystem> s);
    protected abstract Outcome<TSystem, TInput, TOutput> Then();
    protected virtual void Cleanup(Preparations<TSystem> p) { }

    public ScenarioPlan<TSystem> Describe()
    {
        var preparations = new Preparations<TSystem>();
        Prepare(preparations);
        var steps = new Steps<TSystem>();
        Steps(steps);
        var cleanups = new Preparations<TSystem>();
        Cleanup(cleanups);
        var given = Given();
        var then = Then();
        // 単独実行では入力がないため既定値を渡す。呼び出し元からの入力は業務の実装（Issue #1 フェーズ5）で扱う。
        TInput input = typeof(TInput) == typeof(None) ? (TInput)(object)None.Value : default!;
        return new ScenarioPlan<TSystem>(
            Id, Title, Path, Goal, preparations.Items, new(given.Text, s => given.Check(s, input)),
            steps.Items, new(then.Text, s => then.Check(s, input)), s => then.Output(s, input), cleanups.Items);
    }
}

public interface IScenario<TSystem>
{
    string Id { get; }
    ScenarioPlan<TSystem> Describe();
}

/// <summary>実行と仕様書の表示に使う、型引数を TSystem だけにした定義。</summary>
public sealed record ScenarioPlan<TSystem>(
    string Id, string Title, string[] Path, string Goal,
    IReadOnlyList<Preparation<TSystem>> Preparations,
    Check<TSystem> Given,
    IReadOnlyList<Step<TSystem>> Steps,
    Check<TSystem> Then,
    Func<TSystem, object?> Output,
    IReadOnlyList<Preparation<TSystem>> Cleanups);

public sealed record Check<TSystem>(string Text, Func<TSystem, Observation[]> Run);

/// <summary>事前処理・事後処理。番号を付けず、目視判定もしない。</summary>
public sealed record Preparation<TSystem>(string Kind, string Title, Action<TSystem> Run);

public sealed class Preparations<TSystem>
{
    internal List<Preparation<TSystem>> Items { get; } = [];

    public void InitializeDatabase(Action<TSystem> run) => Items.Add(new("initialize", "DBを初期化する", run));
    public void SwitchAccount(string person, Action<TSystem> run) => Items.Add(new("account", person + "に切り替える", run));
    public void Run(string title, Action<TSystem> run) => Items.Add(new("cleanup", title, run));
}

public sealed record DatabaseVerification<TSystem>(
    string Title, IReadOnlyList<TableSchema> Tables, Func<TSystem, TableSet> Actual, Func<TSystem, TableSet> Expected);

public sealed class Step<TSystem>
{
    public required int Number { get; init; }
    public required string Title { get; init; }
    public required string Action { get; init; }
    public string? Group { get; init; }
    public string Expected { get; internal set; } = "";
    public Action<TSystem> Do { get; internal set; } = _ => { };
    public Func<TSystem, Observation[]> Check { get; internal set; } = _ => [];
    public DatabaseVerification<TSystem>? Database { get; internal set; }
}

public sealed class Steps<TSystem>
{
    private string? group;
    internal List<Step<TSystem>> Items { get; } = [];

    public StepBuilder<TSystem> Step(string title, string action)
    {
        var step = new Step<TSystem> { Number = Items.Count + 1, Title = title, Action = action, Group = group };
        Items.Add(step);
        return new(step);
    }

    /// <summary>連続した手順を1段階だけまとめる。</summary>
    public void Group(string name, Action<Steps<TSystem>> body)
    {
        group = name;
        body(this);
        group = null;
    }
}

public sealed class StepBuilder<TSystem>(Step<TSystem> step)
{
    public StepBuilder<TSystem> Do(Action<TSystem> action)
    {
        step.Do = action;
        return this;
    }

    /// <summary>期待値の文言と自動確認。伴走モードではこの文言1件を判定する。</summary>
    public StepBuilder<TSystem> Expect(string text, Func<TSystem, Observation[]> check)
    {
        step.Expected = text;
        step.Check = check;
        return this;
    }

    /// <summary>この手順の直後に DB の行と列を照合する。機能の単独実行でだけ行う。</summary>
    public StepBuilder<TSystem> VerifyDatabase(string title, IReadOnlyList<TableSchema> tables,
        Func<TSystem, TableSet> actual, Func<TSystem, TableSet> expected)
    {
        step.Database = new(title, tables, actual, expected);
        return this;
    }
}
