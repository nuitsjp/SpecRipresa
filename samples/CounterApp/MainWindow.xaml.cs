using System.Windows;

namespace CounterApp;

public partial class MainWindow : Window
{
    private int count;

    public MainWindow() => InitializeComponent();

    private void Add(object sender, RoutedEventArgs e) => Count.Text = (++count).ToString();

    private void Clear(object sender, RoutedEventArgs e) => Count.Text = (count = 0).ToString();
}
