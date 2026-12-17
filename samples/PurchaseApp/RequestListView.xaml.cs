using System.Windows;
using System.Windows.Controls;

namespace PurchaseApp;

// 申請者の「自分の申請」と承認者の「承認待ち一覧」で共用する。
public partial class RequestListView : UserControl
{
    internal event Action<string>? Opened;

    internal RequestListView(string heading, List<RequestRow> rows, bool canCreate)
    {
        InitializeComponent();
        Heading.Text = heading;
        NewRequest.Visibility = canCreate ? Visibility.Visible : Visibility.Collapsed;
        Rows.ItemsSource = rows;
        Count.Text = $"{rows.Count} 件";
        Empty.Visibility = rows.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    private void OpenRow(object sender, RoutedEventArgs e) => Opened?.Invoke(((RequestRow)((Button)sender).DataContext).Number);
}
