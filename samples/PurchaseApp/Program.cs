using System.Windows;

namespace PurchaseApp;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        var app = new Application();
        if (args.Length > 0)
            return DemoExport.Run(args);

        return app.Run(new Window
        {
            Title = "備品購入申請",
            Content = new PurchaseView(),
            SizeToContent = SizeToContent.WidthAndHeight,
            ResizeMode = ResizeMode.CanMinimize,
            WindowStartupLocation = WindowStartupLocation.CenterScreen
        });
    }
}
