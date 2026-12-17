// 分類名に依存せず、呼び出し先の手順を参照して実行順と動画の区間を決める。
function composeScenario(spec, scenario) {
  const steps = [];
  const parts = [];
  const program = [];
  const groups = [];

  function part(kind, properties) {
    const node = { kind, id: parts.length, ...properties };
    parts.push(node);
    return node;
  }

  function expand(definition, call, parents, businessPre) {
    if (parents.includes(definition.id)) throw new Error("シナリオが循環しています。 " + [...parents, definition.id].join(" → "));
    const amount = call?.amount ?? definition.inputs?.amount;
    const boundary = kind => {
      const node = call ?? part(kind, { owner: definition.id });
      program.push({ kind, part: node.id });
    };
    if (definition.preparations) {
      const node = call ?? part("setup", { owner: definition.id });
      for (const action of definition.preparations) {
        const op = { ...action, part: node.id };
        // 利用者の切り替えは動画に含め、手順番号と目視判定の対象から外す。
        if (action.kind === "account" && steps.length) {
          const previous = spec.steps[steps.at(-1)].to;
          if (spec.views[previous].role !== action.role) op.number = steps.push(spec.menuSwitches[previous]);
        }
        program.push(op);
      }
    } else {
      boundary("setup");
    }
    const first = steps.length + 1;
    if (call) call.menuStep = first;
    // 業務開始時の状態も、最初の機能で選んだ準備を終えてから検証する。
    if (businessPre) program.push({ kind: "pre", part: businessPre.id });
    const pre = definition.flow[0].prepare ? part("pre", { owner: definition.id }) : null;
    if (!pre) boundary("pre");
    for (const item of definition.flow) {
      if (item.call) {
        const target = spec.scenarios.find(s => s.id === item.call);
        if (!target) throw new Error("呼び出し先がありません。 " + item.call);
        const node = part("call", { owner: target.id, first: steps.length + 1,
          source: item.source, amount: item.amount ?? target.inputs?.amount, prepare: item.prepare, cleanup: item.cleanup });
        expand(target, node, [...parents, definition.id], node.first === 1 ? pre : null);
        node.last = steps.length;
      } else if (item.db) {
        const node = part("db", { ...item, owner: definition.id, after: steps.length });
        program.push({ kind: "db", part: node.id });
      } else {
        const key = item.byAmount ? item.byAmount[amount] : item;
        if (!spec.steps[key]) throw new Error(definition.id + " に対応する操作がありません。 " + (key ?? amount));
        const number = steps.push(key);
        const node = call ?? part("ui", { owner: definition.id, first: number, last: number });
        program.push({ kind: "ui", part: node.id, number });
        if (!call && definition.verification?.key === key) {
          const verify = part("verify", { owner: definition.id, after: number });
          program.push({ kind: "verify", part: verify.id });
        }
      }
    }
    for (const group of definition.localGroups ?? []) {
      groups.push({ ...group, first: first + group.first - 1, last: first + group.last - 1 });
    }
    boundary("post");
    if (definition.aftercare) {
      for (const action of definition.aftercare) boundary(action.kind);
    } else {
      boundary("cleanup");
    }
  }

  expand(scenario, null, []);
  // 動画の区間とテスト手順番号を分け、事前準備には番号を付けない。
  let number = 0;
  const numbers = program.filter(op => op.number).map(op => op.kind === "ui" ? ++number : null);
  return { ...scenario, steps, numbers, parts, program, stepGroups: groups };
}

{
  const spec = globalThis.specification;
  spec.scenarios = spec.scenarios.map(scenario => composeScenario(spec, scenario));
}
