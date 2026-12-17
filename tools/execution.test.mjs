import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// ブラウザーが読むスクリプトを同じ順序で読み、画面操作の完了だけを動画の代わりに通知する。
const context = vm.createContext({});
for (const file of ["specification", "composition", "media/observations", "model", "execution"]) {
  const url = new URL("../mock/" + file + ".js", import.meta.url);
  vm.runInContext(readFileSync(url, "utf8"), context, { filename: file + ".js" });
}
const { scenarios, scenarioById, executionSettings, initialLayout, newRun, prepareNextStep, completeStep, cleanupRun, summary } =
  vm.runInContext("({ scenarios, scenarioById, executionSettings, initialLayout, newRun, prepareNextStep, completeStep, cleanupRun, summary })", context);

function execute(id, configure, mode = "auto") {
  const scenario = scenarioById(id);
  const settings = executionSettings(scenario);
  configure?.(settings, scenario.parts);
  const run = newRun(scenario, mode, initialLayout(), scenario.stepGroups, settings);
  while (prepareNextStep(run, scenario)) {
    completeStep(run, scenario, run.results.length);
    for (const check of run.results.at(-1).checks) check.verdict = "ok";
  }
  cleanupRun(run, scenario);
  return run;
}

function assertCleanup(run) {
  const cleanups = run.procedures.filter(e => e.kind === "cleanup" && e.status === "ok");
  assert.equal(cleanups.length, 1);
  assert.equal(cleanups[0].owner, run.scenario);
  assert.equal(cleanups[0], run.procedures.at(-1));
  assert.ok(!("state" in run));
}

test("全シナリオで最上位のみ初期化・後片付けを実行し、各呼び出しの前後で条件を検証する", () => {
  for (const scenario of scenarios) {
    const run = execute(scenario.id);
    assert.equal(summary(run).status, "ok", run.failure?.text);
    assert.equal(run.results.length, scenario.steps.length);
    assert.equal(run.procedures[0].owner, scenario.id);
    assert.equal(run.procedures[0].kind, "setup");
    assert.equal(run.procedures[0].status, "ok");
    assertCleanup(run);
    for (const part of scenario.parts.filter(p => p.kind === "call")) {
      const events = run.procedures.filter(e => e.part === part.id);
      assert.deepEqual(Array.from(events, e => e.kind + " " + e.status), ["setup skip", "pre ok", "post ok", "cleanup skip"]);
      assert.equal(events[1].afterStep, part.first - 1);
      assert.equal(events[2].afterStep, part.last);
    }
  }
});

test("F-01 の手順とグループを参照し、DB更新と承認者への切り替えを経て F-04 に渡す", () => {
  const run = execute("B-01");
  assert.deepEqual(scenarioById("B-01").steps.slice(0, 4), scenarioById("F-01").steps);
  assert.deepEqual(run.stepGroups, scenarioById("F-01").stepGroups);
  const update = run.procedures.find(e => e.kind === "db");
  assert.equal(update.afterStep, 4);
  assert.equal(update.number, run.outputs["F-01"].number);
  assert.equal(update.after, "38500");
  assert.equal(run.results[4].owner, "B-01");
  assert.equal(run.results[5].owner, "F-04");
  assert.equal(run.outputs["F-04"].amount, "38500");
});

test("再申請後の番号と35,800円を同じ承認シナリオで使い、目視判定を伴走時だけ記録する", () => {
  const auto = execute("B-02");
  const approval = auto.procedures.find(e => e.owner === "F-04" && e.kind === "pre");
  assert.equal(auto.outputs["F-05"].number, "REQ-001");
  assert.equal(approval.input.number, auto.outputs["F-07"].number);
  assert.equal(approval.input.amount, "35800");
  assert.equal(auto.outputs["F-04"].amount, "35800");
  assert.equal(execute("F-04").outputs["F-04"].amount, "38500");
  assert.equal(summary(auto).confirmed, 0);
  assert.equal(summary(execute("B-02", null, "guided")).confirmed, 4);
});

test("呼び出し単位で初期化でき、再申請後に単独用データへ戻すと承認前で停止する", () => {
  function initializeApproval(settings, parts) {
    settings.initialize[parts.find(p => p.owner === "F-04").id] = true;
  }
  const normal = execute("B-01", initializeApproval);
  assert.equal(summary(normal).status, "ok");
  assert.equal(normal.procedures.filter(e => e.kind === "setup" && e.status === "ok").length, 2);
  const reset = execute("B-02", initializeApproval);
  assert.equal(summary(reset).status, "ng");
  assert.equal(reset.failure.owner, "F-04");
  assert.equal(reset.failure.kind, "pre");
  assert.equal(reset.failure.actual.quote, "38500");
  assert.equal(reset.results.length, 6);
  assertCleanup(reset);
});

test("見積書が未登録または金額不一致の場合は承認しない", () => {
  for (const edit of [{ enabled: false }, { amount: "1" }]) {
    const run = execute("B-01", settings => Object.assign(Object.values(settings.updates)[0], edit));
    assert.equal(run.failure.owner, "F-04");
    assert.match(run.failure.text, /見積金額/);
    assert.equal(run.results.length, 5);
    assertCleanup(run);
  }
});

test("単独実行の事前処理を変えて前提条件が崩れたら画面操作を開始しない", () => {
  const run = execute("F-04", settings => { settings.setup.view = "blank"; });
  assert.equal(run.failure.kind, "pre");
  assert.equal(run.results.length, 0);
  assertCleanup(run);
});

test("発行された申請番号が違う場合や中断時も、DB 更新に進まず一度だけ後片付けする", () => {
  const scenario = scenarioById("B-01");
  for (const stopped of [false, true]) {
    const run = newRun(scenario, "auto", initialLayout(), scenario.stepGroups, executionSettings(scenario));
    for (let i = 0; i < 4; i++) {
      assert.ok(prepareNextStep(run, scenario));
      completeStep(run, scenario, i);
    }
    if (!stopped) {
      run.state.number = "REQ-002";
      assert.equal(prepareNextStep(run, scenario), false);
      assert.equal(run.failure.kind, "post");
      assert.equal(run.failure.owner, "F-01");
      assert.match(run.failure.text, /REQ-001.*REQ-002/);
    }
    run.stopped = stopped;
    cleanupRun(run, scenario);
    assert.equal(summary(run).status, stopped ? "stopped" : "ng");
    assert.ok(!run.procedures.some(e => e.kind === "db"));
    assertCleanup(run);
  }
});
