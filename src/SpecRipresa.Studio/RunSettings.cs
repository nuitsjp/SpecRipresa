using System.Reflection;
using System.Text.Json;

namespace SpecRipresa;

/// <summary>
/// Studio で変えた実行設定。テストプロジェクトの specripresa.settings.json に保存し、リポジトリで共有する。
/// ファイルにないシナリオは C# の定義どおりに実行する。ファイルの場所はビルド時に
/// SpecRipresa.Studio.targets がアセンブリに埋め込む（AssemblyMetadata "SpecRipresa.Settings"）。
/// </summary>
internal sealed class RunSettings
{
    private readonly string path;

    public RunSettings(Assembly assembly)
    {
        path = assembly.GetCustomAttributes<AssemblyMetadataAttribute>().FirstOrDefault(a => a.Key == "SpecRipresa.Settings")?.Value
            ?? throw new InvalidOperationException("実行設定の保存先が分かりません。テストプロジェクトで SpecRipresa.Studio.targets を読み込んでください。");
        Calls = File.Exists(path)
            ? JsonSerializer.Deserialize<SettingsFile>(File.ReadAllText(path), Runner.Json)!.Calls
            : [];
    }

    /// <summary>シナリオ ID から、呼び出し順の実行設定への対応。</summary>
    public Dictionary<string, CallSettings[]> Calls { get; }

    /// <summary>設定を保存する。null または既定値と同じなら既定値に戻す。すべて既定値ならファイルを消す。</summary>
    public void Save(string scenario, CallSettings[]? calls, IEnumerable<CallSettings> defaults)
    {
        if (calls == null || calls.SequenceEqual(defaults)) Calls.Remove(scenario);
        else Calls[scenario] = calls;
        if (Calls.Count == 0)
        {
            File.Delete(path);
            return;
        }
        var sorted = new SettingsFile(new(Calls.OrderBy(c => c.Key, StringComparer.Ordinal)));
        File.WriteAllText(path, JsonSerializer.Serialize(sorted, Runner.Json) + "\n");
    }

    private sealed record SettingsFile(Dictionary<string, CallSettings[]> Calls);
}
