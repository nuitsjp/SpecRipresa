// SpecRipresa Studio。仕様書の表示、実行、伴走モードの判定、実行履歴を1つの画面で扱う。
const state = {
  tab: "spec", project: null, scenario: null, mode: "auto",
  live: null, history: [], opened: null, selected: null, view: "after", comment: "", rendered: ""
};
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const api = async (path, body) => {
  const response = await fetch("/api/" + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  const text = await response.text();
  if (!response.ok) throw new Error(text || response.statusText);
  return text ? JSON.parse(text) : null;
};
const running = record => record?.status === "実行中";
const modeName = mode => mode === "guided" ? "伴走モード" : "自動モード";
const time = value => value ? new Date(value).toLocaleString("ja-JP") : "";

async function start() {
  state.project = await api("project");
  state.scenario = location.hash.slice(1) || state.project.scenarios[0]?.scenario;
  $("#project").textContent = state.project.title;
  state.live = await api("runs/current");
  await loadHistory();
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { state.tab = b.dataset.tab; state.opened = null; state.selected = null; render(true); });
  render(true);
  if (running(state.live)) poll();
}

async function loadHistory() {
  state.history = await api("runs");
  $("#historyCount").textContent = state.history.length || "";
}

// 実行中は記録を取り直し、変化があったときだけ描き直す。判定待ちの間は記録が変わらないため、コメント欄はそのまま残る。
async function poll() {
  state.live = await api("runs/current");
  render();
  if (running(state.live)) setTimeout(poll, 400);
  else await loadHistory().then(() => render(true));
}

function shown() {
  if (state.tab === "history") return state.opened;
  if (state.live?.scenario === state.scenario) return state.live;
  return state.project.scenarios.find(s => s.scenario === state.scenario);
}

function render(force) {
  document.querySelectorAll("[data-tab]").forEach(b => b.toggleAttribute("aria-current", b.dataset.tab === state.tab));
  renderCatalog();
  const record = shown();
  if (state.tab === "history" && !record) { renderHistory(); state.rendered = ""; return; }
  if (running(record)) state.selected = followKey(record) ?? state.selected;
  const text = JSON.stringify([record, state.selected, state.view, state.mode, state.tab]);
  if (!force && text === state.rendered) return;
  state.rendered = text;
  renderRecord(record);
}

// 分類の順に並べ、分類が変わるところに分類名と値の見出しを入れる。空欄の階層は飛ばす。
function renderCatalog() {
  const { levels, paths } = state.project;
  const key = s => paths[s.scenario].join("\u0000");
  const scenarios = [...state.project.scenarios].sort((a, b) => key(a).localeCompare(key(b), "ja") || a.scenario.localeCompare(b.scenario));
  $("#scenarioCount").textContent = scenarios.length;
  let folder = null;
  $("#scenarios").innerHTML = scenarios.map(s => {
    const path = key(s);
    const parts = paths[s.scenario].map((v, i) => v && `<span class="level">${esc(levels[i])}</span>${esc(v)}`).filter(Boolean);
    const head = path !== folder ? `<div class="folder">${parts.join(" › ") || "分類なし"}</div>` : "";
    folder = path;
    const current = state.tab === "spec" && s.scenario === state.scenario ? " aria-current=\"page\"" : "";
    return `${head}<button class="scenario" data-scenario="${esc(s.scenario)}"${current}><span class="id">${esc(s.scenario)}</span>${esc(s.title)}</button>`;
  }).join("") + `<button class="secondary layout" id="layout">分類設定</button>`;
  $("#layout").onclick = openLayout;
  document.querySelectorAll("[data-scenario]").forEach(b => b.onclick = () => {
    state.tab = "spec"; state.scenario = b.dataset.scenario; state.selected = null; location.hash = state.scenario; render(true);
  });
}

function renderHistory() {
  const rows = state.history.map(h => `<tr data-run="${esc(h.id)}"><td>${esc(time(h.startedAt))}</td><td><span class="tag">${esc(h.scenario)}</span> ${esc(h.title)}</td>
    <td>${modeName(h.mode)}</td><td><span class="status ${esc(h.status)}">${esc(h.status)}</span></td></tr>`).join("");
  $("#content").innerHTML = `<div class="title"><h1>実行履歴</h1></div>
    <div class="card"><div class="scroll"><table class="history"><thead><tr><th>開始日時</th><th>シナリオ</th><th>モード</th><th>結果</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="4" class="empty">まだ実行していません。</td></tr>`}</tbody></table></div></div>`;
  document.querySelectorAll("[data-run]").forEach(tr => tr.onclick = async () => {
    state.opened = await api("runs/" + encodeURIComponent(tr.dataset.run));
    state.selected = firstFailure(state.opened); state.view = "after"; render(true);
  });
}

// 表の行。key は選択と判定の対象、call は行が属する呼び出しの位置を表す。業務では呼び出しごとに見出しの行を入れる。
function rows(record) {
  const list = [];
  const business = record.calls.length > 1;
  record.calls.forEach((call, c) => {
    call.setups.forEach((p, i) => list.push({ key: `c${c}-setup-${i}`, kind: "準備", item: p, minor: true, call: c }));
    if (business) list.push({ key: `c${c}-call`, header: true, item: call, call: c });
    call.before.forEach((p, i) => list.push({ key: `c${c}-before-${i}`, kind: p.kind === "given" ? "前提" : "事前", item: p, minor: p.kind !== "given", call: c }));
    let group = null;
    for (const step of call.steps) {
      if (step.group && step.group !== group) {
        const members = call.steps.filter(s => s.group === step.group).map(s => s.number);
        list.push({ group: `${step.group}（手順 ${members[0]}${members.length > 1 ? "〜" + members.at(-1) : ""}）` });
      }
      group = step.group;
      list.push({ key: "step-" + step.number, item: step, call: c });
      if (call.database?.afterStep === step.number) list.push({ key: "database", item: call.database, db: true, call: c });
    }
    call.after.forEach((p, i) => list.push({ key: `c${c}-after-${i}`, kind: p.kind === "then" ? "事後条件" : "事後", item: p, minor: p.kind !== "then", call: c }));
  });
  return list;
}

function rowOf(record, key) {
  return rows(record).find(r => r.key === key);
}

function itemOf(record, key) {
  return rowOf(record, key)?.item;
}

function followKey(record) {
  if (record.waiting) return record.waiting;
  return rows(record).filter(r => r.key && !r.header && r.item.status).at(-1)?.key;
}

function firstFailure(record) {
  return rows(record).find(r => r.key && !r.header && r.item.status === "ng")?.key ?? null;
}

function result(record, row) {
  const item = row.item;
  if (record.waiting === row.key) {
    return `<div class="judge"><button class="pass" data-judge="true">合格</button><button class="fail" data-judge="false">不合格</button></div>`;
  }
  if (item.enabled === false) return `<span class="mark none">省略</span>`;
  if (!item.status) return `<span class="mark none">—</span>`;
  const auto = item.observations ? item.observations.every(o => o.expected === o.actual) : true;
  let text = item.status === "ok" ? "✓ 合格" : "✗ 不合格";
  if (item.status === "ng" && item.judgment && !item.judgment.passed && auto) text = "✗ 不合格（判定）";
  const comment = item.judgment?.comment ? `<span class="comment">${esc(item.judgment.comment)}</span>` : "";
  return `<span class="mark ${item.status}">${text}</span>${comment}`;
}

function renderRecord(record) {
  const live = running(record);
  const history = state.tab === "history";
  const actions = history
    ? `<span class="status ${esc(record.status)}">${esc(record.status)}</span><span>${modeName(record.mode)}・${esc(time(record.startedAt))}</span>
       <button class="secondary" id="back">一覧に戻る</button><button class="primary" id="rerun">再実行</button>`
    : live
      ? `<span class="status 実行中">${record.waiting ? "判定待ち" : "実行中"}</span><span>${modeName(record.mode)}</span><button class="danger" id="stop">停止</button>`
      : `${record.status ? `<span class="status ${esc(record.status)}">${esc(record.status)}</span>` : ""}
         <select id="mode"><option value="auto">自動モード</option><option value="guided">伴走モード</option></select>
         <button class="secondary" id="groups">グループ</button>
         ${record.given ? `<button class="secondary" id="settings">実行設定</button>` : ""}
         <button class="primary" id="run" ${running(state.live) ? "disabled" : ""}>▶ 実行</button>`;
  const table = rows(record).map(row => {
    if (row.group) return `<tr class="group"><td></td><td colspan="3">${esc(row.group)}</td></tr>`;
    if (row.header) {
      const call = row.item;
      const mark = call.status ? `<span class="mark ${call.status}">${call.status === "ok" ? "✓ 合格" : "✗ 不合格"}</span>` : "";
      const cls = state.selected === row.key ? "call selected" : "call";
      return `<tr data-key="${row.key}" class="${cls}"><td></td><td><span class="tag">${esc(call.scenario)}</span><b>${esc(call.title)}</b>（${esc(call.path.at(-1))}）</td>
        <td>${esc(call.inputText)}</td><td>${mark}</td></tr>`;
    }
    const cls = [row.minor && "minor", row.db && "db", state.selected === row.key && "selected", record.waiting === row.key && "waiting"].filter(Boolean).join(" ");
    const item = row.item;
    const number = row.db ? "DB" : row.kind ?? item.number;
    const body = row.db ? `<span class="title">${esc(item.title)}</span>`
      : row.kind ? esc(item.title) : `<span class="title">${esc(item.title)}</span>${esc(item.action)}`;
    const expected = item.expected ?? "";
    return `<tr data-key="${row.key}" class="${cls}"><td class="no">${esc(number)}</td><td>${body}</td><td>${esc(expected)}</td><td>${result(record, row)}</td></tr>`;
  }).join("");
  const failure = record.failure && !live ? `<p class="failure">${esc(record.failure)}</p>` : "";
  $("#content").innerHTML = `
    <div class="title"><span class="tag">${esc(record.scenario)}</span><h1>${esc(record.title)}</h1><div class="actions">${actions}</div></div>
    <p class="goal"><b>目的</b>${esc(record.goal)}</p>
    ${record.given ? `<p class="goal"><b>前提条件</b>${esc(record.given)}</p><p class="goal"><b>事後条件</b>${esc(record.then)}</p>` : ""}${failure}
    <div class="panes">
      <section class="card"><h2>テスト手順</h2>
        <div class="scroll"><table class="steps"><colgroup><col class="no"><col><col><col class="result"></colgroup>
          <thead><tr><th>番号</th><th>操作</th><th>期待値</th><th>結果</th></tr></thead><tbody>${table}</tbody></table></div>
        ${record.waiting ? `<div class="commentBox"><input id="comment" placeholder="コメント（任意）" value="${esc(state.comment)}"></div>` : ""}
      </section>
      <section class="card preview"><h2>${state.selected === "database" ? "DB照合" : state.selected?.endsWith("-call") ? "処理記録" : "実行画面"}</h2><div class="scroll body">${preview(record)}</div></section>
    </div>`;
  bind(record);
}

function bind(record) {
  document.querySelectorAll("tr[data-key]").forEach(tr => tr.onclick = e => {
    if (e.target.closest("button")) return;
    state.selected = tr.dataset.key; render(true);
  });
  const mode = $("#mode");
  if (mode) { mode.value = state.mode; mode.onchange = () => state.mode = mode.value; }
  const comment = $("#comment");
  if (comment) comment.oninput = () => state.comment = comment.value;
  document.querySelectorAll("[data-judge]").forEach(b => b.onclick = () => {
    const comment = state.comment;
    state.comment = "";
    api("runs/current/judgment", { target: record.waiting, passed: b.dataset.judge === "true", comment });
  });
  document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { state.view = b.dataset.view; render(true); });
  const run = async (scenario, mode, settings) => {
    await api("runs", { scenario, mode, settings });
    Object.assign(state, { tab: "spec", scenario, opened: null, selected: null, view: "after", comment: "" });
    location.hash = scenario;
    poll();
  };
  $("#run")?.addEventListener("click", () => run(state.scenario, state.mode));
  // 再実行では記録時のモードと実行設定を使う。
  $("#rerun")?.addEventListener("click", () => run(record.scenario, record.mode, record.calls.map(c => c.settings)));
  $("#settings")?.addEventListener("click", () => openSettings(record));
  $("#groups")?.addEventListener("click", () => openGroups(record));
  $("#stop")?.addEventListener("click", () => api("runs/current/stop", {}));
  $("#back")?.addEventListener("click", () => { state.opened = null; render(true); });
  // 動画は呼び出しの区間を切り出したもの。手順の秒数は録画全体の秒数なので、呼び出しの開始を引く。
  const video = $("video");
  const row = rowOf(record, state.selected);
  const start = row?.item.start, offset = record.calls[row?.call]?.start ?? 0;
  if (video && start != null) video.addEventListener("loadedmetadata", () => video.currentTime = Math.max(0, start - offset), { once: true });
}

function preview(record) {
  if (!state.selected) {
    return `<p class="empty">${record.status ? "行を選ぶと、取得値と操作前後の画面を表示します。" : "実行すると、手順ごとの取得値と操作前後の画面を表示します。全件合格した実行の画像と動画は残しません。"}</p>`;
  }
  const row = rowOf(record, state.selected);
  if (!row) return "";
  const item = row.item, call = record.calls[row.call];
  if (state.selected === "database") return database(item);
  if (row.header) return callLog(item);
  const parts = [];
  const files = { before: item.before, after: item.after };
  const views = [["before", "操作前"], ["after", "操作後"]].filter(([k]) => files[k]);
  if (call.movie) views.push(["movie", "動画"]);
  if (views.length) {
    const view = views.some(([k]) => k === state.view) ? state.view : views.at(-1)[0];
    parts.push(`<div class="views">${views.map(([k, label]) => `<button data-view="${k}" aria-pressed="${k === view}">${label}</button>`).join("")}</div>`);
    parts.push(view === "movie"
      ? `<video class="shot" src="/runs/${esc(record.id)}/${esc(call.movie)}" controls muted></video>`
      : `<img class="shot" src="/runs/${esc(record.id)}/${esc(files[view])}" alt="${view === "before" ? "操作前" : "操作後"}の画面">`);
  } else if (item.status) {
    parts.push(`<p class="empty">${record.status === "合格" ? "全件合格したため、画像と動画は残していません。"
      : call.status === "ok" ? "この呼び出しは合格したため、画像と動画は残していません。" : "この行の画像はありません。"}</p>`);
  }
  if (item.error) parts.push(`<p class="error">${esc(item.error)}</p>`);
  if (item.observations?.length) {
    parts.push(`<table class="values"><thead><tr><th>取得値</th><th>期待値</th><th>実際の値</th></tr></thead><tbody>${
      item.observations.map(o => `<tr class="${o.expected === o.actual ? "" : "ng"}"><td>${esc(o.name)}</td><td>${esc(o.expected)}</td><td class="actual">${esc(o.actual)}</td></tr>`).join("")}</tbody></table>`);
  }
  if (item.judgment) parts.push(`<p>判定: <b>${item.judgment.passed ? "合格" : "不合格"}</b>${item.judgment.comment ? "　" + esc(item.judgment.comment) : ""}</p>`);
  if (!parts.length) parts.push(`<p class="empty">まだ実行していません。</p>`);
  return parts.join("");
}

// 呼び出しの処理記録。実行設定と、前の呼び出しから受け取った入力、次の呼び出しに渡した出力を示す。
function callLog(call) {
  const flag = (on, label) => `<tr><td>${label}</td><td>${on ? "実行する" : "省略"}</td></tr>`;
  const value = v => v == null ? "なし" : `<code>${esc(JSON.stringify(v))}</code>`;
  return `<table class="values"><thead><tr><th>実行設定</th><th></th></tr></thead><tbody>
      ${flag(call.settings.initialize, "DB 初期化")}${flag(call.settings.account, "アカウント切り替え")}${flag(call.settings.cleanup, "データ削除")}</tbody></table>
    <table class="values"><thead><tr><th>引き継ぎ</th><th></th></tr></thead><tbody>
      <tr><td>説明</td><td>${esc(call.inputText ?? "なし")}</td></tr>
      <tr><td>入力</td><td>${call.status ? value(call.input) : "まだ実行していません。"}</td></tr>
      <tr><td>出力</td><td>${call.status ? value(call.output) : "まだ実行していません。"}</td></tr></tbody></table>`;
}

// 設定のダイアログ。保存すると仕様書を読み直して描き直す。
function openDialog(html, save) {
  const dialog = document.createElement("dialog");
  dialog.className = "settings";
  dialog.innerHTML = `<form method="dialog">${html}
    <div class="dialog-actions"><button type="button" class="secondary" id="reset">初期設定に戻す</button><span></span>
      <button type="button" class="secondary" id="cancel">キャンセル</button><button type="submit" class="primary">設定を保存</button></div></form>`;
  document.body.append(dialog);
  dialog.querySelector("#cancel").onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.querySelector("form").onsubmit = async e => {
    e.preventDefault();
    try { await save(); } catch (error) { alert(error.message); return; }
    state.project = await api("project");
    dialog.close();
    render(true);
  };
  dialog.showModal();
  return dialog;
}

// 分類設定。列が分類の階層で、すべてのシナリオの分類を specripresa.settings.json に保存する。空欄の階層は飛ばす。
function openLayout() {
  const { project } = state;
  let draft = { levels: [...project.levels], paths: structuredClone(project.paths) };
  const table = () => `<table class="values layout"><thead><tr><th>シナリオ</th>${draft.levels.map((l, i) => `<th>
      <input data-level="${i}" value="${esc(l)}" aria-label="第${i + 1}階層の分類名" placeholder="分類名">
      <button type="button" class="quiet" data-remove="${i}" title="この階層を削除" ${draft.levels.length > 1 ? "" : "disabled"}>✕</button></th>`).join("")}</tr></thead>
    <tbody>${project.scenarios.map(s => `<tr><td><span class="tag">${esc(s.scenario)}</span> ${esc(s.title)}</td>${draft.paths[s.scenario].map((v, i) =>
      `<td><input data-path="${esc(s.scenario)}" data-level="${i}" value="${esc(v)}" placeholder="指定なし" aria-label="${esc(s.scenario)} 第${i + 1}階層"></td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const dialog = openDialog(`<h2>分類設定</h2>
    <p class="goal">列が分類の階層です。空欄の階層は飛ばします。設定はテストプロジェクトの specripresa.settings.json に保存します。
      <button type="button" class="secondary" id="addLevel">階層を追加</button></p>
    <div class="scroll" id="layoutTable"></div>`,
    () => api("layout", draft));
  const draw = () => {
    dialog.querySelector("#layoutTable").innerHTML = table();
    dialog.querySelectorAll("[data-remove]").forEach(b => b.onclick = () => {
      const i = Number(b.dataset.remove);
      draft.levels.splice(i, 1);
      Object.values(draft.paths).forEach(p => p.splice(i, 1));
      draw();
    });
  };
  dialog.querySelector("#layoutTable").oninput = e => {
    const { level, path } = e.target.dataset;
    (path ? draft.paths[path] : draft.levels)[Number(level)] = e.target.value;
  };
  dialog.querySelector("#addLevel").onclick = () => {
    draft.levels.push("");
    Object.values(draft.paths).forEach(p => p.push(""));
    draw();
  };
  dialog.querySelector("#reset").onclick = () => { draft = { levels: [...project.defaults.levels], paths: structuredClone(project.defaults.paths) }; draw(); };
  draw();
}

// 手順のグループ。手順ごとにグループ名を入れ、同じ機能で続く同じ名前の手順を1つのグループにまとめる。
// 業務では、保存するまで呼び出し先の機能のグループを使う。
function openGroups(record) {
  const steps = record.calls.flatMap(call => call.steps.map(step => ({ call, step })));
  const names = [...new Set(steps.map(s => s.step.group).filter(Boolean))];
  const business = record.calls.length > 1;
  const dialog = openDialog(`<h2>グループ　${esc(record.scenario)}　${esc(record.title)}</h2>
    <p class="goal">手順ごとにグループ名を入れます。同じ機能で続く同じ名前の手順を1つのグループとして表示します。空欄はグループなしです。
      ${business ? "業務で保存するまでは、呼び出し先の機能のグループを使います。" : ""}</p>
    <datalist id="groupNames">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
    <div class="scroll"><table class="values groups"><thead><tr><th>番号</th><th>手順</th><th>グループ名</th></tr></thead><tbody>${steps.map(({ call, step }, i) =>
      `${business && call.steps[0] === step ? `<tr class="call"><td></td><td colspan="2"><span class="tag">${esc(call.scenario)}</span> ${esc(call.title)}</td></tr>` : ""}
      <tr><td class="no">${step.number}</td><td>${esc(step.title)}</td><td><input data-step="${i}" list="groupNames" value="${esc(step.group ?? "")}" aria-label="手順 ${step.number} のグループ名"></td></tr>`).join("")}</tbody></table></div>`,
    () => api("groups", { scenario: record.scenario, groups: [...dialog.querySelectorAll("[data-step]")].map(i => i.value) }));
  dialog.querySelector("#reset").onclick = () =>
    dialog.querySelectorAll("[data-step]").forEach(i => i.value = state.project.defaults.groups[record.scenario][i.dataset.step] ?? "");
}

// 業務の実行設定。呼び出しごとに DB 初期化・アカウント切り替え・データ削除を選び、specripresa.settings.json に保存する。
function openSettings(record) {
  const defaults = state.project.defaults.calls[record.scenario];
  const has = (call, kind) => call.before.some(p => p.kind === kind) || call.after.some(p => p.kind === kind);
  const box = (c, name, label, enabled) => `<label><input type="checkbox" data-call="${c}" name="${name}" ${enabled ? "" : "disabled"}>${label}</label>`;
  const dialog = openDialog(`<h2>実行設定　${esc(record.scenario)}　${esc(record.title)}</h2>
    <p class="goal">呼び出しごとに、事前処理と事後処理を行うかを選びます。設定はテストプロジェクトの specripresa.settings.json に保存し、Studio とコマンドラインの実行に使います。</p>
    <table class="values"><thead><tr><th>呼び出し</th><th>事前処理</th><th>事後処理</th></tr></thead><tbody>${record.calls.map((call, c) => `
      <tr><td><span class="tag">${esc(call.scenario)}</span> ${esc(call.title)}</td>
        <td>${box(c, "initialize", "DB 初期化", has(call, "initialize"))}${box(c, "account", "アカウント切り替え", has(call, "account"))}</td>
        <td>${box(c, "cleanup", "データ削除", has(call, "cleanup"))}</td></tr>`).join("")}</tbody></table>`,
    () => api("settings", { scenario: record.scenario, calls: record.calls.map((_, c) => Object.fromEntries(["initialize", "account", "cleanup"].map(name =>
      [name, dialog.querySelector(`input[data-call="${c}"][name="${name}"]`).checked]))) }));
  const fill = calls => dialog.querySelectorAll("input[data-call]").forEach(i => i.checked = calls[i.dataset.call][i.name]);
  fill(record.calls.map(c => c.settings));
  dialog.querySelector("#reset").onclick = () => fill(defaults);
}

function database(item) {
  const comparison = item.comparison;
  if (!comparison) return `<p>${esc(item.expected)}</p><p class="empty">実行すると、期待値と実際の値を表で比べます。</p>`;
  const total = comparison.tables.reduce((n, t) => n + t.differences, 0);
  const body = comparison.tables.map(table => {
    const head = `<tr class="table"><td colspan="3">${esc(table.name)}</td></tr>`;
    return head + table.rows.map(row => {
      const label = `${esc(table.keyName)} ${esc(row.key)}`;
      if (row.kind !== "matched") {
        return `<tr class="ng"><td>${label}</td><td>${row.kind === "missing" ? "行あり" : "行なし"}</td><td class="actual">${row.kind === "missing" ? "行なし（不足）" : "余分な行"}</td></tr>`;
      }
      return Object.entries(table.columns).map(([column, name]) =>
        `<tr class="${row.changed.includes(column) ? "ng" : ""}"><td>${label}・${esc(name)}</td><td>${esc(row.expected[column])}</td><td class="actual">${esc(row.actual[column])}</td></tr>`).join("");
    }).join("");
  }).join("");
  const judgment = item.judgment ? `<p>判定: <b>${item.judgment.passed ? "合格" : "不合格"}</b>${item.judgment.comment ? "　" + esc(item.judgment.comment) : ""}</p>` : "";
  return `<p class="db-summary ${total ? "ng" : "ok"}">${total ? `差分 ${total} 件` : "すべて一致"}</p>${judgment}
    <table class="values"><thead><tr><th>行・列</th><th>期待値</th><th>実際の値</th></tr></thead><tbody>${body}</tbody></table>`;
}

start();
