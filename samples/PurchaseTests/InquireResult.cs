using SpecRipresa;

namespace PurchaseTests;

/// <summary>F-08。入力は照会する申請の番号と、決裁された金額。</summary>
public sealed class InquireResult : Feature<PurchaseSystem, RequestRef, None>
{
    public override string Id => "F-08";
    public override string Title => "申請者が承認結果を照会する";
    public override string[] Path => ["備品購入", "申請状況照会"];
    public override string Goal => "承認された申請を一覧から開き、申請番号と決裁金額が正しく、内容を編集できないことを確かめる。";

    // 単独実行では、DB 初期化で登録する承認済みの REQ-001 を照会する。
    protected override RequestRef StandaloneInput => new(Sample.Number, Sample.Amount);

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.Seed(approved: true));
        p.SwitchAccount(Sample.Applicant, s => s.SwitchAccount(Sample.Applicant));
    }

    protected override Condition<PurchaseSystem, RequestRef> Given() => new(
        "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。", (s, input) => [
            Expect.Equal("画面", "メニュー", s.Screen),
            Expect.Equal("利用者", Sample.Applicant, s.UserName),
            Expect.Equal("申請の状態", "承認済み", s.Db.Status(input.Number))]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        s.Step("自分の申請を開く", "メニューで「自分の申請」を選ぶ。")
         .Do(x => x.Menu.OpenMine())
         .Expect("REQ-001 が「承認済み」で一覧に表示される。", x => [
             Expect.Equal("画面", "自分の申請", x.Screen),
             Expect.Equal("状態", "承認済み", x.MyRequests.Row(Input.Number)?.Status)]);
        s.Step("承認結果の詳細を確認する", "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。")
         .Do(x => x.MyRequests.Open(Input.Number))
         .Expect("REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。", x => [
             Expect.Equal("申請番号", Input.Number, x.Request.Number),
             Expect.Equal("状態", "承認済み", x.Request.Status),
             Expect.Equal("金額", $"{Input.Amount:N0}", x.Request.Amount.Text),
             Expect.True("読み取り専用", x.Request.ReadOnly)]);
        s.Step("メニューに戻る", "画面右上の「メニュー」を押す。")
         .Do(x => x.Request.ReturnToMenu())
         .Expect("青木 遥のメニューに戻り、「自分の申請」を選べる。", x => [
             Expect.Equal("画面", "メニュー", x.Screen),
             Expect.Equal("利用者", Sample.Applicant, x.UserName),
             Expect.True("自分の申請", x.Menu.CanOpenMine)]);
    }

    protected override Outcome<PurchaseSystem, RequestRef, None> Then() => new(
        "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
        (s, _) => [Expect.Equal("画面", "メニュー", s.Screen), Expect.Equal("利用者", Sample.Applicant, s.UserName)],
        (_, _) => None.Value);

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
