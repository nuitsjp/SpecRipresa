# 設計案：ドメインモデルとアーキテクチャ（Issue #1 フェーズ2）

> 2026-12-17 のレビューで「決定事項」の推奨案をすべて採用しました。モックの現在の挙動は [README](../README.md) と [tools/execution.test.mjs](../tools/execution.test.mjs) に、手順の全文は [テスト仕様書](purchase.md) にあります。

## 結論

- テストは C# で定義し、**テストプロジェクト自身を実行ファイル**にします。同じ実行ファイルが Studio（テスト仕様書を閲覧・実行するウィンドウ）と CLI（無人実行）を兼ねます。Studio は WPF のウィンドウに WebView2 で HTML の画面を表示し、HTTP サーバーは使いません。外部ツールがテストのアセンブリを読み込む方式は採りません。
- SpecRipresa はアプリと DB を直接知りません。利用製品は **システムクラス**（画面操作と DB 操作をまとめた製品固有のクラス）を1つ書き、シナリオはその型を使います。Friendly と Windows Graphics Capture は差し替え可能な部品として提供します。
- プロジェクトは Issue のたたき台の7つから **5つ**（Core、Runner、Wpf.Friendly、Capture、Studio）に減らします。Abstractions のインターフェースは数が少ないため Core に含め、CLI は Studio と同じ実行ファイルの引数で切り替えます。

## プロジェクト構成

| プロジェクト | 責務 | 依存先 |
| --- | --- | --- |
| SpecRipresa.Core | シナリオ・手順・期待値・判定結果・呼び出し関係の型、DB 照合の比較、拡張用インターフェース（`ISystemFactory`、`IEvidenceRecorder`） | なし |
| SpecRipresa.Runner | 実行順序の展開、事前・事後処理、条件確認、伴走時の停止と再開、失敗・中断時の後処理、証跡の切り出し | Core |
| SpecRipresa.Wpf.Friendly | Friendly で WPF アプリを起動・接続・終了する補助と、.NET 9 以降で必要な MessagePack のシリアライザー（[技術検証](phase3.md)）。画面ごとの操作は利用製品が書く | Core |
| SpecRipresa.Capture | Windows Graphics Capture による録画と操作前後の画像。`net10.0-windows10.0.22621.0` を対象にし、動画の書き出しに FFmpeg を使う | Core |
| SpecRipresa.Studio | Studio のウィンドウ（WPF と WebView2）、画面（HTML・JS）、CLI 引数、実行履歴の保存 | Core、Runner |
| samples/PurchaseApp | テスト対象の WPF アプリ | なし |
| samples/PurchaseTests | 備品購入のテスト仕様書。システムクラスとシナリオを定義し、`SpecRipresaHost.Run` を呼ぶ実行ファイル | Studio、Wpf.Friendly、Capture |
| samples/CounterApp・CounterTests | 別の WPF アプリから NuGet パッケージで使う例 | Studio、Wpf.Friendly、Capture（パッケージ） |

公開 OSS には特定製品のコード、データ、依存関係を含めません。製品側は自分のテストプロジェクトでシステムクラスを実装し、既存の操作ライブラリや DB 処理をそこから呼び出します。

```csharp
// samples/PurchaseTests/Program.cs
return SpecRipresaHost.Run(args, new PurchaseSystemFactory(), ["業務", "機能"]);  // 3つ目は分類名の初期値
// 引数なし: Studio のウィンドウを開く
// run F-01 --mode auto: 無人実行し、終了コード 0（合格）/ 1（不合格）/ 2（中断・実行エラー）を返す
```

## ドメインモデル

モックの概念と C# の型の対応です。

| モックでの名前 | C# の型 | 内容 |
| --- | --- | --- |
| シナリオ（機能） | `Feature<TSystem, TInput, TOutput>` | 事前処理、前提条件、手順、事後条件と出力、事後処理を持つ。単独でも呼び出し先としても実行できる |
| シナリオ（業務） | `Business<TSystem>` | 機能の呼び出しと準備（DB 登録など）を `Flow` で順に並べる。自分では画面を操作しない |
| 分類 | `Path` と `SpecRipresaHost.Run` の `levels` | シナリオは分類の値だけを持つ。分類名と値は Studio で変えられ、呼び出し関係とは独立している |
| 手順 | `Step` | 番号の対象。操作の文言、期待値の文言、操作、自動確認、取得値 |
| グループ | `Step.Group` | 1段階だけ。同じ機能で続く同じ名前の手順をまとめる。Studio で変えられる |
| 事前処理・事後処理 | `Preparation` | DB 初期化、アカウント切り替え、データ削除。番号を付けず判定しない |
| 準備（業務の DB 更新） | `Setup`（`Flow.Prepare` で追加） | 呼び出しの間に入れる処理。例：見積金額の登録 |
| DB 照合 | `DatabaseVerification` | 登録を伴う手順の直後に複数テーブルの行と列を照合する。機能の単独実行でだけ行う |
| 実行設定 | `Prepare`（All・AccountOnly・None）と `cleanup` | 呼び出しごとの DB 初期化・アカウント切り替え・データ削除のオンオフ。既定値を C# に書き、Studio で変えられる |
| 実行記録 | `RunRecord`・`CallRecord` | モード、結果、失敗の理由。呼び出しごとに入力・出力、処理記録、手順ごとの結果・判定・コメント、証跡の参照 |

### システムクラス

```csharp
// 製品固有。画面操作は Friendly、DB 操作は製品の既存処理で実装する（samples/PurchaseTests/PurchaseSystem.cs）。
public sealed class PurchaseSystem(FriendlyApp app, PurchaseDatabase db)
{
    public MenuPage Menu => new(this);
    public RequestListPage MyRequests => new(this);
    public RequestPage Request => new(this);
    public PurchaseDatabase Db => db;
    public string Screen => (string)Page.Heading.Text;     // 画面の見出し
    public string UserName => (string)Shell.Person.Text;
    public void SwitchAccount(string person);              // メニューの「承認者に切替」などを押す
}

public sealed class PurchaseSystemFactory : ISystemFactory<PurchaseSystem>
{
    public PurchaseSystem Start();                                          // アプリ起動と DB 接続
    public IEvidenceRecorder Record(PurchaseSystem system, string directory); // 録画の方法（通常は WindowRecorder）
    public void Stop(PurchaseSystem system);                                // アプリ終了
}
```

Friendly の呼び出しは同期的なため、`ISystemFactory` と各処理は同期メソッドにしました（フェーズ4で変更）。録画対象のウィンドウを返す代わりに、録画そのものを製品側で選べるようにしています。

## F-01 の定義例

全文は [samples/PurchaseTests/SubmitNewRequest.cs](../samples/PurchaseTests/SubmitNewRequest.cs) にあります。

```csharp
public sealed class SubmitNewRequest : Feature<PurchaseSystem, None, RequestRef>
{
    public override string Id => "F-01";
    public override string Title => "新規申請を提出する";
    public override string[] Path => ["備品購入", "購入申請"];
    public override string Goal => "必須項目が揃った申請に番号が付き、承認待ちになること。";

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.Clear());
        p.SwitchAccount(Sample.Applicant, s => s.SwitchAccount(Sample.Applicant));   // 「青木 遥に切り替える」と表示する
    }

    protected override Condition<PurchaseSystem, None> Given() => new("青木 遥が申請者メニューを開いている。", (s, _) => [
        Expect.Equal("画面", "メニュー", s.Screen),
        Expect.Equal("利用者", Sample.Applicant, s.UserName)]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        s.Step("自分の申請を開く", "メニューで「自分の申請」を選ぶ。")
         .Do(x => x.Menu.OpenMine())
         .Expect("青木 遥の申請一覧に「＋ 新規申請」が表示される。", x => [
             Expect.Equal("画面", "自分の申請", x.Screen),
             Expect.True("新規申請ボタン", x.MyRequests.CanCreate)]);
        /* 新規申請を開く */

        s.Group("申請内容を入力する", g =>
        {
            g.Step("品名を入力する", Sample.Item)
             .Do(x => x.Request.Item.EmulateChangeText(Sample.Item))
             .Expect($"品名に「{Sample.Item}」と表示される。", x => [Expect.Equal("品名", Sample.Item, x.Request.Item.Text)]);
            /* 金額、購入理由 */
        });

        s.Group("申請を提出する", g =>
            g.Step("「申請する」を押す", "申請者　青木 遥")
             .Do(x => x.Request.Submit())
             .Expect("申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。", x => [
                 Expect.Equal("申請番号", "REQ-001", x.Request.Number),
                 Expect.Equal("状態", "承認待ち", x.Request.Status)])
             .VerifyDatabase("申請後のDB照合", PurchaseDatabase.Registration,
                 x => x.Db.Snapshot(x.Request.Number), _ => Expected.Submitted("REQ-001")));

        s.Step("メニューに戻る", "画面右上の「メニュー」を押す。") /* 略 */;
    }

    protected override Outcome<PurchaseSystem, None, RequestRef> Then() => new("申請番号 REQ-001 が発行される。",
        (s, _) => [Expect.Equal("最新の申請番号", "REQ-001", s.Db.LatestNumber())],
        (s, _) => new RequestRef(s.Db.LatestNumber()!, Sample.Amount));

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
```

- `Describe()` で定義を読み込むと、文言・グループと処理（ラムダ）を集めた `ScenarioPlan` ができます。ラムダは実行時にだけ呼びます。仕様書の表示には、この定義から作った未実行の実行記録を使います。
- `Expect` は名前・期待値・実際の値の組を返します。この組がそのまま取得値として履歴に残り、不合格の理由（期待値と実際の差）になります。
- 伴走モードでは、各手順の期待値の文言1件を判定対象にします。目視専用の観点は手順に追加しません（決定事項の4）。
- `VerifyDatabase` には照合するテーブルと列（`TableSchema`。表示名と、金額の `#,0円` などの列の書式を含む）と、実際の値・期待値を返す処理を渡します。NULL は値と区別して表示します。期待行は C# で明示します（例は [付録](#付録db-照合の期待値)）。比較と差分の分類（値の相違・不足行・余分な行）は Core が行います。
- 手順の処理からは、`Input` プロパティで呼び出しの入力（前の機能の出力）を参照します。例：F-04 の `x => x.Inbox.Open(Input.Number)`。
- 単独実行の入力は `StandaloneInput` で返し、事前処理で登録するデータと合わせます。F-04 は承認待ちの REQ-001 を、F-08 は承認済みの REQ-001 を DB 初期化で登録し、その番号を入力にします。

## B-01 の定義例

全文は [samples/PurchaseTests/ApplyToApproval.cs](../samples/PurchaseTests/ApplyToApproval.cs) にあります。

```csharp
public sealed class ApplyToApproval : Business<PurchaseSystem>
{
    public override string Id => "B-01";
    public override string Title => "申請から承認まで";
    public override string[] Path => ["備品購入"];
    public override string Goal => "申請者が備品の購入を申請し、承認者が決裁した結果を申請者が確認できること。";
    public override string Given => "青木 遥が申請者メニューを開いている。申請後に38,500円の見積書を登録する。";
    public override string Then => "申請番号 REQ-001 は承認済みになり、申請者は内容を変更できない。";

    protected override void Flow(Flow<PurchaseSystem> f)
    {
        var submitted = f.Call(new SubmitNewRequest(), Prepare.All, cleanup: false);
        f.Prepare("見積金額を登録する　38,500円", "F-01 の申請番号に見積書を紐づける。",
            s => s.Db.RegisterQuote(submitted.Output.Number, Sample.Amount));
        var approved = f.Call(new ApproveRequest(), Prepare.AccountOnly, cleanup: false,
            "F-01 の申請番号を引き継ぐ。期待金額 38,500円。", () => new RequestRef(submitted.Output.Number, Sample.Amount));
        f.Call(new InquireResult(), Prepare.AccountOnly, cleanup: true,
            "F-04 の申請番号を引き継ぐ。期待金額 38,500円。", () => approved.Output);
    }
}
```

- `f.Call` は呼び出しの参照を返します。`submitted.Output` は F-01 の事後条件を満たした後にだけ読めます。入力を作る処理（`() => ...`）と準備の処理は、その呼び出しの直前に評価します。仕様書には入力の説明文（「F-01 の申請番号を引き継ぐ。…」）を呼び出しの見出しに表示します。
- `Prepare.All` は DB 初期化とアカウント切り替え、`Prepare.AccountOnly` はアカウント切り替えだけを行います。`cleanup` は呼び出しの後にデータを削除するかどうかです。Studio の「実行設定」で呼び出しごとに変えられます。
- 業務の中では DB 照合を行いません。後続の画面（この例では F-08）で登録結果を確かめます。
- 手順の番号は業務全体の通し番号（B-01 は1〜14）にします。

## 実行順序

機能の呼び出しごとに次の順で実行します。単独実行は「呼び出し1件の業務」と同じ扱いで、事前処理と事後処理をすべて有効にし、DB 照合を行います。

| 順 | 処理 | 判定 | 合わないとき |
| ---: | --- | --- | --- |
| 1 | DB 初期化（設定で省略可） | なし | 実行エラーで停止 |
| 2 | アカウント切り替え（設定で省略可）。操作は録画するが番号を付けない | なし | 実行エラーで停止 |
| 3 | 前提条件の確認。入力（前の機能の出力）もここで確かめる | 自動 | 不合格で停止 |
| 4 | 手順 → 自動確認 →（伴走モードのみ）判定待ち | 自動・伴走 | 自動確認または判定が不合格なら記録して続行。操作自体ができない場合は停止 |
| 5 | DB 照合（単独実行で、宣言した手順の直後のみ） | 自動・伴走 | 差分があれば判定にかかわらず不合格で停止 |
| 6 | 事後条件の確認と出力の確定 | 自動 | 不合格で停止 |
| 7 | 事後処理（設定で省略可） | なし | 実行エラーで停止。その呼び出しの残りの事後処理と、以降の呼び出しの有効な事後処理は続ける |

実行の結果は「合格」「不合格」「中断」「エラー」のいずれかです。アプリの起動や事前処理・事後処理ができなかった場合を「エラー」とし、テスト対象の不具合（不合格）と区別します。コマンドラインの終了コードは、合格が 0、不合格が 1、中断とエラーが 2 です。

業務の準備（見積金額の登録など）は、次の呼び出しの事前処理より前に実行します。失敗したら実行エラーとして停止します。

### 失敗・中断時の後処理

**決定**: 停止・中断したときは、実行中とそれ以降の呼び出しのうち事後処理が有効でまだ実行していないもの（B-01 の既定では最後の F-08 のデータ削除）を **1回だけ** 実行し、アプリを終了します。

**理由**: 以前のモックは実行中の機能の事後処理だけを設定どおりに扱っていたため、B-01 が F-04 で止まると申請と見積書が残りました。テスト DB に前回のデータが残ると次の実行の前提条件が崩れます。モック（`mock/execution.js` の `cleanupRun`）とテストは変更済みです。

## 入出力の引き継ぎ

- 機能は入力型と出力型を宣言します。F-01 は入力なし・出力 `RequestRef(Number, Amount)`、F-04 は入力・出力とも `RequestRef`、F-08 は入力 `RequestRef`・出力なしです。
- 出力は事後条件を満たしたときだけ確定します。事後条件を満たさなければその時点で実行を止めるため、後続の呼び出しは必ず前の出力を受け取ります。
- 記録（`record.json` の `calls[].input`・`calls[].output`）には各呼び出しの入力と出力を残します。Studio の「処理記録」で、呼び出しごとの処理の結果と時刻とともに表示します。

## 証跡

| 対象 | 取得 | 残す条件 |
| --- | --- | --- |
| 取得値・判定・コメント | 手順ごと | 常に残す |
| 操作前後の画像 | 手順の開始時と自動確認の直後。業務の2件目以降の呼び出しでのアカウント切り替えも前後を取る | 失敗した呼び出しのものだけ |
| 動画 | 実行全体を1本で録画し、呼び出しと手順の開始時刻を記録 | 失敗した呼び出しの開始から終了（停止）までを `<機能ID>.webm` に切り出して残す。全件合格なら削除 |

- 単独実行で失敗した場合は、そのシナリオの実行済み区間を残します。業務では失敗した呼び出し先の機能の区間だけを残します（B-01 の F-04 で失敗したら F-04 の区間だけ）。
- 伴走モードの判定待ちの時間は動画から除きます。待機中は録画を一時停止し、再開時に続けて記録します。
- 実行記録は `runs/<開始日時>-<シナリオID>/` に `record.json`、動画、画像を置きます。Studio の実行履歴はこのフォルダーを読みます。
- `--keep-evidence` を付けた実行は、全件合格でもすべての画像と呼び出しごとの動画、実行全体の動画（`movie.webm`）を残します。Studio は実行前の仕様書のプレビュー（手順ごとの画面、動画、DB 照合結果）に、そのシナリオの直近のこの記録を使います。

## 外部アプリ固有の処理の差し替え

| 差し替える部分 | SpecRipresa が提供するもの | 製品側が書くもの |
| --- | --- | --- |
| アプリの起動・終了 | `ISystemFactory<TSystem>`、Friendly で起動・接続する補助 | 起動引数、ログイン、システムクラスの生成 |
| 画面操作と値の取得 | なし（Friendly の API をそのまま使う） | 画面ごとのクラス（例：`RequestPage`） |
| DB の初期化・登録・削除 | 事前処理・事後処理の枠 | SQL や既存のデータ投入処理 |
| DB 照合 | 比較と差分の表示、`TableSnapshot`（テーブル名・キー・列の値） | 対象行を読み出して `TableSnapshot` を返す処理 |
| 録画 | `IEvidenceRecorder` と Windows Graphics Capture の実装 | 通常は不要。録画できない環境では録画なしの実装を指定する |

別の WPF アプリで使うときは、テストプロジェクトを作り、システムクラスとシナリオを書いて `SpecRipresaHost.Run` を呼ぶだけです。SpecRipresa の本体は変更しません。パッケージから使う例は [samples/CounterTests](../samples/CounterTests) にあり、手順は [README](../README.md#別の-wpf-アプリで使う) にあります。

Studio で変えた分類、グループ、実行設定は、テストプロジェクトの `specripresa.settings.json` に次の形で保存します（例は抜粋）。ファイルにない項目は C# の定義を使い、すべて初期設定に戻すとファイルを削除します。`layout` は分類名とすべてのシナリオの分類、`groups` は手順の通し番号順のグループ名（`null` はグループなし）、`calls` は呼び出し順の実行設定です。

```json
{
  "layout": { "levels": ["業務", "機能"], "paths": { "B-01": ["備品購入", ""], "F-01": ["備品購入", "購入申請"] } },
  "groups": { "F-05": ["申請を確認する", "申請を確認する", null, null] },
  "calls": { "B-02": [{ "initialize": true, "account": true, "cleanup": false }] }
}
```

## 決定事項

| # | 項目 | 決定 | 理由 |
| ---: | --- | --- | --- |
| 1 | 失敗・中断時のデータ削除 | 有効な事後処理を終了時に1回だけ必ず実行する | 次の実行の前提条件を崩さないため |
| 2 | プロジェクト構成 | 5プロジェクト（Abstractions を Core に統合、CLI を Studio の引数に統合） | インターフェースが少なく、テストプロジェクトを実行ファイルにすれば読み込みの仕組みが不要 |
| 3 | 分類・グループ・実行設定の保存先 | 既定値は C# 定義に書き、Studio での変更はテストプロジェクト内の `specripresa.settings.json` に保存してリポジトリで共有する | ブラウザーごとの保存では CI や他の担当者と共有できない |
| 4 | 伴走モードの判定対象 | 期待値の文言1件のみ（現在のモックと同じ） | 判定の回数を手順数に揃え、目視専用の行をなくした現在の表示を保つ |
| 5 | DB 照合の期待行 | C# で行と列を明示する。業務では照合しない | 画面の値から推測すると照合の意味が弱くなる |
| 6 | PurchaseApp の DB | SQLite（ファイル1つ、追加のサーバー不要） | サンプルを ZIP 展開と `dotnet run` だけで動かせる |
| 7 | 対象フレームワーク | .NET 10、x64 | リポジトリの `global.json` と合わせる。Friendly の対応範囲はフェーズ3で確認する |
| 8 | Studio の形態（2026-12-18 に変更） | WPF のウィンドウに WebView2 で HTML の画面を表示する。画面の要求は DLL に埋め込んだファイルと C# の応答で返し、実行記録の画像と動画は runs フォルダーから直接読む。HTTP サーバーとポートは使わない | 実行中に Studio を画面の取り込みから外せるため、モニターの録画から切り出す範囲に映らない。起動から終了までが1つのウィンドウで済み、実行中に閉じても事後処理を終えてから終了できる。ローカルに認証のない API を公開しない。外部のブラウザーではこれらができない |
| 9 | モックの位置付け（2026-12-18 に決定） | 手書きのモック（`mock/`）を画面と操作の基準とし、Studio と PurchaseApp をモックに合わせる。モックは独自の定義と素材で動かし、実装の画面や記録では置き換えない | モックで合意した画面と操作を、実装が後から変えないようにする |

## フェーズ3（技術検証）で確かめること

1. Friendly で PurchaseApp（.NET 10）に接続し、メニュー・一覧・申請画面を操作して値を取得できるか。
2. Windows Graphics Capture で対象ウィンドウだけを録画し、手順の開始時刻と動画の位置を対応付けられるか。
3. 伴走モードの判定待ちで録画を止め、再開後に1本の動画として切り出せるか。
4. 停止・失敗・アプリの異常終了のときにも、失敗した区間の動画と画像が残るか。
5. 画面をロックした CI 環境（Windows ランナー）で操作と録画ができるか。

## 付録：DB 照合の期待値

```csharp
static class Expected
{
    // F-01 申請直後。キーは申請番号に紐づく行の番号。
    public static TableSet Submitted(string number) => new()
    {
        ["PurchaseRequest"] = [Row.Key(number)
            .With("Applicant", "青木 遥").With("ItemName", Sample.Item).With("Amount", 38500)
            .With("Status", "承認待ち").With("Reviewer", null).With("Reason", null)],
        ["RequestHistory"] = [
            Row.Key("1").With("Action", "下書き作成").With("Actor", "青木 遥").With("Status", "下書き").With("Amount", 38500),
            Row.Key("2").With("Action", "申請").With("Actor", "青木 遥").With("Status", "承認待ち").With("Amount", 38500)],
        ["Notification"] = [
            Row.Key("N-01").With("Type", "申請受付").With("Recipient", "青木 遥").With("Delivery", "送信済み"),
            Row.Key("N-02").With("Type", "承認依頼").With("Recipient", "森 健太").With("Delivery", "送信済み")]
    };
}
```
