// 操作モックでは担当者ごとの一覧を経由して詳細を開く。
{
  const { scenarios, views, steps } = globalThis.specification;
  globalThis.specification.secondsPerStep = 0.25;
  const byId = id => scenarios.find(s => s.id === id);
  const lists = { home: "blank", inbox: "reviewing", inboxCorrected: "reviewed",
    myReturned: "revising", myApproved: "confirmed", myCorrected: "finished" };
  for (const [key, detail] of Object.entries(lists)) {
    views[key] = { ...views[detail], page: key.startsWith("inbox") ? "承認待ち一覧" : "自分の申請" };
  }
  function navigate(key, from, to, title, action, expected, short) {
    steps[key] = { from, to, title, short, action, expected };
    const after = views[to];
    globalThis.observations[key] = { after, number: after.status === "下書き" ? "" : "申請番号　REQ-001",
      editable: !after.page && ["blank", "revising"].includes(to), canReview: ["reviewing", "reviewed"].includes(to) };
  }
  navigate("startApplication", "home", "blank", "新規申請を開く", "「自分の申請」で「＋ 新規申請」を押す。",
    "品名・金額・購入理由が空欄の下書きが開く。");
  for (const id of ["B-01", "F-01"]) {
    byId(id).setup.view = "home";
    byId(id).given = byId(id).given.replace("新規申請", "「自分の申請」");
  }
  byId("F-01").flow.unshift("startApplication");
  for (const g of byId("F-01").localGroups) { g.first++; g.last++; }

  for (const corrected of [false, true]) {
    const price = corrected ? "35,800円" : "38,500円";
    const list = corrected ? "inboxCorrected" : "inbox";
    const mine = corrected ? "myCorrected" : "myApproved";
    navigate(corrected ? "reinspect" : "inspect", corrected ? "resubmitted" : "submitted", list,
      "承認待ち一覧を開く", "森 健太のアカウントで「承認待ち一覧」を開く。",
      "青木 遥の REQ-001 が" + price + "で一覧に表示される。", "承認待ち一覧");
    navigate(corrected ? "selectRevised" : "selectRequest", list, corrected ? "reviewed" : "reviewing",
      "対象の申請を開く", "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を見積書と照合する。",
      "27インチ 液晶モニター、" + price + "の明細と「承認する」「差し戻す」が表示される。");
    navigate(corrected ? "checkRevised" : "checkMine", corrected ? "accepted" : "approved", mine,
      "自分の申請を開く", "青木 遥のアカウントで「自分の申請」を開く。",
      "REQ-001 が「承認済み」で一覧に表示される。", "申請一覧");
    const result = steps[corrected ? "finish" : "confirm"];
    result.from = mine;
    result.action = "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。";
    delete result.script;
  }
  byId("B-01").flow.splice(-1, 0, "checkMine");
  byId("B-02").flow.splice(-1, 0, "checkRevised");
  for (const id of ["F-04", "F-05", "F-06"]) {
    const s = byId(id);
    s.setup.view = "inbox";
    s.given = "森 健太の承認待ち一覧に青木 遥の REQ-001 が表示されている。";
    s.flow.unshift(id === "F-04" ? { byAmount: { 38500: "selectRequest", 35800: "selectRevised" } } : "selectRequest");
  }
  navigate("findReturned", "returned", "myReturned", "差し戻された申請を探す",
    "青木 遥の「自分の申請」を開く。", "REQ-001 の状態が「差し戻し」と表示される。");
  byId("F-05").flow.splice(2, 0, "findReturned");
  steps.readComment.from = "myReturned";
  steps.readComment.action = "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。";
  delete steps.readComment.script;
  // 伴走モードでは、各行の期待値がそのまま判定対象になる。
  for (const step of Object.values(steps)) step.checks = [step.expected];
  for (const scenario of scenarios) {
    for (const item of scenario.flow) {
      if (item.db) item.checks = ["申請番号と登録した見積金額が期待値に一致する。"];
    }
  }
  byId("F-07").outcome = "同じ申請番号が修正後の金額で承認待ち一覧に表示される。";
}
