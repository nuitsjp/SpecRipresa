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
    globalThis.observations[key] = { after: { ...after }, number: after.status === "下書き" ? "" : "申請番号　REQ-001",
      editable: !after.page && ["blank", "revising", "missing", "zero"].includes(to), canReview: ["reviewing", "reviewed"].includes(to) };
  }
  // メニューに戻っても、申請の状態と利用者は次の機能へ引き継ぐ。
  for (const key of ["blank", "missing", "zero", "submitted", "minimumSubmitted", "reviewing", "reviewed",
    "approved", "accepted", "returned", "revising", "resubmitted", "confirmed", "finished"]) {
    const screen = views[key];
    const image = screen.role === "承認者" ? "reviewerMenu" :
      ["missing", "zero"].includes(key) ? "draftMenu" : "applicantMenu";
    views[key + "Menu"] = { ...screen, page: "メニュー", image };
  }
  for (const key of ["submitted", "minimumSubmitted", "approved", "accepted", "returned", "resubmitted", "confirmed", "finished"]) {
    const reviewer = views[key].role === "承認者";
    navigate("back_" + key, key, key + "Menu", "メニューに戻る", "画面右上の「メニュー」を押す。",
      reviewer ? "森 健太のメニューに戻り、「承認待ち一覧」を選べる。" : "青木 遥のメニューに戻り、「自分の申請」を選べる。");
  }
  globalThis.specification.menuSwitches = {};
  for (const [from, to] of [["submitted", "reviewing"], ["returned", "revising"], ["resubmitted", "reviewed"],
    ["approved", "confirmed"], ["accepted", "finished"]]) {
    const role = views[to].role;
    globalThis.specification.menuSwitches[from + "Menu"] = "switch_" + from;
    navigate("switch_" + from, from + "Menu", to + "Menu", role + "に切り替える",
      `メニュー右上の「${role}に切替」を押す。`,
      role === "承認者" ? "森 健太の承認者メニューが開く。" : "青木 遥の申請者メニューが開く。", role + "へ");
  }
  navigate("openMine", "blankMenu", "home", "自分の申請を開く", "メニューで「自分の申請」を選ぶ。",
    "青木 遥の申請一覧に「＋ 新規申請」が表示される。");
  navigate("startApplication", "home", "blank", "新規申請を開く", "「自分の申請」で「＋ 新規申請」を押す。",
    "品名・金額・購入理由が空欄の下書きが開く。");
  navigate("openMissing", "missingMenu", "missing", "下書きを開く", "メニューで「下書きの続き」を選ぶ。",
    "品名が空欄で、金額と購入理由が入力済みの下書きが開く。");
  navigate("openZero", "zeroMenu", "zero", "下書きを開く", "メニューで「下書きの続き」を選ぶ。",
    "金額が0円で、品名と購入理由が入力済みの下書きが開く。");
  for (const [id, key] of [["B-01", "blank"], ["F-01", "blank"], ["F-02", "missing"], ["F-03", "zero"],
    ["B-02", "reviewing"], ["F-04", "reviewing"], ["F-05", "reviewing"], ["F-06", "reviewing"], ["F-07", "revising"]]) {
    byId(id).setup.view = key + "Menu";
  }
  byId("F-01").given = "青木 遥が申請者メニューを開いている。";
  byId("B-01").given = byId("F-01").given + "申請後に38,500円の見積書を登録する。";
  byId("F-02").given = "青木 遥の下書きに金額と購入理由だけが保存されている。";
  byId("F-03").given = "青木 遥の下書きに品名と購入理由があり、金額は0円で保存されている。";
  byId("B-02").given = "森 健太が承認者メニューを開いている。青木 遥の申請額は38,500円、見積額は35,800円。";
  byId("F-01").flow = ["openMine", "startApplication", ...byId("F-01").flow, "back_submitted"];
  for (const g of byId("F-01").localGroups) { g.first += 2; g.last += 2; }
  byId("F-02").flow = ["openMissing", ...byId("F-02").flow, "back_submitted"];
  byId("F-03").flow = ["openZero", ...byId("F-03").flow, "back_minimumSubmitted"];

  for (const corrected of [false, true]) {
    const price = corrected ? "35,800円" : "38,500円";
    const list = corrected ? "inboxCorrected" : "inbox";
    const mine = corrected ? "myCorrected" : "myApproved";
    const detail = corrected ? "reviewed" : "reviewing";
    const inquiry = corrected ? "finished" : "confirmed";
    navigate(corrected ? "reinspect" : "inspect", detail + "Menu", list,
      "承認待ち一覧を開く", "メニューで「承認待ち一覧」を選ぶ。",
      "青木 遥の REQ-001 が" + price + "で一覧に表示される。");
    navigate(corrected ? "selectRevised" : "selectRequest", list, detail,
      "対象の申請を開く", "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
      "27インチ 液晶モニター、" + price + "の明細と「承認する」「差し戻す」が表示される。");
    navigate(corrected ? "checkRevised" : "checkMine", inquiry + "Menu", mine,
      "自分の申請を開く", "メニューで「自分の申請」を選ぶ。",
      "REQ-001 が「承認済み」で一覧に表示される。");
    navigate(corrected ? "finish" : "confirm", mine, inquiry, "承認結果の詳細を確認する",
      "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
      "REQ-001 が承認済みで、" + price + "の申請内容が読み取り専用で表示される。");
  }
  for (const id of ["F-04", "F-05", "F-06"]) {
    byId(id).given = "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。";
  }
  const byAmount = (normal, revised) => ({ byAmount: { 38500: normal, 35800: revised } });
  byId("F-04").flow = [byAmount("inspect", "reinspect"), byAmount("selectRequest", "selectRevised"),
    byAmount("approve", "accept"), byAmount("back_approved", "back_accepted")];
  byId("F-05").goal = "承認者が見積書との金額の相違を理由に申請を差し戻せること。";
  byId("F-05").outcome = "REQ-001 に差し戻し理由と元の金額が残り、承認者メニューに戻る。";
  byId("F-05").flow = ["inspect", "selectRequest", "sendBack", "back_returned"];
  byId("F-06").flow = ["inspect", "selectRequest", ...byId("F-06").flow, "back_returned"];
  navigate("findReturned", "revisingMenu", "myReturned", "差し戻された申請を探す",
    "メニューで「自分の申請」を選ぶ。", "REQ-001 の状態が「差し戻し」と表示される。");
  navigate("readComment", "myReturned", "revising", "差し戻し理由を読む",
    "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。",
    "見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。");
  byId("F-07").given = "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。";
  byId("F-07").outcome = "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。";
  byId("F-07").flow = ["findReturned", "readComment", "correct", "resubmit", "back_resubmitted"];
  const path = ["備品購入", "申請状況照会"];
  globalThis.specification.groups.push({ path, description: "申請者が自分の申請一覧と詳細で承認結果を確認します。" });
  scenarios.push({
    id: "F-08", short: "結果照会", path, title: "申請者が承認結果を照会する",
    goal: "承認された申請を一覧から開き、申請番号と決裁金額が正しく、内容を編集できないことを確かめる。",
    given: "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
    outcome: "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
    setup: { view: "confirmedMenu" }, inputs: { number: "REQ-001", amount: "38500" },
    compareRequest: true,
    flow: [byAmount("checkMine", "checkRevised"), byAmount("confirm", "finish"), byAmount("back_confirmed", "back_finished")]
  });
  // 準備の内容と順序は機能に持たせ、採用する手順は業務の呼び出しごとに指定する。
  for (const feature of scenarios.filter(s => !s.flow.some(item => item.call))) {
    feature.aftercare = [{ kind: "cleanup", title: "申請と見積書を削除する" }];
    feature.preparations = [
      { kind: "initialize" },
      { kind: "account", role: views[feature.setup.view].role }
    ];
  }
  byId("B-01").flow = [
    { call: "F-01", prepare: { initialize: true, account: true } },
    { db: "quote", source: "F-01", amount: "38500" },
    { call: "F-04", source: "F-01", amount: "38500", prepare: { initialize: false, account: true } },
    { call: "F-08", cleanup: true, source: "F-04", amount: "38500", prepare: { initialize: false, account: true } }
  ];
  byId("B-02").flow = [
    { call: "F-05", prepare: { initialize: true, account: true } },
    { db: "quote", source: "F-05", amount: "35800" },
    { call: "F-07", source: "F-05", amount: "35800", prepare: { initialize: false, account: true } },
    { call: "F-04", source: "F-07", amount: "35800", prepare: { initialize: false, account: true } },
    { call: "F-08", cleanup: true, source: "F-04", amount: "35800", prepare: { initialize: false, account: true } }
  ];
  // 伴走モードでは、各行の期待値がそのまま判定対象になる。
  for (const step of Object.values(steps)) step.checks = [step.expected];
  // 単独実行で登録を確認する位置。業務に組み込むときは後続の画面で確認する。
  for (const [id, key, action] of [
    ["F-01", "submit", "申請"], ["F-02", "submit", "申請"], ["F-03", "submitMinimum", "申請"],
    ["F-04", "approve", "承認"], ["F-05", "sendBack", "差し戻し"],
    ["F-06", "fixComment", "差し戻し"], ["F-07", "resubmit", "再申請"]
  ]) byId(id).verification = { key, action };
}
