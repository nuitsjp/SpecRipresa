using SpecRipresa;

namespace PurchaseTests;

/// <summary>申請番号と金額。機能の出力と、後続の機能の入力に使う。</summary>
public sealed record RequestRef(string Number, long Amount);

/// <summary>サンプルの申請内容。人名・申請内容はすべて架空。</summary>
public static class Sample
{
    public const string Applicant = "青木 遥", Reviewer = "森 健太";
    public const string Item = "27インチ 液晶モニター", Purpose = "会議室で資料を共有するため", Number = "REQ-001";
    public const long Amount = 38500, Corrected = 35800;
    public const string Reason = "見積書の金額は35,800円です。金額を修正してください。";
}

/// <summary>DB 照合の期待値。画面の値から推測せず、行と列を明示する。</summary>
public static class Expected
{
    /// <summary>申請直後。drafted は保存済みの下書きの金額で、履歴の「下書き作成」に残る。</summary>
    public static TableSet Submitted(string number, long amount = Sample.Amount, long? drafted = null) => new()
    {
        ["PurchaseRequest"] = [Row.Key(number)
            .With("Applicant", Sample.Applicant).With("ItemName", Sample.Item).With("Amount", amount)
            .With("Status", "承認待ち").With("Reviewer", null).With("Reason", null)],
        ["RequestHistory"] = [
            Row.Key("1").With("Action", "下書き作成").With("Actor", Sample.Applicant).With("Status", "下書き").With("Amount", drafted ?? amount),
            Row.Key("2").With("Action", "申請").With("Actor", Sample.Applicant).With("Status", "承認待ち").With("Amount", amount)],
        ["Notification"] = [
            Row.Key("N-01").With("Type", "申請受付").With("Recipient", Sample.Applicant).With("Delivery", "送信済み"),
            Row.Key("N-02").With("Type", "承認依頼").With("Recipient", Sample.Reviewer).With("Delivery", "送信済み")]
    };

    /// <summary>F-04 承認直後。申請時の行に、決裁者・承認の履歴・申請者への通知が加わる。</summary>
    public static TableSet Approved(string number) =>
        Decided(Submitted(number), "承認", "承認済み", "承認完了", null);

    /// <summary>F-05・F-06 差し戻し直後。金額は申請時のまま、決裁者と理由が残る。</summary>
    public static TableSet Returned(string number) =>
        Decided(Submitted(number), "差し戻し", "差し戻し", "差し戻し", Sample.Reason);

    /// <summary>F-07 再申請直後。金額を修正して承認待ちに戻り、決裁者と理由は消える。</summary>
    public static TableSet Resubmitted(string number, long amount)
    {
        var set = Returned(number);
        set["PurchaseRequest"][0].With("Amount", amount).With("Status", "承認待ち").With("Reviewer", null).With("Reason", null);
        set["RequestHistory"].Add(Row.Key("4").With("Action", "再申請").With("Actor", Sample.Applicant).With("Status", "承認待ち").With("Amount", amount));
        set["Notification"].Add(Row.Key("N-04").With("Type", "再承認依頼").With("Recipient", Sample.Reviewer).With("Delivery", "送信済み"));
        return set;
    }

    private static TableSet Decided(TableSet set, string action, string status, string notice, string? reason)
    {
        set["PurchaseRequest"][0].With("Status", status).With("Reviewer", Sample.Reviewer).With("Reason", reason);
        set["RequestHistory"].Add(Row.Key("3").With("Action", action).With("Actor", Sample.Reviewer).With("Status", status).With("Amount", Sample.Amount));
        set["Notification"].Add(Row.Key("N-03").With("Type", notice).With("Recipient", Sample.Applicant).With("Delivery", "送信済み"));
        return set;
    }
}

/// <summary>承認者が承認待ち一覧から申請を開くまでの手順。F-04・F-05・F-06 で共通。</summary>
public static class ReviewSteps
{
    /// <summary>amount は仕様書に表示する金額。確認には呼び出しの入力（input）を使う。</summary>
    public static void Open(Steps<PurchaseSystem> s, long amount, Func<RequestRef> input, Func<PurchaseSystem, Observation[]>? more = null)
    {
        s.Step("承認待ち一覧を開く", "メニューで「承認待ち一覧」を選ぶ。")
         .Do(x => x.Menu.OpenInbox())
         .Expect($"青木 遥の REQ-001 が{amount:N0}円で一覧に表示される。", x => [
             Expect.Equal("画面", "承認待ち一覧", x.Screen),
             Expect.Equal("申請者", Sample.Applicant, x.Inbox.Row(input().Number)?.Applicant),
             Expect.Equal("金額", input().Amount, x.Inbox.Row(input().Number)?.Amount)]);
        s.Step("対象の申請を開く", "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。")
         .Do(x => x.Inbox.Open(input().Number))
         .Expect($"{Sample.Item}、{amount:N0}円の明細と「承認する」「差し戻す」が表示される。", x => [
             Expect.Equal("申請番号", input().Number, x.Request.Number),
             Expect.Equal("品名", Sample.Item, x.Request.Item.Text),
             Expect.Equal("金額", $"{input().Amount:N0}", x.Request.Amount.Text),
             .. more?.Invoke(x) ?? [],
             Expect.True("承認するボタン", x.Request.CanApprove),
             Expect.True("差し戻すボタン", x.Request.CanSendBack)]);
    }

    public static void ReturnToMenu(Steps<PurchaseSystem> s) =>
        s.Step("メニューに戻る", "画面右上の「メニュー」を押す。")
         .Do(x => x.Request.ReturnToMenu())
         .Expect("森 健太のメニューに戻り、「承認待ち一覧」を選べる。", x => [
             Expect.Equal("画面", "メニュー", x.Screen),
             Expect.Equal("利用者", Sample.Reviewer, x.UserName),
             Expect.True("承認待ち一覧", x.Menu.CanOpenInbox)]);
}

/// <summary>申請者の手順。F-01・F-02・F-03・F-07・F-08 で共通。</summary>
public static class ApplicantSteps
{
    public static void ReturnToMenu(Steps<PurchaseSystem> s) =>
        s.Step("メニューに戻る", "画面右上の「メニュー」を押す。")
         .Do(x => x.Request.ReturnToMenu())
         .Expect("青木 遥のメニューに戻り、「自分の申請」を選べる。", x => [
             Expect.Equal("画面", "メニュー", x.Screen),
             Expect.Equal("利用者", Sample.Applicant, x.UserName),
             Expect.True("自分の申請", x.Menu.CanOpenMine)]);
}
