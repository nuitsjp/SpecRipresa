// 各実行に専用のメモリ上の申請と見積書を用意する。外部の DB には接続しない。
const databaseExpectation = "申請番号に紐づく3テーブルの行と各列の値が一致する。";
const procedureNames = {
  setup: "事前処理", pre: "前提条件", call: "シナリオ", db: "見積金額の登録", verify: "DB照合",
  ui: "画面操作", post: "事後条件", cleanup: "事後処理"
};
const scenarioById = id => scenarios.find(s => s.id === id);
const yen = value => value ? Number(value).toLocaleString("ja-JP") + "円" : "未登録";
const screenLabel = view => [view.role, view.page, view.status, view.amount && yen(view.amount)].filter(Boolean).join("・");
const requestNumber = view => view.status === "下書き" ? "" : "REQ-001";
const stepPart = (scenario, number) => scenario.program.find(op => op.number === number).part;

function executionSettings(scenario, saved = {}) {
  const initial = saved[scenario.id];
  const setup = { ...scenario.setup, ...initial?.setup };
  const initialize = {}, updates = {}, childSetups = {};
  for (const part of scenario.parts) {
    if (part.kind === "call") {
      initialize[part.id] = initial?.initialize[part.id] ?? part.setup;
      childSetups[part.id] = { ...scenarioById(part.owner).setup, ...saved[part.owner]?.setup };
    }
    if (part.kind === "db") {
      updates[part.id] = { enabled: true, amount: part.amount, ...initial?.updates[part.id] };
    }
  }
  return { setup, initialize, updates, childSetups };
}

function expectedScreen(scenario, part, kind) {
  const number = kind === "pre" ? part.first ?? 1 : part.last ?? scenario.steps.length;
  const step = stepOf(scenario, number - 1);
  return sample.views[kind === "pre" ? step.from : step.to];
}

function recordProcedure(run, part, kind, status, text, data = {}) {
  const event = { part: part.id, owner: part.owner, kind, status, text,
    afterStep: run.results.length, time: Date.now(), ...data };
  run.procedures.push(event);
  if (status === "ng") run.failure = event;
}

function setupData(run, part) {
  const child = part.kind === "call";
  if (child && !run.settings.initialize[part.id]) {
    recordProcedure(run, part, "setup", "skip", "呼び出し元の申請と見積書を引き継ぎました。");
    return;
  }
  const seed = child ? run.settings.childSetups[part.id] : run.settings.setup;
  const screen = sample.views[seed.view];
  run.state = { screen: { ...screen }, number: requestNumber(screen), quote: seed.quote || "" };
  recordProcedure(run, part, "setup", "ok", `テストDBを初期化しました。${screenLabel(screen)}　見積金額 ${yen(seed.quote)}`, { seed });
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
  if (!Object.entries(expected).every(([key, value]) => screen[key] === value)) {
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
    switch (op.kind) {
      case "ui": return true;
      case "setup": setupData(run, part); break;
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
        if (part.kind === "call") recordProcedure(run, part, "cleanup", "skip", "呼び出し元の終了までデータを保持します。");
        break;
    }
    if (run.failure) return false;
  }
  return false;
}

// 成功・条件不一致・中断のいずれでも、最上位のシナリオが一度だけ後片付けを行う。
function cleanupRun(run, scenario) {
  delete run.state;
  delete run.cursor;
  recordProcedure(run, scenario.parts.at(-1), "cleanup", "ok", "この実行の申請と見積書をテストDBから削除しました。");
}
