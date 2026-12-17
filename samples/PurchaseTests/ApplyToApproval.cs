using SpecRipresa;

namespace PurchaseTests;

/// <summary>B-01。F-01 で申請し、見積金額を登録して、F-04 で承認し、F-08 で申請者が結果を照会する。</summary>
public sealed class ApplyToApproval : Business<PurchaseSystem>
{
    public override string Id => "B-01";
    public override string Title => "申請から承認まで";
    public override string[] Path => ["備品購入"];
    public override string Goal => "申請者が備品の購入を申請し、承認者が決裁した結果を申請者が確認できること。";
    public override string Given => "青木 遥が申請者メニューを開いている。申請後に38,500円の見積書を登録する。";
    public override string Then => "申請番号 REQ-001 は承認済みになり、申請者は内容を変更できない。";

    // 途中の DB 初期化とデータ削除は行わず、最後の F-08 の後にだけ削除する。担当者は呼び出しごとに切り替える。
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
