// 各実行に専用のメモリ上の申請と見積書を用意する。外部の DB には接続しない。
const databaseExpectation = "申請番号に紐づく3テーブルの行と各列の値が一致する。";
const procedureNames = {
  setup: "事前準備", initialize: "DB初期化", account: "アカウント切り替え", pre: "前提条件", call: "シナリオ", db: "見積金額の登録", verify: "DB照合",
  ui: "画面操作", post: "事後条件", cleanup: "事後処理"
};
const scenarioById = id => scenarios.find(s => s.id === id);
const yen = value => value ? Number(value).toLocaleString("ja-JP") + "円" : "未登録";
const screenLabel = view => [view.role, view.page, view.status, view.amount && yen(view.amount)].filter(Boolean).join("・");
const accountName = role => role === "承認者" ? "森 健太" : "青木 遥";
const requestNumber = view => view.status === "下書き" ? "" : "REQ-001";
const stepPart = (scenario, number) => scenario.program.find(op => op.number === number).part;

function executionSettings(scenario, saved = {}) {
  const initial = saved[scenario.id];
  const setup = { ...scenario.setup, ...initial?.setup };
  const initialize = {}, account = {}, cleanup = {}, updates = {}, childSetups = {};
  for (const part of scenario.parts) {
    if (part.kind === "call") {
      initialize[part.id] = initial?.initialize[part.id] ?? Boolean(part.prepare?.initialize);
      cleanup[part.id] = initial?.cleanup[part.id] ?? Boolean(part.cleanup);
      account[part.id] = initial?.account[part.id] ?? Boolean(part.prepare?.account);
      childSetups[part.id] = { ...scenarioById(part.owner).setup, ...saved[part.owner]?.setup };
    }
    if (part.kind === "db") {
      updates[part.id] = { enabled: true, amount: part.amount, ...initial?.updates[part.id] };
    }
  }
  return { setup, initialize, account, cleanup, updates, childSetups };
}

function expectedScreen(scenario, part, kind) {
  const number = kind === "pre" ? part.menuStep ?? 1 : part.last ?? scenario.steps.length;
  const step = stepOf(scenario, number - 1);
  return sample.views[kind === "pre" ? step.from : step.to];
}

function recordProcedure(run, part, kind, status, text, data = {}) {
  const event = { part: part.id, owner: part.owner, kind, status, text,
    afterStep: run.results.length, time: Date.now(), ...data };
  run.procedures.push(event);
  if (status === "ng") run.failure = event;
}

// DBの初期化ではログイン中の利用者を変えず、利用者の切り替えでは申請を変えない。
function menuFor(screen, role) {
  const image = role === "承認者" ? "reviewerMenu" :
    screen.status === "下書き" && screen.amount ? "draftMenu" : "applicantMenu";
  return { ...screen, role, image };
}

function prepareData(run, part, op) {
  const child = part.kind === "call";
  const enabled = !child || (op.kind === "account" ? run.settings.account : run.settings.initialize)[part.id];
  const seed = child ? run.settings.childSetups[part.id] : run.settings.setup;
  if (op.kind === "account") {
    const current = run.state.screen.role;
    if (!enabled) {
      recordProcedure(run, part, "account", "skip", `${current}の${accountName(current)}で続行します。`);
      return false;
    }
    if (op.number) return true;
    run.state.screen = menuFor(run.state.screen, op.role);
    recordProcedure(run, part, "account", "ok", `${op.role}の${accountName(op.role)}でメニューを開きました。`);
    return false;
  }
  if (!enabled) {
    recordProcedure(run, part, op.kind, "skip", "現在の申請と見積書を引き継ぎました。");
    return false;
  }
  const screen = sample.views[seed.view];
  const data = child ? menuFor(screen, run.state.screen.role) : { ...screen };
  run.state = { screen: data, number: requestNumber(screen), quote: seed.quote || "" };
  const action = op.kind === "setup" ? "業務開始時の状態" : "テストDBを初期化しました。";
  recordProcedure(run, part, op.kind, "ok", `${action}　${screen.status}　${yen(screen.amount)}　見積金額 ${yen(seed.quote)}`, { seed });
  return false;
}

function updateQuote(run, part) {
  const update = run.settings.updates[part.id];
  if (!update.enabled) {
    recordProcedure(run, part, "db", "skip", "設定により見積金額の登録を省略しました。");
    return;
  }
  const number = run.outputs[part.source]?.number;
  if (!number || number !== run.state.number) {
    recordProcedure(run, part, "db", "ng", part.source + " から受け取った申請番号がテストDBと一致しません。");
    return;
  }
  const before = run.state.quote;
  run.state.quote = update.amount;
  recordProcedure(run, part, "db", "ok", `${number} の見積金額を登録しました。${yen(before)} → ${yen(update.amount)}`,
    { number, before, after: update.amount, source: part.source });
}

function checkCondition(run, scenario, part, kind) {
  const expected = expectedScreen(scenario, part, kind);
  const { screen, number, quote } = run.state;
  const input = part.kind === "call"
    ? { number: run.outputs[part.source]?.number, amount: part.amount }
    : scenario.inputs;
  const issues = [];
  if (part.source && !input.number) issues.push(part.source + " の申請番号がありません。");
  const expectedNumber = input?.number ?? requestNumber(expected);
  if (expectedNumber !== number) issues.push(`申請番号の期待値は ${expectedNumber || "未発行"}、実際は ${number || "未発行"} です。`);
  const inquiry = scenarioById(part.owner).compareRequest;
  if (inquiry && input.amount !== screen.amount) issues.push(`決裁金額の期待値は${yen(input.amount)}、実際は${yen(screen.amount)}です。`);
  if (inquiry && part.source && run.outputs[part.source]?.amount !== screen.amount) issues.push("承認時と照会時の金額が一致しません。");
  if (!inquiry && input?.amount && input.amount !== quote) issues.push(`見積金額の期待値は${yen(input.amount)}、実際は${yen(quote)}です。`);
  if (expected.role !== screen.role) {
    issues.push(`${expected.role}の${accountName(expected.role)}が必要ですが、現在の利用者は${screen.role}の${accountName(screen.role)}です。`);
  } else if (!Object.entries(expected).every(([key, value]) => screen[key] === value)) {
    issues.push(`申請の期待値は「${screenLabel(expected)}」、実際は「${screenLabel(screen)}」です。`);
  }
  if (!issues.length && kind === "post") run.outputs[part.owner] = { number, amount: screen.amount };
  const text = issues.length ? issues.join(" ") :
    [number, screenLabel(screen), input?.amount && !inquiry && "見積金額 " + yen(quote)].filter(Boolean).join("　");
  recordProcedure(run, part, kind, issues.length ? "ng" : "ok", text,
    { input, expected, actual: { number, screen, quote }, output: kind === "post" ? run.outputs[part.owner] : undefined });
}

// 画面操作の間にある処理を順に消化する。前提・事後条件の不一致では後続の操作に進まない。
function prepareNextStep(run, scenario) {
  if (run.failure) return false;
  while (run.cursor < scenario.program.length) {
    const op = scenario.program[run.cursor++];
    const part = scenario.parts[op.part];
    if (part.kind === "call" && op.kind === "initialize") run.activeCall = part;
    switch (op.kind) {
      case "ui": return true;
      case "setup":
      case "initialize":
      case "account":
        if (prepareData(run, part, op)) return true;
        break;
      case "db": updateQuote(run, part); break;
      case "verify": {
        const comparison = compareRegistration(scenario, run.results.at(-1).observed, run.settings.example);
        run.database = comparison;
        recordProcedure(run, part, "verify", comparison.differences.length ? "ng" : "ok",
          comparison.number + "　" + comparison.tables.length + "テーブルを照合し、差分は" + comparison.differences.length + "件でした。");
        if (run.mode === "guided") {
          comparison.checks = [{ text: databaseExpectation, verdict: null }];
          return true;
        }
        break;
      }
      case "pre":
      case "post": checkCondition(run, scenario, part, op.kind); break;
      case "cleanup":
        if (part.kind === "call" && !run.activeCall) recordProcedure(run, part, "cleanup", "skip", "業務終了までデータを保持します。");
        if (run.activeCall && part === run.activeCall && part.last < scenario.steps.length) finishFeature(run, part);
        break;
    }
    if (run.failure) return false;
  }
  return false;
}

function finishFeature(run, part) {
  delete run.activeCall;
  if (!run.settings.cleanup[part.id]) {
    recordProcedure(run, part, "cleanup", "skip", "申請と見積書の削除を省略しました。");
    return;
  }
  run.state = { screen: menuFor(sample.views.blankMenu, run.state.screen.role), number: "", quote: "" };
  recordProcedure(run, part, "cleanup", "ok", "申請と見積書を削除しました。");
}

// 最後の機能は業務の事後条件を確認してから片付ける。停止・中断時は、まだ実行していない呼び出しのうち
// 事後処理が有効なもの（既定では最後の呼び出し）を1回だけ実行してテストDBを片付ける。
function cleanupRun(run, scenario) {
  const done = new Set(run.procedures.filter(e => e.kind === "cleanup").map(e => e.part));
  const target = scenario.parts.find(p => p.kind === "call" && !done.has(p.id) && run.settings.cleanup[p.id]);
  if (target) finishFeature(run, target);
  else if (run.activeCall) finishFeature(run, run.activeCall);
  delete run.state;
  delete run.cursor;
  recordProcedure(run, scenario.parts.at(-1), "cleanup", "ok", scenario.flow[0].prepare ? "モックの実行を終了しました。" : "この実行の申請と見積書をテストDBから削除しました。");
}
