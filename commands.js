function openDialog(title, content, style = "") {
  modal.className = style;
  modal.innerHTML = `<div class="dialog-head"><h2 id="dialogTitle">${title}</h2>
    ${iconButton("close", "close", "閉じる")}</div>${content}`;
  if (!modal.open) modal.showModal();
}

function info() {
  const descriptions = sample.groups.filter(group => group.path.every((v, i) => scenario.path[i] === v));
  openDialog(scenario.id + "　" + scenario.title, `<div class="dialog-body spec-sheet">
    <p>${sample.description}</p>
    ${descriptions.map(group => `<h3>${group.path.at(-1)}</h3><p>${group.description}</p>`).join("")}
    <dl><dt>目的</dt><dd>${scenario.goal}</dd><dt>前提</dt><dd>${scenario.given}</dd>
    <dt>終了時</dt><dd>${scenario.outcome}</dd></dl>
    <h3>テスト手順</h3>
    <div class="sheet-table">${stepTable(true)}</div>
  </div>`, "wide");
}

function help() {
  openDialog("SpecRipresa の使い方", `<div class="dialog-body guide">
    <p>備品購入申請を題材にした、テスト仕様書の操作モックです。実際の申請や決裁は行いません。</p>
    <h3>${icon("book")}仕様を読む</h3>
    <p>機能シナリオでは、メニューから対象画面を開き、最後にメニューへ戻る操作も確認します。テスト手順は番号、操作、期待値、結果の順に並びます。行を押すと操作前後の画像や動画が切り替わります。「仕様の詳細」では前提から終了時の状態まで読めます。</p>
    <h3>${icon("route")}実行構成を確認する</h3>
    <p>「実行構成」で、呼び出すシナリオや合間のDB処理、引き継ぐ申請番号と金額を確認できます。単独実行ではDBを初期化し、利用者を切り替えてからメニューを開きます。業務の「事前・事後処理を設定」では呼び出しごとに事前準備と事後処理を選びます。DB初期化を省略すると申請と見積書が、切り替えを省略すると現在の利用者が引き継がれます。外部のDBには接続しません。</p>
    <p>前提条件と事後条件は呼び出し先でも確認します。条件が満たされない場合は後続に進まず、終了時の処理を行います。実行後は「処理記録」で結果を確認できます。</p>
    <h3>${icon("database")}登録結果を確認する</h3>
    <p>機能を単独で実行すると、登録直後に購入申請、処理履歴、通知履歴を自動照合します。手順表の「比較例を見る」で「一致例」「差分例」を選び、実行して試せます。差分は値が異なる列ごとに1件、過不足は行ごとに1件です。伴走モードでは照合結果を表示して停止します。差分がある場合、目視判定にかかわらずテストは不合格となり、残りの手順を実行せずに後片付けを行います。</p>
    <p>業務シナリオでは次の担当者が一覧や詳細で結果を確認します。見積書の登録はデータ準備として自動で行い、判定を待ちません。</p>
    <h3>${icon("layers")}手順をまとめる</h3>
    <p>「グループ編集」で名前と開始・終了の番号を指定します。グループは1段階で、解除しても手順は残ります。変更はこのブラウザーに保存され、過去の実行履歴には影響しません。</p>
    <h3>${icon("people")}テストを実行する</h3>
    <p>自動モードでは人の判定を待たず、画面の値と実行条件から合否を確定します。</p>
    <p>伴走モードではテスト本体とDB照合で止まります。事前準備と事後処理は判定せずに進みます。必要なら先にコメントを入力してください。結果欄で「合格」か「不合格」を選ぶと判定を記録し、次の行に進みます。</p>
    <p>どちらのモードも、事前に用意した動画と画面の値を使います。メニューと一覧はモック用の画面です。下の再生ボタンだけでは判定や履歴は残りません。</p>
    <h3>${icon("history")}結果を見直す</h3>
    <p>実行履歴から記録を選び、判定とコメントを見直せます。画像と動画はエラーが発生したシナリオだけに残ります。「結果を保存」で記録を JSON 形式で保存できます。</p>
    <h3>${icon("tune")}分類を変える</h3>
    <p>「分類設定」で階層の追加・削除・並べ替えができます。分類と履歴はこのブラウザー内に保存し、外部へ送信しません。</p>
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
      <p>連続する手順を1段階でまとめます。同じ手順を複数のグループには入れられません。</p>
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
      row.querySelector("input").setCustomValidity(name ? "" : "グループ名を入力してください。");
      row.querySelector("[name=last]").setCustomValidity(first > last ? "開始番号以降の手順を選んでください。" :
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
  $("#resetGroups").onclick = () => editGroups(scenario.stepGroups ?? []);
  form.onsubmit = event => {
    event.preventDefault();
    savedGroups[scenario.id] = read().sort((a, b) => a.first - b.first);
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
    collapsed.clear();
    $("#search").value = "";
    renderTree();
    renderHeading();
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
  $("#historyTab").removeAttribute("aria-current");
  $("#specTab").setAttribute("aria-current", "page");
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
    const issue = record.results.find(step => step.finding)?.finding;
    const target = scenarios.find(s => s.id === record.scenario);
    return `<button class="run-row" data-run="${i}">
      <span><strong class="badge ${info.status}">${statusText[info.status]}</strong></span>
      <span><small>${record.scenario}${record.sampleRecord ? "　サンプル" : ""}</small>${escapeText(record.title)}${issue ? `<span class="history-issue">${escapeText(issue.title)}</span>` : ""}<small>${record.mediaOwners.length ? "画像・動画　" + record.mediaOwners.join("、") : "画像・動画なし"}</small></span><span>${dateText(record.started)}</span>
      <span>${modeLabel[record.mode]}</span><span>${info.auto} / ${testCount(target)}${record.database ? `<small>DB　${record.database.differences.length ? "差分 " + record.database.differences.length + "件" : "一致"}</small>` : ""}</span>
      <span>${record.mode === "guided" ? verdictSummary(info, target) : ""}</span>${icon("right", 15)}
    </button>`;
  }).join("");
  $("#history").innerHTML = `<div class="history-inner">
    <div class="history-title"><h1>実行履歴</h1><span class="count">${runs.length}</span>
      <div class="spacer"></div>${button("spec", "テスト仕様書へ", "back")}</div>
    <p>判定とコメントは全件保存します。画像と動画はエラーが発生したシナリオだけに残ります。</p>
    ${rowsOrEmpty(items)}</div>`;
}

function rowsOrEmpty(rows) {
  if (!rows) return `<div class="empty-history">${icon("history", 32)}<h2>まだ実行履歴はありません</h2>
    <p>テストを実行すると、結果がこのブラウザーに保存されます。</p>${button("spec", "仕様書を開く", "book", "primary")}</div>`;
  return `<div class="records"><div class="run-row"><span>結果</span><span>シナリオ</span><span>開始日時</span><span>実行モード</span>
    <span>自動確認</span><span>${runs.some(r => r.mode === "guided") ? "目視判定・内訳" : ""}</span></div>${rows}</div>`;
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
      if (collapsed.has(data.folder)) collapsed.delete(data.folder);
      else collapsed.add(data.folder);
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
    renderContext();
    $("#mode").focus();
  }
};

document.addEventListener("keydown", event => {
  if (modal.open || event.ctrlKey || event.altKey || event.metaKey || $("#workspace").hidden) return;
  if (event.key === "Escape" && $("#viewer").classList.contains("enlarged")) return commands.expand();
  if (event.key === "Escape" && $("#workspace").classList.contains("drawer")) return commands.hide();
  if (event.target.closest("input, select, textarea, button, a")) return;
  if (event.key === "/" && !busy()) {
    event.preventDefault();
    commands.show();
  }
  if (view === "database") return;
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
