using System.Windows;
using System.Windows.Controls;

namespace PurchaseApp;

public partial class MenuView : UserControl
{
    internal MenuView(bool applicant)
    {
        InitializeComponent();
        Mine.Visibility = NewRequest.Visibility = applicant ? Visibility.Visible : Visibility.Collapsed;
        Inbox.Visibility = applicant ? Visibility.Collapsed : Visibility.Visible;
    }
}
