using SpecRipresa;

namespace PurchaseTests;

/// <summary>申請番号と金額。機能の出力と、後続の機能の入力に使う。</summary>
public sealed record RequestRef(string Number, long Amount);

/// <summary>サンプルの申請内容。人名・申請内容はすべて架空。</summary>
public static class Sample
{
    public const string Applicant = "青木 遥", Reviewer = "森 健太";
    public const string Item = "27インチ 液晶モニター", Purpose = "会議室で資料を共有するため", Number = "REQ-001";
    public const long Amount = 38500;
}

public sealed class SubmitNewRequest : Feature<PurchaseSystem, None, RequestRef>
{
    public override string Id => "F-01";
    public override string Title => "新規申請を提出する";
    public override string[] Path => ["備品購入", "購入申請"];
    public override string Goal => "必須項目が揃った申請に番号が付き、承認待ちになること。";

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.Clear());
        p.SwitchAccount(Sample.Applicant, s => s.SwitchAccount(Sample.Applicant));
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
             Expect.Equal("利用者", Sample.Applicant, x.UserName),
             Expect.True("新規申請ボタン", x.MyRequests.CanCreate)]);
        s.Step("新規申請を開く", "「自分の申請」で「＋ 新規申請」を押す。")
         .Do(x => x.MyRequests.Create())
         .Expect("品名・金額・購入理由が空欄の下書きが開く。", x => [
             Expect.Equal("画面", "新規申請", x.Screen),
             Expect.Equal("状態", "下書き", x.Request.Status),
             Expect.Equal("品名", "", x.Request.Item.Text),
             Expect.Equal("金額", "", x.Request.Amount.Text),
             Expect.Equal("購入理由", "", x.Request.Purpose.Text)]);

        s.Group("申請内容を入力する", g =>
        {
            g.Step("品名を入力する", Sample.Item)
             .Do(x => x.Request.Item.EmulateChangeText(Sample.Item))
             .Expect($"品名に「{Sample.Item}」と表示される。", x => [Expect.Equal("品名", Sample.Item, x.Request.Item.Text)]);
            g.Step("金額を入力する", Sample.Amount.ToString())
             .Do(x => x.Request.Amount.EmulateChangeText(Sample.Amount.ToString()))
             .Expect($"金額に「{Sample.Amount}」と表示され、品名が残る。", x => [
                 Expect.Equal("金額", Sample.Amount, x.Request.Amount.Text),
                 Expect.Equal("品名", Sample.Item, x.Request.Item.Text)]);
            g.Step("購入理由を入力する", Sample.Purpose)
             .Do(x => x.Request.Purpose.EmulateChangeText(Sample.Purpose))
             .Expect("購入理由が表示され、下書きのまま「申請する」を押せる。", x => [
                 Expect.Equal("購入理由", Sample.Purpose, x.Request.Purpose.Text),
                 Expect.Equal("状態", "下書き", x.Request.Status),
                 Expect.True("申請するボタン", x.Request.CanSubmit)]);
        });

        s.Group("申請を提出する", g =>
            g.Step("「申請する」を押す", "申請者　青木 遥")
             .Do(x => x.Request.Submit())
             .Expect($"申請番号 {Sample.Number} が発行され、状態が「承認待ち」に変わる。", x => [
                 Expect.Equal("申請番号", Sample.Number, x.Request.Number),
                 Expect.Equal("状態", "承認待ち", x.Request.Status)])
             .VerifyDatabase("申請後のDB照合", PurchaseDatabase.Registration,
                 x => x.Db.Snapshot(x.Request.Number), _ => Expected.Submitted(Sample.Number)));

        s.Step("メニューに戻る", "画面右上の「メニュー」を押す。")
         .Do(x => x.Request.ReturnToMenu())
         .Expect("青木 遥のメニューに戻り、「自分の申請」を選べる。", x => [
             Expect.Equal("画面", "メニュー", x.Screen),
             Expect.Equal("利用者", Sample.Applicant, x.UserName),
             Expect.True("自分の申請", x.Menu.CanOpenMine)]);
    }

    protected override Outcome<PurchaseSystem, None, RequestRef> Then() => new(
        $"申請番号 {Sample.Number} が発行される。",
        (s, _) => [Expect.Equal("最新の申請番号", Sample.Number, s.Db.LatestNumber())],
        (s, _) => new RequestRef(s.Db.LatestNumber()!, Sample.Amount));

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}

/// <summary>DB 照合の期待値。画面の値から推測せず、行と列を明示する。</summary>
public static class Expected
{
    public static TableSet Submitted(string number) => new()
    {
        ["PurchaseRequest"] = [Row.Key(number)
            .With("Applicant", Sample.Applicant).With("ItemName", Sample.Item).With("Amount", Sample.Amount)
            .With("Status", "承認待ち").With("Reviewer", null).With("Reason", null)],
        ["RequestHistory"] = [
            Row.Key("1").With("Action", "下書き作成").With("Actor", Sample.Applicant).With("Status", "下書き").With("Amount", Sample.Amount),
            Row.Key("2").With("Action", "申請").With("Actor", Sample.Applicant).With("Status", "承認待ち").With("Amount", Sample.Amount)],
        ["Notification"] = [
            Row.Key("N-01").With("Type", "申請受付").With("Recipient", Sample.Applicant).With("Delivery", "送信済み"),
            Row.Key("N-02").With("Type", "承認依頼").With("Recipient", Sample.Reviewer).With("Delivery", "送信済み")]
    };

    /// <summary>F-04 承認直後。申請時の行に、決裁者・承認の履歴・申請者への通知が加わる。</summary>
    public static TableSet Approved(string number)
    {
        var set = Submitted(number);
        set["PurchaseRequest"][0].With("Status", "承認済み").With("Reviewer", Sample.Reviewer);
        set["RequestHistory"].Add(Row.Key("3").With("Action", "承認").With("Actor", Sample.Reviewer).With("Status", "承認済み").With("Amount", Sample.Amount));
        set["Notification"].Add(Row.Key("N-03").With("Type", "承認完了").With("Recipient", Sample.Applicant).With("Delivery", "送信済み"));
        return set;
    }
}
