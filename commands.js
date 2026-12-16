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
    <p>テスト手順は操作、期待値、結果の順に読みます。行を押すと操作前後の画像や動画が切り替わります。「仕様の詳細」では前提から終了時の状態まで読めます。</p>
    <h3>${icon("people")}テストを実行する</h3>
    <p>伴奏モードは目視確認で止まります。すべての項目を判定し、コメントを必要に応じて残して「記録して次へ」を押します。保留が残ると結果は「要確認」です。</p>
    <p>自動モードは目視確認を省略します。どちらのモードも、WPF サンプルで事前に検証・生成した動画と自動確認結果を再生します。下の再生ボタンだけでは判定や履歴は残りません。</p>
    <h3>${icon("history")}結果を見直す</h3>
    <p>実行履歴から記録を選び、手順ごとに動画と判定を見直せます。「結果を保存」で記録を JSON 形式で保存できます。</p>
    <h3>${icon("tune")}分類を変える</h3>
    <p>「分類設定」で階層の追加・削除・並べ替えができます。分類と履歴はこのブラウザー内に保存し、外部へ送信しません。</p>
  </div>`);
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
  movie.pause();
  $("#workspace").hidden = true;
  $("#history").hidden = false;
  $("#historyTab").setAttribute("aria-current", "page");
  $("#specTab").removeAttribute("aria-current");
  const items = runs.map((record, i) => {
    const info = summary(record);
    const target = scenarios.find(s => s.id === record.scenario);
    return `<button class="run-row" data-run="${i}">
      <span><strong class="badge ${info.status}">${statusText[info.status]}</strong></span>
      <span><small>${record.scenario}</small>${escapeText(record.title)}</span><span>${dateText(record.started)}</span>
      <span>${modeLabel[record.mode]}</span><span>${info.auto} / ${target.steps.length}</span>
      <span>${verdictSummary(info, target)}</span>${icon("right", 15)}
    </button>`;
  }).join("");
  $("#history").innerHTML = `<div class="history-inner">
    <div class="history-title"><h1>実行履歴</h1><span class="count">${runs.length}</span>
      <div class="spacer"></div>${button("spec", "テスト仕様書へ", "back")}</div>
    <p>実行時の判定とコメントを、手順ごとの画像や動画と一緒に確認できます。</p>
    ${rowsOrEmpty(items)}</div>`;
}

function rowsOrEmpty(rows) {
  if (!rows) return `<div class="empty-history">${icon("history", 32)}<h2>まだ実行履歴はありません</h2>
    <p>テストを実行すると、結果がこのブラウザーに保存されます。</p>${button("spec", "仕様書を開く", "book", "primary")}</div>`;
  return `<div class="records"><div class="run-row"><span>結果</span><span>シナリオ</span><span>開始日時</span><span>実行モード</span>
    <span>自動確認</span><span>目視判定・内訳</span></div>${rows}</div>`;
}

function saveRun() {
  const json = JSON.stringify({ ...run, summary: summary(run) }, null, 2);
  const link = document.createElement("a");
  link.download = run.scenario + "-" + run.started + ".json";
  link.href = URL.createObjectURL(new Blob([json], {type:"application/json"}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

function stopDialog() {
  if (phase === "running") pauseRun();
  if (!movie.paused) movie.pause();
  openDialog("テストを中断しますか？", `<div class="dialog-body">
    <p>ここまでの結果を「中断」として履歴に残します。記録前の判定とコメントは保存されません。</p></div>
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
  all: () => { expanded = !expanded; renderSteps(true); },
  config: () => { draft = structuredClone(layout); config(); },
  defaults: () => { draft = initialLayout(); config(); },
  close: () => modal.close(),
  detail: info, help, start: startRun, stop: stopDialog,
  end: () => { modal.close(); finishRun(true); },
  pause: pauseRun, resume: resumeRun,
  play: playToggle, prev: () => selectStep(index - 1), next: () => selectStep(index + 1),
  export: saveRun,
  expand: () => {
    const on = $("#viewer").classList.toggle("enlarged");
    const control = $('[data-action="expand"]');
    control.title = control.ariaLabel = on ? "元の大きさに戻す" : "画面を拡大";
    control.innerHTML = icon(on ? "close" : "expand");
    $(".appbar").inert = $(".scenario-top").inert = $(".steps").inert = on;
    $("#catalog").inert = on || busy();
    if (on) control.focus();
  }
};

document.addEventListener("click", event => {
  const target = event.target.closest("button") ?? event.target.closest("#steps .step")?.querySelector("[data-step]");
  if (!target || target.disabled) return;
  if (target.dataset.record !== undefined) {
    const i = Number(target.dataset.record);
    const record = run.results[i];
    selectStep(i);
    openDialog(`手順 ${i + 1}　${record.title}`, `<div class="dialog-body result-detail">
      <h3>WPF から取得した値</h3>
      ${observationTable(record)}
      <p>自動確認　${record.automated ? "合格" : "不合格"}　${dateText(record.completed)}</p>
      ${record.checks.length ? `<h3>目視確認</h3>${record.checks.map(c => `<p><span class="verdict ${verdictColor[c.verdict] ?? ""}">${verdictName[c.verdict] ?? "未判定"}</span>${escapeText(c.text)}</p>`).join("")}` : ""}
      ${record.comment ? `<p>コメント　${escapeText(record.comment)}</p>` : ""}
      ${record.judged ? `<p>判定日時　${dateText(record.judged)}</p>` : ""}
    </div>`);
    return;
  }
  const data = target.dataset;
  if (data.action) {
    event.preventDefault();
    if (["add", "remove", "earlier", "later"].includes(data.action))
      return editColumns(data.action, Number(data.col));
    if (["help", "detail"].includes(data.action)) {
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
  if (event.key === " ") { event.preventDefault(); playToggle(); }
  if (event.key === "ArrowRight" && !busy() && index + 1 < scenario.steps.length) commands.next();
  if (event.key === "ArrowLeft" && !busy() && index > 0) commands.prev();
});

for (const mark of $$("[data-icon]")) mark.outerHTML = icon(mark.dataset.icon);
$("#projectTitle").textContent = sample.title;
loadScenario(scenario);
