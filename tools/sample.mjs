import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const mode = process.argv[2];
assert(["--check", "--verify", "--generate"].includes(mode), "実行方法は README.md を参照してください。");

// ブラウザーと同じ順序でモックのスクリプトを読み込む。
function load(files) {
  const context = vm.createContext({});
  for (const file of files) vm.runInContext(readFileSync("mock/" + file + ".js", "utf8"), context, { filename: file + ".js" });
  return context;
}
// WPF サンプルで再生できるのは、メニューと一覧を加える前の画面遷移だけ。
const base = load(["specification", "composition", "media/observations"]);
const mock = load(["specification", "media/observations", "navigation", "composition", "model", "database", "execution"]);
const spec = mock.specification;
const { scenarioById, executionSettings, accountName, yen, stepPart, databaseExpectation } =
  vm.runInContext("({ scenarioById, executionSettings, accountName, yen, stepPart, databaseExpectation })", mock);

const lines = [
  "# " + spec.title + "のテスト仕様書",
  "",
  "> この文書は `mock/specification.js` と `mock/navigation.js` から `node tools/sample.mjs --generate` で生成します。直接編集しないでください。すべて架空の申請です。",
  "",
  spec.description,
  "",
  "- 番号は画面操作だけに付けます。「事前」「事後」「準備」の行は判定を求めない処理で、自動で実行します。結果欄の「省略」は既定の実行設定で実行しない処理です。",
  "- 機能シナリオは担当者のメニューから対象の画面を開き、メニューに戻るまでを含みます。単独実行では DB の初期化、担当者の切り替え、申請と見積書の削除をすべて実行します。",
  "- 業務シナリオは機能シナリオを呼び出して組み立てます。呼び出しごとに DB 初期化、担当者の切り替え、データ削除を選べます。担当者の切り替えに伴うメニュー操作は動画に含みますが、番号は付けません。",
  "- 「DB」の行は登録を伴う機能の単独実行だけで行う DB 照合です。差分が1件でもあれば不合格とし、後続の手順に進まず事後処理を行います。業務では後続の画面で登録結果を確かめるため省略します。",
  "- 自動モードは画面の値と実行条件だけで合否を決めます。伴走モードでは番号の付いた各行の期待値と DB 照合で止まり、合格か不合格を記録します。",
  ""
];
const tableHead = ["| 番号 | 操作 | 期待値 | 結果 |", "| ---: | --- | --- | --- |"];

// 準備と後処理の行。呼び出し先では既定の実行設定で省略するものに「省略」と記す。
function lifecycle(feature, call, settings, after) {
  const actions = after ? feature.aftercare : feature.preparations;
  return actions.map(action => {
    const enabled = !call || settings[action.kind][call.id];
    const label = action.title ?? (action.kind === "account" ? accountName(action.role) + "に切り替える" : "DBを初期化する");
    return `| ${after ? "事後" : "事前"} | ${label} | |${enabled ? "" : " 省略"} |`;
  });
}

function stepRows(scenario) {
  const settings = executionSettings(scenario);
  const rows = [];
  const groups = scenario.stepGroups;
  scenario.steps.forEach((key, i) => {
    const step = spec.steps[key];
    const part = scenario.parts[stepPart(scenario, i + 1)];
    const feature = part.kind === "call" ? scenarioById(part.owner) : null;
    const call = feature ? part : null;
    if (feature && part.first === i + 1) {
      const input = part.source ? ` ${part.source} の申請番号を引き継ぐ。期待金額 ${yen(part.amount)}。` : "";
      rows.push(`| | **[${feature.id}　${feature.title}](../mock/index.html#${feature.id})**（${feature.path.at(-1)}） |${input} | |`);
    }
    if (i + 1 === (call?.first ?? 1)) rows.push(...lifecycle(feature ?? scenario, call, settings, false));
    // 担当者の切り替えに伴うメニュー操作は、事前の行に含める。
    if (!(feature && i + 1 < part.menuStep)) {
      const group = groups.find(g => g.first === i + 1);
      if (group) {
        const first = scenario.numbers[group.first - 1], last = scenario.numbers[group.last - 1];
        rows.push(`| | **${group.name}**（手順 ${first === last ? first : first + "〜" + last}） | | |`);
      }
      rows.push(`| ${scenario.numbers[i]} | **${step.title}**<br>${step.action} | ${step.expected} | |`);
    }
    const verify = scenario.parts.find(p => p.kind === "verify" && p.after === i + 1);
    if (verify) rows.push(`| DB | **${scenario.verification.action}後のDB照合**<br>購入申請・処理履歴・通知履歴 | ${databaseExpectation} | |`);
    if (i + 1 === (call?.last ?? scenario.steps.length)) rows.push(...lifecycle(feature ?? scenario, call, settings, true));
    const update = scenario.parts.find(p => p.kind === "db" && p.after === i + 1);
    if (update) rows.push(`| 準備 | 見積金額を登録する　${yen(settings.updates[update.id].amount)} | ${update.source} の申請番号に見積書を紐づける。 | |`);
  });
  return rows;
}

const ids = new Set();
for (const group of spec.groups) {
  const level = spec.levels[group.path.length - 1];
  lines.push("#".repeat(group.path.length + 1) + " " + level + "　" + group.path.at(-1), "", group.description, "");
  for (const scenario of spec.scenarios.filter(s => s.path.join("/") === group.path.join("/"))) {
    const { id, title, goal, given, outcome } = scenario;
    assert(!ids.has(id) && /^[A-Z]-\d{2}$/.test(id), id);
    ids.add(id);
    lines.push(
      "#".repeat(group.path.length + 2) + " " + level + "シナリオ　" + id + "　" + title, "",
      "**目的**　" + goal, "",
      "**前提条件**　" + given, "",
      ...tableHead, ...stepRows(scenario), "",
      "**事後条件**　" + outcome, "",
      "[操作動画を開く](../mock/media/" + id + ".webm) ・ [モックで確認する](../mock/index.html#" + id + ")", ""
    );
  }
}
assert.equal(ids.size, spec.scenarios.length);
const markdown = lines.join("\n");
const doc = "docs/purchase.md";
if (mode === "--generate") writeFileSync(doc, markdown);
assert.equal(readFileSync(doc, "utf8").replaceAll("\r\n", "\n"), markdown, "仕様書を再生成してください。");

// WPF サンプルから取得した値が、各操作の到達画面と一致していること。
for (const [name, step] of Object.entries(base.specification.steps)) {
  assert.deepEqual(base.observations[name].after, base.specification.views[step.to], name);
}
if (mode === "--verify") {
  mkdirSync(".generated", { recursive: true });
  writeFileSync(".generated/spec.json", JSON.stringify(base.specification));
  const project = "samples/PurchaseApp";
  execFileSync("dotnet", ["build", project, "-c", "Release", "--nologo"], { stdio: "inherit" });
  execFileSync("dotnet", [project + "/bin/Release/net10.0-windows/PurchaseApp.dll", "--verify", ".generated/spec.json", "mock/media"], { stdio: "inherit" });
}

// モックが参照する画像と動画がそろっていること。
const media = "mock/media/";
const images = new Set();
for (const scenario of spec.scenarios) {
  for (const key of scenario.steps) {
    for (const view of [spec.steps[key].from, spec.steps[key].to]) images.add(spec.views[view].image ?? view);
  }
  const movies = [scenario.id, ...scenario.parts.filter(p => p.kind === "call").map(p => scenario.id + "-" + p.owner)];
  for (const movie of movies) assert(statSync(media + movie + ".webm").size > 0, movie);
}
for (const image of images) assert(statSync(media + image + ".png").size > 0, image);
console.log(ids.size + "件のシナリオ、" + images.size + "枚の画面、操作動画、仕様書を確認しました。");
