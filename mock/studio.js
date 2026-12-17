const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escapeText = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const button = (action, label, symbol, style = "secondary", attributes = "") =>
  `<button class="${style}" data-action="${action}" ${attributes}>${symbol ? icon(symbol, 16) : ""}${label}</button>`;
const iconButton = (action, name, label, attributes = "") =>
  `<button class="icon" data-action="${action}" title="${label}" aria-label="${label}" ${attributes}>${icon(name)}</button>`;
const timeText = seconds => seconds.toFixed(2) + "秒";
const dateText = timestamp => new Date(timestamp).toLocaleString("ja-JP", {
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
});
const stateKey = "SpecRipresa.classification";
const groupKey = "SpecRipresa.stepGroups.v3";
const historyKey = "SpecRipresa.runs.v9";
const settingsKey = "SpecRipresa.execution.v6";
const savedSettings = JSON.parse(localStorage.getItem(settingsKey)) ?? {};
const savedGroups = JSON.parse(localStorage.getItem(groupKey)) ?? {};
const stepGroupsFor = scenario => savedGroups[scenario.id] ?? scenario.stepGroups ?? [];
let layout = JSON.parse(localStorage.getItem(stateKey)) ?? initialLayout();
if (!layout.paths["F-08"]) {
  layout.paths["F-08"] = layout.levels.map(level => scenarioById("F-08").path[sample.levels.indexOf(level)] ?? "");
}
let runs = (JSON.parse(localStorage.getItem(historyKey)) ?? []).filter(record => !record.sampleRecord);
if (runs.some(record => !record.mediaOwners)) {
  runs.forEach(retainErrorMedia);
  localStorage.setItem(historyKey, JSON.stringify(runs));
}
runs.push(sampleRun);
let scenario = scenarios.find(s => s.id === location.hash.slice(1)) ?? scenarios[0];
let index = 0;
let mode = "guided";
let phase = "read"; // read / running / paused / waiting / review
let run = null;
let view = "after";
const movie = $("#movie");
let videoRequest;
let videoReady = false;
const seconds = sample.secondsPerStep;
const duration = () => scenario.steps.length * seconds;
const busy = () => ["running", "paused", "waiting"].includes(phase);
const autoRunning = () => mode === "auto" && phase === "running";
const collapsed = new Set();
const modal = $("#modal");
let toastTimer;

function notify(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  toastTimer = setTimeout(() => { $("#toast").hidden = true; }, 2800);
}

function renderTree() {
  const term = $("#search").value.trim();
  let count = 0;
  function branch(node, parent) {
    const items = node.scenarios.map(s => {
      count++;
      const active = s.id === scenario.id;
      const last = runs.find(r => !r.sampleRecord && r.scenario === s.id);
      const status = last && summary(last).status;
      return `<button class="leaf" data-scenario="${s.id}" ${active ? 'aria-current="true"' : ""} title="${s.id}　${s.title}">
        ${icon("doc", 16)}<span>${s.title}</span>
        ${last ? `<i class="dot ${status}" title="前回の結果　${statusText[status]}" aria-label="前回の結果　${statusText[status]}"></i>` : ""}
      </button>`;
    }).join("");
    const folders = node.folders.map((f, i) => {
      const key = parent + "-" + i;
      const open = term || !collapsed.has(key);
      return `<div class="folder">
        <button data-folder="${key}" aria-expanded="${Boolean(open)}">
          ${icon(open ? "down" : "right", 14)}${icon("folder", 17)}<span>${escapeText(f.value)}</span><small>${escapeText(f.name)}</small>
        </button>
        <div class="children" ${open ? "" : "hidden"}>${branch(f, key)}</div>
      </div>`;
    }).join("");
    return items + folders;
  }
  const html = branch(buildTree(layout, term), "");
  $("#tree").innerHTML = html || `<div class="empty">一致するシナリオがありません。${button("clear", "検索をクリア", "", "quiet")}</div>`;
  $("#total").textContent = count;
  $("#historyCount").textContent = runs.length || "";
  $("#catalog").inert = busy();
}

function renderHeading() {
  const path = run ? run.path : groupsFor(layout, scenario.id);
  $("#breadcrumbs").innerHTML = path.map(f => escapeText(f.value) + icon("right", 12)).join("") +
    escapeText((path.at(-1)?.name ?? "") + "シナリオ") + `<span class="id">${scenario.id}</span>`;
  $("#title").textContent = scenario.title;
  $("#goal").textContent = scenario.goal;
  $("#historyTab").disabled = busy();
  $("#specTab").disabled = busy();
  $(".show-catalog").disabled = busy();
  const active = phase === "running";
  let controls;
  if (busy()) {
    const running = autoRunning() ? '<span class="live">実行中</span>' :
      button(active ? "pause" : "resume", active ? "一時停止" : "再開", active ? "pause" : "play", "primary");
    controls = `<span class="mode-text">${modeLabel[mode]}</span>` +
      (phase === "waiting" ? `<span class="checking">${icon("eye")}目視確認待ち</span>` : running) +
      iconButton("stop", "stop", "実行を中断");
  } else if (phase === "review") {
    controls = button("history", "実行履歴", "history") + button("spec", "仕様書に戻る", "back") +
      button("start", "再実行", "reset", "primary");
  } else {
    controls = `<label class="mode-select">${icon(mode === "guided" ? "people" : "auto")}
      <select id="mode" aria-label="実行モード">
        <option value="guided" ${mode === "guided" ? "selected" : ""}>${modeLabel.guided}</option>
        <option value="auto" ${mode === "auto" ? "selected" : ""}>${modeLabel.auto}</option>
      </select>${icon("down", 14)}</label>` +
      button("start", "テストを実行", "play", "primary");
  }
  $("#actions").innerHTML = controls;
  if ($('[data-action="start"]')) $('[data-action="start"]').disabled = phase !== "review" && !videoReady;
  $("#result").innerHTML = phase === "review" ? runBanner() : "";
  $("#workspace").dataset.phase = phase;
  $("#editGroups").hidden = phase !== "read";
}

function runBanner() {
  const info = summary(run);
  return `<div class="run-banner">
    <strong class="badge ${info.status}">${statusText[info.status]}</strong>
    <span>${dateText(run.started)}</span><span>${modeLabel[run.mode]}</span>
    <span>画面の自動確認 <b>${info.auto} / ${testCount(scenario)}</b></span>
    ${run.mode === "guided" ? `<span>目視判定 ${verdictSummary(info, scenario)}</span>` : ""}
    ${run.database ? `<button data-action="database" class="db-jump ${run.database.differences.length ? "ng" : ""}">${icon("database",14)}DB照合${run.failure?.kind === "verify" && run.results.length < scenario.steps.length ? "で停止" : ""}　${run.database.differences.length ? "差分 " + run.database.differences.length + "件" : "全件一致"}${icon("right",13)}</button>` : ""}
    ${run.failure && run.failure.kind !== "verify" ? `<button type="button" class="flow-error" data-part="${run.failure.part}">${run.failure.owner}　${procedureNames[run.failure.kind]}で停止　詳細${icon("right", 13)}</button>` : ""}
    ${button("export", "結果を保存", "download", "quiet")}
  </div>`;
}

function verdictSummary(info, target) {
  const breakdown = [
    [info.rejected, "不合格", "red"], [info.skipped, "未判定", "amber"]
  ].filter(([number]) => number).map(([number, text, style]) =>
    `<span class="breakdown ${style}">${text} ${number}件</span>`).join("");
  return `<b>${info.confirmed} / ${testCount(target) + (target.verification ? 1 : 0)}</b>${breakdown}`;
}

function observationTable(record) {
  const { after, number, editable, canReview, canSendBack } = record.observed;
  const fields = after.page === "メニュー" ? [
    ["画面", after.page], ["操作する人", after.role], ["氏名", accountName(after.role)],
    ["メニュー項目", after.role === "承認者" ? "承認待ち一覧、決裁履歴" :
      after.image === "draftMenu" ? "自分の申請、下書きの続き" : "自分の申請、新規申請"]
  ] : [
    ["操作する人", after.role], ["申請状態", after.status], ["申請番号", number.replace("申請番号　", "") || "未発行"],
    ["品名", after.item || "空欄"], ["金額", after.amount ? Number(after.amount).toLocaleString("ja-JP") + "円" : "空欄"],
    ["購入理由", after.purpose], ["差し戻し理由", after.comment], ["エラー", after.error],
    ["申請内容", editable ? "編集可能" : "読み取り専用"], ["承認する", canReview ? "表示" : "非表示"],
    ...(canSendBack === undefined ? [] : [["差し戻す", canSendBack ? "表示" : "非表示"]])
  ];
  return `<dl>${fields.filter(([, value]) => value).map(([key, value]) =>
    `<dt>${key}</dt><dd>${escapeText(value)}</dd>`).join("")}</dl>`;
}

function resultCell(result, selected, detail, i) {
  if (!result) {
    const active = selected && (phase === "running" || phase === "paused");
    const label = active ? (phase === "paused" ? "一時停止" : "実行中") : "未実行";
    return `<span class="state ${active ? "active" : ""}">${icon(active ? "play" : "time", 14)}${label}</span>`;
  }
  const { status, skipped } = summary({ mode, results: [result] });
  const waiting = selected && phase === "waiting" && status === "pending";
  const label = waiting ? "目視待ち" : statusText[status];
  const symbol = { ok: "check", ng: "close", pending: "eye" }[status];
  const { after } = result.observed;
  const amount = after.amount && Number(after.amount).toLocaleString("ja-JP") + "円";
  const field = stepOf(scenario, i).field;
  const actual = result.finding ? result.finding.actual : after.page === "メニュー" ? after.role + "メニュー" : field ? after[field] : after.page || after.error || [after.status, amount].filter(Boolean).join("　");
  const showValues = phase === "review" && !detail;
  return `<span class="state ${status}">${icon(symbol, 14)}${label}</span>
    <p class="actual">${escapeText(actual)}</p>
    ${!result.automated ? '<p class="failed">自動確認失敗</p>' : waiting ? '<p class="auto-ok">自動確認済み</p>' :
      skipped ? `<p>目視未判定 ${skipped}件</p>` : ""}
    ${showValues ? `<button class="values-link" data-record="${i}" aria-label="手順 ${scenario.numbers[i]} の結果の詳細">詳細${icon("right", 12)}</button>` : ""}`;
}

function checkChoices(n) {
  return `<div class="choices" role="group" aria-labelledby="check-label-${n}">
    ${Object.entries(verdictName).map(([key, name]) =>
      `<button type="button" class="${verdictColor[key]}" data-verdict="${key}">${name}</button>`).join("")}
  </div>`;
}

function lifecycleRows(feature, call, settings, after, detail) {
  const actions = after ? feature.aftercare : feature.preparations;
  return actions.map(action => {
    const kind = action.kind;
    const clip = kind === "account" && call && call.first < call.menuStep;
    const enabled = !call || settings[kind][call.id];
    const event = run?.procedures.find(e => e.kind === kind && (!call || e.part === call.id));
    const label = action.title ?? (kind === "account" ? accountName(action.role) + "に切り替える" : "DBを初期化する");
    const title = clip && !detail ? `<button type="button" data-step="${call.first - 1}" ${busy() ? "disabled" : ""}>${label}</button>` : label;
    return `<tr class="${clip && index === call.first - 1 ? "current-prep" : ""}"><th colspan="3"><span class="prep-tag">${after ? "事後処理" : "事前準備"}</span> ${title}</th>
      <td>${event ? partBadge(event.status) : !enabled ? partBadge("skip") : run ? "未実行" : "自動実行"}</td></tr>`;
  }).join("");
}

function stepTable(detail = false) {
  const groups = run ? run.stepGroups : stepGroupsFor(scenario);
  const settings = flowSettings();
  const rows = scenario.steps.map((key, i) => {
    const step = sample.steps[key];
    const selected = view !== "database" && index === i;
    const result = run?.results[i];
    const asking = !detail && selected && phase === "waiting";
    const group = groups.find(g => g.first <= i + 1 && i + 1 <= g.last);
    const groupId = (detail ? "detail-" : "") + "group-" + group?.first;
    const part = scenario.parts[stepPart(scenario, i + 1)];
    const feature = part.kind === "call" && scenarioById(part.owner);
    const target = feature || scenario;
    const call = feature ? part : null;
    const before = i + 1 === (call?.first ?? 1) ? lifecycleRows(target, call, settings, false, detail) : "";
    const after = i + 1 === (call?.last ?? scenario.steps.length) ? lifecycleRows(target, call, settings, true, detail) : "";
    const switching = feature && i + 1 < part.menuStep;
    const featureHeading = feature && part.first === i + 1 ? `<tbody class="feature-heading"><tr>
      <th colspan="4"><div>${icon("folder", 16)}<span>${escapeText(feature.path.at(-1))}</span>
        ${icon("right", 13)}<small>${feature.id}</small>${escapeText(feature.title)}
        <button type="button" class="prep-summary" data-part="${part.id}" ${busy() || detail ? "disabled" : ""}>
          ${icon("tune",13)}${preparationLabel(part, settings)}
        </button></div></th>
    </tr></tbody>` : "";
    const prefix = featureHeading + (before ? `<tbody class="lifecycle${switching && selected ? " selected" : ""}">${before}</tbody>` : "");
    if (switching) return prefix;
    const groupHeading = group?.first === i + 1 ? `<tbody class="step-group"><tr>
      <th colspan="4"><div>${icon("layers", 16)}<span id="${groupId}">${escapeText(group.name)}</span>
        <small>手順 ${scenario.numbers[group.first - 1]}${group.last === group.first ? "" : "〜" + scenario.numbers[group.last - 1]}</small></div></th>
    </tr></tbody>` : "";
    const heading = detail
      ? `<div class="step-title">${step.title}</div>`
      : `<button class="step-title" data-step="${i}" ${busy() ? "disabled" : ""} ${selected ? 'aria-current="step"' : ""}>${step.title}</button>`;
    return `${prefix}${groupHeading}<tbody class="step${feature ? " feature-step" : ""}${selected && !detail ? " selected" : ""}" ${group ? `aria-labelledby="${groupId}"` : ""}>
      <tr>
        <th scope="rowgroup" class="step-number"><span class="num">${scenario.numbers[i]}</span></th>
        <th scope="rowgroup" class="operation">
          ${heading}<p>${escapeText(step.action)}</p>
        </th>
        <td class="expected" ${asking ? 'id="check-label-0"' : ""}>${step.expected}</td>
        <td class="outcome">${resultCell(result, selected, detail, i)}${asking ? checkChoices(0) : ""}</td>
      </tr>
      ${result?.comment && detail ? `<tr class="comment-row"><td colspan="4">判定コメント　${escapeText(result.comment)}</td></tr>` : ""}
    </tbody>${verificationRow(i + 1, detail)}${after ? `<tbody class="lifecycle">${after}</tbody>` : ""}`;
  }).join("");
  return `<table class="procedure" aria-label="テスト手順">
    <colgroup><col class="number-col"><col class="action-col"><col><col class="result-col"></colgroup>
    <thead><tr><th scope="col">番号</th><th scope="col">操作</th><th scope="col">期待値</th><th scope="col">結果</th></tr></thead>
    ${rows}
  </table>`;
}

function renderSteps(scroll = false) {
  renderFlow();
  $("#stepCount").textContent = view === "database" ? "手順 " + (index + 1) + " の後" : scenario.numbers[index] ? scenario.numbers[index] + " / " + testCount(scenario) : "事前準備";
  const area = $("#steps");
  area.innerHTML = stepTable();
  if (scroll) {
    const selected = area.querySelector(".verification-row.selected, .step.selected, .lifecycle.selected");
    const head = area.querySelector("thead").offsetHeight;
    let start = selected;
    while (start.previousElementSibling.matches(".step-group,.feature-heading,.lifecycle")) start = start.previousElementSibling;
    const top = start.getBoundingClientRect().top - area.getBoundingClientRect().top;
    const bottom = selected.getBoundingClientRect().bottom - area.getBoundingClientRect().top;
    if (top < head || bottom > area.clientHeight) area.scrollTop += top - head;
  }
}

function renderContext() {
  const step = stepOf(scenario, index);
  const part = scenario.parts[stepPart(scenario, index + 1)];
  let content;
  if (busy()) {
    const label = phase === "waiting" ? "目視確認" : phase === "running" ? "実行中" : "一時停止中";
    content = `<span class="live ${phase}">${label}</span>${scenario.numbers[index] ? "手順 " + scenario.numbers[index] : "事前準備"}　${step.title}`;
  } else if (part.kind === "call" && index + 1 < part.menuStep && !flowSettings().account[part.id]) {
    content = "この切り替えは省略します。標準手順の参考映像を表示しています。";
  } else if (phase === "review") {
    const result = run.results[index];
    content = result ?
      `${icon("time", 16)}${timeText(result.startSeconds)} – ${timeText(result.endSeconds)}<span class="divider"></span>${result.preparation ? "事前準備・判定なし" : result.automated ? icon("check", 16) + "自動確認済み" : "自動確認失敗"}　${dateText(result.completed)}`
      : "未実行の手順です。参考用のサンプル画面を表示しています。";
  } else {
    content = `${icon(mode === "guided" ? "people" : "auto", 17)}
      ${mode === "guided" ? "事前準備と事後処理は自動で進み、テスト本体とDB照合で判定を待ちます。" : "自動モードでは、画面の値と実行条件から自動で合否を判定します。"}`;
  }
  $("#context").innerHTML = content;
  if (phase !== "review") $("#viewTitle").textContent = busy() ? "実行画面" : "画面プレビュー";
}

function renderGate() {
  const panel = $("#decision");
  if (phase !== "waiting") {
    panel.replaceChildren();
    return;
  }
  const title = view === "database" ? "DB照合結果の確認" : `手順 ${scenario.numbers[index]} の確認`;
  panel.innerHTML = `<div id="gate">
    <h3>${icon("eye")}${title} <span>${run.failure ? "差分があるため判定後に不合格で終了します" : "合格・不合格を選ぶと次に進みます"}</span></h3>
    <input id="comment" type="text" placeholder="コメント（任意・判定前に入力）" aria-label="判定コメント" maxlength="240">
  </div>`;
  $("#announce").textContent = title + "をお願いします。";
}

function judge(verdict) {
  if (phase !== "waiting") return;
  const record = view === "database" ? run.database : run.results[index];
  record.checks[0].verdict = verdict;
  record.comment = $("#comment").value.trim();
  record.judged = Date.now();
  movie.pause();
  advanceRun();
}

function refresh(scroll = false) {
  renderHeading();
  renderGate();
  renderSteps(scroll);
  renderContext();
  renderPlayer();
}

function evidenceVerdicts(result) {
  if (result.preparation) return '<span class="state">事前準備・判定なし</span>';
  const auto = result.automated ? "ok" : "ng";
  const manual = result.checks[0];
  return `<span class="state ${auto}">${icon(auto === "ok" ? "check" : "close", 14)}${result.finding ? escapeText(result.finding.automatedSubject) + "（自動）" : "自動確認　"}${verdictName[auto]}</span>
    ${manual ? `<span class="state ${manual.verdict ?? "pending"}">${icon("eye", 14)}${result.finding ? escapeText(result.finding.manualSubject) + "（目視）" : "目視判定　"}${verdictName[manual.verdict] ?? "未判定"}</span>` : ""}`;
}

function evidenceComparison(result) {
  const issue = result.finding;
  if (!issue) return "";
  return `<div class="finding">
    <h3>${icon("flag", 16)}${escapeText(issue.title)}</h3>
    <dl><dt>期待値</dt><dd>${escapeText(issue.expected)}</dd>
      <dt>実際</dt><dd>${escapeText(issue.actual)}</dd></dl>
  </div>`;
}

function renderEvidence(panel) {
  panel.scrollTop = 0;
  const result = run.results[index];
  const heading = $("#viewTitle");
  heading.textContent = "実行記録";
  if (!result) {
    panel.textContent = "この手順は実行されていません。";
    return;
  }
  const number = scenario.numbers[index];
  heading.textContent = `実行記録　${result.owner} ｜ ${number ? "手順 " + number : "事前準備"}`;
  const negative = result.checks.some(c => c.verdict === "ng");
  const comment = result.comment ? `<p class="review-note${negative ? " rejected" : ""}"><b>判定コメント</b>${escapeText(result.comment)}</p>` : "";
  panel.innerHTML = `<div class="review-verdicts">${evidenceVerdicts(result)}</div>
    ${evidenceComparison(result)}
    ${result.finding ? "" : comment}
    ${result.movie ? `<div class="evidence-tools">
      <div class="switch" role="group" aria-label="証跡の表示">
        <button data-proof="before">操作前</button>
        <button data-proof="after">操作後</button>
        <button data-proof="movie">${icon("film",14)}動画</button>
      </div>
      <button class="zoom-proof">${icon("expand",14)}拡大</button>
    </div><div class="proof-frame"></div>` : '<p class="no-proof">このシナリオでは画像・動画を保存していません。</p>'}
    ${result.finding ? comment : ""}
    <details ${result.movie ? "" : "open"}><summary>操作後の画面から取得した値</summary>${observationTable(result)}</details>`;
  if (!result.movie) return;
  const frame = panel.querySelector(".proof-frame");
  const tabs = panel.querySelectorAll("[data-proof]");
  const zoom = panel.querySelector(".zoom-proof");
  function display(type) {
    for (const tab of tabs) tab.setAttribute("aria-pressed", tab.dataset.proof === type);
    zoom.hidden = type === "movie";
    if (type === "movie") {
      const start = result.finding ? result.startSeconds + (result.endSeconds - result.startSeconds) * 0.8 : result.startSeconds;
      frame.innerHTML = `<video controls muted playsinline preload="auto" aria-label="操作動画" src="${result.movie}#t=${start}"></video>`;
      return;
    }
    const label = type === "after" ? "操作後" : "操作前";
    const area = type === "after" && result.finding?.region;
    const marker = area ? `<span class="missing-control" style="left:${area.x}%;top:${area.y}%;width:${area.width}%;height:${area.height}%"></span>` : "";
    const picture = `<div class="proof-image"><img alt="${escapeText(result.title)}・${label}" src="${result[type]}">${marker}</div>
      ${area ? '<div class="marker-note">赤い点線はボタンが表示されるはずの位置です。</div>' : ""}`;
    frame.innerHTML = picture;
    zoom.onclick = () => openDialog(result.title + "　" + label, `<div class="dialog-body">${picture}</div>`, "proof-dialog");
  }
  for (const tab of tabs) tab.onclick = () => display(tab.dataset.proof);
  display("after");
}

function renderPlayer() {
  const panel = $("#evidence");
  panel.replaceChildren();
  panel.hidden = phase !== "review" || view === "database";
  $("#viewer").classList.toggle("recording", phase === "review");
  const comparing = view === "database";
  $("#viewer").classList.toggle("comparing", comparing);
  $("#database").hidden = !comparing;
  if (comparing) return renderDatabase();
  if (phase === "review") return renderEvidence(panel);
  const step = stepOf(scenario, index);
  const moving = view === "movie";
  movie.hidden = !moving;
  const still = $("#still");
  still.hidden = moving;
  const openItem = $("#openItem");
  const nextIndex = view === "before" ? index : index + 1;
  const next = stepOf(scenario, nextIndex);
  const from = next && sample.views[next.from];
  const to = next && sample.views[next.to];
  openItem.hidden = moving || phase !== "read" || !(from?.page || to?.image);
  if (!openItem.hidden) {
    openItem.className = to.image ? (from.image ? "switch-role" : "back-menu") :
      from.image ? (from.image === "draftMenu" ? "menu-draft" : "menu-list") : next.from === "home" ? "new-request" : "";
    openItem.title = openItem.ariaLabel = next.title;
    openItem.onclick = () => {
      view = "after";
      selectStep(nextIndex);
    };
  }
  if (!moving) {
    still.src = stillPath(view === "before" ? step.from : step.to) + "?v=menu1";
    still.alt = step.title + (view === "before" ? "の操作前" : "の操作後");
  }
  for (const tab of $$("[data-view]")) {
    tab.setAttribute("aria-pressed", tab.dataset.view === view);
    tab.disabled = phase === "running" || phase === "paused" || (!videoReady && tab.dataset.view === "movie");
  }
  const seek = $("#seek");
  seek.disabled = busy() || !videoReady;
  seek.max = duration();
  $("#duration").textContent = timeText(duration());
  $("#chapters").innerHTML = scenario.steps.map(() => "<i></i>").join("");
  $('[data-action="prev"]').disabled = busy() || index === 0;
  $('[data-action="next"]').disabled = busy() || index === scenario.steps.length - 1;
  updatePlay();
  position();
}

function updatePlay() {
  const play = $("#play");
  play.hidden = autoRunning();
  play.disabled = !videoReady;
  play.title = play.ariaLabel = movie.paused ? (phase === "waiting" ? "この手順を再生" : "再生") : "一時停止";
  play.innerHTML = icon(movie.paused ? "play" : "pause", 16);
}

function position() {
  const now = view === "movie" ? movie.currentTime : (index + Number(view === "after")) * seconds;
  $("#time").textContent = timeText(now);
  $("#seek").value = now;
  $("#timeline").style.setProperty("--played", now / duration() * 100 + "%");
}

function setView(type) {
  movie.pause();
  if (type === "movie") movie.currentTime = index * seconds;
  view = type;
  renderPlayer();
}

function selectStep(i, scroll = true) {
  if (busy()) return;
  movie.pause();
  index = i;
  if (view === "database") {
    view = "after";
    const url = new URL(location.href);
    url.searchParams.delete("db");
    history.replaceState(null, "", url);
  }
  if (view === "movie") movie.currentTime = index * seconds;
  renderSteps(scroll);
  renderPlayer();
  renderContext();
}

function stepAt(time) {
  return Math.min(scenario.steps.length - 1, Math.floor(time / seconds));
}

function syncPlayer() {
  const current = stepAt(movie.currentTime);
  if (index !== current) {
    index = current;
    renderSteps(true);
    renderPlayer();
    renderContext();
  }
  position();
}

function playToggle() {
  if (phase === "review" || view === "database" || !videoReady || autoRunning()) return;
  if (phase === "running") return pauseRun();
  if (phase === "paused") return resumeRun();
  if (!movie.paused) return movie.pause();
  if (view !== "movie" || phase === "waiting") setView("movie");
  if (movie.ended) movie.currentTime = 0;
  playMovie();
}

async function playMovie() {
  try {
    await movie.play();
  } catch (error) {
    if (error.name === "AbortError") return;
    if (phase === "running") pauseRun();
    notify("動画を再生できません。media フォルダーの動画を確認してください。");
  }
}

let animation;
function tick() {
  if (view !== "movie") return;
  position();
  if (phase === "running" || phase === "waiting") {
    if (movie.currentTime >= (index + 1) * seconds || movie.ended) {
      if (phase === "waiting") {
        setView("after");
      } else {
        completeStep(run, scenario, index);
        if (run.results[index].checks.length) {
          phase = "waiting";
          if ($("#viewer").classList.contains("enlarged")) commands.expand();
          setView("after");
          refresh(true);
        } else {
          advanceRun();
        }
      }
      return;
    }
  } else if (!busy()) syncPlayer();
  if (!movie.paused) animation = requestAnimationFrame(tick);
}

movie.onplay = () => {
  updatePlay();
  cancelAnimationFrame(animation);
  animation = requestAnimationFrame(tick);
};
movie.onpause = () => { updatePlay(); cancelAnimationFrame(animation); };
movie.onended = () => {
  if (!movie.ended) return;
  updatePlay();
  tick();
};
$("#speed").onchange = event => { movie.playbackRate = Number(event.target.value); };
$("#seek").oninput = event => {
  if (busy()) return;
  movie.pause();
  view = "movie";
  movie.currentTime = Number(event.target.value);
  syncPlayer();
  renderPlayer();
};

// HTTP の配信元が部分取得に対応していなくても、動画全体を読み込めば手順の先頭へ移動できる。
// 直接開いたファイルは、ブラウザーの動画プレーヤーがローカルで読み取る。
async function loadVideo(path) {
  videoRequest?.abort();
  const request = videoRequest = new AbortController();
  videoReady = false;
  if (movie.src.startsWith("blob:")) URL.revokeObjectURL(movie.src);
  movie.removeAttribute("src");
  movie.load();
  if (!path) return;
  try {
    let source = path;
    if (location.protocol !== "file:") {
      const response = await fetch(path, { signal: request.signal });
      if (!response.ok) throw new Error(response.statusText);
      const data = await response.blob();
      if (request.signal.aborted) return;
      source = URL.createObjectURL(data);
    }
    movie.src = source;
  } catch (error) {
    if (error.name !== "AbortError") notify("操作動画を読み込めませんでした。");
  }
}

movie.onloadedmetadata = () => {
  videoReady = true;
  $('[data-action="start"]').disabled = false;
  movie.playbackRate = Number($("#speed").value);
  renderPlayer();
};
movie.onerror = () => notify("動画を開けません。サンプル一式を展開してから開いてください。");

function loadScenario(next, record = null) {
  movie.pause();
  cancelAnimationFrame(animation);
  run = record;
  phase = record ? "review" : "read";
  if (record) mode = record.mode;
  scenario = next;
  index = record ? reviewIndex(record) : 0;
  view = !record && sample.views[stepOf(next, 0).from].page ? "before" : "after";
  databaseExample = record?.settings.example ?? "match";
  rowFilter = "";
  const path = "media/" + scenario.id + ".webm?v=menu1";
  if (!record) {
    $("#download").href = path;
    loadVideo(path);
  }
  $("#download").download = scenario.id + ".webm";
  $("#steps").scrollTop = 0;
  document.title = scenario.id + " " + scenario.title + " ｜ SpecRipresa";
  if (location.hash.slice(1) !== next.id || location.search.includes("db=")) {
    const url = new URL(location.href);
    url.searchParams.delete("db");
    url.hash = record?.sampleRecord ? "sample" : next.id;
    history.replaceState(null, "", url);
  }
  showWorkspace();
  renderTree();
  showResult();
}

function startRun() {
  if (phase === "review") {
    movie.addEventListener("loadedmetadata", startRun, { once: true });
    loadScenario(scenario);
    return;
  }
  movie.pause();
  index = 0;
  phase = "running";
  run = newRun(scenario, mode, layout, stepGroupsFor(scenario), executionSettings(scenario, savedSettings));
  if (scenario.verification) run.settings.example = databaseExample;
  if (!prepareNextStep(run, scenario)) return finishRun(false);
  $("#workspace").classList.remove("drawer");
  renderTree();
  setView("movie");
  refresh(true);
  playMovie();
}

function advanceRun() {
  if (!prepareNextStep(run, scenario)) return finishRun(false);
  if (run.database?.checks?.[0].verdict === null) {
    phase = "waiting";
    return openDatabase();
  }
  index++;
  phase = "running";
  view = "movie";
  if (movie.paused && stepAt(movie.currentTime) !== index) movie.currentTime = index * seconds;
  refresh(true);
  if (movie.paused) playMovie();
  else animation = requestAnimationFrame(tick);
}

function pauseRun() {
  movie.pause();
  phase = "paused";
  renderHeading();
  renderSteps();
  renderContext();
}

function resumeRun() {
  phase = "running";
  renderHeading();
  renderSteps();
  renderContext();
  playMovie();
}

function showResult() {
  if (run) {
    loadVideo(null);
    $("#still").removeAttribute("src");
    $("#download").removeAttribute("href");
  }
  if (run?.database && (run.database.differences.length || (run.database.checks && run.database.checks[0].verdict !== "ok"))) openDatabase();
  else refresh(true);
}

function finishRun(stopped) {
  movie.pause();
  cancelAnimationFrame(animation);
  cleanupRun(run, scenario);
  run.ended = Date.now();
  run.stopped = stopped;
  phase = "review";
  index = reviewIndex(run);
  if ($("#viewer").classList.contains("enlarged")) commands.expand();
  retainErrorMedia(run);
  runs.unshift(run);
  localStorage.setItem(historyKey, JSON.stringify(runs.filter(record => !record.sampleRecord)));
  view = "after";
  renderTree();
  showResult();
  $("#announce").textContent = "実行結果　" + statusText[summary(run).status];
}
