using System.IO;
using Codeer.Friendly.Dynamic;
using RM.Friendly.WPFStandardControls;
using SpecRipresa;
using SpecRipresa.Capture;
using SpecRipresa.Wpf.Friendly;

namespace CounterTests;

/// <summary>カウンターの画面操作をまとめたシステムクラス。シナリオはこの型だけを使う。</summary>
public sealed class CounterSystem(FriendlyApp app)
{
    internal FriendlyApp App => app;
    private dynamic Window => app.App.Type("System.Windows.Application").Current.MainWindow;

    public string Count => (string)Window.Count.Text;
    public void Increment() => new WPFButtonBase(Window.Increment).EmulateClick();
    public void Reset() => new WPFButtonBase(Window.Reset).EmulateClick();
}

public sealed class CounterSystemFactory : ISystemFactory<CounterSystem>
{
    public CounterSystem Start() => new(FriendlyApp.Start(Path.Combine(AppContext.BaseDirectory, "CounterApp.exe")));

    public IEvidenceRecorder Record(CounterSystem system, string directory) => new WindowRecorder(system.App.MainWindow, directory);

    public void Stop(CounterSystem system) => system.App.Dispose();
}
