using SpecRipresa;

namespace PurchaseTests;

/// <summary>F-02。品名が空欄の下書きを提出すると止まり、品名を補うと提出できる。</summary>
public sealed class MissingItem : Feature<PurchaseSystem, None, RequestRef>
{
    public override string Id => "F-02";
    public override string Title => "品名の未入力を検出する";
    public override string[] Path => ["備品購入", "購入申請"];
    public override string Goal => "品名が空欄の申請を止め、他の入力を残したまま修正できること。";

    protected override void Prepare(Preparations<PurchaseSystem> p)
    {
        p.InitializeDatabase(s => s.Db.SeedDraft("", Sample.Amount.ToString(), Sample.Purpose));
        p.SwitchAccount(Sample.Applicant, s => s.SwitchAccount(Sample.Applicant));
    }

    protected override Condition<PurchaseSystem, None> Given() => new("青木 遥の下書きに金額と購入理由だけが保存されている。", (s, _) => [
        Expect.Equal("画面", "メニュー", s.Screen),
        Expect.Equal("利用者", Sample.Applicant, s.UserName),
        Expect.True("下書きの続き", s.Menu.CanOpenDraft)]);

    protected override void Steps(Steps<PurchaseSystem> s)
    {
        s.Step("下書きを開く", "メニューで「下書きの続き」を選ぶ。")
         .Do(x => x.Menu.OpenDraft())
         .Expect("品名が空欄で、金額と購入理由が入力済みの下書きが開く。", x => [
             Expect.Equal("画面", "新規申請", x.Screen),
             Expect.Equal("状態", "下書き", x.Request.Status),
             Expect.Equal("品名", "", x.Request.Item.Text),
             Expect.Equal("金額", Sample.Amount, x.Request.Amount.Text),
             Expect.Equal("購入理由", Sample.Purpose, x.Request.Purpose.Text)]);
        s.Step("品名を空欄にして提出する", "金額と購入理由が入力された状態で「申請する」を押す。")
         .Do(x => x.Request.Submit())
         .Expect("「品名を入力してください。」と表示され、下書きのまま残る。", x => [
             Expect.Equal("エラー", "品名を入力してください。", x.Request.Error),
             Expect.Equal("状態", "下書き", x.Request.Status),
             Expect.Equal("申請番号", "", x.Request.Number)]);
        s.Step("不足した品名を入力する", $"品名に「{Sample.Item}」と入力する。")
         .Do(x => x.Request.Item.EmulateChangeText(Sample.Item))
         .Expect("エラーが消え、金額と購入理由は保持される。", x => [
             Expect.Equal("エラー", "", x.Request.Error),
             Expect.Equal("品名", Sample.Item, x.Request.Item.Text),
             Expect.Equal("金額", Sample.Amount, x.Request.Amount.Text),
             Expect.Equal("購入理由", Sample.Purpose, x.Request.Purpose.Text)]);
        s.Step("「申請する」を押す", "申請者　青木 遥")
         .Do(x => x.Request.Submit())
         .Expect($"申請番号 {Sample.Number} が発行され、状態が「承認待ち」に変わる。", x => [
             Expect.Equal("申請番号", Sample.Number, x.Request.Number),
             Expect.Equal("状態", "承認待ち", x.Request.Status)])
         .VerifyDatabase("申請後のDB照合", PurchaseDatabase.Registration,
             x => x.Db.Snapshot(x.Request.Number), _ => Expected.Submitted(Sample.Number));
        ApplicantSteps.ReturnToMenu(s);
    }

    protected override Outcome<PurchaseSystem, None, RequestRef> Then() => new("品名を補って提出すると承認待ちになる。",
        (s, _) => [Expect.Equal("申請の状態", "承認待ち", s.Db.Status(Sample.Number))],
        (_, _) => new RequestRef(Sample.Number, Sample.Amount));

    protected override void Cleanup(Preparations<PurchaseSystem> p) => p.Run("申請と見積書を削除する", s => s.Db.Clear());
}
