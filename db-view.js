// 選択した例は実行開始時に固定する。履歴では保存時の比較表をそのまま表示する。
let databaseExample = "match";
let tableFilter = "all";
let differencesOnly = false;
let rowFilter = "";

function verificationPart() {
  return scenario.parts.find(p => p.kind === "verify");
}

function verificationRow(after, detail) {
  const part = verificationPart();
  if (part?.after !== after) return "";
  const comparison = run?.database;
  const count = comparison?.differences.length;
  const title = scenario.verification.action + "後のDB照合";
  const selected = !detail && view === "database";
  const disabled = busy() || (run && !comparison);
  const check = comparison?.checks?.[0];
  const asking = !detail && selected && phase === "waiting";
  const state = !comparison ? partBadge("idle") : asking ? '<span class="state pending">目視待ち</span>' :
    count || check?.verdict === "ng" ? partBadge("ng") : check && !check.verdict ? partBadge("stopped") :
    '<span class="procedure-status ok">合格</span>';
  return `<tbody class="verification-row${selected ? " selected" : ""}"><tr>
    <th scope="row" class="step-number">${icon("database", 17)}<span class="sr-only">DB</span></th>
    <th scope="row" class="operation">
      ${detail ? title : `<button class="step-title" data-action="database" ${disabled ? "disabled" : ""} ${selected ? 'aria-current="step"' : ""}>${title}${icon("right", 14)}</button>`}
      <p>購入申請・処理履歴・<wbr>通知履歴</p>
    </th>
    <td ${asking ? 'id="check-label-db"' : ""}>${databaseExpectation}</td>
    <td>${state}${comparison ? `<p>${count ? "差分 " + count + "件" : "全件一致"}</p>` : ""}
    ${asking ? checkChoices("db") : check ? `<p>目視　${verdictName[check.verdict] ?? "未判定"}</p>` : ""}
    ${!detail && !disabled ? `<button class="values-link" data-action="database">${run ? "照合結果" : databaseExample === "diff" ? "差分例" : "比較例を見る"}${icon("right", 12)}</button>` : ""}</td>
  </tr>
  ${comparison?.comment && (detail || selected) ? `<tr class="comment-row"><td colspan="4">判定コメント　${escapeText(comparison.comment)}</td></tr>` : ""}
  </tbody>`;
}

function rememberPreview() {
  const url = new URL(location.href);
  url.searchParams.set("db", databaseExample);
  history.replaceState(null, "", url);
}

function openDatabase() {
  if ((busy() && run.database?.checks?.[0].verdict !== null) || (run && !run.database)) return;
  movie.pause();
  if (!run) rememberPreview();
  index = verificationPart().after - 1;
  view = "database";
  tableFilter = "all";
  rowFilter = "";
  differencesOnly = run ? run.database.differences.length > 0 : databaseExample === "diff";
  refresh(true);
  if (matchMedia("(max-width:960px)").matches) $("#database").scrollIntoView({block:"center"});
}

function databaseValue(row, column) {
  if (row === null) return '<span class="absent">行なし</span>';
  const value = row[column];
  if (value === null) return '<span class="null-value">NULL</span>';
  return escapeText(column === "Amount" ? Number(value).toLocaleString("ja-JP") + "円" : value);
}

// 差分一覧は欠落・追加を行単位にまとめ、列ごとの内容は各テーブルで開く。
function differenceOverview(data) {
  const groups = data.tables.map(table => table.rows.map(row => {
    if (row.kind === "matched" && !row.changed.length) return "";
    const heading = `<tr class="record-key"><th scope="rowgroup" colspan="4">
      <button data-jump="${table.id}" data-key="${escapeText(row.key)}">
        <strong>${table.name}</strong><span>${table.key} ${escapeText(row.key)}</span>
        <small>行の詳細 ${icon("right", 13)}</small>
      </button></th></tr>`;
    let cells;
    if (row.kind === "matched") {
      cells = row.changed.map(column => `<tr class="changed">
        <th scope="row" title="${column}">${table.columns[column]}</th>
        <td>${databaseValue(row.expected, column)}</td><td>${databaseValue(row.actual, column)}</td>
        <td><span class="cell-state">${icon("close", 13)}不一致</span></td></tr>`).join("");
    } else {
      const missing = row.kind === "missing";
      const description = escapeText(Object.values(row.actual ?? row.expected).slice(0, 2).join("・"));
      cells = `<tr class="changed"><th scope="row">行全体</th>
        <td>${missing ? description : "行なし"}</td><td>${missing ? "行なし" : description}</td>
        <td><span class="cell-state">${icon(missing ? "close" : "plus", 13)}${missing ? "不足行" : "余分な行"}</span></td></tr>`;
    }
    return `<tbody>${heading}${cells}</tbody>`;
  }).join("")).join("");
  return `<section class="table-detail diff-overview"><table aria-label="全テーブルの差分">
    <colgroup><col class="db-label"><col><col><col class="db-status"></colgroup>
    <thead><tr><th>列名</th><th>期待値</th><th>実際の値</th><th>判定</th></tr></thead>
    ${groups}</table></section>`;
}

function tableDetail(table, onlyChanges) {
  const missing = table.rows.filter(r => !r.actual).length;
  const extra = table.rows.filter(r => !r.expected).length;
  const available = table.rows.filter(row => !onlyChanges || row.changed.length || row.kind !== "matched");
  const rows = rowFilter ? available.filter(r => r.key === rowFilter) : available;
  const picker = tableFilter === "all" || available.length <= 1 ? "" : `<select id="dbRow" aria-label="表示する行">
    <option value="">すべての行</option>
    ${available.map(r => `<option value="${escapeText(r.key)}" ${rowFilter === r.key ? "selected" : ""}>${table.key} ${escapeText(r.key)}${r.kind !== "matched" || r.changed.length ? "（差分）" : ""}</option>`).join("")}
  </select>`;
  if (!rows.length) return "";
  const details = rows.map(row => {
    const whole = row.kind !== "matched";
    const columns = Object.entries(table.columns).filter(([key]) => !onlyChanges || whole || row.changed.includes(key));
    const status = row.kind === "missing" ? "不足行" : row.kind === "extra" ? "余分な行" : "";
    const cells = columns.map(([key, name]) => {
      const different = row.changed.includes(key);
      const label = different ? "不一致" : status || "一致";
      return `<tr class="${whole || different ? "changed" : ""}">
        <th scope="row" title="${key}">${name}</th>
        <td>${databaseValue(row.expected, key)}</td>
        <td>${databaseValue(row.actual, key)}</td>
        <td><span class="cell-state">${icon(whole ? (row.kind === "extra" ? "plus" : "close") : different ? "close" : "tick", 13)}${label}</span></td>
      </tr>`;
    }).join("");
    return `<tbody><tr class="record-key"><th scope="rowgroup" colspan="4">
      <span>${table.key}</span> <b>${escapeText(row.key)}</b>
      ${whole ? `<em>${row.kind === "missing" ? "期待した行がありません" : "想定外の行です"}</em>` : ""}
    </th></tr>${cells}</tbody>`;
  }).join("");
  return `<section class="table-detail">
    <h3>${icon("list",16)}${table.name}<small>${table.id}</small>${picker}
      <span>期待 ${table.rows.length - extra}行　実際 ${table.rows.length - missing}行</span></h3>
    <table aria-label="${table.name}の比較">
      <colgroup><col class="db-label"><col><col><col class="db-status"></colgroup>
      <thead><tr><th>列名</th><th>期待値</th><th>実際の値</th><th>判定</th></tr></thead>
      ${details}
    </table>
  </section>`;
}

function renderDatabase() {
  const panel = $("#database");
  const data = run ? run.database : compareRegistration(scenario, globalThis.observations[scenario.verification.key], databaseExample);
  const total = data.differences.length;
  const rowCount = data.tables.reduce((sum,t) => sum + t.rows.filter(r => r.actual).length, 0);
  const tableButtons = [{id: "all", name: "すべて", count: total}, ...data.tables].map(t =>
    `<button data-table="${t.id}" aria-pressed="${t.id === tableFilter}">${t.name}${t.count ? `<b>${t.count}</b>` : icon("tick",14)}</button>`).join("");
  const breakdown = [["value", "値の相違"], ["missing", "不足"], ["extra", "余分"]].map(([type, label]) =>
    label + " " + data.differences.filter(d => d.kind === type).length + (type === "value" ? "件" : "行")).join("　");
  const details = differencesOnly && tableFilter === "all" ? differenceOverview(data) : data.tables.filter(t => tableFilter === "all" || tableFilter === t.id)
    .map(t => tableDetail(t, differencesOnly)).join("");
  const enlarged = $("#viewer").classList.contains("enlarged");
  panel.innerHTML = `<div class="panel-heading">
    <h2>${icon("database", 18)}${run ? "DB照合結果" : "DB照合プレビュー"}</h2>
    <div class="spacer"></div>
    ${busy() ? '<span class="state pending">目視待ち</span>' : button("screen", "画面に戻る", "monitor", "quiet")}
    ${iconButton("expand", "expand", enlarged ? "元の大きさに戻す" : "画面を拡大")}
  </div>
  <div class="db-summary">
    <div class="db-source">
      <strong>${escapeText(data.number)}</strong><span>${scenario.verification.action}後</span>
      ${run ? `<small>サンプル・${databaseExample === "diff" ? "差分あり" : "一致"}</small>` :
        `<div class="switch" role="group" aria-label="テスト用のDBデータ">
          <button data-example="match" aria-pressed="${databaseExample === "match"}">一致例</button>
          <button data-example="diff" aria-pressed="${databaseExample === "diff"}">差分例</button>
        </div>`}
    </div>
    <div class="db-total ${total ? "failed" : ""}">
      <strong>${icon(total ? "flag" : "check", 17)}${total ? "差分 " + total + "件" : "全件一致"}</strong>
      <span>${total ? breakdown : data.tables.length + "テーブル・" + rowCount + "行を照合"}</span>
    </div>
    <div class="db-filter">
      <nav aria-label="テーブル一覧">${tableButtons}</nav>
      <label><input type="checkbox" id="onlyDiff" ${differencesOnly ? "checked" : ""} ${total ? "" : "disabled"}>差分のみ</label>
    </div>
  </div>
  <div class="db-scroll" tabindex="0" aria-label="行と列の照合結果">${details || '<p class="no-diff">このテーブルに差分はありません。</p>'}</div>
  <footer>${total && (tableFilter !== "all" || !differencesOnly)
    ? '<button id="showAllDiff">' + icon("back", 14) + '差分一覧に戻る</button>'
    : run ? "実行時の比較データです。行の過不足は1行につき差分1件です。" :
    "実行前の比較例です。選んだデータでテストを実行します。"}</footer>`;
  const back = $("#showAllDiff");
  if (back) back.onclick = () => {
    tableFilter = "all";
    rowFilter = "";
    differencesOnly = true;
    renderDatabase();
    panel.querySelector("[data-table=all]").focus({preventScroll:true});
  };
  for (const control of panel.querySelectorAll("[data-example]")) control.onclick = () => {
    databaseExample = control.dataset.example;
    rememberPreview();
    differencesOnly = databaseExample === "diff";
    tableFilter = "all";
    rowFilter = "";
    renderSteps();
    renderDatabase();
    panel.querySelector('[data-example][aria-pressed="true"]').focus({preventScroll:true});
  };
  for (const control of panel.querySelectorAll("[data-table]")) control.onclick = () => {
    tableFilter = control.dataset.table;
    rowFilter = "";
    renderDatabase();
    panel.querySelector('[data-table][aria-pressed="true"]').focus({preventScroll:true});
  };
  for (const control of panel.querySelectorAll("[data-jump]")) control.onclick = () => {
    tableFilter = control.dataset.jump;
    rowFilter = control.dataset.key;
    differencesOnly = false;
    renderDatabase();
    panel.querySelector(".db-scroll").focus({preventScroll:true});
  };
  if ($("#dbRow")) $("#dbRow").onchange = e => {
    rowFilter = e.target.value;
    renderDatabase();
    $("#dbRow").focus({preventScroll:true});
  };
  $("#onlyDiff").onchange = e => {
    rowFilter = "";
    differencesOnly = e.target.checked;
    renderDatabase();
    $("#onlyDiff").focus({preventScroll:true});
  };
}
