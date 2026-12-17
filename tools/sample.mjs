import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import "../mock/specification.js";
import "../mock/composition.js";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const spec = globalThis.specification;
const mode = process.argv[2];
assert(["--check", "--verify", "--generate"].includes(mode), "実行方法は README.md を参照してください。");

const lines = [
  "# " + spec.title + "のテスト仕様書",
  "",
  "> この文書は `mock/specification.js` から生成します。すべて架空の申請です。",
  "",
  spec.description,
  "",
  "単独実行では事前処理でテストDBを準備し、終了時に申請と見積書を削除します。呼び出し先は標準で両方を省略し、前提条件と事後条件は毎回確認します。",
  "画面操作だけに番号を付けます。DBの行は操作の合間に実行する処理です。モックは実行ごとにメモリ上のテストデータを使います。",
  "自動モードでは画面の値と実行条件から合否を決めます。どちらのモードでも、前提条件や事後条件が合わない場合は後続の操作を止めます。",
  "「目視」の行は伴走モード専用です。該当する手順で一時停止し、担当者が画像や動画を見て判定します。",
  ""
];
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const ids = new Set();
const usedViews = new Set();
const yen = amount => Number(amount).toLocaleString("ja-JP") + "円";
for (const group of spec.groups) {
  const name = spec.levels[group.path.length - 1];
  lines.push("#".repeat(group.path.length + 1) + " " + name + "　" + group.path.at(-1), "", group.description, "");
  for (const scenario of spec.scenarios.filter(s => same(s.path, group.path))) {
    const { id, title, goal, given, outcome, steps, parts, setup } = scenario;
    const view = spec.views[setup.view];
    const preparation = [view.role, view.status, view.amount && yen(view.amount), setup.quote && "見積金額 " + yen(setup.quote)].filter(Boolean);
    assert(!ids.has(id) && /^[A-Z]-\d{2}$/.test(id), id);
    ids.add(id);
    lines.push(
      "#".repeat(group.path.length + 2) + " " + name + "シナリオ　" + id + "　" + title,
      "",
      "**目的**　" + goal,
      "",
      "**事前処理**　テストDBを初期化し、次の状態で開始する。 " + preparation.join("・"),
      "",
      "**前提条件**　" + given,
      "",
      "| 番号 | 操作 | 期待値 | 結果 |",
      "| ---: | --- | --- | --- |"
    );
    let last = 0;
    for (const group of scenario.stepGroups ?? []) {
      assert(group.name.trim() && Number.isInteger(group.first) && Number.isInteger(group.last)
        && last < group.first && group.first <= group.last && group.last <= steps.length,
        id + " のグループ名または手順の範囲が不正です。");
      last = group.last;
    }
    let previous;
    for (const [index, key] of steps.entries()) {
      for (const part of parts) {
        if (part.kind === "db" && part.after === index) {
          lines.push(`| DB | 見積金額を登録する | ${part.source} の申請番号に ${yen(part.amount)} が紐づく。 | |`);
        }
        if (part.kind === "call" && part.first === index + 1) {
          const target = spec.scenarios.find(s => s.id === part.owner);
          const input = part.source ? `　申請番号は ${part.source} から取得。期待金額 ${yen(part.amount)}。` : "";
          const how = part.setup ? "事前処理を実行" : "状態を引き継ぐ";
          lines.push(`| | **[${part.owner}　${target.title}](../mock/index.html#${part.owner})** | ${how}。${input} | |`);
        }
      }
      const group = scenario.stepGroups?.find(g => g.first === index + 1);
      if (group) {
        const range = group.first === group.last ? group.first : group.first + "〜" + group.last;
        lines.push("| | **" + group.name + "**（手順 " + range + "） | | |");
      }
      const step = spec.steps[key];
      assert(step && spec.views[step.from] && spec.views[step.to], id + " " + key);
      if (previous) assert.equal(step.from, previous, id + " " + key);
      previous = step.to;
      usedViews.add(step.from);
      usedViews.add(step.to);
      assert.equal((spec.secondsPerStep * 20) % step.script.length, 0, key);
      lines.push("| " + (index + 1) + " | **" + step.title + "**<br>" + step.action + " | " + step.expected + " | |");
      for (const check of step.checks ?? []) lines.push("| | | **目視**　" + check + " | |");
    }
    lines.push("", "**事後条件**　" + outcome, "",
      "**事後処理**　単独実行時にテストDBの申請と見積書を削除する。", "",
      "[操作動画を開く](../mock/media/" + id + ".webm) ・ [モックで確認する](../mock/index.html#" + id + ")", "");
  }
}
assert.equal(ids.size, spec.scenarios.length);
const markdown = lines.join("\n");
const doc = "docs/purchase.md";
const media = "mock/media";
if (mode !== "--check") {
  mkdirSync(".generated", { recursive: true });
  writeFileSync(".generated/spec.json", JSON.stringify(spec));
  const project = "samples/PurchaseApp";
  execFileSync("dotnet", ["build", project, "-c", "Release", "--nologo"], { stdio: "inherit" });
  execFileSync("dotnet", [project + "/bin/Release/net10.0-windows/PurchaseApp.dll",
    mode === "--generate" ? "--export" : "--verify", ".generated/spec.json", media], { stdio: "inherit" });
}
if (mode === "--generate") {
  mkdirSync("docs", { recursive: true });
  writeFileSync(doc, markdown);
}
assert.equal(readFileSync(doc, "utf8").replaceAll("\r\n", "\n"), markdown, "仕様書を再生成してください。");
await import("../mock/media/observations.js");
for (const [name, step] of Object.entries(spec.steps)) {
  assert.deepEqual(globalThis.observations[name].after, spec.views[step.to], name);
}
for (const key of usedViews) assert(statSync(media + "/" + key + ".png").size > 0);
for (const scenario of spec.scenarios) {
  const file = media + "/" + scenario.id + ".webm";
  assert(statSync(file).size > 0);
  if (mode === "--generate") {
    const duration = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
    assert.equal(Number(duration), scenario.steps.length * spec.secondsPerStep);
  }
}
console.log(ids.size + "件のシナリオ、" + usedViews.size + "枚の画面、操作動画、仕様書を確認しました。");
