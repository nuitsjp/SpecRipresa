using SpecRipresa;

namespace PurchaseTests;

/// <summary>B-02。F-05 で差し戻し、見積金額を登録して、F-07 で再申請し、F-04 で承認し、F-08 で照会する。</summary>
public sealed class ReturnAndResubmit : Business<PurchaseSystem>
{
    public override string Id => "B-02";
    public override string Title => "差し戻し後の再申請";
    public override string[] Path => ["備品購入"];
    public override string Goal => "金額の相違を指摘された申請者が、理由を読んで修正し、同じ申請番号で承認を受けられること。";
    public override string Given => "森 健太が承認者メニューを開いている。青木 遥の申請額は38,500円、見積額は35,800円。";
    public override string Then => "申請番号 REQ-001 は35,800円で承認済みになる。";

    // 最初の F-05 の DB 初期化で承認待ちの申請を用意し、最後の F-08 の後にだけ削除する。
    protected override void Flow(Flow<PurchaseSystem> f)
    {
        var returned = f.Call(new SendBackRequest(), Prepare.All, cleanup: false,
            null, () => new RequestRef(Sample.Number, Sample.Amount));
        f.Prepare("見積金額を登録する　35,800円", "F-05 の申請番号に見積書を紐づける。",
            s => s.Db.RegisterQuote(returned.Output.Number, Sample.Corrected));
        var resubmitted = f.Call(new ResubmitRequest(), Prepare.AccountOnly, cleanup: false,
            "F-05 の申請番号を引き継ぐ。期待金額 35,800円。", () => new RequestRef(returned.Output.Number, Sample.Corrected));
        var approved = f.Call(new ApproveRequest(Sample.Corrected), Prepare.AccountOnly, cleanup: false,
            "F-07 の申請番号を引き継ぐ。期待金額 35,800円。", () => resubmitted.Output);
        f.Call(new InquireResult(Sample.Corrected), Prepare.AccountOnly, cleanup: true,
            "F-04 の申請番号を引き継ぐ。期待金額 35,800円。", () => approved.Output);
    }
}
