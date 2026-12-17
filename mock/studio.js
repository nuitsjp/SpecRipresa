const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escapeText = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const button = (action, label, symbol, style = "secondary", attributes = "") =>
  `<button class="${style}" data-action="${action}" ${attributes}>${symbol ? icon(symbol, 16) : ""}${label}</button>`;
const iconButton = (action, name, label, attributes = "") =>
  `<button class="icon" data-action="${action}" title="${label}" aria-label="${label}" ${attributes}>${icon(name)}</button>`;
const timeText = seconds => String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
const dateText = timestamp => new Date(timestamp).toLocaleString("ja-JP", {
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
});
const stateKey = "SpecRipresa.classification";
const groupKey = "SpecRipresa.stepGroups.v2";
const historyKey = "SpecRipresa.runs.v4";
const settingsKey = "SpecRipresa.execution.v2";
const savedSettings = JSON.parse(localStorage.getItem(settingsKey)) ?? {};
const savedGroups = JSON.parse(localStorage.getItem(groupKey)) ?? {};
const stepGroupsFor = scenario => savedGroups[scenario.id] ?? scenario.stepGroups ?? [];
let layout = JSON.parse(localStorage.getItem(stateKey)) ?? initialLayout();
let runs = JSON.parse(localStorage.getItem(historyKey)) ?? [];
let scenario = scenarios.find(s => s.id === location.hash.slice(1)) ?? scenarios[0];
let index = 0;
let expanded = false;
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
      const last = runs.find(r => r.scenario === s.id);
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
  if ($('[data-action="start"]')) $('[data-action="start"]').disabled = !videoReady;
  $("#result").innerHTML = phase === "review" ? runBanner() : "";
  $("#workspace").dataset.phase = phase;
  $("#editGroups").hidden = phase !== "read";
  $("#toggleAll").hidden = busy() || mode === "auto";
}

function runBanner() {
  const info = summary(run);
  return `<div class="run-banner">
    <strong class="badge ${info.status}">${statusText[info.status]}</strong>
    <span>${dateText(run.started)}</span><span>${modeLabel[run.mode]}</span>
    <span>自動確認 <b>${info.auto} / ${scenario.steps.length}</b></span>
    ${run.mode === "guided" ? `<span>目視判定 ${verdictSummary(info, scenario)}</span>` : ""}
    ${run.failure ? `<button type="button" class="flow-error" data-part="${run.failure.part}">${run.failure.owner}　${procedureNames[run.failure.kind]}で停止　詳細${icon("right", 13)}</button>` : ""}
    ${button("export", "結果を保存", "download", "quiet")}
  </div>`;
}

function verdictSummary(info, target) {
  const breakdown = [
    [info.rejected, "不合格", "red"], [info.held, "保留", "amber"], [info.skipped, "未判定", "amber"]
  ].filter(([number]) => number).map(([number, text, style]) =>
    `<span class="breakdown ${style}">${text} ${number}件</span>`).join("");
  return `<b>${info.confirmed} / ${countChecks(target)}</b>${breakdown}`;
}

function observationTable(record) {
  const { after, number, editable, canReview } = record.observed;
  const fields = [
    ["操作する人", after.role], ["申請状態", after.status], ["申請番号", number.replace("申請番号　", "") || "未発行"],
    ["品名", after.item || "空欄"], ["金額", after.amount ? Number(after.amount).toLocaleString("ja-JP") + "円" : "空欄"],
    ["購入理由", after.purpose], ["差し戻し理由", after.comment], ["エラー", after.error],
    ["申請内容", editable ? "編集可能" : "読み取り専用"], ["決裁ボタン", canReview ? "表示" : "非表示"]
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
  const { status, held, skipped } = summary({ mode, results: [result] });
  const waiting = selected && phase === "waiting" && status === "pending";
  const label = waiting ? "目視待ち" : status === "pending" && held ? "保留" : statusText[status];
  const symbol = { ok: "check", ng: "close", pending: "eye" }[status];
  const { after } = result.observed;
  const amount = after.amount && Number(after.amount).toLocaleString("ja-JP") + "円";
  const field = stepOf(scenario, i).field;
  const actual = field ? after[field] : after.error || [after.status, amount].filter(Boolean).join("　");
  const showValues = phase === "review" && !detail;
  return `<span class="state ${status}">${icon(symbol, 14)}${label}</span>
    <p class="actual">${escapeText(actual)}</p>
    ${!result.automated ? '<p class="failed">自動確認失敗</p>' : waiting ? '<p class="auto-ok">自動確認済み</p>' :
      skipped ? `<p>目視未判定 ${skipped}件</p>` : ""}
    ${showValues ? `<button class="values-link" data-record="${i}" aria-label="手順 ${i + 1} の結果の詳細">詳細${icon("right", 12)}</button>` : ""}`;
}

function checkChoices(n) {
  return `<div class="choices" role="radiogroup" aria-labelledby="check-label-${n}">
    ${Object.entries(verdictName).map(([key, name]) =>
      `<label class="${verdictColor[key]}"><input form="gate" required type="radio" name="check${n}" value="${key}">${name}</label>`).join("")}
  </div>`;
}

function stepTable(detail = false) {
  const groups = run ? run.stepGroups : stepGroupsFor(scenario);
  const rows = scenario.steps.map((key, i) => {
    const step = sample.steps[key];
    const selected = index === i;
    const result = run?.results[i];
    const checks = checksFor(step, mode);
    const asking = !detail && selected && phase === "waiting";
    const showChecks = detail || expanded || selected;
    const visual = showChecks ? checks.map((text, n) => {
      const verdict = result?.checks[n].verdict;
      const label = verdict ? verdictName[verdict] : result ? "未判定" : "未実行";
      const answer = asking ? checkChoices(n) : `<span class="verdict ${verdictColor[verdict] ?? ""}">${label}</span>`;
      return `<tr class="check-row">
        <td ${asking ? `id="check-label-${n}"` : ""}><span class="eye">${icon("eye", 14)}目視</span>${text}</td>
        <td>${answer}</td>
      </tr>`;
    }).join("") : "";
    const group = groups.find(g => g.first <= i + 1 && i + 1 <= g.last);
    const groupId = (detail ? "detail-" : "") + "group-" + group?.first;
    const part = scenario.parts[stepPart(scenario, i + 1)];
    const feature = part.kind === "call" && scenarioById(part.owner);
    const featureHeading = feature && part.first === i + 1 ? `<tbody class="feature-heading"><tr>
      <th colspan="4"><div>${icon("folder", 16)}<span>${escapeText(feature.path.at(-1))}</span>
        ${icon("right", 13)}<small>${feature.id}</small>${escapeText(feature.title)}</div></th>
    </tr></tbody>` : "";
    const groupHeading = group?.first === i + 1 ? `<tbody class="step-group"><tr>
      <th colspan="4"><div>${icon("layers", 16)}<span id="${groupId}">${escapeText(group.name)}</span>
        <small>手順 ${group.first}${group.last === group.first ? "" : "〜" + group.last}</small></div></th>
    </tr></tbody>` : "";
    const span = 1 + (showChecks ? checks.length : 0);
    const heading = detail
      ? `<div class="step-title">${step.title}</div>`
      : `<button class="step-title" data-step="${i}" ${busy() ? "disabled" : ""} ${selected ? 'aria-current="step"' : ""}>${step.title}</button>`;
    return `${databaseRows(i, detail)}${featureHeading}${groupHeading}<tbody class="step${feature ? " feature-step" : ""}${selected && !detail ? " selected" : ""}" ${group ? `aria-labelledby="${groupId}"` : ""}>
      <tr>
        <th scope="rowgroup" class="step-number" rowspan="${span}"><span class="num">${i + 1}</span></th>
        <th scope="rowgroup" class="operation" rowspan="${span}">
          ${heading}<p>${escapeText(step.action)}</p>
        </th>
        <td class="expected">${step.expected}
          ${checks.length && !showChecks ? `<span class="eye">${icon("eye", 14)}目視 ${checks.length}件</span>` : ""}
        </td>
        <td class="outcome">${resultCell(result, selected, detail, i)}</td>
      </tr>${visual}
      ${result?.comment && (detail || selected || expanded) ? `<tr class="comment-row"><td colspan="4">判定コメント　${escapeText(result.comment)}</td></tr>` : ""}
    </tbody>`;
  }).join("");
  return `<table class="procedure" aria-label="テスト手順">
    <colgroup><col class="number-col"><col class="action-col"><col><col class="result-col"></colgroup>
    <thead><tr><th scope="col">番号</th><th scope="col">操作</th><th scope="col">期待値</th><th scope="col">結果</th></tr></thead>
    ${rows}
  </table>`;
}

function renderSteps(scroll = false) {
  renderFlow();
  $("#stepCount").textContent = (index + 1) + " / " + scenario.steps.length;
  $("#toggleAll").textContent = expanded ? "目視項目を折りたたむ" : "目視項目をすべて表示";
  $("#toggleAll").setAttribute("aria-pressed", expanded);
  const area = $("#steps");
  area.innerHTML = stepTable();
  if (scroll) {
    const selected = area.querySelector(".selected");
    const head = area.querySelector("thead").offsetHeight;
    let start = selected;
    while (start.previousElementSibling.matches(".step-group,.feature-heading")) start = start.previousElementSibling;
    const top = start.getBoundingClientRect().top - area.getBoundingClientRect().top;
    const bottom = selected.getBoundingClientRect().bottom - area.getBoundingClientRect().top;
    if (top < head || bottom > area.clientHeight) area.scrollTop += top - head;
  }
}

function renderContext() {
  const step = stepOf(scenario, index);
  let content;
  if (busy()) {
    const label = phase === "waiting" ? "目視確認" : phase === "running" ? "実行中" : "一時停止中";
    content = `<span class="live ${phase}">${label}</span>手順 ${index + 1}　${step.title}`;
  } else if (phase === "review") {
    const result = run.results[index];
    content = result ?
      `${icon("time", 16)}${timeText(result.startSeconds)} – ${timeText(result.endSeconds)}<span class="divider"></span>${result.automated ? icon("check", 16) + "自動確認済み" : "自動確認失敗"}　${dateText(result.completed)}`
      : "未実行の手順です。参考用のサンプル画面を表示しています。";
  } else {
    content = `${icon(mode === "guided" ? "people" : "auto", 17)}
      ${mode === "guided" ? "伴走モードでは、目視確認のある手順で一時停止します。" : "自動モードでは、画面の値と実行条件から自動で合否を判定します。"}`;
  }
  $("#context").innerHTML = content;
  $("#viewTitle").textContent = phase === "review" ? "実行記録" : busy() ? "実行画面" : "画面プレビュー";
}

function renderGate() {
  const panel = $("#decision");
  if (phase !== "waiting") {
    $("#steps").onchange = null;
    panel.replaceChildren();
    return;
  }
  const step = stepOf(scenario, index);
  panel.innerHTML = `<form id="gate">
    <h3>${icon("eye")}目視確認 <span id="remaining" aria-live="polite">未判定 ${step.checks.length}件</span></h3>
    <input id="comment" type="text" placeholder="コメント（任意）" aria-label="判定コメント" maxlength="240">
    <button type="submit" class="primary" disabled>記録して${index === scenario.steps.length - 1 ? "終了" : "次へ"}${icon("arrow", 15)}</button>
  </form>`;
  const form = $("#gate");
  $("#steps").onchange = () => {
    const remaining = step.checks.length - $("#steps").querySelectorAll(":checked").length;
    $("#remaining").textContent = remaining ? "未判定 " + remaining + "件" : "すべて選択済み";
    form.querySelector("button").disabled = remaining > 0;
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (phase !== "waiting") return;
    const data = new FormData(form);
    const record = run.results[index];
    record.checks.forEach((check, i) => { check.verdict = data.get("check" + i); });
    record.comment = $("#comment").value.trim();
    record.judged = Date.now();
    movie.pause();
    advanceRun();
  };
  $("#announce").textContent = "手順" + (index + 1) + "の目視確認をお願いします。";
}

function refresh(scroll = false) {
  renderHeading();
  renderGate();
  renderSteps(scroll);
  renderContext();
  renderPlayer();
}

function renderPlayer() {
  const step = stepOf(scenario, index);
  const moving = view === "movie";
  movie.hidden = !moving;
  const still = $("#still");
  still.hidden = moving;
  const openItem = $("#openItem");
  const nextIndex = view === "before" ? index : index + 1;
  const next = stepOf(scenario, nextIndex);
  openItem.hidden = moving || phase !== "read" || !next || !sample.views[next.from].page;
  if (!openItem.hidden) {
    openItem.classList.toggle("new-request", next.from === "home");
    openItem.title = openItem.ariaLabel = next.from === "home" ? "新規申請を開く" : "REQ-001 の詳細を開く";
    openItem.onclick = () => {
      view = "after";
      selectStep(nextIndex);
    };
  }
  if (!moving) {
    still.src = "media/" + (view === "before" ? step.from : step.to) + ".png";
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
  if (!videoReady || autoRunning()) return;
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
  expanded = false;
  const path = "media/" + scenario.id + ".webm";
  $("#download").href = path;
  loadVideo(path);
  $("#download").download = scenario.id + ".webm";
  $("#steps").scrollTop = 0;
  document.title = scenario.id + " " + scenario.title + " ｜ SpecRipresa";
  if (location.hash.slice(1) !== next.id) history.replaceState(null, "", "#" + next.id);
  showWorkspace();
  renderTree();
  refresh(true);
}

function startRun() {
  movie.pause();
  index = 0;
  expanded = false;
  phase = "running";
  run = newRun(scenario, mode, layout, stepGroupsFor(scenario), executionSettings(scenario, savedSettings));
  if (!prepareNextStep(run, scenario)) return finishRun(false);
  $("#workspace").classList.remove("drawer");
  renderTree();
  setView("movie");
  refresh(true);
  playMovie();
}

function advanceRun() {
  if (!prepareNextStep(run, scenario)) return finishRun(false);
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

function finishRun(stopped) {
  movie.pause();
  cancelAnimationFrame(animation);
  cleanupRun(run, scenario);
  run.ended = Date.now();
  run.stopped = stopped;
  phase = "review";
  index = reviewIndex(run);
  if ($("#viewer").classList.contains("enlarged")) commands.expand();
  runs.unshift(run);
  localStorage.setItem(historyKey, JSON.stringify(runs));
  view = "after";
  renderTree();
  refresh(true);
  $("#announce").textContent = "実行結果　" + statusText[summary(run).status];
}
