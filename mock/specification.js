// テスト仕様書と WPF のデモ再生に共通のサンプル。人名・申請内容はすべて架空です。
{
  const item = "27インチ 液晶モニター";
  const amount = "38500";
  const corrected = "35800";
  const purpose = "会議室で資料を共有するため";
  const comment = "見積書の金額は35,800円です。金額を修正してください。";
  const blank = { role: "申請者", status: "下書き", item: "", amount: "", purpose: "", comment: "", error: "" };
  const named = { ...blank, item };
  const priced = { ...named, amount };
  const filled = { ...priced, purpose };
  const applicationGroups = [
    { name: "申請内容を入力する", first: 1, last: 3 },
    { name: "申請を提出する", first: 4, last: 4 }
  ];
  const submitted = { ...filled, status: "承認待ち" };
  const reviewing = { ...submitted, role: "承認者" };
  const approved = { ...reviewing, status: "承認済み" };
  const returned = { ...reviewing, status: "差し戻し", comment };
  const revising = { ...returned, role: "申請者" };
  const revised = { ...revising, amount: corrected };
  const resubmitted = { ...submitted, amount: corrected };
  const reviewed = { ...resubmitted, role: "承認者" };
  const accepted = { ...reviewed, status: "承認済み" };
  const missing = { ...filled, item: "" };
  const zero = { ...filled, amount: "0" };
  const approval = (from, to, price) => ({
    title: "申請を承認する", from, to,
    action: "森 健太が「承認する」を押す。",
    expected: Number(price).toLocaleString("ja-JP") + "円で承認済みになり、決裁ボタンが消える。",
    checks: ["「承認済み」の文字が背景と重ならず、はっきり読める。", "決裁ボタンが消えた後も品名と金額を読み取れる。"],
    script: [["Approve"]]
  });

  globalThis.specification = {
    title: "備品購入申請",
    description: "申請者の青木 遥と承認者の森 健太が、会議室のモニターを購入するために申請と決裁を行います。",
    secondsPerStep: 3,
    // 各シナリオの path は、対応する分類の値です。空欄の階層は飛ばします。
    levels: ["業務", "機能"],
    groups: [
      { path: ["備品購入"], description: "申請者が品名・金額・購入理由を提出し、承認者が見積書と照合して決裁します。差し戻された場合は、同じ申請を修正して再提出します。" },
      { path: ["備品購入", "購入申請"], description: "申請者は品名、1円以上の整数の金額、購入理由を入力します。不備があれば提出を止め、入力済みの内容を残します。" },
      { path: ["備品購入", "承認・差し戻し"], description: "承認者は承認待ちの申請を確認し、承認するか、理由を添えて申請者に差し戻します。" },
      { path: ["備品購入", "再申請"], description: "申請者は差し戻し理由を読み、内容を修正してもう一度承認を依頼します。申請番号は変わりません。" }
    ],
    scenarios: [
      {
        id: "B-01", path: ["備品購入"], title: "申請から承認まで",
        goal: "申請者が備品の購入を申請し、承認者が決裁した結果を申請者が確認できること。",
        given: "青木 遥が新規申請を開いている。見積書の金額は38,500円。",
        outcome: "申請番号 REQ-001 は承認済みになり、申請者は内容を変更できない。",
        setup: { view: "blank" },
        flow: [
          { call: "F-01" },
          { db: "quote", source: "F-01", amount },
          "inspect",
          { call: "F-04", source: "F-01", amount },
          "confirm"
        ]
      },
      {
        id: "B-02", path: ["備品購入"], title: "差し戻し後の再申請",
        goal: "金額の相違を指摘された申請者が、理由を読んで修正し、同じ申請番号で承認を受けられること。",
        given: "青木 遥は38,500円で申請済み。森 健太が持つ見積書の金額は35,800円。",
        outcome: "申請番号 REQ-001 は35,800円で承認済みになる。",
        setup: { view: "submitted" },
        flow: [
          "inspect",
          { call: "F-05" },
          { db: "quote", source: "F-05", amount: corrected },
          { call: "F-07", source: "F-05", amount: corrected },
          { call: "F-04", source: "F-07", amount: corrected },
          "finish"
        ]
      },
      {
        id: "F-01", short: "新規申請", path: ["備品購入", "購入申請"], title: "新規申請を提出する",
        goal: "必須項目が揃った申請に番号が付き、承認待ちになること。",
        given: "青木 遥が新規申請を開いている。", outcome: "申請番号 REQ-001 が発行される。",
        localGroups: applicationGroups,
        setup: { view: "blank" },
        flow: ["enterItem", "enterAmount", "enterPurpose", "submit"]
      },
      {
        id: "F-02", path: ["備品購入", "購入申請"], title: "品名の未入力を検出する",
        goal: "品名が空欄の申請を止め、他の入力を残したまま修正できること。",
        given: "金額と購入理由だけを入力している。", outcome: "品名を補って提出すると承認待ちになる。",
        setup: { view: "missing" },
        flow: ["missingItem", "fixItem", "submit"]
      },
      {
        id: "F-03", path: ["備品購入", "購入申請"], title: "金額の下限を確認する",
        goal: "0円の申請を受け付けず、金額を1円に直すと提出できること。",
        given: "品名と購入理由を入力し、金額を0円にしている。", outcome: "1円の申請が承認待ちになる。",
        setup: { view: "zero" },
        flow: ["invalidAmount", "minimum", "submitMinimum"]
      },
      {
        id: "F-04", short: "承認", path: ["備品購入", "承認・差し戻し"], title: "申請を承認する",
        goal: "承認者が申請内容を確認して決裁し、二重に承認できなくなること。",
        given: "森 健太が承認待ちの申請を開き、申請番号と金額が見積書に一致している。", outcome: "承認済みになり、決裁用のボタンが消える。",
        setup: { view: "reviewing", quote: amount },
        inputs: { number: "REQ-001", amount },
        flow: [{ byAmount: { [amount]: "approve", [corrected]: "accept" } }]
      },
      {
        id: "F-05", short: "差し戻し", path: ["備品購入", "承認・差し戻し"], title: "理由を添えて差し戻す",
        goal: "申請者が差し戻された理由を読んで、直すべき項目を特定できること。",
        given: "森 健太が承認待ちの申請を開いている。", outcome: "青木 遥が差し戻し理由を読み、内容を編集できる。",
        setup: { view: "reviewing" },
        flow: ["sendBack", "readComment"]
      },
      {
        id: "F-06", path: ["備品購入", "承認・差し戻し"], title: "差し戻し理由を必須にする",
        goal: "理由を書かずに差し戻そうとしても、申請が承認待ちのまま残ること。",
        given: "森 健太が承認待ちの申請を開き、理由欄を空にしている。", outcome: "理由を入力した後に差し戻しが成立する。",
        setup: { view: "reviewing" },
        flow: ["missingComment", "fixComment"]
      },
      {
        id: "F-07", short: "再申請", path: ["備品購入", "再申請"], title: "金額を修正して再申請する",
        goal: "差し戻し理由に従って金額だけを修正し、同じ番号で再提出できること。",
        given: "青木 遥が差し戻された申請を開いている。", outcome: "品名と購入理由が保持され、修正後の金額で承認待ちになる。",
        setup: { view: "revising", quote: corrected },
        inputs: { number: "REQ-001", amount: corrected },
        flow: ["correct", "resubmit", "reinspect"]
      }
    ],
    views: {
      blank, named, priced, filled, submitted, reviewing, approved,
      confirmed: { ...approved, role: "申請者" },
      returned, revising, revised, resubmitted, reviewed, accepted,
      finished: { ...accepted, role: "申請者" },
      missing, missingError: { ...missing, error: "品名を入力してください。" },
      zero, amountError: { ...zero, error: "金額は1円以上の整数で入力してください。" },
      one: { ...filled, amount: "1" },
      minimumSubmitted: { ...submitted, amount: "1" },
      commentError: { ...reviewing, error: "差し戻し理由を入力してください。" }
    },
    steps: {
      enterItem: {
        title: "品名を入力する", from: "blank", to: "named", field: "item",
        action: item,
        expected: "品名に「" + item + "」と表示される。",
        script: [["Item", item]]
      },
      enterAmount: {
        title: "金額を入力する", from: "named", to: "priced", field: "amount",
        action: amount,
        expected: "金額に「" + amount + "」と表示され、品名が残る。",
        script: [["Amount", amount]]
      },
      enterPurpose: {
        title: "購入理由を入力する", from: "priced", to: "filled", field: "purpose",
        action: purpose,
        expected: "購入理由が表示され、下書きのまま「申請する」を押せる。",
        script: [["Purpose", purpose]]
      },
      submit: {
        title: "「申請する」を押す", from: "filled", to: "submitted",
        action: "申請者　青木 遥",
        expected: "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
        checks: ["申請番号と「承認待ち」の表示をひと目で区別できる。"],
        script: [["Submit"]]
      },
      inspect: {
        title: "承認者が内容を確認する", short: "承認者に切替", from: "submitted", to: "reviewing",
        action: "右上で森 健太に切り替え、品名と金額を見積書と照合する。",
        expected: "品名と金額38,500円が保持され、「承認する」と「差し戻す」が表示される。",
        script: [["SwitchRole"]]
      },
      approve: approval("reviewing", "approved", amount),
      confirm: {
        title: "申請者が結果を確認する", short: "結果確認", from: "approved", to: "confirmed",
        action: "申請者の青木 遥に切り替え、申請番号 REQ-001 を確認する。",
        expected: "38,500円で承認済みになり、申請内容が読み取り専用で表示される。",
        script: [["SwitchRole"]]
      },
      sendBack: {
        title: "金額の相違を伝えて差し戻す", from: "reviewing", to: "returned",
        action: "差し戻し理由に「" + comment + "」と入力し、「差し戻す」を押す。",
        expected: "申請が「差し戻し」になり、理由と元の金額が残る。",
        script: [["Comment", comment], ["SendBack"]]
      },
      readComment: {
        title: "差し戻し理由を読む", from: "returned", to: "revising",
        action: "申請者の青木 遥に切り替え、森 健太が記入した理由を確認する。",
        expected: "金額を修正でき、差し戻し理由は書き換えられない。",
        checks: ["差し戻し理由が途中で切れず、修正すべき金額を読み取れる。"],
        script: [["SwitchRole"]]
      },
      correct: {
        title: "金額を修正する", from: "revising", to: "revised",
        action: "見積書に合わせて、金額を「38500」から「35800」に書き換える。",
        expected: "品名と購入理由は維持され、金額だけが35,800円に変わる。",
        script: [["Amount", corrected]]
      },
      resubmit: {
        title: "同じ番号で再申請する", from: "revised", to: "resubmitted",
        action: "申請者が「再申請する」を押す。",
        expected: "申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。",
        script: [["Submit"]]
      },
      reinspect: {
        title: "修正後の金額を確認する", from: "resubmitted", to: "reviewed",
        action: "承認者に切り替え、見積書と申請金額を照合する。",
        expected: "修正後の35,800円が表示され、再び決裁できる。",
        checks: ["修正前の金額が残っておらず、35,800円と読み取れる。"],
        script: [["SwitchRole"]]
      },
      accept: approval("reviewed", "accepted", corrected),
      finish: {
        title: "再申請の結果を確認する", short: "結果確認", from: "accepted", to: "finished",
        action: "青木 遥に切り替え、申請番号と承認結果を確認する。",
        expected: "申請番号 REQ-001 が35,800円で承認済みと表示される。",
        script: [["SwitchRole"]]
      },
      missingItem: {
        title: "品名を空欄にして提出する", from: "missing", to: "missingError",
        action: "金額と購入理由が入力された状態で「申請する」を押す。",
        expected: "「品名を入力してください。」と表示され、下書きのまま残る。",
        checks: ["入力を求める文言がボタンや他の文字と重ならずに読める。"],
        script: [["Submit"]]
      },
      fixItem: {
        title: "不足した品名を入力する", from: "missingError", to: "filled",
        action: "品名に「27インチ 液晶モニター」と入力する。",
        expected: "エラーが消え、金額と購入理由は保持される。",
        script: [["Item", item]]
      },
      invalidAmount: {
        title: "0円で提出する", from: "zero", to: "amountError",
        action: "金額に「0」を入力した状態で「申請する」を押す。",
        expected: "「金額は1円以上の整数で入力してください。」と表示され、申請番号は発行されない。",
        checks: ["最小金額が1円だとエラー文から読み取れる。"],
        script: [["Submit"]]
      },
      minimum: {
        title: "金額を1円に直す", from: "amountError", to: "one",
        action: "金額を「1」に置き換える。",
        expected: "エラーが消え、他の項目は変更されない。",
        script: [["Amount", "1"]]
      },
      submitMinimum: {
        title: "下限額で提出する", from: "one", to: "minimumSubmitted",
        action: "「申請する」を押す。",
        expected: "金額1円で申請番号が発行され、承認待ちになる。",
        script: [["Submit"]]
      },
      missingComment: {
        title: "理由を空欄にして差し戻す", from: "reviewing", to: "commentError",
        action: "差し戻し理由を入力せずに「差し戻す」を押す。",
        expected: "「差し戻し理由を入力してください。」と表示され、承認待ちのまま残る。",
        checks: ["理由欄とエラー文を同じ画面で確認できる。"],
        script: [["SendBack"]]
      },
      fixComment: {
        title: "理由を入力して再試行する", from: "commentError", to: "returned",
        action: "差し戻し理由に「" + comment + "」と入力し、「差し戻す」を押す。",
        expected: "エラーが消えて「差し戻し」になり、入力した理由が残る。",
        script: [["Comment", comment], ["SendBack"]]
      }
    }
  };
}
