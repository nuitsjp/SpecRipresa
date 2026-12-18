// このサンプルで比較する範囲は申請番号1件。履歴と通知はその中で一意な番号で照合する。
const registrationTables = [
  { id: "PurchaseRequest", name: "購入申請", key: "申請番号", columns: {
    Applicant: "申請者", ItemName: "品名", Amount: "申請金額", Status: "状態", Reviewer: "決裁者", Reason: "差し戻し理由"
  } },
  { id: "RequestHistory", name: "処理履歴", key: "履歴番号", columns: {
    Action: "操作", Actor: "担当者", Status: "処理後の状態", Amount: "申請金額"
  } },
  { id: "Notification", name: "通知履歴", key: "通知番号", columns: {
    Type: "通知種別", Recipient: "宛先", Delivery: "配信状態"
  } }
];

function registrationRows(number, screen, action, draftAmount) {
  const applicant = "青木 遥", reviewer = "森 健太";
  const amount = Number(screen.amount);
  const initial = action === "再申請" ? 38500 : amount;
  const decided = ["承認", "差し戻し"].includes(action);
  const request = {
    Applicant: applicant, ItemName: screen.item, Amount: amount, Status: screen.status,
    Reviewer: decided ? reviewer : null, Reason: screen.comment || null
  };
  const history = {
    1: { Action: "下書き作成", Actor: applicant, Status: "下書き", Amount: draftAmount ?? initial },
    2: { Action: "申請", Actor: applicant, Status: "承認待ち", Amount: initial }
  };
  const notices = {
    "N-01": { Type: "申請受付", Recipient: applicant, Delivery: "送信済み" },
    "N-02": { Type: "承認依頼", Recipient: reviewer, Delivery: "送信済み" }
  };
  if (action !== "申請") {
    const approved = action === "承認";
    history[3] = { Action: approved ? "承認" : "差し戻し", Actor: reviewer, Status: approved ? "承認済み" : "差し戻し", Amount: initial };
    notices["N-03"] = { Type: approved ? "承認完了" : "差し戻し", Recipient: applicant, Delivery: "送信済み" };
  }
  if (action === "再申請") {
    history[4] = { Action: action, Actor: applicant, Status: screen.status, Amount: amount };
    notices["N-04"] = { Type: "再承認依頼", Recipient: reviewer, Delivery: "送信済み" };
  }
  return { PurchaseRequest: { [number]: request }, RequestHistory: history, Notification: notices };
}

// 期待値は仕様の到達状態、模擬DBの値は対象操作の取得結果から別々に組み立てる。
function compareRegistration(scenario, observation, example) {
  const { key, action } = scenario.verification;
  const draft = sample.views[scenario.setup.view];
  const draftAmount = draft.status === "下書き" && draft.amount ? Number(draft.amount) : null;
  const expected = registrationRows("REQ-001", sample.views[sample.steps[key].to], action, draftAmount);
  const number = observation.number.replace("申請番号　", "");
  const actual = registrationRows(number, observation.after, action, draftAmount);
  if (example === "diff") {
    const request = actual.PurchaseRequest[number];
    request.Status = action === "申請" ? "下書き" : action === "再申請" ? "差し戻し" : "承認待ち";
    if (request.Reviewer) request.Reviewer = null;
    else request.Amount = request.Amount === 38500 ? 35800 : 38500;
    delete actual.RequestHistory[Object.keys(actual.RequestHistory).at(-1)];
    actual.Notification["N-09"] = { Type: "承認依頼", Recipient: "森 健太", Delivery: "送信待ち" };
  }
  return compareTables(number, expected, actual);
}

function compareTables(number, expected, actual) {
  const differences = [];
  const tables = registrationTables.map(table => {
    const left = expected[table.id], right = actual[table.id];
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    const rows = [];
    const start = differences.length;
    for (const key of keys) {
      const want = left[key], got = right[key];
      const identity = { table: table.id, key };
      const changed = [];
      const kind = !got ? "missing" : !want ? "extra" : "matched";
      if (kind !== "matched") {
        differences.push({ ...identity, kind, expected: want ?? null, actual: got ?? null });
      } else {
        for (const column of Object.keys(table.columns)) {
          if (want[column] === got[column]) continue;
          changed.push(column);
          differences.push({ ...identity, kind: "value", column, expected: want[column], actual: got[column] });
        }
      }
      rows.push({ key, kind, changed, expected: want ?? null, actual: got ?? null });
    }
    return { ...table, rows, count: differences.length - start };
  });
  return { number, tables, differences };
}
