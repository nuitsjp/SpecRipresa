using System.IO;
using Codeer.Friendly.Dynamic;
using RM.Friendly.WPFStandardControls;
using SpecRipresa;
using SpecRipresa.Capture;
using SpecRipresa.Wpf.Friendly;

namespace PurchaseTests;

/// <summary>備品購入申請の画面操作と DB 操作をまとめたシステムクラス。シナリオはこの型だけを使う。</summary>
public sealed class PurchaseSystem(FriendlyApp app, PurchaseDatabase db)
{
    internal FriendlyApp App => app;
    internal dynamic Shell => app.App.Type("System.Windows.Application").Current.MainWindow.Content;
    internal dynamic Page => Shell.Page.Content;

    public MenuPage Menu => new(this);
    public RequestListPage MyRequests => new(this);
    public RequestPage Request => new(this);
    public PurchaseDatabase Db => db;

    /// <summary>画面の見出し。</summary>
    public string Screen => (string)Page.Heading.Text;
    public string UserName => (string)Shell.Person.Text;

    /// <summary>メニューで利用者を切り替える。すでにその利用者なら何もしない。</summary>
    public void SwitchAccount(string person)
    {
        if (UserName == person) return;
        if (Screen != "メニュー") throw new InvalidOperationException("利用者はメニューでだけ切り替えられます。");
        new WPFButtonBase(Shell.SwitchRole).EmulateClick();
        if (UserName != person) throw new InvalidOperationException($"{person} に切り替えられませんでした。");
    }

    internal static bool Visible(dynamic element) => (string)element.Visibility.ToString() == "Visible" && (bool)element.IsEnabled;
}

public sealed class MenuPage(PurchaseSystem system)
{
    public bool CanOpenMine => PurchaseSystem.Visible(system.Page.Mine);
    public void OpenMine() => new WPFButtonBase(system.Page.Mine).EmulateClick();
}

public sealed class RequestListPage(PurchaseSystem system)
{
    public bool CanCreate => PurchaseSystem.Visible(system.Page.NewRequest);
    public void Create() => new WPFButtonBase(system.Page.NewRequest).EmulateClick();
}

public sealed class RequestPage(PurchaseSystem system)
{
    private dynamic View => system.Page;

    public WPFTextBox Item => new(View.Item);
    public WPFTextBox Amount => new(View.Amount);
    public WPFTextBox Purpose => new(View.Purpose);
    public string Status => (string)View.Status.Text;
    public bool CanSubmit => PurchaseSystem.Visible(View.Submit);

    /// <summary>画面の「申請番号　REQ-001」から番号だけを返す。下書きでは空。</summary>
    public string Number => ((string)View.Number.Text).Replace("申請番号　", "");

    public void Submit() => new WPFButtonBase(View.Submit).EmulateClick();
    public void ReturnToMenu() => new WPFButtonBase(View.MenuButton).EmulateClick();
}

public sealed class PurchaseSystemFactory : ISystemFactory<PurchaseSystem>
{
    private static readonly string Folder = AppContext.BaseDirectory;
    private static readonly string DatabasePath = Path.Combine(Folder, "purchase.db");

    public PurchaseSystem Start() =>
        new(FriendlyApp.Start(Path.Combine(Folder, "PurchaseApp.exe"), "--db", DatabasePath), new PurchaseDatabase(DatabasePath));

    public IEvidenceRecorder Record(PurchaseSystem system, string directory) => new WindowRecorder(system.App.MainWindow, directory);

    public void Stop(PurchaseSystem system) => system.App.Dispose();
}
