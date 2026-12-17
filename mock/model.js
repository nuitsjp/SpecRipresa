const sample = globalThis.specification;
const scenarios = sample.scenarios;
const stepOf = (scenario, index) => sample.steps[scenario.steps[index]];
const stillPath = key => "media/" + (sample.views[key].image ?? key) + ".png";
const testCount = target => target.program.filter(op => op.kind === "ui").length;
const checksFor = (step, mode) => mode === "guided" ? step.checks ?? [] : [];
const initialLayout = () => ({
  levels: [...sample.levels],
  paths: Object.fromEntries(scenarios.map(s => [s.id, sample.levels.map((_, index) => s.path[index] ?? "")]))
});

function groupsFor(layout, id) {
  return layout.levels.flatMap((name, i) => {
    const value = layout.paths[id][i];
    return value ? [{ name, value }] : [];
  });
}

function buildTree(layout, search) {
  const root = { folders: [], scenarios: [] };
  for (const scenario of scenarios) {
    const path = groupsFor(layout, scenario.id);
    const text = [scenario.id, scenario.title, scenario.goal, ...path.flatMap(group => [group.name, group.value])].join(" ");
    if (search && !text.toLowerCase().includes(search.toLowerCase())) continue;
    let branch = root;
    for (const { name, value } of path) {
      let folder = branch.folders.find(f => f.value === value && f.name === name);
      if (!folder) {
        folder = { name, value, folders: [], scenarios: [] };
        branch.folders.push(folder);
      }
      branch = folder;
    }
    branch.scenarios.push(scenario);
  }
  return root;
}

function newRun(scenario, mode, layout, stepGroups, settings) {
  return {
    scenario: scenario.id, title: scenario.title, mode,
    path: groupsFor(layout, scenario.id), stepGroups, settings, started: Date.now(),
    cursor: 0, procedures: [], outputs: {}, results: []
  };
}

// 動画生成時に WPF から読み取った値と、各手順が期待する操作後の値を照合する。
function completeStep(run, scenario, index) {
  const step = stepOf(scenario, index);
  let observed = globalThis.observations[scenario.steps[index]];
  const expected = sample.views[step.to];
  const part = scenario.parts[stepPart(scenario, index + 1)];
  const switching = part.kind === "call" && index + 1 < part.menuStep;
  if (switching) {
    const role = observed.after.role;
    run.state.screen = menuFor(run.state.screen, role);
    observed = { ...observed, after: run.state.screen, number: run.state.number && "申請番号　" + run.state.number };
  } else {
    run.state.screen = { ...observed.after };
    run.state.number = observed.number.replace("申請番号　", "");
  }
  run.results.push({
    part: part.id, owner: part.owner,
    number: scenario.numbers[index], title: step.title, action: step.action, expected: step.expected,
    startSeconds: index * sample.secondsPerStep, endSeconds: (index + 1) * sample.secondsPerStep,
    before: stillPath(step.from), after: stillPath(step.to),
    movie: "media/" + scenario.id + ".webm",
    observed, preparation: switching, automated: switching ? null :
      Object.entries(expected).every(([k, value]) => observed.after[k] === value)
      && (!scenarioById(part.owner).compareRequest || !observed.editable),
    completed: Date.now(),
    checks: switching ? [] : checksFor(step, run.mode).map(text => ({ text, verdict: null }))
  });
  if (switching) {
    const role = observed.after.role;
    recordProcedure(run, part, "account", "ok",
      `${role}の${accountName(role)}に切り替えました。`, { startSeconds: index * sample.secondsPerStep });
  }
}

const modeLabel = { guided: "伴走モード", auto: "自動モード" };
const verdictName = { ok: "合格", ng: "不合格" };
const verdictColor = { ok: "green", ng: "red" };
const statusText = { ok: "合格", ng: "不合格", pending: "要確認", stopped: "中断" };

function summary(run) {
  const checks = run.results.flatMap(r => checksFor(r, run.mode));
  if (run.database) checks.push(...checksFor(run.database, run.mode));
  const rejected = checks.filter(c => c.verdict === "ng").length;
  const skipped = checks.filter(c => !c.verdict).length;
  const unresolved = skipped;
  const failed = run.failure || rejected > 0 || run.results.some(r => r.automated === false);
  const status = run.stopped ? "stopped" : failed ? "ng" : unresolved ? "pending" : "ok";
  return { status, rejected, skipped, unresolved, confirmed: checks.length - unresolved, auto: run.results.filter(r => r.automated).length };
}

function reviewIndex(record) {
  const problem = record.results.findIndex(r => r.automated === false || checksFor(r, record.mode).some(c => c.verdict === "ng"));
  if (problem >= 0) return problem;
  const pending = record.results.findIndex(r => checksFor(r, record.mode).some(c => c.verdict !== "ok"));
  if (pending >= 0) return pending;
  return Math.max(0, record.results.length - 1);
}
