const flowIcons = { setup: "database", pre: "check", call: "route", ui: "monitor", db: "database", post: "check", cleanup: "reset" };
const flowLabels = { ok: "完了", ng: "不合格", skip: "省略", pending: "要確認", active: "実行中", idle: "未実行", stopped: "中断" };
const flowSettings = () => run ? run.settings : executionSettings(scenario, savedSettings);

function partTitle(part) {
  if (part.kind === "call") return scenarioById(part.owner).title;
  if (part.kind === "ui") return stepOf(scenario, part.first - 1).title;
  return procedureNames[part.kind];
}

function openFlow(selected) {
  movie.pause();
  let settings = structuredClone(flowSettings());
  const readonly = Boolean(run);
  const title = (readonly ? "処理記録" : "実行構成") + "　" + scenario.id + "　" + scenario.title;
  const items = scenario.parts.map(part => {
    const label = part.kind === "call" ? part.owner : part.kind === "db" ? "DB" : "";
    const status = partStatus(part);
    return `<button type="button" data-node="${part.id}" class="${part.kind}">
      <i>${icon(flowIcons[part.kind], 16)}</i>
      <span>${label ? `<b>${label}</b>` : ""}${partTitle(part)}</span>${partBadge(status)}
    </button>`;
  }).join("");
  openDialog(title, `<form id="flowForm">
    <div class="flow-body">
      <nav class="flow-list" aria-label="処理の順序">${items}</nav>
      <div class="flow-pane"></div>
    </div>
    <div class="dialog-actions">
      ${readonly ? "" : `<button type="button" class="quiet" id="defaultFlow">${icon("reset", 15)}初期設定に戻す</button>`}
      <div class="spacer"></div>
      ${button("close", readonly ? "閉じる" : "キャンセル", "", "secondary", 'type="button"')}
      ${readonly ? "" : '<button type="submit" class="primary">設定を保存</button>'}
    </div>
  </form>`, "flow-dialog");
  const form = $("#flowForm");
  const pane = form.querySelector(".flow-pane");
  function show(part) {
    const number = part.first === part.last ? part.first : part.first + "〜" + part.last;
    for (const button of $$(".flow-list button")) button.setAttribute("aria-current", Number(button.dataset.node) === part.id ? "step" : "false");
    pane.innerHTML = `<div class="node-caption">${part.kind === "call" ? part.owner : part.kind === "db" ? "DB" : scenario.id}
      ${part.first ? "　手順 " + number : ""}</div>
      <h3>${partTitle(part)}</h3>
      ${readonly ? procedureLog(part) : `<fieldset>${flowContent(part, settings)}</fieldset>`}
      <div class="node-actions">
        ${part.kind === "call" ? `<button type="button" id="openChild">${part.owner} の仕様書を開く${icon("launch", 14)}</button>` : ""}
        ${part.first ? `<button type="button" id="showStep">手順 ${part.first} を表示${icon("right", 13)}</button>` : ""}
      </div>`;
    pane.scrollTop = 0;
    const list = $(".flow-list");
    const active = list.querySelector('[aria-current="step"]');
    list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    list.scrollTop = active.offsetTop - (list.clientHeight - active.offsetHeight) / 2;
    if ($("#openChild")) $("#openChild").onclick = () => {
      modal.close();
      loadScenario(scenarioById(part.owner));
    };
    if ($("#showStep")) $("#showStep").onclick = () => {
      modal.close();
      selectStep(part.first - 1);
    };
    if (readonly) return;
    const fields = form.elements;
    function updateHint() {
      if (part.kind === "db") fields.quote.disabled = !fields.register.checked;
      if (part.kind === "call") {
        const hint = $("#inheritHint");
        hint.classList.toggle("warn", fields.initialize.checked);
        hint.textContent = fields.initialize.checked
          ? "直前のデータを次の状態に戻します。 " + $("#seedLabel").textContent
          : "事前処理を省略し、直前の申請と見積書を引き継ぎます。";
      }
    }
    updateHint();
    pane.oninput = () => {
      if (part.kind === "call") {
        settings.initialize[part.id] = fields.initialize.checked;
      } else {
        const quote = fields.quote.value && String(fields.quote.valueAsNumber);
        if (part.kind === "setup") settings.setup = { view: fields.view.value, quote };
        if (part.kind === "db") settings.updates[part.id] = { enabled: fields.register.checked, amount: quote };
      }
      updateHint();
    };
  }
  for (const button of $$(".flow-list button")) button.onclick = () => {
    if (!form.reportValidity()) return;
    selected = Number(button.dataset.node);
    show(scenario.parts[selected]);
  };
  show(scenario.parts[selected]);
  if (readonly) return;
  $("#defaultFlow").onclick = () => {
    const initial = executionSettings(scenario);
    settings = { ...initial, childSetups: settings.childSetups };
    show(scenario.parts[selected]);
  };
  form.onsubmit = event => {
    event.preventDefault();
    const { setup, initialize, updates } = settings;
    savedSettings[scenario.id] = { setup, initialize, updates };
    localStorage.setItem(settingsKey, JSON.stringify(savedSettings));
    modal.close();
    renderSteps(true);
    notify("実行構成を保存しました");
  };
}

function partStatus(part) {
  if (!run) return "";
  const events = run.procedures.filter(e => e.part === part.id);
  if (events.some(e => e.status === "ng")) return "ng";
  if (part.kind === "db" && events[0]?.checks) {
    const verdict = events[0].checks[0].verdict;
    return verdict === "hold" || !verdict ? "pending" : verdict;
  }
  if (part.first) {
    const results = run.results.slice(part.first - 1, part.last);
    if (busy() && part.first <= index + 1 && index + 1 <= part.last) return "active";
    if (run.stopped && events.length && !events.some(e => e.kind === "post")) return "stopped";
    if (results.length !== part.last - part.first + 1) return "idle";
    return summary({ mode: run.mode, results }).status;
  }
  return events[0]?.status ?? "idle";
}

function partBadge(status) {
  return status ? `<span class="procedure-status ${status}">${flowLabels[status]}</span>` : "";
}

function renderFlow() {
  const current = stepPart(scenario, index + 1);
  const hasCalls = scenario.parts.some(p => p.kind === "call");
  const parts = scenario.parts.filter(p => !hasCalls || !["pre", "post"].includes(p.kind));
  const nodes = parts.map(p => {
    const status = partStatus(p);
    const label = p.kind === "call" ? `<b>${p.owner}</b>` : icon(flowIcons[p.kind], 15);
    const text = p.kind === "db" ? "見積登録" : partTitle(p);
    let short = "";
    if (p.kind === "call") short = scenarioById(p.owner).short;
    if (p.kind === "ui") short = hasCalls ? stepOf(scenario, p.first - 1).short : "手順 " + p.first;
    const mark = status === "ok" ? icon("tick", 13) : status === "ng" ? icon("close", 13) : "";
    return `<button class="route-node ${p.kind} ${status}" data-part="${p.id}" ${current === p.id ? 'aria-current="step"' : ""}
      title="${partTitle(p)}${status ? "　" + flowLabels[status] : ""}">${label}${short ? `<span class="route-full">${text}</span><span class="route-short">${short}</span>` : `<span>${text}</span>`}${mark}</button>`;
  }).join(icon("right", 13));
  const selected = run?.failure?.part ?? (hasCalls ? current : 0);
  const bar = $("#flowBar");
  bar.inert = busy();
  bar.innerHTML = `<button class="flow-title" data-part="${selected}">${icon("route", 16)}${run ? "処理記録" : "実行構成"}</button>
    <div class="flow-route">${nodes}</div>
    <button class="flow-link" data-part="${selected}">${run ? "詳細" : "設定"}${icon(run ? "right" : "tune", 15)}</button>`;
  const route = bar.querySelector(".flow-route");
  const active = route.querySelector('[aria-current="step"]');
  if (active) route.scrollLeft = active.offsetLeft - (route.clientWidth - active.offsetWidth) / 2;
}

function databaseRows(after, detail) {
  return scenario.parts.filter(p => p.kind === "db" && p.after === after).map(p => {
    const update = flowSettings().updates[p.id];
    const status = partStatus(p) || (update.enabled ? "idle" : "skip");
    const title = detail ? "見積金額を登録" :
      `<button data-part="${p.id}" ${busy() ? "disabled" : ""}>見積金額を登録${icon("right", 13)}</button>`;
    const event = run?.procedures.find(e => e.part === p.id);
    const asking = !detail && event && run.pendingDb === event;
    const verdict = event?.checks?.[0].verdict;
    const answer = asking ? checkChoices(0) : verdict ? `<span class="verdict ${verdictColor[verdict]}">${verdictName[verdict]}</span>` : partBadge(status);
    return `<tbody class="db-row${asking ? " db-waiting" : ""}"><tr>
      <th scope="row">DB</th><td>${title}</td>
      <td ${asking ? 'id="check-label-0"' : ""}>${update.enabled ? p.source + " の申請に " + yen(update.amount) : "登録しない"}</td>
      <td>${event?.after ? escapeText(event.number) + "　" + yen(event.after) : ""}${answer}
        ${event?.comment ? "<p>" + escapeText(event.comment) + "</p>" : ""}</td>
    </tr></tbody>`;
  }).join("");
}

function flowFacts(entries) {
  return `<dl class="flow-facts">${entries.map(([key, value]) =>
    `<dt>${key}</dt><dd>${escapeText(value)}</dd>`).join("")}</dl>`;
}

function procedureLog(part) {
  const events = run.procedures.filter(e => e.part === part.id);
  if (part.kind === "ui") {
    const result = run.results[part.first - 1];
    if (result) return flowFacts([["実行日時", dateText(result.completed)], ["取得した状態", screenLabel(result.observed.after)]]);
  }
  if (!events.length) return '<p class="flow-tip">この処理には到達していません。</p>';
  const inputs = part.source ? flowFacts([
    ["申請番号", part.source + " の出力 → " + (run.outputs[part.source]?.number || "未取得")],
    part.kind === "call" ? ["期待金額", yen(part.amount)] : ["登録する金額", yen(run.settings.updates[part.id].amount)]
  ]) : "";
  return `${inputs}<div class="event-log">${events.map(event => `<div class="event-row ${event.status}">
    <div><strong>${procedureNames[event.kind]}</strong>${partBadge(event.status)}<time>${dateText(event.time).slice(-8)}</time></div>
    <p>${escapeText(event.text)}</p></div>`).join("")}</div>`;
}

function amountInput(value, required) {
  return `<label class="setting-field">見積金額（円）
    <input type="number" name="quote" min="1" max="2147483647" step="1" ${required ? "required" : ""}
      value="${escapeText(value ?? "")}" placeholder="未登録"></label>`;
}

function flowContent(part, settings) {
  const target = scenarioById(part.owner);
  switch (part.kind) {
    case "setup": {
      const views = [...new Set(scenarios.map(s => s.setup.view))];
      return `<p>この実行専用のテストDBを用意し、次の申請データで画面を開きます。</p>
        <label class="setting-field">開始時の申請データ
          <select name="view">${views.map(key =>
            `<option value="${key}" ${key === settings.setup.view ? "selected" : ""}>${screenLabel(sample.views[key])}</option>`).join("")}</select>
        </label>
        ${amountInput(settings.setup.quote, false)}
        <p class="flow-tip">金額を空欄にすると見積書は未登録です。最初の画面操作の前に前提条件を確認します。</p>`;
    }
    case "db": {
      const update = settings.updates[part.id];
      return `<p>手順 ${part.after} の後で、${part.source} から受け取った申請番号に見積書を紐づけます。画面操作の番号や動画の長さは変わりません。</p>
        <label class="flow-choice"><input type="checkbox" name="register" ${update.enabled ? "checked" : ""}>テストDBに見積金額を登録する</label>
        ${amountInput(update.amount, true)}
        <p class="flow-tip">後続の機能は、この金額と業務シナリオから受け取る期待金額を照合します。</p>`;
    }
    case "call": {
      const seed = settings.childSetups[part.id];
      return `<p>${target.goal}</p>
        ${flowFacts([
          ...(part.source ? [["申請番号", part.source + " の出力から取得"], ["期待金額", yen(part.amount)]] : []),
          ["前提条件", target.given], ["事後条件", target.outcome]
        ])}
        <label class="flow-choice"><input type="checkbox" name="initialize" ${settings.initialize[part.id] ? "checked" : ""}>呼び出し先の事前処理を実行する</label>
        <p class="flow-tip" id="inheritHint"></p>
        <p class="flow-tip">事後処理は ${scenario.id} の終了時にまとめて実行します。</p>
        <span id="seedLabel" hidden>${screenLabel(sample.views[seed.view])}　見積金額 ${yen(seed.quote)}</span>`;
    }
    case "pre":
    case "post":
      return `<p>${part.kind === "pre" ? scenario.given : scenario.outcome}</p>
        ${flowFacts([["期待する状態", screenLabel(expectedScreen(scenario, part, part.kind))],
          ...(scenario.inputs ? [["申請番号", scenario.inputs.number], ["期待金額", yen(scenario.inputs.amount)]] : [])])}
        <p class="flow-tip">単独実行でも呼び出し時でも必ず検証します。不一致のときは後続の操作に進みません。</p>`;
    case "ui": {
      const step = stepOf(scenario, part.first - 1);
      return flowFacts([["操作", step.action], ["期待値", step.expected]]);
    }
    case "cleanup":
      return "<p>この実行で使用した申請と見積書をテストDBから削除します。条件の不一致や中断で終了した場合にも実行します。</p><p class='flow-tip'>実行履歴には結果と処理記録が残ります。</p>";
  }
}
