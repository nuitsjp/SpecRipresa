using SpecRipresa;

namespace PurchaseTests;

/// <summary>F-06。理由が空欄なら差し戻せず、理由を入力すると差し戻せる。</summary>
public sealed class RequireReason : Feature<PurchaseSystem, RequestRef, RequestRef>
{
    public override string Id => "F-06";
    public override string Title => "差し戻し理由を必須にする";
    public override string[] Path => ["備品購入", "承認・差し戻し"];
    public override string Goal => "理由を書かずに差し戻そうとしても、申請が承認待ちのまま残ること。";

    protected override RequestRef StandaloneInput => new(Sample.Number, Sample.Amount);

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.SeedPending());
        p.SwitchAccount(Sample.Reviewer, s => s.SwitchAccount(Sample.Reviewer));
    }

    protected override Condition<PurchaseSystem, RequestRef> Given() => new(
        "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。", (s, input) => [
            Expect.Equal("画面", "メニュー", s.Screen),
            Expect.Equal("利用者", Sample.Reviewer, s.UserName),
            Expect.Equal("申請の状態", "承認待ち", s.Db.Status(input.Number))]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        ReviewSteps.Open(s, Sample.Amount, () => Input);
        s.Step("理由を空欄にして差し戻す", "差し戻し理由を入力せずに「差し戻す」を押す。")
         .Do(x => x.Request.SendBack())
         .Expect("「差し戻し理由を入力してください。」と表示され、承認待ちのまま残る。", x => [
             Expect.Equal("エラー", "差し戻し理由を入力してください。", x.Request.Error),
             Expect.Equal("状態", "承認待ち", x.Request.Status)]);
        s.Step("理由を入力して再試行する", $"差し戻し理由に「{Sample.Reason}」と入力し、「差し戻す」を押す。")
         .Do(x =>
         {
             x.Request.Comment.EmulateChangeText(Sample.Reason);
             x.Request.SendBack();
         })
         .Expect("エラーが消えて「差し戻し」になり、入力した理由が残る。", x => [
             Expect.Equal("エラー", "", x.Request.Error),
             Expect.Equal("状態", "差し戻し", x.Request.Status),
             Expect.Equal("差し戻し理由", Sample.Reason, x.Request.Comment.Text)])
         .VerifyDatabase("差し戻し後のDB照合", PurchaseDatabase.Registration,
             x => x.Db.Snapshot(Input.Number), _ => Expected.Returned(Input.Number));
        ReviewSteps.ReturnToMenu(s);
    }

    protected override Outcome<PurchaseSystem, RequestRef, RequestRef> Then() => new(
        "理由を入力した後に差し戻しが成立する。",
        (s, input) => [Expect.Equal("申請の状態", "差し戻し", s.Db.Status(input.Number))],
        (_, input) => input);

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
