// モックの api.js を、ブラウザーと同じく data.js の後に読み込んで確かめる。待ち時間は省く。
//   node --test tools/mock.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import vm from "node:vm";

const root = new URL("../mock/", import.meta.url);
let api;
beforeEach(() => {
  const items = new Map();
  const context = vm.createContext({
    structuredClone, console,
    setTimeout: callback => setImmediate(callback),
    localStorage: {
      getItem: name => items.get(name) ?? null,
      setItem: (name, value) => items.set(name, String(value)),
      removeItem: name => items.delete(name)
    }
  });
  for (const file of ["data.js", "api.js"]) vm.runInContext(readFileSync(new URL(file, root), "utf8"), context, { filename: file });
  // 別の realm の配列は deepStrictEqual で一致しないため、画面と同じく JSON として受け取る。
  const handle = vm.runInContext("api", context);
  api = async (path, body) => JSON.parse(JSON.stringify(await handle(path, body)));
});

const settle = () => new Promise(resolve => setImmediate(resolve));
// 判定待ちか終了まで進める。
async function next() {
  for (;;) {
    await settle();
    const r = await api("runs/current");
    if (r.waiting || r.finishedAt) return r;
  }
}
// 画面と同じく runs/<実行の ID>/<ファイル> を組み立て、収録した画像と動画があることを確かめる。
const exists = (record, file) => existsSync(new URL(`runs/${record.id}/${file}`, root));

test("仕様書は C# の定義の全10シナリオで、画像と動画は runs/ から読む", async () => {
  const project = await api("project");
  assert.equal(project.scenarios.length, 10);
  assert.equal(project.runs, "runs/");
  assert.deepEqual(project.levels, ["業務", "機能"]);
});

test("自動モードは全シナリオが合格し、Studio と同じく合格した実行の画像と動画を残さない", async () => {
  for (const { scenario } of (await api("project")).scenarios) {
    await api("runs", { scenario, mode: "auto" });
    const r = await next();
    assert.equal(r.status, "合格", scenario);
    assert(r.calls.every(c => !c.movie && c.steps.every(s => !s.before && !s.after)), scenario);
  }
  assert.equal((await api("runs")).filter(h => h.status === "合格").length, 10);
});

test("伴走モードは手順と DB 照合で止まり、不合格の判定で画像と動画を残す", async () => {
  await api("runs", { scenario: "F-01", mode: "guided" });
  let r = await next();
  assert.equal(r.waiting, "step-1");
  await assert.rejects(api("runs/current/judgment", { target: "step-2", passed: true }), /判定を待っている行ではありません/);
  const waited = [];
  while (!r.finishedAt) {
    waited.push(r.waiting);
    await api("runs/current/judgment", { target: r.waiting, passed: r.waiting !== "step-3", comment: " 品名が欠けている " });
    r = await next();
  }
  assert.deepEqual(waited, ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "database", "step-7"]);
  assert.equal(r.status, "不合格");
  const step = r.calls[0].steps[2];
  assert.deepEqual([step.status, step.judgment], ["ng", { passed: false, comment: "品名が欠けている" }]);
  assert(exists(r, step.after) && exists(r, r.calls[0].movie));
});

test("停止すると中断し、最後の呼び出しのデータ削除だけを行う", async () => {
  await api("runs", { scenario: "B-01", mode: "guided" });
  let r = await next();
  while (r.waiting !== "step-9") {
    await api("runs/current/judgment", { target: r.waiting, passed: true });
    r = await next();
  }
  await api("runs/current/stop", {});
  r = await next();
  assert.equal(r.status, "中断");
  assert.deepEqual(r.calls.map(c => c.status), ["ok", "ng", null]);
  assert.deepEqual(r.calls[2].after.map(p => p.status), [null, "ok"]);
  assert(exists(r, r.calls[1].steps[0].before));
});

test("B-02 で F-04 の DB 初期化をオンにすると前提条件で停止し、記録のない実行設定では実行しない", async () => {
  const calls = (await api("project")).defaults.calls["B-02"].map((c, i) => i === 2 ? { ...c, initialize: true } : c);
  await api("settings", { scenario: "B-02", calls });
  const shown = (await api("project")).scenarios.find(s => s.scenario === "B-02");
  assert.deepEqual(shown.calls[2].before.map(p => p.enabled), [true, true, true]);
  await api("runs", { scenario: "B-02", mode: "auto" });
  const r = await next();
  assert.deepEqual([r.status, r.failure], ["不合格", "F-04 の前提条件を満たしていません。"]);
  await assert.rejects(api("runs", { scenario: "B-02", mode: "auto", settings: calls.map(c => ({ ...c, cleanup: true })) }), /記録がありません/);
  await assert.rejects(api("settings", { scenario: "F-01", calls: [] }), /機能の単独実行/);
});

test("機能のグループは業務の呼び出しに反映し、業務で設定したグループを優先する", async () => {
  const f01 = (await api("project")).scenarios.find(s => s.scenario === "F-01");
  const groups = f01.calls[0].steps.map((_, i) => i < 2 ? "開く" : null);
  await api("groups", { scenario: "F-01", groups });
  let b01 = (await api("project")).scenarios.find(s => s.scenario === "B-01");
  assert.deepEqual(b01.calls[0].steps.map(s => s.group), groups);
  const own = b01.calls.flatMap(c => c.steps.map(() => "全体"));
  await api("groups", { scenario: "B-01", groups: own });
  b01 = (await api("project")).scenarios.find(s => s.scenario === "B-01");
  assert(b01.calls.every(c => c.steps.every(s => s.group === "全体")));
  assert.deepEqual((await api("project")).defaults.groups["B-01"].slice(0, groups.length), groups);
});

test("分類名と分類を変えて保存し、初期設定に戻せる", async () => {
  const project = await api("project");
  const paths = Object.fromEntries(Object.entries(project.paths).map(([id, p]) => [id, [...p, id.startsWith("B") ? "" : "単体"]]));
  await api("layout", { levels: ["業務", "機能", "種類"], paths });
  const changed = await api("project");
  assert.deepEqual(changed.levels, ["業務", "機能", "種類"]);
  assert.deepEqual(changed.scenarios.find(s => s.scenario === "F-01").path, ["備品購入", "購入申請", "単体"]);
  await assert.rejects(api("layout", { levels: ["業務", "業務"], paths }), /同じ名前/);
  await api("layout", { levels: null });
  assert.deepEqual((await api("project")).levels, ["業務", "機能"]);
});

test("実行履歴には不具合を再現した記録が最初から並ぶ", async () => {
  const history = await api("runs");
  assert.deepEqual(history.map(h => [h.scenario, h.status]), [["B-01", "不合格"], ["F-01", "不合格"]]);
  for (const h of history) {
    const failed = h.calls.find(c => c.status === "ng");
    assert(exists(h, failed.movie), h.id);
  }
});
