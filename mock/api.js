// モックの api(path, body)。Studio（src/SpecRipresa.Studio/Studio.cs）と同じ要求に、収録した実行記録（data.js）で応える。
// - 仕様書は C# の定義を書き出したもの。分類、グループ、実行設定の変更はブラウザーのローカルストレージに保存する。
// - 「実行」は、同じシナリオを同じ実行設定で実行した記録を手順ごとに再生する。伴走モードでは手順と DB 照合で判定を待つ。
//   記録がない実行設定では実行できない。
// - 実行記録の画像と動画は runs/<記録の ID>/ にある。再生した記録からは "../<記録の ID>/<ファイル>" で参照する。
const mock = (() => {
  const data = mockData;
  const clone = value => structuredClone(value);
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const key = name => "specripresa.mock." + name;
  const load = (name, initial) => JSON.parse(localStorage.getItem(key(name)) ?? "null") ?? initial;
  const store = (name, value) => localStorage.setItem(key(name), JSON.stringify(value));
  const fail = message => new Error(message);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  const base = data.project;
  const scenarios = new Map(base.scenarios.map(s => [s.scenario, s]));
  const stepCount = s => s.calls.reduce((n, c) => n + c.steps.length, 0);
  // settings は { layout, groups, calls }。Studio の specripresa.settings.json と同じ形。
  const settings = load("settings", { layout: null, groups: {}, calls: {} });
  let current = null;   // 実行中か最後に実行した記録
  let run = null;       // 実行中の再生。{ stop, waiting: { target, resolve, reject } }

  // C# の定義（業務は呼び出し先の機能）のグループ。
  const definedGroups = id => scenarios.get(id).calls[0].steps.map(s => s.group);
  const defaultGroups = s => s.given == null ? definedGroups(s.scenario)
    : s.calls.flatMap(c => settings.groups[c.scenario] ?? definedGroups(c.scenario));
  const pathOf = id => settings.layout?.paths[id] ?? base.defaults.paths[id];

  // 保存済みの分類、グループ、実行設定を反映した未実行の記録。calls を渡すとその実行設定にする。
  function plan(id, calls) {
    const s = clone(scenarios.get(id));
    const callSettings = calls ?? settings.calls[id] ?? base.defaults.calls[id];
    // 業務のグループは、業務で設定するまで呼び出し先の機能のグループを使う。
    const own = s.given == null ? null : settings.groups[id];
    if (settings.layout) s.path = pathOf(id).filter(Boolean);
    let offset = 0;
    s.calls.forEach((call, c) => {
      if (settings.layout) call.path = pathOf(call.scenario).filter(Boolean);
      const groups = own?.slice(offset, offset + call.steps.length) ?? settings.groups[call.scenario];
      if (groups) call.steps.forEach((step, i) => { step.group = groups[i] || null; });
      offset += call.steps.length;
      call.settings = clone(callSettings[c]);
      for (const p of call.before) if (p.kind !== "given") p.enabled = p.kind === "account" ? call.settings.account : call.settings.initialize;
      for (const p of call.after) if (p.kind !== "then") p.enabled = call.settings.cleanup;
    });
    return s;
  }

  function project() {
    return {
      title: base.title,
      runs: "runs/",
      levels: settings.layout?.levels ?? base.defaults.levels,
      paths: Object.fromEntries(base.scenarios.map(s => [s.scenario, pathOf(s.scenario)])),
      scenarios: base.scenarios.map(s => plan(s.scenario)),
      defaults: { ...base.defaults, groups: Object.fromEntries(base.scenarios.map(s => [s.scenario, defaultGroups(s)])) }
    };
  }

  function save(name, scenario, value, defaults) {
    if (value == null || same(value, defaults)) delete settings[name][scenario];
    else settings[name][scenario] = value;
    store("settings", settings);
  }

  function saveSettings({ scenario, calls }) {
    const s = scenarios.get(scenario);
    if (!s) throw fail("Not Found");
    if (s.given == null) throw fail("機能の単独実行は、事前処理と事後処理をすべて行います。");
    if (calls && calls.length !== s.calls.length) throw fail("呼び出しの数が定義と異なります。");
    save("calls", scenario, calls, base.defaults.calls[scenario]);
  }

  function saveGroups({ scenario, groups }) {
    const s = scenarios.get(scenario);
    if (!s) throw fail("Not Found");
    if (groups && groups.length !== stepCount(s)) throw fail("手順の数が定義と異なります。");
    save("groups", scenario, groups?.map(g => g?.trim() || null), defaultGroups(s));
  }

  function saveLayout({ levels, paths }) {
    if (levels) {
      levels = levels.map(l => l.trim());
      if (!levels.length || levels.includes("") || new Set(levels).size !== levels.length)
        throw fail("分類名は1つ以上、空白や同じ名前にしないでください。");
      if (!paths || base.scenarios.some(s => paths[s.scenario]?.length !== levels.length))
        throw fail("すべてのシナリオの分類を、分類名と同じ数だけ指定してください。");
      paths = Object.fromEntries(base.scenarios.map(s => [s.scenario, paths[s.scenario].map(v => v.trim())]));
    }
    const layout = levels ? { levels, paths } : null;
    settings.layout = !layout || same(layout, { levels: base.defaults.levels, paths: base.defaults.paths }) ? null : layout;
    store("settings", settings);
  }

  const history = () => [...load("runs", []), ...clone(data.history)].sort((a, b) => b.id.localeCompare(a.id));

  function start({ scenario, mode, settings: calls }) {
    if (!scenarios.has(scenario)) throw fail("Not Found");
    if (current && !current.finishedAt) throw fail("別のシナリオを実行中です。");
    const record = plan(scenario, calls);
    const source = data.recordings.find(r => r.scenario === scenario && same(r.calls.map(c => c.settings), record.calls.map(c => c.settings)));
    if (!source) throw fail("モックには、この実行設定で実行した記録がありません。実行設定を初期設定に戻すか、別の組み合わせを試してください。");
    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    record.id = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}-${scenario}`;
    Object.assign(record, { mode, status: "実行中", startedAt: now.toISOString() });
    current = record;
    run = { stop: false, waiting: null };
    play(record, source, run);
    return { id: record.id };
  }

  // 記録の順に1行ずつ結果を写す。実行されなかった行（status が null）は飛ばす。
  async function play(record, source, control) {
    const file = name => name && `../${source.id}/${name}`;
    const tick = async ms => {
      await sleep(ms);
      if (control.stop) throw "stop";
    };
    const wait = target => new Promise((resolve, reject) => {
      record.waiting = target;
      control.waiting = { target, resolve, reject };
    }).finally(() => { record.waiting = null; control.waiting = null; });
    const copy = (to, from) => Object.assign(to, { status: from.status, observations: from.observations, error: from.error });
    let index = -1;
    const cleaned = new Set();
    try {
      for (index = 0; index < record.calls.length; index++) {
        const call = record.calls[index], recorded = source.calls[index];
        if (recorded.status == null && !recorded.after.some(p => p.status)) break;
        call.start = recorded.start;
        for (const [i, p] of call.setups.entries()) if (recorded.setups[i].status) { await tick(250); copy(p, recorded.setups[i]); }
        call.input = recorded.input;
        for (const [i, p] of call.before.entries()) if (recorded.before[i].status) { await tick(250); copy(p, recorded.before[i]); }
        for (const [i, step] of call.steps.entries()) {
          const r = recorded.steps[i];
          if (!r.status) continue;
          await tick(Math.min(1200, Math.max(400, (r.end - r.start) * 1000)));
          Object.assign(step, { observations: r.observations, error: r.error, before: file(r.before), after: file(r.after), start: r.start, end: r.end });
          const judgment = record.mode === "guided" && !r.error ? await wait("step-" + step.number) : null;
          Object.assign(step, { judgment, status: r.status === "ok" && judgment?.passed !== false ? "ok" : "ng" });
          if (call.database?.afterStep === step.number && recorded.database?.status) {
            await tick(400);
            call.database.comparison = recorded.database.comparison;
            const verdict = record.mode === "guided" ? await wait("database") : null;
            const matched = recorded.database.comparison.tables.every(t => t.differences === 0);
            Object.assign(call.database, { judgment: verdict, status: matched && verdict?.passed !== false ? "ok" : "ng" });
          }
        }
        for (const [i, p] of call.after.entries()) if (recorded.after[i].status) { await tick(250); copy(p, recorded.after[i]); }
        if (recorded.after.some(p => p.kind !== "then" && p.status)) cleaned.add(index);
        Object.assign(call, { output: recorded.output, end: recorded.end, movie: file(recorded.movie) });
        const judged = call.steps.some(s => s.status === "ng") || call.database?.status === "ng";
        call.status = recorded.status && (judged ? "ng" : recorded.status);
      }
      record.failure = source.failure;
      index = -1;
    } catch (reason) {
      if (reason !== "stop") throw reason;
      // 中断したら、実行中とそれ以降の呼び出しのうち事後処理が有効なものを1回だけ実行する。
      record.failure = "実行を中断しました。";
      const stopped = record.calls[index];
      stopped.status = "ng";
      stopped.movie = file(source.calls[index].movie);
      for (let i = index; i < record.calls.length; i++) {
        if (!record.calls[i].settings.cleanup || cleaned.has(i)) continue;
        for (const p of record.calls[i].after) if (p.kind !== "then") p.status = "ok";
      }
    }
    const passed = !control.stop && !record.failure && record.calls.every(c => c.status === "ok");
    record.status = control.stop ? "中断" : passed ? "合格" : "不合格";
    // 画像と動画は、不合格・中断した呼び出しの分だけ残す。
    for (const call of record.calls) {
      if (!passed && call.status === "ng") continue;
      call.movie = null;
      for (const step of call.steps) step.before = step.after = null;
    }
    record.finishedAt = new Date().toISOString();
    store("runs", [clone(record), ...load("runs", [])]);
    run = null;
  }

  function judge({ target, passed, comment }) {
    if (run?.waiting?.target !== target) throw fail("判定を待っている行ではありません。");
    run.waiting.resolve({ passed, comment: comment?.trim() || null });
  }

  function stop() {
    if (!run) return;
    run.stop = true;
    run.waiting?.reject("stop");
  }

  const routes = {
    "GET project": project,
    "POST settings": saveSettings,
    "POST groups": saveGroups,
    "POST layout": saveLayout,
    "GET runs": history,
    "GET runs/current": () => current && clone(current),
    "POST runs": start,
    "POST runs/current/judgment": judge,
    "POST runs/current/stop": stop
  };
  return (path, body) => {
    const route = routes[(body ? "POST " : "GET ") + path];
    if (!route) throw fail("Not Found");
    return route(body) ?? null;
  };
})();

const api = async (path, body) => mock(path, body);
