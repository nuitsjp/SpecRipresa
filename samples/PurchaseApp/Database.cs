using Microsoft.Data.Sqlite;

namespace PurchaseApp;

public sealed record RequestRow(string Number, string ItemName, string Applicant, long Amount, string Status);

/// <summary>申請の詳細。Reason は差し戻し理由、Quote は承認者が照合する見積金額で、ないときは null。</summary>
internal sealed record RequestDetail(string Number, string ItemName, long Amount, string Purpose, string Status, string? Reason, long? Quote);

/// <summary>申請者の下書き（1件だけ）。金額は入力途中の文字列のまま保存する。</summary>
internal sealed record DraftRow(string ItemName, string Amount, string Purpose);

// 申請の保存先。テストは同じファイルを開き、初期化・照合・削除を行う。
internal sealed class Database(string path)
{
    public const string Applicant = "青木 遥", Reviewer = "森 健太";

    public void CreateTables() => Execute("""
        CREATE TABLE IF NOT EXISTS PurchaseRequest(
          Number TEXT PRIMARY KEY, Applicant TEXT NOT NULL, ItemName TEXT NOT NULL, Amount INTEGER NOT NULL,
          Purpose TEXT NOT NULL, Status TEXT NOT NULL, Reviewer TEXT, Reason TEXT);
        CREATE TABLE IF NOT EXISTS RequestHistory(
          Number TEXT NOT NULL, Seq INTEGER NOT NULL, Action TEXT NOT NULL, Actor TEXT NOT NULL,
          Status TEXT NOT NULL, Amount INTEGER NOT NULL, PRIMARY KEY(Number, Seq));
        CREATE TABLE IF NOT EXISTS Notification(
          Number TEXT NOT NULL, NoticeNo TEXT NOT NULL, Type TEXT NOT NULL, Recipient TEXT NOT NULL,
          Delivery TEXT NOT NULL, PRIMARY KEY(Number, NoticeNo));
        CREATE TABLE IF NOT EXISTS Quote(Number TEXT PRIMARY KEY, Amount INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS Draft(Applicant TEXT PRIMARY KEY, ItemName TEXT NOT NULL, Amount TEXT NOT NULL, Purpose TEXT NOT NULL);
        """);

    public List<RequestRow> Requests(string applicant) =>
        Rows("WHERE Applicant = $v ORDER BY Number DESC", applicant);

    /// <summary>承認者の承認待ち一覧。</summary>
    public List<RequestRow> Pending() => Rows("WHERE Status = $v ORDER BY Number", "承認待ち");

    public RequestDetail Find(string number)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT r.Number, r.ItemName, r.Amount, r.Purpose, r.Status, r.Reason, q.Amount
            FROM PurchaseRequest r LEFT JOIN Quote q ON q.Number = r.Number WHERE r.Number = $n
            """;
        command.Parameters.AddWithValue("$n", number);
        using var reader = command.ExecuteReader();
        if (!reader.Read()) throw new InvalidOperationException($"申請 {number} がありません。");
        return new(reader.GetString(0), reader.GetString(1), reader.GetInt64(2), reader.GetString(3), reader.GetString(4),
            reader.IsDBNull(5) ? null : reader.GetString(5), reader.IsDBNull(6) ? null : reader.GetInt64(6));
    }

    public DraftRow? FindDraft()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT ItemName, Amount, Purpose FROM Draft WHERE Applicant = $a";
        command.Parameters.AddWithValue("$a", Applicant);
        using var reader = command.ExecuteReader();
        return reader.Read() ? new(reader.GetString(0), reader.GetString(1), reader.GetString(2)) : null;
    }

    private List<RequestRow> Rows(string condition, string value)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT Number, ItemName, Applicant, Amount, Status FROM PurchaseRequest " + condition;
        command.Parameters.AddWithValue("$v", value);
        using var reader = command.ExecuteReader();
        var rows = new List<RequestRow>();
        while (reader.Read())
            rows.Add(new(reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetInt64(3), reader.GetString(4)));
        return rows;
    }

    // 提出時に申請・履歴・通知をまとめて登録し、下書きを消す。
    // 履歴の「下書き作成」には、保存済みの下書きがあればその金額を残す。
    public string Submit(string item, long amount, string purpose)
    {
        // サンプルの不具合を再現する。DB 照合で不合格になる例を作るときだけ設定する。
        string status = Defect == "status" ? "下書き" : "承認待ち";
        long drafted = long.TryParse(FindDraft()?.Amount, out long saved) ? saved : amount;
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT COUNT(*) FROM PurchaseRequest";
        string number = $"REQ-{(long)command.ExecuteScalar()! + 1:000}";
        command.CommandText = """
            INSERT INTO PurchaseRequest VALUES($n, $applicant, $item, $amount, $purpose, $status, NULL, NULL);
            INSERT INTO RequestHistory VALUES($n, 1, '下書き作成', $applicant, '下書き', $drafted);
            INSERT INTO RequestHistory VALUES($n, 2, '申請', $applicant, '承認待ち', $amount);
            INSERT INTO Notification VALUES($n, 'N-01', '申請受付', $applicant, '送信済み');
            INSERT INTO Notification VALUES($n, 'N-02', '承認依頼', $reviewer, '送信済み');
            DELETE FROM Draft WHERE Applicant = $applicant;
            """;
        Bind(command, number);
        command.Parameters.AddWithValue("$item", item);
        command.Parameters.AddWithValue("$amount", amount);
        command.Parameters.AddWithValue("$drafted", drafted);
        command.Parameters.AddWithValue("$purpose", purpose);
        command.Parameters.AddWithValue("$status", status);
        command.ExecuteNonQuery();
        transaction.Commit();
        return number;
    }

    // 承認者が決裁する。
    public void Approve(string number)
    {
        // サンプルの不具合を再現する。承認しても状態が変わらない例を作るときだけ設定する。
        string status = Defect == "approve" ? "承認待ち" : "承認済み";
        Record(number, "UPDATE PurchaseRequest SET Status = $status, Reviewer = $reviewer WHERE Number = $n;",
            "承認", Reviewer, "承認済み", "承認完了", Applicant, ("$status", status));
    }

    // 承認者が理由を添えて差し戻す。金額は申請時のまま残す。
    public void SendBack(string number, string reason) =>
        Record(number, "UPDATE PurchaseRequest SET Status = '差し戻し', Reviewer = $reviewer, Reason = $reason WHERE Number = $n;",
            "差し戻し", Reviewer, "差し戻し", "差し戻し", Applicant, ("$reason", reason));

    // 申請者が差し戻された申請を修正し、同じ番号で再提出する。決裁者と差し戻し理由は消す。
    public void Resubmit(string number, string item, long amount, string purpose) =>
        Record(number, """
            UPDATE PurchaseRequest SET ItemName = $item, Amount = $amount, Purpose = $purpose, Status = '承認待ち',
              Reviewer = NULL, Reason = NULL WHERE Number = $n;
            """, "再申請", Applicant, "承認待ち", "再承認依頼", Reviewer, ("$item", item), ("$amount", amount), ("$purpose", purpose));

    // 申請を更新し、履歴と通知を次の番号で1件ずつ追加する。履歴の金額は更新後の申請金額。
    private void Record(string number, string update, string action, string actor, string status, string notice, string recipient,
        params (string Name, object Value)[] values)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var command = connection.CreateCommand();
        command.CommandText = update + """
            INSERT INTO RequestHistory SELECT $n, MAX(Seq) + 1, $action, $actor, $after,
              (SELECT Amount FROM PurchaseRequest WHERE Number = $n) FROM RequestHistory WHERE Number = $n;
            INSERT INTO Notification SELECT $n, printf('N-%02d', COUNT(*) + 1), $notice, $recipient, '送信済み'
              FROM Notification WHERE Number = $n;
            """;
        Bind(command, number);
        command.Parameters.AddWithValue("$action", action);
        command.Parameters.AddWithValue("$actor", actor);
        command.Parameters.AddWithValue("$after", status);
        command.Parameters.AddWithValue("$notice", notice);
        command.Parameters.AddWithValue("$recipient", recipient);
        foreach (var (name, value) in values) command.Parameters.AddWithValue(name, value);
        command.ExecuteNonQuery();
        transaction.Commit();
    }

    private static string? Defect => Environment.GetEnvironmentVariable("PURCHASEAPP_DEFECT");

    private static void Bind(SqliteCommand command, string number)
    {
        command.Parameters.AddWithValue("$n", number);
        command.Parameters.AddWithValue("$applicant", Applicant);
        command.Parameters.AddWithValue("$reviewer", Reviewer);
    }

    private void Execute(string sql)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        command.ExecuteNonQuery();
    }

    private SqliteConnection Open()
    {
        var connection = new SqliteConnection($"Data Source={path}");
        connection.Open();
        return connection;
    }
}
