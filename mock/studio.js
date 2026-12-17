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
function defaultGroups(target) {
  if (target.preparations) return target.stepGroups;
  return target.parts.filter(p => p.kind === "call").flatMap(p =>
    stepGroupsFor(scenarioById(p.owner)).map(g => ({
      name: g.name, first: p.menuStep + g.first - 1, last: p.menuStep + g.last - 1
    })));
}
const stepGroupsFor = target => savedGroups[target.id] ?? defaultGroups(target);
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
let mode = "auto";
let phase = "read"; // read / running / paused / waiting / review
let run = null;
let view = "after";
const movie = $("#movie");
let videoRequest;
let videoReady = false;
const seconds = sample.secondsPerStep;
const duration = () => scenario.steps.length * seconds;
const busy = () => ["running", "paused", "waiting"].includes(phase);
const autoRunning = () => phase === "running" && run.mode === "auto";
const folderState = new Map();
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
  const activePath = groupsFor(layout, scenario.id);
  function branch(node, parent, depth = 0, onPath = true) {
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
      const active = onPath && activePath[depth]?.value === f.value && activePath[depth].name === f.name;
      const open = term || (folderState.get(key) ?? active);
      return `<div class="folder">
        <button data-folder="${key}" aria-expanded="${Boolean(open)}" title="${escapeText(f.name)}">
          ${icon(open ? "down" : "right", 14)}${icon("folder", 17)}<span>${escapeText(f.value)}</span>
        </button>
        <div class="children" ${open ? "" : "hidden"}>${branch(f, key, depth + 1, active)}</div>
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
  $("#scenarioId").textContent = scenario.id;
  $("#title").textContent = scenario.title;
  $("#historyTab").disabled = busy();
  const review = phase === "review";
  $(review ? "#historyTab" : "#specTab").setAttribute("aria-current", "page");
  $(review ? "#specTab" : "#historyTab").removeAttribute("aria-current");
  $("#specTab").disabled = busy();
  $(".show-catalog").disabled = busy();
  const active = phase === "running";
  let controls;
  if (busy()) {
    const running = autoRunning() ? '<span class="live">実行中</span>' :
      button(active ? "pause" : "resume", active ? "一時停止" : "再開", active ? "pause" : "play", "primary");
    controls = `<span class="mode-text" title="${modeLabel[run.mode]}">${icon(run.mode === "guided" ? "people" : "auto")}</span>` +
      (phase === "waiting" ? `<span class="checking">${icon("eye")}判定待ち</span>` : running) +
      iconButton("stop", "stop", "実行を中断");
  } else if (phase === "review") {
    controls = iconButton("export", "download", "結果を保存") +
      button("start", "再実行", "reset", "primary");
  } else {
    controls = `<label class="mode-select">${icon(mode === "guided" ? "people" : "auto")}
      <select id="mode" aria-label="実行モード">
        <option value="guided" ${mode === "guided" ? "selected" : ""}>${modeLabel.guided}</option>
        <option value="auto" ${mode === "auto" ? "selected" : ""}>${modeLabel.auto}</option>
      </select>${icon("down", 14)}</label>` +
      button("start", "実行", "play", "primary");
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
    <strong class="badge ${info.status}" title="${dateText(run.started)}　${modeLabel[run.mode]}">${statusText[info.status]}</strong>
    ${run.database ? `<button data-action="database" class="db-jump ${run.database.differences.length ? "ng" : ""}">${icon("database",14)}DB照合${run.failure?.kind === "verify" && run.results.length < scenario.steps.length ? "で停止" : ""}　${run.database.differences.length ? "差分 " + run.database.differences.length + "件" : "全件一致"}${icon("right",13)}</button>` : ""}
    ${run.failure && run.failure.kind !== "verify" ? `<button type="button" class="flow-error" data-part="${run.failure.part}">${run.failure.owner}　${procedureNames[run.failure.kind]}で停止${icon("right", 13)}</button>` : ""}
  </div>`;
}

function verdictSummary(info) {
  return [
    [info.confirmed - info.rejected, "合格", "green"],
    [info.rejected, "不合格", "red"], [info.skipped, "未判定", "amber"]
  ].filter(([number]) => number).map(([number, text, style]) =>
    `<span class="breakdown ${style}">${text} ${number}</span>`).join("") || "—";
}

function observationTable(record) {
  const { after, number, editable, canReview, canSendBack } = record.observed;
  const fields = after.page && after.page !== "メニュー" ? [
    ["画面", after.page], ["利用者", accountName(after.role)],
    ...(number ? [
      ["申請番号", number.replace("申請番号　", "")], ["品名", after.item],
      ["金額", yen(after.amount)], ["申請状態", after.status]
    ] : [["新規申請", "表示"]])
  ] : after.page === "メニュー" ? [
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
    if (!active) return '<span class="idle-mark" title="未実行" aria-label="未実行">—</span>';
    const label = phase === "paused" ? "一時停止" : "実行中";
    return `<span class="state active">${icon("play", 14)}${label}</span>`;
  }
  const { status } = summary({ mode: run.mode, results: [result] });
  const waiting = selected && phase === "waiting" && status === "pending";
  const label = status === "pending" && run.stopped ? "未判定" : statusText[status];
  const symbol = { ok: "check", ng: "close", pending: "eye" }[status];
  const { after } = result.observed;
  const amount = after.amount && Number(after.amount).toLocaleString("ja-JP") + "円";
  const field = stepOf(scenario, i).field;
  const actual = result.finding?.actual || (field ? after[field] : after.page === "メニュー" ? after.role + "メニュー" :
    after.page && !result.observed.number ? "＋ 新規申請" : after.error || [after.status, amount].filter(Boolean).join("　"));
  const compact = status === "ok" && !detail && !selected;
  const badge = `<span class="state ${status}${compact ? " compact" : ""}" title="${label}">${icon(symbol, 15)}<span${compact ? ' class="sr-only"' : ""}>${label}</span></span>`;
  const verdict = phase === "review" && !detail
    ? `<button class="result-link" data-record="${i}" title="結果の詳細" aria-label="手順 ${scenario.numbers[i]}　${label}の詳細">${badge}${icon("right", 13)}</button>` : badge;
  return `${waiting ? "" : verdict}
    ${!compact ? `<p class="actual">${escapeText(actual)}</p>` : ""}
    ${!result.automated ? '<p class="failed">自動確認失敗</p>' : ""}`;
}

function checkChoices(n) {
  return `<div class="choices" role="group" aria-labelledby="check-label-${n}">
    ${Object.entries(verdictName).map(([key, name]) =>
      `<button type="button" class="${verdictColor[key]}" data-verdict="${key}">${name}</button>`).join("")}
  </div>`;
}

function procedureState(event, enabled) {
  const status = event?.status ?? (!enabled ? "skip" : run ? "idle" : "auto");
  const caption = status === "auto" ? "自動実行" : flowLabels[status];
  const symbol = { ok: "tick", skip: "skip", auto: "play", idle: "time", ng: "close" }[status];
  return `<span class="setup-state ${status}" title="${caption}">${icon(symbol, 14)}${status === "skip" || status === "ng" ? caption : `<span class="sr-only">${caption}</span>`}</span>`;
}

function quoteRow(after, settings, detail) {
  const part = scenario.parts.find(p => p.kind === "db" && p.after === after);
  if (!part) return "";
  const update = settings.updates[part.id];
  const event = run?.procedures.find(e => e.part === part.id);
  const label = "見積金額を登録する" + (update.enabled ? "　" + yen(update.amount) : "");
  return `<tbody class="lifecycle"><tr>
    <th class="phase-label">準備</th>
    <th colspan="2">${detail || busy() ? label : `<button data-part="${part.id}">${label} ${icon("right", 12)}</button>`}</th>
    <td>${procedureState(event, update.enabled)}</td>
  </tr></tbody>`;
}

function lifecycleRows(feature, call, settings, after, detail) {
  const actions = after ? feature.aftercare : feature.preparations;
  return actions.map((action, order) => {
    const kind = action.kind;
    const clip = kind === "account" && call && call.first < call.menuStep;
    const enabled = !call || settings[kind][call.id];
    const event = run?.procedures.find(e => e.kind === kind && (!call || e.part === call.id));
    const label = action.title ?? (kind === "account" ? accountName(action.role) + "に切り替える" : "DBを初期化する");
    const title = clip && !detail ? `<button type="button" data-step="${call.first - 1}" ${busy() ? "disabled" : ""}>${label}</button>` : label;
    return `<tr class="${clip && index === call.first - 1 ? "current-prep" : ""}">
      ${order === 0 ? `<th class="phase-label" rowspan="${actions.length}">${after ? "事後" : "事前"}</th>` : ""}
      <th colspan="2">${title}</th>
      <td>${procedureState(event, enabled)}</td></tr>`;
  }).join("");
}

function stepTable(detail = false) {
  const groups = run ? run.stepGroups : stepGroupsFor(scenario);
  const settings = flowSettings();
  const rows = scenario.steps.map((key, i) => {
    const step = sample.steps[key];
    const selected = view !== "database" && view !== "failure" && index === i;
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
    const category = feature && (run ? run.categories?.[feature.id] ?? feature.path.at(-1) : groupsFor(layout, feature.id).at(-1)?.value);
    const featureHeading = feature && part.first === i + 1 ? `<tbody class="feature-heading"><tr>
      <th colspan="4"><div>${category ? `${icon("folder", 16)}<span>${escapeText(category)}</span>${icon("right", 13)}` : ""}<small>${feature.id}</small>${escapeText(feature.title)}
        ${busy() || detail ? "" : `<button type="button" class="prep-summary icon" data-part="${part.id}" title="${feature.id} の${run ? "処理記録" : "実行設定"}" aria-label="${feature.id} の${run ? "処理記録" : "実行設定"}">${icon(run ? "history" : "tune",15)}</button>`}</div></th>
    </tr></tbody>` : "";
    const prefix = featureHeading + (before ? `<tbody class="lifecycle${switching && selected ? " selected" : ""}">${before}</tbody>` : "");
    if (switching) return prefix;
    const groupHeading = group?.first === i + 1 ? `<tbody class="step-group"><tr>
      <th colspan="4"><div>${icon("layers", 16)}<span id="${groupId}">${escapeText(group.name)}</span>
      </div></th>
    </tr></tbody>` : "";
    const operation = (step.field || key === "submit" || key === "missingItem") ? step.title : step.action;
    const text = escapeText(operation.replace(/。$/, ""));
    const heading = detail
      ? `<div class="step-title">${escapeText(step.title)}</div><p>${escapeText(step.action)}</p>`
      : `<button class="step-title" data-step="${i}" ${busy() ? "disabled" : ""} ${selected ? 'aria-current="step"' : ""}>${text}</button>
        ${step.field ? `<p>${escapeText(step.action)}</p>` : ""}`;
    return `${prefix}${groupHeading}<tbody class="step${feature ? " feature-step" : ""}${selected && !detail ? " selected" : ""}${view === "failure" && index === i ? " failed-step" : ""}" ${group ? `aria-labelledby="${groupId}"` : ""}>
      <tr>
        <th scope="rowgroup" class="step-number"><span class="num">${scenario.numbers[i]}</span></th>
        <th scope="rowgroup" class="operation">
          ${heading}
        </th>
        <td class="expected" ${asking ? 'id="check-label-0"' : ""}>${step.expected}</td>
        <td class="outcome">${resultCell(result, selected, detail, i)}${asking ? checkChoices(0) : ""}</td>
      </tr>
      ${result?.comment && detail ? `<tr class="comment-row"><td colspan="4">判定コメント　${escapeText(result.comment)}</td></tr>` : ""}
    </tbody>${verificationRow(i + 1, detail)}${after ? `<tbody class="lifecycle">${after}</tbody>` : ""}${quoteRow(i + 1, settings, detail)}`;
  }).join("");
  return `<table class="procedure" aria-label="テスト手順">
    <colgroup><col class="number-col"><col class="action-col"><col><col class="result-col"></colgroup>
    <thead><tr><th scope="col">番号</th><th scope="col">操作</th><th scope="col">期待値</th><th scope="col">結果</th></tr></thead>
    ${rows}
  </table>`;
}

function renderSteps(scroll = false) {
  renderFlow();
  $("#workspace").classList.toggle("failure-view", view === "failure");
  $("#stepCount").textContent = view === "failure" ? "" : view === "database" ? "DB" : scenario.numbers[index] ? scenario.numbers[index] + " / " + testCount(scenario) : "事前準備";
  const area = $("#steps");
  area.innerHTML = stepTable();
  if (scroll) {
    const selected = view === "failure" ? area.querySelector(".step.failed-step") :
      area.querySelector(".verification-row.selected, .step.selected, .lifecycle.selected");
    const head = area.querySelector("thead").offsetHeight;
    let start = selected;
    while (start.previousElementSibling.matches(".step-group,.feature-heading,.lifecycle")) {
      if (start.matches(".feature-heading")) break;
      start = start.previousElementSibling;
    }
    const top = start.getBoundingClientRect().top - area.getBoundingClientRect().top;
    const bottom = selected.getBoundingClientRect().bottom - area.getBoundingClientRect().top;
    if (view === "failure" || top < head || bottom > area.clientHeight) area.scrollTop += Math.max(top - head, bottom - area.clientHeight);
  }
}

function renderGate() {
  const panel = $("#decision");
  if (phase !== "waiting") {
    panel.replaceChildren();
    return;
  }
  const title = view === "database" ? "DB照合結果の確認" : `手順 ${scenario.numbers[index]} の確認`;
  panel.innerHTML = `<div id="gate">
    ${run.failure ? '<h3>DB差分のため判定後に不合格で終了します</h3>' : ""}
    <input id="comment" type="text" placeholder="コメント（任意）" aria-label="判定コメント" maxlength="240">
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
  if (view === "failure") {
    const failure = run.failure;
    heading.textContent = "停止理由";
    panel.innerHTML = `<div class="finding"><h3>${icon("flag", 16)}${failure.owner}　${procedureNames[failure.kind]}で停止</h3>
      <p>${escapeText(failure.text)}</p></div>
      <button class="values-link" data-part="${failure.part}">処理記録を開く${icon("right",14)}</button>`;
    return;
  }
  if (!result) {
    panel.textContent = "この手順は実行されていません。";
    return;
  }
  const number = scenario.numbers[index];
  heading.textContent = `${result.owner}　${number ? "手順 " + number : "事前準備"}`;
  const negative = result.checks.some(c => c.verdict === "ng");
  const comment = result.comment ? `<p class="review-note${negative ? " rejected" : ""}"><b>判定コメント</b>${escapeText(result.comment)}</p>` : "";
  panel.innerHTML = `<div class="review-verdicts">${evidenceVerdicts(result)}</div>
    ${result.finding ? `<div class="finding"><h3>${icon("flag", 16)}${escapeText(result.finding.title)}</h3></div>` : ""}
    ${result.finding ? "" : comment}
    ${result.movie ? `<div class="evidence-tools">
      <div class="switch" role="group" aria-label="証跡の表示">
        <button data-proof="before">操作前</button>
        <button data-proof="after">操作後</button>
        <button data-proof="movie">${icon("film",14)}動画</button>
      </div>
      <button class="zoom-proof" title="拡大" aria-label="拡大">${icon("expand",16)}</button>
    </div><div class="proof-frame"></div>` : '<p class="no-proof">画像・動画なし</p>'}
    ${result.finding ? comment : ""}
    <details ${result.movie ? "" : "open"}><summary>取得値</summary>${observationTable(result)}</details>`;
  if (!result.movie) return;
  const frame = panel.querySelector(".proof-frame");
  const tabs = panel.querySelectorAll("[data-proof]");
  const zoom = panel.querySelector(".zoom-proof");
  function display(type) {
    for (const tab of tabs) tab.setAttribute("aria-pressed", tab.dataset.proof === type);
    zoom.hidden = type === "movie";
    if (type === "movie") {
      const start = result.finding ? result.startSeconds + (result.endSeconds - result.startSeconds) * 0.8 : result.startSeconds;
      const end = run.results.findLast(r => r.movie === result.movie).endSeconds;
      frame.innerHTML = `<video controls muted playsinline preload="auto" aria-label="操作動画" src="${result.movie}#t=${start},${end}"></video>`;
      const video = frame.querySelector("video");
      // 途中で停止した機能の未実行区間を、再生やシークで表示しない。
      video.onloadedmetadata = () => {
        if (end >= video.duration) return;
        const limit = end - 1 / 40; // 40fpsのサンプル動画で実行済みの最終フレーム
        video.onpause = video.onseeking = () => {
          if (video.currentTime > limit) video.currentTime = limit;
        };
        video.onplay = () => {
          if (video.currentTime >= limit) video.currentTime = 0;
          function stopAtEnd() {
            if (video.paused) return;
            if (video.currentTime >= limit) {
              video.pause();
              video.currentTime = limit;
            } else requestAnimationFrame(stopAtEnd);
          }
          requestAnimationFrame(stopAtEnd);
        };
      };
      return;
    }
    const label = type === "after" ? "操作後" : "操作前";
    const area = type === "after" && result.finding?.region;
    const marker = area ? `<span class="missing-control" role="img" aria-label="ボタンの表示位置" title="ボタンの表示位置" style="left:${area.x}%;top:${area.y}%;width:${area.width}%;height:${area.height}%"></span>` : "";
    const picture = `<div class="proof-image"><img alt="${escapeText(result.title)}・${label}" src="${result[type]}">${marker}</div>`;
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
  const part = scenario.parts[stepPart(scenario, index + 1)];
  const skipped = part.kind === "call" && index + 1 < part.menuStep && !flowSettings().account[part.id];
  $("#viewTitle").textContent = busy() ? "実行画面" : skipped ? "参考画面（省略）" : "プレビュー";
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
  if (view === "failure") view = "after";
  if (view === "database") {
    view = "after";
    const url = new URL(location.href);
    url.searchParams.delete("db");
    history.replaceState(null, "", url);
  }
  if (view === "movie") movie.currentTime = index * seconds;
  renderSteps(scroll);
  renderPlayer();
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
  if (next !== scenario) folderState.clear();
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

function startRun(previous = null) {
  if (phase === "review") {
    const record = run;
    loadScenario(scenario);
    movie.addEventListener("loadedmetadata", () => startRun(record), { once: true, signal: videoRequest.signal });
    return;
  }
  movie.pause();
  index = 0;
  phase = "running";
  const settings = previous ? structuredClone(previous.settings) : executionSettings(scenario, savedSettings);
  if (scenario.verification) {
    if (previous) databaseExample = settings.example;
    else settings.example = databaseExample;
  }
  run = newRun(scenario, previous?.mode ?? mode, layout, previous?.stepGroups ?? stepGroupsFor(scenario), settings);
  run.categories = Object.fromEntries(scenario.parts.filter(p => p.kind === "call")
    .map(p => [p.owner, groupsFor(layout, p.owner).at(-1)?.value ?? ""]));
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
}

function resumeRun() {
  phase = "running";
  renderHeading();
  renderSteps();
  playMovie();
}

function showResult() {
  if (run) {
    loadVideo(null);
    $("#still").removeAttribute("src");
    $("#download").removeAttribute("href");
  }
  if (run?.failure && run.failure.kind !== "verify") {
    view = "failure";
    const part = scenario.parts[run.failure.part];
    index = run.failure.kind === "post" ? (part.last ?? scenario.steps.length) - 1 : part.after ?? (part.menuStep ?? 1) - 1;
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
