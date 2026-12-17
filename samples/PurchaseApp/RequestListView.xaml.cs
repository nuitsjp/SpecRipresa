using System.Windows;
using System.Windows.Controls;

namespace PurchaseApp;

public partial class RequestListView : UserControl
{
    internal RequestListView(List<RequestRow> rows)
    {
        InitializeComponent();
        Rows.ItemsSource = rows;
        Count.Text = $"{rows.Count} 件";
        Empty.Visibility = rows.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }
}
