using SpecRipresa;

namespace PurchaseTests;

/// <summary>F-04。入力は承認する申請の番号と、承認者が確認する金額。</summary>
public sealed class ApproveRequest : Feature<PurchaseSystem, RequestRef, RequestRef>
{
    public override string Id => "F-04";
    public override string Title => "申請を承認する";
    public override string[] Path => ["備品購入", "承認・差し戻し"];
    public override string Goal => "承認者が申請内容を確認して決裁し、二重に承認できなくなること。";

    // 単独実行では、DB 初期化で登録する承認待ちの REQ-001 を承認する。
    protected override RequestRef StandaloneInput => new(Sample.Number, Sample.Amount);

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.Seed(approved: false));
        p.SwitchAccount(Sample.Reviewer, s => s.SwitchAccount(Sample.Reviewer));
    }

    protected override Condition<PurchaseSystem, RequestRef> Given() => new(
        "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。", (s, input) => [
            Expect.Equal("画面", "メニュー", s.Screen),
            Expect.Equal("利用者", Sample.Reviewer, s.UserName),
            Expect.Equal("申請の状態", "承認待ち", s.Db.Status(input.Number))]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        s.Step("承認待ち一覧を開く", "メニューで「承認待ち一覧」を選ぶ。")
         .Do(x => x.Menu.OpenInbox())
         .Expect("青木 遥の REQ-001 が38,500円で一覧に表示される。", x => [
             Expect.Equal("画面", "承認待ち一覧", x.Screen),
             Expect.Equal("申請者", Sample.Applicant, x.Inbox.Row(Input.Number)?.Applicant),
             Expect.Equal("金額", Input.Amount, x.Inbox.Row(Input.Number)?.Amount)]);
        s.Step("対象の申請を開く", "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。")
         .Do(x => x.Inbox.Open(Input.Number))
         .Expect("27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。", x => [
             Expect.Equal("申請番号", Input.Number, x.Request.Number),
             Expect.Equal("品名", Sample.Item, x.Request.Item.Text),
             Expect.Equal("金額", $"{Input.Amount:N0}", x.Request.Amount.Text),
             Expect.Equal("見積金額", $"見積金額　{Input.Amount:N0} 円", x.Request.Message),
             Expect.True("承認するボタン", x.Request.CanApprove),
             Expect.True("差し戻すボタン", x.Request.CanSendBack)]);
        s.Step("申請を承認する", "森 健太が「承認する」を押す。")
         .Do(x => x.Request.Approve())
         .Expect("38,500円で承認済みになり、決裁ボタンが消える。", x => [
             Expect.Equal("状態", "承認済み", x.Request.Status),
             Expect.Equal("金額", $"{Input.Amount:N0}", x.Request.Amount.Text),
             Expect.Equal("承認するボタン", "いいえ", x.Request.CanApprove ? "はい" : "いいえ"),
             Expect.Equal("差し戻すボタン", "いいえ", x.Request.CanSendBack ? "はい" : "いいえ")])
         .VerifyDatabase("承認後のDB照合", PurchaseDatabase.Registration,
             x => x.Db.Snapshot(Input.Number), _ => Expected.Approved(Input.Number));
        s.Step("メニューに戻る", "画面右上の「メニュー」を押す。")
         .Do(x => x.Request.ReturnToMenu())
         .Expect("森 健太のメニューに戻り、「承認待ち一覧」を選べる。", x => [
             Expect.Equal("画面", "メニュー", x.Screen),
             Expect.Equal("利用者", Sample.Reviewer, x.UserName),
             Expect.True("承認待ち一覧", x.Menu.CanOpenInbox)]);
    }

    protected override Outcome<PurchaseSystem, RequestRef, RequestRef> Then() => new(
        "承認済みになり、決裁用のボタンが消える。",
        (s, input) => [Expect.Equal("申請の状態", "承認済み", s.Db.Status(input.Number))],
        (_, input) => input);

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
