using System.Windows;
using System.Windows.Controls;

namespace PurchaseApp;

// メニュー、自分の申請、承認待ち一覧、申請画面を切り替える。利用者は画面を切り替えても引き継ぐ。
public partial class Shell : UserControl
{
    private readonly Database db;
    private bool applicant = true;

    internal Shell(Database db)
    {
        this.db = db;
        InitializeComponent();
        ShowMenu();
    }

    private string PersonName => applicant ? Database.Applicant : Database.Reviewer;

    private void ShowHeader(bool visible, bool canSwitch)
    {
        Header.Visibility = visible ? Visibility.Visible : Visibility.Collapsed;
        Role.Text = applicant ? "申請者" : "承認者";
        Person.Text = PersonName;
        SwitchRole.Content = applicant ? "承認者に切替" : "申請者に切替";
        SwitchRole.Visibility = canSwitch ? Visibility.Visible : Visibility.Collapsed;
    }

    private void ShowMenu()
    {
        var draft = applicant ? db.FindDraft() : null;
        var menu = new MenuView(applicant, draft != null);
        menu.Mine.Click += (_, _) => ShowMine();
        menu.NewRequest.Click += (_, _) => StartNew();
        menu.Draft.Click += (_, _) =>
        {
            var view = new PurchaseView(db);
            view.OpenDraft(draft!);
            ShowPage(view);
        };
        menu.Inbox.Click += (_, _) => ShowInbox();
        ShowHeader(true, true);
        Page.Content = menu;
    }

    private void ShowMine()
    {
        var list = new RequestListView("自分の申請", db.Requests(PersonName), canCreate: true);
        list.NewRequest.Click += (_, _) => StartNew();
        ShowList(list);
    }

    private void ShowInbox() => ShowList(new RequestListView("承認待ち一覧", db.Pending(), canCreate: false));

    private void ShowList(RequestListView list)
    {
        list.Opened += ShowRequest;
        ShowHeader(true, false);
        Page.Content = list;
    }

    private void StartNew() => ShowPage(new PurchaseView(db));

    private void ShowRequest(string number)
    {
        var view = new PurchaseView(db);
        view.Open(number, applicant);
        ShowPage(view);
    }

    private void ShowPage(PurchaseView view)
    {
        view.MenuRequested += ShowMenu;
        ShowHeader(false, false);
        Page.Content = view;
    }

    private void ChangeRole(object sender, RoutedEventArgs e)
    {
        applicant = !applicant;
        ShowMenu();
    }
}
