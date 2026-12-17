using PurchaseTests;
using SpecRipresa;

// 引数なし: Studio を起動してブラウザーを開く。run F-01: 自動モードで無人実行する。
return SpecRipresaHost.Run(args, new PurchaseSystemFactory(), ["業務", "機能"]);
