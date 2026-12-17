using SpecRipresa;

namespace PurchaseTests;

/// <summary>F-03。0円の下書きは提出できず、1円に直すと提出できる。</summary>
public sealed class MinimumAmount : Feature<PurchaseSystem, None, RequestRef>
{
    public override string Id => "F-03";
    public override string Title => "金額の下限を確認する";
    public override string[] Path => ["備品購入", "購入申請"];
    public override string Goal => "0円の申請を受け付けず、金額を1円に直すと提出できること。";

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.SeedDraft(Sample.Item, "0", Sample.Purpose));
        p.SwitchAccount(Sample.Applicant, s => s.SwitchAccount(Sample.Applicant));
    }

    protected override Condition<PurchaseSystem, None> Given() => new("青木 遥の下書きに品名と購入理由があり、金額は0円で保存されている。", (s, _) => [
        Expect.Equal("画面", "メニュー", s.Screen),
        Expect.Equal("利用者", Sample.Applicant, s.UserName),
        Expect.True("下書きの続き", s.Menu.CanOpenDraft)]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        s.Step("下書きを開く", "メニューで「下書きの続き」を選ぶ。")
         .Do(x => x.Menu.OpenDraft())
         .Expect("金額が0円で、品名と購入理由が入力済みの下書きが開く。", x => [
             Expect.Equal("画面", "新規申請", x.Screen),
             Expect.Equal("状態", "下書き", x.Request.Status),
             Expect.Equal("品名", Sample.Item, x.Request.Item.Text),
             Expect.Equal("金額", "0", x.Request.Amount.Text),
             Expect.Equal("購入理由", Sample.Purpose, x.Request.Purpose.Text)]);
        s.Step("0円で提出する", "金額に「0」を入力した状態で「申請する」を押す。")
         .Do(x => x.Request.Submit())
         .Expect("「金額は1円以上の整数で入力してください。」と表示され、申請番号は発行されない。", x => [
             Expect.Equal("エラー", "金額は1円以上の整数で入力してください。", x.Request.Error),
             Expect.Equal("状態", "下書き", x.Request.Status),
             Expect.Equal("申請番号", "", x.Request.Number)]);
        s.Step("金額を1円に直す", "金額を「1」に置き換える。")
         .Do(x => x.Request.Amount.EmulateChangeText("1"))
         .Expect("エラーが消え、他の項目は変更されない。", x => [
             Expect.Equal("エラー", "", x.Request.Error),
             Expect.Equal("金額", "1", x.Request.Amount.Text),
             Expect.Equal("品名", Sample.Item, x.Request.Item.Text),
             Expect.Equal("購入理由", Sample.Purpose, x.Request.Purpose.Text)]);
        s.Step("下限額で提出する", "「申請する」を押す。")
         .Do(x => x.Request.Submit())
         .Expect("金額1円で申請番号が発行され、承認待ちになる。", x => [
             Expect.Equal("申請番号", Sample.Number, x.Request.Number),
             Expect.Equal("状態", "承認待ち", x.Request.Status),
             Expect.Equal("金額", "1", x.Request.Amount.Text)])
         .VerifyDatabase("申請後のDB照合", PurchaseDatabase.Registration,
             x => x.Db.Snapshot(x.Request.Number), _ => Expected.Submitted(Sample.Number, amount: 1, drafted: 0));
        ApplicantSteps.ReturnToMenu(s);
    }

    protected override Outcome<PurchaseSystem, None, RequestRef> Then() => new("1円の申請が承認待ちになる。",
        (s, _) => [Expect.Equal("申請の状態", "承認待ち", s.Db.Status(Sample.Number))],
        (_, _) => new RequestRef(Sample.Number, 1));

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
