function openDialog(title, content, style = "") {
  modal.className = style;
  modal.innerHTML = `<div class="dialog-head"><h2 id="dialogTitle">${title}</h2>
    ${iconButton("close", "close", "閉じる")}</div>${content}`;
  if (!modal.open) modal.showModal();
}

function info() {
  const path = run?.path ?? groupsFor(layout, scenario.id);
  const descriptions = sample.groups.filter(group => group.path.every((v, i) => path[i]?.value === v));
  openDialog(scenario.id + "　" + scenario.title, `<div class="dialog-body spec-sheet">
    ${path.length ? `<p>${path.map(f => escapeText(f.name) + "　" + escapeText(f.value)).join(" ／ ")}</p>` : ""}
    ${descriptions.map(group => `<h3>${group.path.at(-1)}</h3><p>${group.description}</p>`).join("")}
    <dl><dt>目的</dt><dd>${scenario.goal}</dd><dt>前提</dt><dd>${scenario.given}</dd>
    <dt>終了時</dt><dd>${scenario.outcome}</dd></dl>
    <h3>テスト手順</h3>
    <div class="sheet-table">${stepTable(true)}</div>
  </div>`, "wide");
}

function help() {
  openDialog("SpecRipresa の使い方", `<div class="dialog-body guide">
    <p>備品購入申請の操作モックです。用意した画面・動画と模擬データを使い、実際の申請やDB更新は行いません。</p>
    <h3>${icon("book")}仕様とプレビュー</h3>
    <p>手順を選ぶと操作前後の画面と動画を確認できます。再生だけでは履歴は残りません。タイトル横の情報アイコンで目的や前提条件を開けます。</p>
    <h3>${icon("play")}実行と判定</h3>
    <p>自動モードでは画面の値と実行条件を照合します。伴走モードでは各手順とDB照合で止まります。コメントは判定前に入力します。合格か不合格を選ぶと次へ進みます。</p>
    <h3>${icon("route")}実行設定</h3>
    <p>業務では、機能ごとにDB初期化、アカウント切り替え、データ削除を選べます。準備と後処理は判定を待ちません。前提・事後条件が合わない場合は後続の処理を止めます。</p>
    <h3>${icon("database")}DB照合</h3>
    <p>登録を伴う機能の単独実行では、DB照合の行から一致例か差分例を選べます。値の相違は列ごと、過不足は行ごとに数えます。差分があれば目視判定にかかわらず不合格で終了します。業務では後続の画面で登録結果を確認します。</p>
    <h3>${icon("history")}実行履歴</h3>
    <p>結果欄から取得値と判定を確認できます。画像と動画を残すのはエラーが発生したシナリオだけです。再実行には記録したモードと実行設定を使います。目視判定は改めて行います。</p>
    <h3>${icon("layers")}分類とグループ</h3>
    <p>分類設定で階層を変更できます。手順表のグループ編集で同じ機能の連続した手順をまとめられます。業務で個別に編集するまでは機能側のグループを使います。設定と履歴はこのブラウザーに保存します。</p>
  </div>`);
}

function editGroups(groups) {
  const options = selected => scenario.steps.map((key, i) => !scenario.numbers[i] ? "" :
    `<option value="${i + 1}" ${i + 1 === selected ? "selected" : ""}>${scenario.numbers[i]}　${sample.steps[key].title}</option>`).join("");
  const rows = groups.map((group, i) => `<div class="group-fields">
    <label>グループ名<input name="name" required maxlength="48" value="${escapeText(group.name)}" placeholder="例　申請内容を入力する"></label>
    <label>開始番号<select name="first">${options(group.first)}</select></label>
    <label>終了番号<select name="last">${options(group.last)}</select></label>
    <button type="button" class="quiet" data-remove="${i}">${icon("close", 14)}解除</button>
  </div>`).join("");
  openDialog("手順のグループ編集", `<form id="groupForm">
    <div class="dialog-body">
      <h3>${scenario.id}　${scenario.title}</h3>
      <p>${scenario.preparations ? "連続する手順を重複なくまとめます。" : "同じ機能内の手順をまとめます。初期設定では各機能のグループを使います。"}</p>
      ${rows}
      <button type="button" class="quiet" id="addGroup">${icon("plus", 16)}グループを追加</button>
    </div>
    <div class="dialog-actions">
      <button type="button" class="quiet" id="resetGroups">${icon("reset", 16)}初期設定に戻す</button><div class="spacer"></div>
      ${button("close", "キャンセル", "", "secondary", 'type="button"')}<button class="primary" type="submit">保存</button>
    </div>
  </form>`, "group-editor");
  const form = $("#groupForm");
  const fields = $$(".group-fields");
  const read = () => fields.map(row => ({
    name: row.querySelector("input").value.trim(),
    first: Number(row.querySelector("[name=first]").value),
    last: Number(row.querySelector("[name=last]").value)
  }));
  let free;
  form.oninput = () => {
    const entries = read();
    free = scenario.steps.findIndex((_, i) => scenario.numbers[i] && !entries.some(g => g.first <= i + 1 && i + 1 <= g.last)) + 1;
    $("#addGroup").disabled = !free;
    fields.forEach((row, i) => {
      const { name, first, last } = entries[i];
      const overlap = entries.slice(0, i).some(g => g.first <= last && first <= g.last);
      const firstPart = scenario.parts[stepPart(scenario, first)];
      const crosses = firstPart.kind === "call" && last > firstPart.last;
      row.querySelector("input").setCustomValidity(name ? "" : "グループ名を入力してください。");
      row.querySelector("[name=last]").setCustomValidity(first > last ? "開始番号以降の手順を選んでください。" :
        crosses ? "同じ機能内で終了番号を選んでください。" :
        overlap ? "他のグループと重ならない範囲を選んでください。" : "");
    });
  };
  form.oninput();
  $("#addGroup").onclick = () => {
    editGroups([...read(), { name: "", first: free, last: free }]);
    $$(".group-fields input").at(-1).focus();
  };
  for (const control of $$("[data-remove]")) {
    control.onclick = () => editGroups(read().filter((_, i) => i !== Number(control.dataset.remove)));
  }
  $("#resetGroups").onclick = () => editGroups(defaultGroups(scenario));
  form.onsubmit = event => {
    event.preventDefault();
    const groups = read().sort((a, b) => a.first - b.first);
    if (JSON.stringify(groups) === JSON.stringify(defaultGroups(scenario))) delete savedGroups[scenario.id];
    else savedGroups[scenario.id] = groups;
    localStorage.setItem(groupKey, JSON.stringify(savedGroups));
    modal.close();
    renderSteps(true);
    notify("手順のグループを保存しました");
  };
}

let draft;
function config() {
  const cols = draft.levels.map((level, i) => `<th scope="col">
    <div class="config-tools">
      <span>第${i + 1}階層</span>
      ${iconButton("earlier", "back", "左に移動", `data-col="${i}" ${i ? "" : "disabled"}`)}
      ${iconButton("later", "arrow", "右に移動", `data-col="${i}" ${i === draft.levels.length - 1 ? "disabled" : ""}`)}
      ${iconButton("remove", "trash", "この階層を削除", `data-col="${i}"`)}
    </div>
    <input required maxlength="24" aria-label="第${i + 1}階層の分類名" data-level="${i}" value="${escapeText(level)}" placeholder="分類名">
  </th>`).join("");
  const rows = scenarios.map(s => `<tr><th scope="row"><small>${s.id}</small>${s.title}</th>
    ${draft.paths[s.id].map((value, i) => `<td><input maxlength="36" data-path="${s.id}" data-level="${i}"
      aria-label="${s.id} 第${i + 1}階層" value="${escapeText(value)}" placeholder="指定なし"></td>`).join("")}</tr>`).join("");
  openDialog("分類設定", `<form id="configForm">
    <div class="config-note"><p>列が分類の階層になります。空欄の階層は飛ばします。<br>階層を削除してもシナリオと過去の結果は残ります。</p>
    ${button("add", "階層を追加", "plus", "secondary", 'type="button"')}</div>
    <div class="table-scroll"><table><thead><tr><th scope="col">シナリオ</th>${cols}</tr></thead><tbody>${rows}</tbody></table></div>
    <div class="dialog-actions">
      ${button("defaults", "初期設定に戻す", "reset", "quiet", 'type="button"')}<div class="spacer"></div>
      ${button("close", "キャンセル", "", "secondary", 'type="button"')}<button class="primary" type="submit">設定を保存</button>
    </div>
  </form>`, "config");
  $("#configForm").oninput = event => {
    const input = event.target;
    const { level, path } = input.dataset;
    const row = path ? draft.paths[path] : draft.levels;
    row[Number(level)] = input.value;
    for (const head of $$("th input[data-level]")) head.setCustomValidity("");
  };
  $("#configForm").onsubmit = event => {
    event.preventDefault();
    const levels = draft.levels.map(v => v.trim());
    const invalid = levels.findIndex((value, i) => !value || levels.indexOf(value) !== i);
    if (invalid >= 0) {
      const input = $(`th input[data-level="${invalid}"]`);
      input.setCustomValidity("空白や同じ分類名は使えません。");
      input.reportValidity();
      return;
    }
    layout = {
      levels, paths: Object.fromEntries(scenarios.map(s => [s.id, draft.paths[s.id].map(value => value.trim())]))
    };
    localStorage.setItem(stateKey, JSON.stringify(layout));
    folderState.clear();
    $("#search").value = "";
    renderTree();
    renderHeading();
    renderSteps(true);
    modal.close();
    notify("分類設定を保存しました");
  };
}

function editColumns(action, i) {
  for (const row of [draft.levels, ...Object.values(draft.paths)]) {
    if (action === "add") row.push("");
    else if (action === "remove") row.splice(i, 1);
    else {
      const target = i + (action === "earlier" ? -1 : 1);
      [row[i], row[target]] = [row[target], row[i]];
    }
  }
  config();
  if (action === "add") $$("th input[data-level]").at(-1).focus();
}

function showWorkspace() {
  $("#history").hidden = true;
  $("#workspace").hidden = false;
}

function historyPage() {
  history.replaceState(null, "", "#history");
  $("#evidence video")?.pause();
  movie.pause();
  $("#workspace").hidden = true;
  $("#history").hidden = false;
  $("#historyTab").setAttribute("aria-current", "page");
  $("#specTab").removeAttribute("aria-current");
  const items = runs.map((record, i) => {
    const info = summary(record);
    const failed = record.results.find(r => r.automated === false || r.checks.some(c => c.verdict === "ng"));
    const issue = record.failure ? (record.failure.owner === record.scenario ? "" : record.failure.owner + "　") + procedureNames[record.failure.kind] + "で停止"
      : failed ? "手順 " + failed.number + "　" + (failed.finding?.title || failed.title) :
      record.database?.checks?.[0].verdict === "ng" ? "DB照合の目視判定" : "";
    const target = scenarioById(record.scenario);
    const total = testCount(target) + (target.verification ? 1 : 0);
    return `<button class="run-row" data-run="${i}">
      <span><strong class="badge ${info.status}">${statusText[info.status]}</strong></span>
      <span><small>${record.scenario}${record.sampleRecord ? "　サンプル" : ""}</small>${escapeText(record.title)}
        ${record.mediaOwners.length ? `<small class="history-media" title="画像・動画">${icon("film", 14)}${record.mediaOwners.filter(id => id !== record.scenario).join("、")}</small>` : ""}
        ${issue ? `<span class="history-issue">${escapeText(issue)}</span>` : ""}</span><span>${dateText(record.started)}</span>
      <span>${modeLabel[record.mode]}</span><span>${info.auto} / ${total}${record.database ? `<small>DB　${record.database.differences.length ? "差分 " + record.database.differences.length + "件" : "一致"}</small>` : ""}</span>
      <span>${record.mode === "guided" ? verdictSummary(info) : `<span class="idle-mark">—</span>`}</span>${icon("right", 15)}
    </button>`;
  }).join("");
  $("#history").innerHTML = `<div class="history-inner">
    <div class="history-title"><h1>実行履歴</h1><span class="count">${runs.length}</span>
    </div>
    ${rowsOrEmpty(items)}</div>`;
}

function rowsOrEmpty(rows) {
  if (!rows) return `<div class="empty-history">${icon("history", 32)}<h2>まだ実行履歴はありません</h2>
    <p>テストを実行すると、結果がこのブラウザーに保存されます。</p>${button("spec", "仕様書を開く", "book", "primary")}</div>`;
  return `<div class="records"><div class="run-row"><span>結果</span><span>シナリオ</span><span>開始日時</span><span>実行モード</span>
    <span>自動合格</span><span>目視判定</span></div>${rows}</div>`;
}

function saveRun() {
  const results = run.results.map(step => ({ ...step, checks: checksFor(step, run.mode) }));
  const json = JSON.stringify({ ...run, results, summary: summary(run) }, null, 2);
  const link = document.createElement("a");
  link.download = run.scenario + "-" + run.started + ".json";
  link.href = URL.createObjectURL(new Blob([json], {type:"application/json"}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

function stopDialog() {
  if (autoRunning()) {
    modal.addEventListener("close", () => {
      if (phase === "paused") resumeRun();
    }, { once: true });
  }
  if (phase === "running") pauseRun();
  if (!movie.paused) movie.pause();
  openDialog("テストを中断しますか？", `<div class="dialog-body">
    <p>ここまでの結果を「中断」として履歴に残します。${phase === "waiting" ? "記録前の判定とコメントは保存されません。" : ""}</p></div>
    <div class="dialog-actions">${button("close", "キャンセル", "")}${button("end", "中断する", "stop", "danger")}</div>`);
}

const commands = {
  show: () => {
    $("#workspace").classList.remove("collapsed");
    $("#workspace").classList.add("drawer");
    $("#search").focus();
  },
  hide: () => {
    $("#workspace").classList.add("collapsed");
    $("#workspace").classList.remove("drawer");
    $(".show-catalog").focus();
  },
  clear: () => { $("#search").value = ""; renderTree(); $("#search").focus(); },
  spec: () => loadScenario(scenario),
  history: historyPage,
  groups: () => { movie.pause(); editGroups(stepGroupsFor(scenario)); },
  config: () => { draft = structuredClone(layout); config(); },
  defaults: () => { draft = initialLayout(); config(); },
  close: () => modal.close(),
  detail: info, help, start: startRun, stop: stopDialog,
  end: () => { modal.close(); finishRun(true); },
  pause: pauseRun, resume: resumeRun,
  play: playToggle, prev: () => selectStep(index - 1), next: () => selectStep(index + 1),
  export: saveRun,
  database: openDatabase,
  screen: () => {
    if ($("#viewer").classList.contains("enlarged")) commands.expand();
    selectStep(index);
  },
  expand: () => {
    const on = $("#viewer").classList.toggle("enlarged");
    const control = view === "database" ? $('#database [data-action="expand"]') : $('#transport [data-action="expand"]');
    control.title = control.ariaLabel = on ? "元の大きさに戻す" : "画面を拡大";
    control.innerHTML = icon(on ? "close" : "expand");
    $(".appbar").inert = $(".scenario-top").inert = $(".steps").inert = on;
    $("#catalog").inert = on || busy();
    if (on) control.focus();
  }
};

document.addEventListener("click", event => {
  const target = event.target.closest("button") ?? event.target.closest("#steps .step")?.querySelector("[data-step]") ?? event.target.closest("#steps .verification-row")?.querySelector("[data-action=database]");
  if (!target || target.disabled) return;
  if (target.dataset.record !== undefined) {
    const i = Number(target.dataset.record);
    const record = run.results[i];
    const checks = checksFor(record, run.mode);
    selectStep(i);
    openDialog(`手順 ${scenario.numbers[i]}　${record.title}`, `<div class="dialog-body result-detail">
      ${evidenceComparison(record)}
      <h3>${record.observed.after.page ? record.observed.after.page + "のサンプル値" : "WPF から取得した値"}</h3>
      ${observationTable(record)}
      <p>自動確認　${record.automated ? "合格" : "不合格"}　${dateText(record.completed)}</p>
      ${checks.length ? `<h3>目視確認</h3>${checks.map(c => `<p><span class="verdict ${verdictColor[c.verdict] ?? ""}">${verdictName[c.verdict] ?? "未判定"}</span>${escapeText(c.text)}</p>`).join("")}` : ""}
      ${record.comment ? `<p>コメント　${escapeText(record.comment)}</p>` : ""}
      ${record.judged ? `<p>判定日時　${dateText(record.judged)}</p>` : ""}
    </div>`);
    return;
  }
  const data = target.dataset;
  if (data.action === "database" && modal.open) modal.close();
  if (data.verdict) return judge(data.verdict);
  if (data.part !== undefined) {
    if (!busy()) openFlow(Number(data.part));
    return;
  }
  if (data.action) {
    event.preventDefault();
    if (["add", "remove", "earlier", "later"].includes(data.action))
      return editColumns(data.action, Number(data.col));
    if (["help", "detail"].includes(data.action) && !autoRunning()) {
      if (phase === "running") pauseRun();
      else movie.pause();
    }
    return commands[data.action]();
  }
  if (data.folder) {
    if (!$("#search").value.trim()) {
      folderState.set(data.folder, target.getAttribute("aria-expanded") !== "true");
      renderTree();
      $(`[data-folder="${data.folder}"]`).focus();
    }
  } else if (data.scenario) {
    $("#workspace").classList.remove("drawer");
    loadScenario(scenarios.find(s => s.id === data.scenario));
  } else if (data.run !== undefined) {
    const record = runs[Number(data.run)];
    loadScenario(scenarios.find(s => s.id === record.scenario), record);
  } else if (data.step !== undefined) {
    selectStep(Number(data.step));
    if (event.detail === 0) $(`[data-step="${data.step}"]`).focus({preventScroll:true});
  } else if (data.view) setView(data.view);
});

$("#search").oninput = renderTree;
$("#actions").onchange = event => {
  if (event.target.id === "mode") {
    mode = event.target.value;
    renderHeading();
    renderSteps(true);
    $("#mode").focus();
  }
};

document.addEventListener("keydown", event => {
  if (modal.open || event.ctrlKey || event.altKey || event.metaKey || $("#workspace").hidden) return;
  if (event.key === "Escape" && $("#viewer").classList.contains("enlarged")) return commands.expand();
  if (event.key === "Escape" && $("#workspace").classList.contains("drawer")) return commands.hide();
  if (event.target.closest("input, select, textarea")) return;
  if (event.key === "/" && !busy() && !$("#viewer").classList.contains("enlarged")) {
    event.preventDefault();
    commands.show();
  }
  if (event.target.closest("button, a") || view === "database") return;
  if (event.key === " ") { event.preventDefault(); playToggle(); }
  if (event.key === "ArrowRight" && !busy() && index + 1 < scenario.steps.length) commands.next();
  if (event.key === "ArrowLeft" && !busy() && index > 0) commands.prev();
});

for (const mark of $$("[data-icon]")) mark.outerHTML = icon(mark.dataset.icon);
$("#projectTitle").textContent = sample.title;
const previewExample = new URLSearchParams(location.search).get("db");
const openHistory = location.hash === "#history";
if (location.hash === "#sample") loadScenario(scenarioById(sampleRun.scenario), sampleRun);
else loadScenario(scenario);
if (openHistory) historyPage();
if (scenario.verification && ["match", "diff"].includes(previewExample)) {
  databaseExample = previewExample;
  openDatabase();
}
