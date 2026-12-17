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

  function expand(definition, call, parents) {
    if (parents.includes(definition.id)) throw new Error("シナリオが循環しています。 " + [...parents, definition.id].join(" → "));
    const first = steps.length + 1;
    const amount = call?.amount ?? definition.inputs?.amount;
    const boundary = kind => {
      const node = call ?? part(kind, { owner: definition.id });
      program.push({ kind, part: node.id });
    };
    boundary("setup");
    boundary("pre");
    for (const item of definition.flow) {
      if (item.call) {
        const target = spec.scenarios.find(s => s.id === item.call);
        if (!target) throw new Error("呼び出し先がありません。 " + item.call);
        const node = part("call", { owner: target.id, first: steps.length + 1,
          source: item.source, amount: item.amount ?? target.inputs?.amount, setup: item.setup ?? false });
        expand(target, node, [...parents, definition.id]);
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
    boundary("cleanup");
  }

  expand(scenario, null, []);
  return { ...scenario, steps, parts, program, stepGroups: groups };
}

{
  const spec = globalThis.specification;
  spec.scenarios = spec.scenarios.map(scenario => composeScenario(spec, scenario));
}
