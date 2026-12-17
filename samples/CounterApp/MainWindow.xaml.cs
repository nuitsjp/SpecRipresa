using System.Windows;

namespace CounterApp;

public partial class MainWindow : Window
{
    private int count;

    public MainWindow() => InitializeComponent();

    private void Add(object sender, RoutedEventArgs e) => Count.Text = (++count).ToString();

    // 確認ダイアログで「リセットする」を選んだときだけ 0 に戻す。
    private void Clear(object sender, RoutedEventArgs e)
    {
        if (new ConfirmWindow { Owner = this }.ShowDialog() == true) Count.Text = (count = 0).ToString();
    }
}
