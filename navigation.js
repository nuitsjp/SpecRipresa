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
  const path = ["備品購入", "申請状況照会"];
  globalThis.specification.groups.push({ path, description: "申請者が自分の申請一覧と詳細で承認結果を確認します。" });
  scenarios.push({
    id: "F-08", short: "結果照会", path, title: "申請者が承認結果を照会する",
    goal: "承認された申請を一覧から開き、申請番号と決裁金額が正しく、内容を編集できないことを確かめる。",
    given: "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
    outcome: "同じ申請番号の詳細に承認済みの金額が表示され、申請内容は読み取り専用になる。",
    setup: { view: "approved" }, inputs: { number: "REQ-001", amount: "38500" },
    compareRequest: true,
    flow: [
      { byAmount: { 38500: "checkMine", 35800: "checkRevised" } },
      { byAmount: { 38500: "confirm", 35800: "finish" } }
    ]
  });
  for (const [id, amount] of [["B-01", "38500"], ["B-02", "35800"]]) {
    byId(id).flow.splice(-1, 1, { call: "F-08", source: "F-04", amount });
  }
  for (const key of ["confirm", "finish"]) {
    steps[key].title = "承認結果の詳細を確認する";
    steps[key].expected = "REQ-001 が承認済みで、" + (key === "confirm" ? "38,500円" : "35,800円") + "の申請内容が読み取り専用で表示される。";
  }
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
  // 単独実行で登録を確認する位置。業務に組み込むときは後続の画面で確認する。
  for (const [id, key, action] of [
    ["F-01", "submit", "申請"], ["F-02", "submit", "申請"], ["F-03", "submitMinimum", "申請"],
    ["F-04", "approve", "承認"], ["F-05", "sendBack", "差し戻し"],
    ["F-06", "fixComment", "差し戻し"], ["F-07", "resubmit", "再申請"]
  ]) byId(id).verification = { key, action };
  byId("F-07").outcome = "同じ申請番号が修正後の金額で承認待ち一覧に表示される。";
}
