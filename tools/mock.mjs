// モック（mock/）を作る。モックは Studio と同じ画面（src/SpecRipresa.Studio/wwwroot）を、収録した実行記録で動かす。
//   各コマンドは mise.toml のタスク（mock:record・mock:build・mock:check）から実行する。
//   node tools/mock.mjs record  … PurchaseTests で全シナリオを実行し、仕様書と実行記録を mock/data.js と mock/runs/ に書き出す（Windows）
//   node tools/mock.mjs build   … 画面を mock/ に写し、mock/data.js からテスト仕様書（docs/purchase.md）を作る
//   node tools/mock.mjs check [<仕様書の JSON>]
//                              … mock/ の画面と docs/purchase.md が、wwwroot と mock/data.js から作ったものと一致することを確かめる。
//                                PurchaseTests の project コマンドで書き出した JSON を渡すと、mock/data.js の仕様書が C# の定義と一致することも確かめる
// mock/ で手で編集するのは api.js だけ。ほかのファイルは上のコマンドで作り直す。
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const command = process.argv[2];
assert(["record", "build", "check"].includes(command), "使い方は tools/mock.mjs の先頭にあります。");

const site = "src/SpecRipresa.Studio/wwwroot/";
const project = "samples/PurchaseTests";
const exe = resolve(project + "/bin/Release/net10.0-windows10.0.22621.0/PurchaseTests.exe");

// 実行する例。settings は既定の実行設定から変える呼び出し、defect は PurchaseApp に再現させる不具合。
// recordings はモックで「実行」したときに再生する記録で、合格した呼び出しの画像と動画も残す。
// history は実行履歴に最初から並べる記録で、Studio と同じく不合格の呼び出しの分だけ証跡を残す。
const recordings = [
  ..."B-01 B-02 F-01 F-02 F-03 F-04 F-05 F-06 F-07 F-08".split(" ").map(id => ({ id, exit: 0 })),
  // B-02 で F-04 の DB 初期化をオンにすると、単独用の金額で初期化し、F-04 の前提条件で停止する。
  { id: "B-02", exit: 1, settings: { "F-04": { initialize: true } } }
];
const history = [
  { id: "F-01", exit: 1, defect: "status" },   // 申請の状態が「下書き」のまま保存され、DB 照合で不合格になる
  { id: "B-01", exit: 1, defect: "approve" }   // F-04 の承認で状態が変わらず、F-04 で不合格になる
];

if (command === "record") record();
else build(command === "check");

function record() {
  const settingsFile = project + "/specripresa.settings.json";
  assert(!existsSync(settingsFile), settingsFile + " があると C# の定義どおりに記録できません。");
  execFileSync("dotnet", ["build", project, "-c", "Release", "--nologo"], { stdio: "inherit" });
  const work = ".generated/mock/";
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  execFileSync(exe, ["project", "project.json"], { cwd: work });

  const specification = JSON.parse(readFileSync(work + "project.json", "utf8"));
  const run = (example, keep) => {
    if (example.settings) {
      const scenario = specification.scenarios.find(s => s.scenario === example.id);
      const calls = specification.defaults.calls[example.id].map((c, i) => ({ ...c, ...example.settings[scenario.calls[i].scenario] }));
      writeFileSync(settingsFile, JSON.stringify({ calls: { [example.id]: calls } }));
    }
    const result = spawnSync(exe, ["run", example.id, ...(keep ? ["--keep-evidence"] : [])], {
      cwd: work, stdio: "inherit", env: { ...process.env, PURCHASEAPP_DEFECT: example.defect ?? "" }
    });
    rmSync(settingsFile, { force: true });
    assert.equal(result.status, example.exit, `${example.id} の終了コードが ${result.status} でした。`);
    const id = readdirSync(work + "runs").sort().at(-1);
    return JSON.parse(readFileSync(`${work}runs/${id}/record.json`, "utf8"));
  };
  const data = {
    project: specification,
    recordings: recordings.map(example => run(example, true)),
    history: history.map(example => run(example, false))
  };
  rmSync("mock/runs", { recursive: true, force: true });
  for (const r of [...data.recordings, ...data.history]) cpSync(`${work}runs/${r.id}`, `mock/runs/${r.id}`, { recursive: true });
  for (const r of [...data.recordings, ...data.history]) rmSync(`mock/runs/${r.id}/record.json`);
  writeFileSync("mock/data.js", "// mise run mock:record で生成します。直接編集しないでください。\nconst mockData = "
    + JSON.stringify(data, null, 1) + ";\n");
  console.log(`${data.recordings.length}件の再生用の記録と、${data.history.length}件の履歴を書き出しました。`);
}

function build(check) {
  const outputs = new Map();
  for (const file of readdirSync(site)) {
    if (file === "api.js") continue;
    let text = readFileSync(site + file, "utf8");
    // モックの api.js が使う記録を、api.js より先に読み込む。
    if (file === "index.html") text = text.replace('  <script defer src="api.js">', '  <script defer src="data.js"></script>\n  <script defer src="api.js">');
    outputs.set("mock/" + file, text);
  }
  const context = vm.createContext({});
  vm.runInContext(readFileSync("mock/data.js", "utf8") + ";globalThis.mockData = mockData;", context);
  outputs.set("docs/purchase.md", specification(context.mockData));
  if (check && process.argv[3]) {
    assert.deepEqual(JSON.parse(readFileSync(process.argv[3], "utf8")), JSON.parse(JSON.stringify(context.mockData.project)),
      "mock/data.js の仕様書が C# の定義と異なります。mise run mock:record で記録し直してください。");
  }

  for (const [file, text] of outputs) {
    if (check) assert.equal(readFileSync(file, "utf8").replaceAll("\r\n", "\n"), text, file + " を mise run mock:build で作り直してください。");
    else writeFileSync(file, text);
  }
  // 記録が参照する画像と動画がそろっていること。
  let files = 0;
  for (const r of [...context.mockData.recordings, ...context.mockData.history]) {
    for (const call of r.calls) {
      for (const name of [call.movie, ...call.steps.flatMap(s => [s.before, s.after])].filter(Boolean)) {
        assert(existsSync(`mock/runs/${r.id}/${name}`), `${r.id}/${name} がありません。`);
        files++;
      }
    }
  }
  console.log(`${check ? "確認" : "作成"}しました。画面 ${outputs.size - 1} ファイル、仕様書、画像と動画 ${files} ファイル。`);
}

// テスト仕様書。C# の定義（PurchaseTests project の出力）から作る。
function specification({ project }) {
  const scenarios = project.scenarios;
  const label = { initialize: "事前", account: "事前", prepare: "準備", cleanup: "事後" };
  const lines = [
    "# " + project.title + "のテスト仕様書",
    "",
    "> この文書は `samples/PurchaseTests` の C# の定義から `mise run mock:record` と `mise run mock:build` で生成します。直接編集しないでください。すべて架空の申請です。",
    "",
    "- 番号は画面操作だけに付けます。「事前」「事後」「準備」の行は判定を求めない処理で、自動で実行します。結果欄の「省略」は既定の実行設定で実行しない処理です。",
    "- 機能シナリオは担当者のメニューから対象の画面を開き、メニューに戻るまでを含みます。単独実行では事前処理と事後処理をすべて実行します。",
    "- 業務シナリオは機能シナリオを呼び出して組み立てます。呼び出しごとに DB 初期化、担当者の切り替え、データ削除を選べます。",
    "- 「DB」の行は登録を伴う機能の単独実行だけで行う DB 照合です。差分が1件でもあれば不合格とし、後続の手順に進まず事後処理を行います。",
    "- 自動モードは画面の値と実行条件だけで合否を決めます。伴走モードでは番号の付いた各行の期待値と DB 照合で止まり、合格か不合格を記録します。",
    ""
  ];
  const row = (...cells) => "|" + cells.map(c => c ? ` ${c} ` : " ").join("|") + "|";
  const procedure = p => row(label[p.kind], p.title, p.expected, p.enabled === false && "省略");
  const condition = (name, p) => row(name, p.title, "", "");
  let heading = [];
  // 実行環境の既定のロケールで並びが変わらないよう、日本語の照合順に固定する。
  for (const s of [...scenarios].sort((a, b) => project.paths[a.scenario].join("/").localeCompare(project.paths[b.scenario].join("/"), "ja") || a.scenario.localeCompare(b.scenario))) {
    const path = project.paths[s.scenario];
    path.forEach((value, i) => {
      if (value && heading[i] !== value) {
        lines.push("#".repeat(i + 2) + " " + project.levels[i] + "　" + value, "");
        heading = [...heading.slice(0, i), value];
      }
    });
    const depth = path.filter(Boolean).length;
    const business = s.given != null;
    lines.push("#".repeat(depth + 2) + ` ${business ? "業務" : "機能"}シナリオ　${s.scenario}　${s.title}`, "", "**目的**　" + s.goal, "");
    if (business) lines.push("**前提条件**　" + s.given, "");
    lines.push("| 番号 | 操作 | 期待値 | 結果 |", "| ---: | --- | --- | --- |");
    for (const call of s.calls) {
      lines.push(...call.setups.map(procedure));
      if (business) lines.push(row("", `**[${call.scenario}　${call.title}](../mock/index.html#${call.scenario})**`, call.inputText, ""));
      for (const p of call.before) lines.push(p.kind === "given" ? condition("前提", p) : procedure(p));
      let group = null;
      for (const step of call.steps) {
        if (step.group && step.group !== group) {
          const members = call.steps.filter(t => t.group === step.group).map(t => t.number);
          lines.push(row("", `**${step.group}**（手順 ${members[0] === members.at(-1) ? members[0] : members[0] + "〜" + members.at(-1)}）`, "", ""));
        }
        group = step.group;
        lines.push(row(step.number, `**${step.title}**<br>${step.action}`, step.expected, ""));
        if (call.database?.afterStep === step.number) lines.push(row("DB", `**${call.database.title}**`, call.database.expected, ""));
      }
      for (const p of call.after) lines.push(p.kind === "then" ? condition("事後条件", p) : procedure(p));
    }
    lines.push("");
    if (business) lines.push("**事後条件**　" + s.then, "");
    lines.push(`[モックで確認する](../mock/index.html#${s.scenario})`, "");
  }
  return lines.join("\n");
}
