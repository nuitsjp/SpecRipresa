using SpecRipresa;

namespace PurchaseTests;

/// <summary>F-07。差し戻された申請の金額を直し、同じ番号で再申請する。入力は申請番号と修正後の金額。</summary>
public sealed class ResubmitRequest : Feature<PurchaseSystem, RequestRef, RequestRef>
{
    public override string Id => "F-07";
    public override string? Short => "再申請";
    public override string Title => "金額を修正して再申請する";
    public override string[] Path => ["備品購入", "再申請"];
    public override string Goal => "差し戻し理由に従って金額だけを修正し、同じ番号で再提出できること。";

    // 単独実行では、DB 初期化で登録する差し戻し済みの REQ-001 を、見積書の金額に直す。
    protected override RequestRef StandaloneInput => new(Sample.Number, Sample.Corrected);

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.SeedReturned());
        p.SwitchAccount(Sample.Applicant, s => s.SwitchAccount(Sample.Applicant));
    }

    protected override Condition<PurchaseSystem, RequestRef> Given() => new(
        "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。", (s, input) => [
            Expect.Equal("画面", "メニュー", s.Screen),
            Expect.Equal("利用者", Sample.Applicant, s.UserName),
            Expect.Equal("申請の状態", "差し戻し", s.Db.Status(input.Number))]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        s.Step("差し戻された申請を探す", "メニューで「自分の申請」を選ぶ。")
         .Do(x => x.Menu.OpenMine())
         .Expect("REQ-001 の状態が「差し戻し」と表示される。", x => [
             Expect.Equal("画面", "自分の申請", x.Screen),
             Expect.Equal("状態", "差し戻し", x.MyRequests.Row(Input.Number)?.Status)]);
        s.Step("差し戻し理由を読む", "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。")
         .Do(x => x.MyRequests.Open(Input.Number))
         .Expect("見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。", x => [
             Expect.Equal("差し戻し理由", Sample.Reason, x.Request.Comment.Text),
             Expect.True("金額を編集できる", x.Request.AmountEditable),
             Expect.Equal("差し戻し理由を編集できる", "いいえ", x.Request.CommentEditable ? "はい" : "いいえ")]);
        s.Step("金額を修正する", "見積書に合わせて、金額を「38500」から「35800」に書き換える。")
         .Do(x => x.Request.Amount.EmulateChangeText(Input.Amount.ToString()))
         .Expect("品名と購入理由は維持され、金額だけが35,800円に変わる。", x => [
             Expect.Equal("金額", Input.Amount, x.Request.Amount.Text),
             Expect.Equal("品名", Sample.Item, x.Request.Item.Text),
             Expect.Equal("購入理由", Sample.Purpose, x.Request.Purpose.Text)]);
        s.Step("同じ番号で再申請する", "申請者が「再申請する」を押す。")
         .Do(x => x.Request.Submit())
         .Expect("申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。", x => [
             Expect.Equal("申請番号", Input.Number, x.Request.Number),
             Expect.Equal("状態", "承認待ち", x.Request.Status)])
         .VerifyDatabase("再申請後のDB照合", PurchaseDatabase.Registration,
             x => x.Db.Snapshot(Input.Number), _ => Expected.Resubmitted(Input.Number, Input.Amount));
        ApplicantSteps.ReturnToMenu(s);
    }

    protected override Outcome<PurchaseSystem, RequestRef, RequestRef> Then() => new(
        "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。",
        (s, input) => [
            Expect.Equal("申請の状態", "承認待ち", s.Db.Status(input.Number)),
            Expect.Equal("画面", "メニュー", s.Screen)],
        (_, input) => input);

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
