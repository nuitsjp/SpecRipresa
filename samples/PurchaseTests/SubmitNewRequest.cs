using SpecRipresa;

namespace PurchaseTests;

public sealed class SubmitNewRequest : Feature<PurchaseSystem, None, RequestRef>
{
    public override string Id => "F-01";
    public override string? Short => "新規申請";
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

        ApplicantSteps.ReturnToMenu(s);
    }

    protected override Outcome<PurchaseSystem, None, RequestRef> Then() => new(
        $"申請番号 {Sample.Number} が発行される。",
        (s, _) => [Expect.Equal("最新の申請番号", Sample.Number, s.Db.LatestNumber())],
        (s, _) => new RequestRef(s.Db.LatestNumber()!, Sample.Amount));

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
