import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// ブラウザーが読むスクリプトを index.html と同じ順序で読み、画面操作の完了だけを動画の代わりに通知する。
const context = vm.createContext({});
for (const file of ["specification", "media/observations", "navigation", "composition", "model", "database", "execution"]) {
  const url = new URL("../mock/" + file + ".js", import.meta.url);
  vm.runInContext(readFileSync(url, "utf8"), context, { filename: file + ".js" });
}
const { scenarios, scenarioById, executionSettings, initialLayout, newRun, prepareNextStep, completeStep, cleanupRun, summary, retainErrorMedia } =
  vm.runInContext("({ scenarios, scenarioById, executionSettings, initialLayout, newRun, prepareNextStep, completeStep, cleanupRun, summary, retainErrorMedia })", context);

// 伴走モードでは手順の位置（DB 照合は null）ごとの判定を verdict で返す。判定を選ぶと直ちに次へ進む。
function execute(id, configure, mode = "auto", verdict = () => "ok") {
  const scenario = scenarioById(id);
  const settings = executionSettings(scenario);
  configure?.(settings, scenario.parts);
  const run = newRun(scenario, mode, initialLayout(), scenario.stepGroups, settings);
  while (prepareNextStep(run, scenario)) {
    if (run.database?.checks?.[0].verdict === null) {
      run.database.checks[0].verdict = verdict(null);
      continue;
    }
    completeStep(run, scenario, run.results.length);
    const result = run.results.at(-1);
    for (const check of result.checks) check.verdict = verdict(run.results.length - 1);
  }
  cleanupRun(run, scenario);
  return run;
}

// 業務が途中で止まっても、申請と見積書の削除を1回だけ行う。
function assertRemovedOnce(run) {
  const scenario = scenarioById(run.scenario);
  const removals = run.procedures.filter(e => e.kind === "cleanup" && e.status === "ok" && scenario.parts[e.part].kind === "call");
  assert.equal(removals.length, 1);
}

const callOf = (scenario, owner) => scenario.parts.find(p => p.kind === "call" && p.owner === owner);
const events = (run, part) => Array.from(run.procedures.filter(e => e.part === part.id), e => e.kind + " " + e.status);

function assertFinished(run) {
  assert.equal(run.procedures.at(-1).kind, "cleanup");
  assert.equal(run.procedures.at(-1).owner, run.scenario);
  assert.ok(!("state" in run));
}

test("全10シナリオが両モードで合格し、伴走モードでは番号付きの手順と DB 照合だけを判定する", () => {
  assert.equal(scenarios.length, 10);
  for (const scenario of scenarios) {
    const numbered = scenario.numbers.filter(Boolean).length;
    for (const mode of ["auto", "guided"]) {
      const run = execute(scenario.id, null, mode);
      assert.equal(summary(run).status, "ok", scenario.id + " " + run.failure?.text);
      assert.equal(run.results.length, scenario.steps.length);
      assert.equal(summary(run).confirmed, mode === "guided" ? numbered + (scenario.verification ? 1 : 0) : 0);
      assertFinished(run);
    }
  }
});

test("機能の単独実行では事前準備・DB 照合・事後処理をすべて実行する", () => {
  for (const scenario of scenarios.filter(s => s.preparations)) {
    const run = execute(scenario.id);
    const kinds = Array.from(run.procedures, e => e.kind + " " + e.status);
    assert.deepEqual(kinds, ["initialize ok", "account ok", "pre ok",
      ...(scenario.verification ? ["verify ok"] : []), "post ok", "cleanup ok"], scenario.id);
    const verify = scenario.parts.find(p => p.kind === "verify");
    if (verify) assert.equal(scenario.steps[verify.after - 1], scenario.verification.key);
  }
});

test("業務では呼び出しごとに準備を選び、最初の機能だけ初期化し最後の機能だけデータを削除する", () => {
  for (const id of ["B-01", "B-02"]) {
    const scenario = scenarioById(id);
    const run = execute(id);
    const calls = scenario.parts.filter(p => p.kind === "call");
    calls.forEach((part, i) => {
      assert.deepEqual(events(run, part), [
        "initialize " + (i === 0 ? "ok" : "skip"), "account ok", "pre ok", "post ok",
        "cleanup " + (i === calls.length - 1 ? "ok" : "skip")
      ], id + " " + part.owner);
    });
    // 業務の中では DB 照合を省略し、後続の画面で登録結果を確かめる。
    assert.ok(!run.procedures.some(e => e.kind === "verify"));
    assert.ok(!run.database);
  }
});

test("B-01 は F-01 の手順とグループを使い、見積金額の登録と担当者の切り替えを経て F-04、F-08 に引き継ぐ", () => {
  const scenario = scenarioById("B-01");
  const run = execute("B-01");
  const f01 = callOf(scenario, "F-01");
  assert.deepEqual(scenario.steps.slice(0, f01.last), scenarioById("F-01").steps);
  assert.deepEqual(run.stepGroups, scenarioById("F-01").stepGroups);
  const update = run.procedures.find(e => e.kind === "db");
  assert.equal(update.afterStep, f01.last);
  assert.equal(update.number, run.outputs["F-01"].number);
  assert.equal(update.after, "38500");
  // 担当者の切り替えは動画に含めるが、番号を付けず判定もしない。
  const switches = run.results.filter(r => r.preparation);
  assert.deepEqual(Array.from(switches, r => r.owner), ["F-04", "F-08"]);
  assert.ok(switches.every(r => r.number === null && r.checks.length === 0));
  assert.equal(run.outputs["F-04"].amount, "38500");
  assert.equal(run.outputs["F-08"].number, run.outputs["F-01"].number);
});

test("B-02 は差し戻し後に修正した番号と35,800円を F-07、F-04、F-08 で使う", () => {
  const run = execute("B-02");
  const approval = run.procedures.find(e => e.owner === "F-04" && e.kind === "pre");
  assert.equal(run.outputs["F-05"].number, "REQ-001");
  assert.equal(approval.input.number, run.outputs["F-07"].number);
  assert.equal(approval.input.amount, "35800");
  assert.equal(run.outputs["F-04"].amount, "35800");
  assert.equal(run.outputs["F-08"].amount, "35800");
  assert.equal(execute("F-04").outputs["F-04"].amount, "38500");
});

test("呼び出し先で DB を初期化すると、再申請後の金額が単独用データに戻り承認前で停止する", () => {
  function initializeApproval(settings, parts) {
    settings.initialize[parts.find(p => p.owner === "F-04").id] = true;
  }
  assert.equal(summary(execute("B-01", initializeApproval)).status, "ok");
  const scenario = scenarioById("B-02");
  const reset = execute("B-02", initializeApproval);
  assert.equal(summary(reset).status, "ng");
  assert.equal(reset.failure.owner, "F-04");
  assert.equal(reset.failure.kind, "pre");
  assert.equal(reset.failure.actual.quote, "38500");
  assert.equal(reset.results.length, callOf(scenario, "F-04").menuStep - 1);
  assertRemovedOnce(reset);
  assertFinished(reset);
});

test("見積書が未登録または金額不一致の場合は承認しない", () => {
  const scenario = scenarioById("B-01");
  for (const edit of [{ enabled: false }, { amount: "1" }]) {
    const run = execute("B-01", settings => Object.assign(Object.values(settings.updates)[0], edit));
    assert.equal(run.failure.owner, "F-04");
    assert.match(run.failure.text, /見積金額/);
    assert.equal(run.results.length, callOf(scenario, "F-04").menuStep - 1);
    assertRemovedOnce(run);
    assertFinished(run);
  }
});

test("アカウント切り替えを省略すると前提条件で停止する", () => {
  const run = execute("B-01", (settings, parts) => { settings.account[parts.find(p => p.owner === "F-04").id] = false; });
  assert.equal(run.failure.owner, "F-04");
  assert.equal(run.failure.kind, "pre");
  assert.match(run.failure.text, /森 健太が必要/);
  assertRemovedOnce(run);
});

test("単独実行の事前処理を変えて前提条件が崩れたら画面操作を開始しない", () => {
  const run = execute("F-04", settings => { settings.setup.view = "blankMenu"; });
  assert.equal(run.failure.kind, "pre");
  assert.equal(run.results.length, 0);
  assertFinished(run);
});

test("DB に差分があれば目視判定にかかわらず不合格とし、後続の手順に進まず後処理する", () => {
  const scenario = scenarioById("F-01");
  const verify = scenario.parts.find(p => p.kind === "verify");
  for (const mode of ["auto", "guided"]) {
    const run = execute("F-01", settings => { settings.example = "diff"; }, mode);
    assert.equal(run.failure.kind, "verify");
    assert.ok(run.database.differences.length > 0);
    assert.deepEqual([...new Set(Array.from(run.database.differences, d => d.kind))].sort(), ["extra", "missing", "value"]);
    assert.equal(run.database.checks?.[0].verdict, mode === "guided" ? "ok" : undefined);
    assert.equal(summary(run).status, "ng");
    assert.equal(run.results.length, verify.after);
    assert.equal(run.procedures.at(-1).kind, "cleanup");
  }
});

test("全件合格なら画像と動画を残さず、失敗した機能の実行済み区間だけを残す", () => {
  const passed = execute("B-01", null, "guided");
  retainErrorMedia(passed);
  assert.equal(passed.mediaOwners.length, 0);
  assert.ok(passed.results.every(r => !r.movie && !r.before && !r.after));

  const scenario = scenarioById("B-01");
  const f04 = callOf(scenario, "F-04");
  const approve = scenario.steps.indexOf("approve");
  assert.ok(approve >= f04.first - 1 && approve < f04.last);
  const failed = execute("B-01", null, "guided", i => i === approve ? "ng" : "ok");
  retainErrorMedia(failed);
  assert.equal(summary(failed).status, "ng");
  assert.deepEqual(Array.from(failed.mediaOwners), ["F-04"]);
  failed.results.forEach((r, i) => {
    const inF04 = i + 1 >= f04.first && i + 1 <= f04.last;
    assert.equal(Boolean(r.movie), inF04, "手順 " + (i + 1));
    if (inF04) assert.equal(r.movie, "media/B-01-F-04.webm");
  });
});

test("発行された申請番号が違う場合や中断時も、DB 更新に進まず、残りの有効な事後処理を1回だけ実行する", () => {
  const scenario = scenarioById("B-01");
  const f01 = callOf(scenario, "F-01");
  for (const stopped of [false, true]) {
    const run = newRun(scenario, "auto", initialLayout(), scenario.stepGroups, executionSettings(scenario));
    for (let i = 0; i < f01.last; i++) {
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
    const cleanups = run.procedures.filter(e => e.kind === "cleanup");
    assert.deepEqual(Array.from(cleanups, e => e.owner + " " + e.status), ["F-08 ok", "B-01 ok"]);
    assertFinished(run);
  }
});
