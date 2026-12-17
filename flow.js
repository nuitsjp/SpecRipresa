const flowIcons = { setup: "database", pre: "check", call: "route", ui: "monitor", db: "database", verify: "database", post: "check", cleanup: "reset" };
const flowLabels = { ok: "完了", ng: "不合格", skip: "省略", pending: "要確認", active: "実行中", idle: "未実行", stopped: "中断" };
const flowSettings = () => run ? run.settings : executionSettings(scenario, savedSettings);

function partTitle(part) {
  if (!scenario.preparations && part.kind === "setup") return "事前準備・事後処理";
  if (!scenario.preparations && part.kind === "cleanup") return "実行終了";
  if (part.kind === "verify") return scenario.verification.action + "後のDB照合";
  if (part.kind === "call") return scenarioById(part.owner).title;
  if (part.kind === "ui") return stepOf(scenario, part.first - 1).title;
  return procedureNames[part.kind];
}

function dataLabel(screen) {
  return [screen.status, screen.item || "品名なし", screen.amount && yen(screen.amount)].filter(Boolean).join("・");
}

function preparationGrid(calls, settings) {
  const rows = calls.map(part => {
    const target = scenarioById(part.owner);
    const cells = [...target.preparations, ...target.aftercare].map(action => {
      const enabled = settings[action.kind][part.id];
      const label = action.kind === "account" ? accountName(action.role) : "実行";
      return `<label class="prep-option">
        <input type="checkbox" data-call="${part.id}" name="${action.kind}" ${enabled ? "checked" : ""}
          aria-label="${part.owner} ${procedureNames[action.kind]}${action.role ? "　" + label : action.title ? "　" + action.title : ""}">
        <span><strong>${label}</strong><small>${action.kind === "account" ? "切替なし" : "省略"}</small></span>
      </label>`;
    }).join("");
    return `<div class="prep-line"><div><b>${part.owner}</b>${target.short}</div>${cells}</div>`;
  }).join("");
  return `<div class="prep-grid">
    <div class="prep-line prep-labels"><span>機能シナリオ</span><span>DB初期化</span><span>アカウント切替</span><span>事後処理<br>データ削除</span></div>
    ${rows}</div>
    <p class="flow-tip">事前準備と事後処理は判定を待たずに実行します。データ削除を省略すると、申請と見積書を引き継げます。</p>
    <div class="prep-warnings" aria-live="polite"></div>`;
}

function preparationWarnings(calls, settings) {
  const messages = [];
  for (const part of calls) {
    if (settings.initialize[part.id] && part.first > 1) {
      messages.push(part.owner + " で直前の申請と見積書を単独実行用のデータに置き換えます。");
    }
    if (settings.cleanup[part.id] && part.last < scenario.steps.length) messages.push(part.owner + " の終了時に申請と見積書を削除するため、後続の処理に引き継げません。");
    if (!settings.account[part.id] && part.first < part.menuStep) {
      const role = expectedScreen(scenario, part, "pre").role;
      messages.push(part.owner + " は" + accountName(role) + "への切り替えが必要です。省略すると前提条件の確認で停止します。");
    }
  }
  return messages.map(message => `<p class="flow-tip warn">${message}</p>`).join("");
}

function preparationLabel(part, settings) {
  const role = expectedScreen(scenario, part, "pre").role;
  return `${settings.initialize[part.id] ? "DB初期化" : "DB引き継ぎ"}　${settings.account[part.id] ? accountName(role) + "に切替" : "利用者を維持"}`;
}

function openFlow(selected) {
  movie.pause();
  let settings = structuredClone(flowSettings());
  const readonly = Boolean(run);
  const title = (readonly ? "処理記録" : "実行構成") + "　" + scenario.id + "　" + scenario.title;
  const items = scenario.parts.map(part => {
    const label = part.kind === "call" ? part.owner : part.kind === "db" ? "準備" : "";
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
    const first = part.menuStep ?? part.first;
    const number = scenario.numbers[first - 1] + (first === part.last ? "" : "〜" + scenario.numbers[part.last - 1]);
    for (const button of $$(".flow-list button")) button.setAttribute("aria-current", Number(button.dataset.node) === part.id ? "step" : "false");
    pane.innerHTML = `<div class="node-caption">${part.kind === "call" ? part.owner : part.kind === "db" ? "DB" : scenario.id}
      ${part.first ? "　手順 " + number : ""}</div>
      <h3>${partTitle(part)}</h3>
      ${readonly ? procedureLog(part) : `<fieldset>${flowContent(part, settings)}</fieldset>`}
      <div class="node-actions">
        ${part.kind === "verify" && (!run || run.database) ? '<button type="button" data-action="database">照合内容を開く</button>' : ""}
        ${part.kind === "call" ? `<button type="button" id="openChild">${part.owner} の仕様書を開く${icon("launch", 14)}</button>` : ""}
        ${part.first ? `<button type="button" id="showStep">手順 ${scenario.numbers[first - 1]} を表示${icon("right", 13)}</button>` : ""}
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
      selectStep(first - 1);
    };
    if (readonly) return;
    const fields = form.elements;
    const calls = scenario.parts.filter(p => p.kind === "call" && (part.kind === "setup" || p === part));
    function updateHint() {
      if (part.kind === "db") fields.quote.disabled = !fields.register.checked;
      if (calls.length) pane.querySelector(".prep-warnings").innerHTML = preparationWarnings(calls, settings);
    }
    updateHint();
    pane.oninput = event => {
      const field = event.target;
      if (field.dataset.call) {
        settings[field.name][field.dataset.call] = field.checked;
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
    const { setup, initialize, account, cleanup, updates } = settings;
    savedSettings[scenario.id] = { setup, initialize, account, cleanup, updates };
    localStorage.setItem(settingsKey, JSON.stringify(savedSettings));
    modal.close();
    renderSteps(true);
    renderContext();
    notify("実行構成を保存しました");
  };
}

function partStatus(part) {
  if (!run) return "";
  const events = run.procedures.filter(e => e.part === part.id);
  if (part.kind === "verify" && run.database?.checks) {
    const verdict = run.database.checks[0].verdict;
    if (!verdict) return run.stopped ? "stopped" : "pending";
    if (verdict === "ng") return "ng";
  }
  if (events.some(e => e.status === "ng")) return "ng";
  if (part.first) {
    const results = run.results.slice(part.first - 1, part.last);
    if (busy() && view !== "database" && part.first <= index + 1 && index + 1 <= part.last) return "active";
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
  const current = view === "database" ? verificationPart().id : stepPart(scenario, index + 1);
  const hasCalls = scenario.parts.some(p => p.kind === "call");
  const parts = scenario.parts.filter(p => !hasCalls || !["pre", "post", "db"].includes(p.kind));
  const nodes = parts.map(p => {
    const status = partStatus(p);
    const label = p.kind === "call" ? `<b>${p.owner}</b>` : icon(flowIcons[p.kind], 15);
    const text = p.kind === "verify" ? "DB照合" : partTitle(p);
    let short = "";
    if (p.kind === "call") short = scenarioById(p.owner).short;
    if (p.kind === "ui") short = hasCalls ? stepOf(scenario, p.first - 1).short : "手順 " + p.first;
    const mark = status === "ok" ? icon("tick", 13) : status === "ng" ? icon("close", 13) : "";
    const action = p.kind === "verify" && (!run || run.database) ? 'data-action="database"' : `data-part="${p.id}"`;
    return `<button class="route-node ${p.kind} ${status}" ${action} ${current === p.id ? 'aria-current="step"' : ""}
      title="${partTitle(p)}${status ? "　" + flowLabels[status] : ""}">${label}${short ? `<span class="route-full">${text}</span><span class="route-short">${short}</span>` : `<span>${text}</span>`}${mark}</button>`;
  }).join(icon("right", 13));
  const selected = run?.failure?.part ?? (run && hasCalls ? current : 0);
  const bar = $("#flowBar");
  bar.inert = busy();
  bar.innerHTML = `<button class="flow-title" data-part="${selected}">${icon("route", 16)}${run ? "処理記録" : "実行構成"}</button>
    <div class="flow-route">${nodes}</div>
    <button class="flow-link" data-part="${selected}">${run ? "詳細" : hasCalls ? "事前・事後処理を設定" : "設定"}${icon(run ? "right" : "tune", 15)}</button>`;
  const route = bar.querySelector(".flow-route");
  const active = route.querySelector('[aria-current="step"]');
  if (active) route.scrollLeft = active.offsetLeft - (route.clientWidth - active.offsetWidth) / 2;
}

function flowFacts(entries) {
  return `<dl class="flow-facts">${entries.map(([key, value]) =>
    `<dt>${key}</dt><dd>${escapeText(value)}</dd>`).join("")}</dl>`;
}

function procedureLog(part) {
  const events = run.procedures.filter(e => e.part === part.id);
  if (part.kind === "verify" && run.database?.checks) {
    const db = run.database;
    return flowFacts([["自動照合", db.differences.length ? "差分 " + db.differences.length + "件" : "全件一致"],
      ["目視判定", verdictName[db.checks[0].verdict] ?? "未判定"],
      ...(db.judged ? [["判定日時", dateText(db.judged)]] : []),
      ...(db.comment ? [["コメント", db.comment]] : [])]);
  }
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
      const calls = scenario.parts.filter(p => p.kind === "call");
      const inputs = `<label class="setting-field">申請データ
          <select name="view" aria-label="初期データ">${views.map(key =>
            `<option value="${key}" ${key === settings.setup.view ? "selected" : ""}>${calls.length ? screenLabel(sample.views[key]) : dataLabel(sample.views[key])}</option>`).join("")}</select>
        </label>
        ${amountInput(settings.setup.quote, false)}`;
      if (calls.length) {
        return `<p>この業務で実行する事前準備と事後処理を、機能の呼び出しごとに選びます。</p>
          ${preparationGrid(calls, settings)}
          <details class="prep-start"><summary>業務開始時の状態</summary>
            <p class="flow-tip">最初の機能で初期化を省略した場合は、このデータを使います。</p>${inputs}
          </details>`;
      }
      const account = target.preparations.find(action => action.kind === "account");
      return `<p>単独実行では次の順に準備します。業務から呼び出す場合は、業務側で手順ごとに実行・省略を選べます。</p>
        <h4 class="prep-subtitle">1　DB初期化</h4>${inputs}
        <h4 class="prep-subtitle">2　アカウント切り替え</h4>
        <p>${account.role}の${accountName(account.role)}でメニューを開きます。</p>`;
    }
    case "verify":
      return `<p>手順 ${part.after} の直後に、この申請番号の購入申請・処理履歴・通知履歴を自動照合します。行の不足や余分な行、値が異なる列を記録します。</p>
        <p class="flow-tip">業務シナリオから呼び出された場合は、後続の画面で結果を確認するため、この照合は行いません。</p>`;
    case "db": {
      const update = settings.updates[part.id];
      return `<p>手順 ${scenario.numbers[part.after - 1]} の後で、${part.source} から受け取った申請番号に見積書を紐づけます。後続の操作に必要なデータを自動で準備します。</p>
        <label class="flow-choice"><input type="checkbox" name="register" ${update.enabled ? "checked" : ""}>テストDBに見積金額を登録する</label>
        ${amountInput(update.amount, true)}
        <p class="flow-tip">後続の機能は、この金額と業務シナリオから受け取る期待金額を照合します。</p>`;
    }
    case "call": {
      const seed = settings.childSetups[part.id];
      return `${preparationGrid([part], settings)}
        <p class="flow-tip">初期化時のデータ　${dataLabel(sample.views[seed.view])}　見積金額 ${yen(seed.quote)}</p>
        ${flowFacts([
          ...(part.source ? [["申請番号", part.source + " の出力から取得"], ["期待金額", yen(part.amount)]] : []),
          ["前提条件", target.given], ["事後条件", target.outcome]
        ])}

        ${target.verification ? '<p class="flow-tip">単独実行時のDB照合は省略し、後続の画面で登録結果を確認します。</p>' : ""}`;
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
      if (!scenario.preparations) return "<p>事後処理は機能ごとに設定します。最後の機能では業務の事後条件を確認した後に実行します。</p>";
      return "<p>この実行で使用した申請と見積書をテストDBから削除します。条件の不一致や中断で終了した場合にも実行します。</p><p class='flow-tip'>実行履歴には結果と処理記録が残ります。</p>";
  }
}
