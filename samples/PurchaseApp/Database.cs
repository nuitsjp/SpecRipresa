using Microsoft.Data.Sqlite;

namespace PurchaseApp;

public sealed record RequestRow(string Number, string ItemName, string Applicant, long Amount, string Status);

/// <summary>申請の詳細。Quote は承認者が照合する見積金額で、未登録なら null。</summary>
internal sealed record RequestDetail(string Number, string ItemName, long Amount, string Purpose, string Status, long? Quote);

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
            SELECT r.Number, r.ItemName, r.Amount, r.Purpose, r.Status, q.Amount
            FROM PurchaseRequest r LEFT JOIN Quote q ON q.Number = r.Number WHERE r.Number = $n
            """;
        command.Parameters.AddWithValue("$n", number);
        using var reader = command.ExecuteReader();
        if (!reader.Read()) throw new InvalidOperationException($"申請 {number} がありません。");
        return new(reader.GetString(0), reader.GetString(1), reader.GetInt64(2), reader.GetString(3), reader.GetString(4),
            reader.IsDBNull(5) ? null : reader.GetInt64(5));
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

    // 下書きは画面だけで保持し、提出時に申請・履歴・通知をまとめて登録する。
    public string Submit(string item, long amount, string purpose)
    {
        // サンプルの不具合を再現する。DB 照合で不合格になる例を作るときだけ設定する。
        string status = Environment.GetEnvironmentVariable("PURCHASEAPP_DEFECT") == "status" ? "下書き" : "承認待ち";
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT COUNT(*) FROM PurchaseRequest";
        string number = $"REQ-{(long)command.ExecuteScalar()! + 1:000}";
        command.CommandText = """
            INSERT INTO PurchaseRequest VALUES($n, $applicant, $item, $amount, $purpose, $status, NULL, NULL);
            INSERT INTO RequestHistory VALUES($n, 1, '下書き作成', $applicant, '下書き', $amount);
            INSERT INTO RequestHistory VALUES($n, 2, '申請', $applicant, '承認待ち', $amount);
            INSERT INTO Notification VALUES($n, 'N-01', '申請受付', $applicant, '送信済み');
            INSERT INTO Notification VALUES($n, 'N-02', '承認依頼', $reviewer, '送信済み');
            """;
        command.Parameters.AddWithValue("$n", number);
        command.Parameters.AddWithValue("$applicant", Applicant);
        command.Parameters.AddWithValue("$reviewer", Reviewer);
        command.Parameters.AddWithValue("$item", item);
        command.Parameters.AddWithValue("$amount", amount);
        command.Parameters.AddWithValue("$purpose", purpose);
        command.Parameters.AddWithValue("$status", status);
        command.ExecuteNonQuery();
        transaction.Commit();
        return number;
    }

    // 承認者が決裁し、履歴と申請者への通知を登録する。
    public void Approve(string number)
    {
        // サンプルの不具合を再現する。承認しても状態が変わらない例を作るときだけ設定する。
        string status = Environment.GetEnvironmentVariable("PURCHASEAPP_DEFECT") == "approve" ? "承認待ち" : "承認済み";
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var command = connection.CreateCommand();
        command.CommandText = """
            UPDATE PurchaseRequest SET Status = $status, Reviewer = $reviewer WHERE Number = $n;
            INSERT INTO RequestHistory SELECT $n, MAX(Seq) + 1, '承認', $reviewer, '承認済み',
              (SELECT Amount FROM PurchaseRequest WHERE Number = $n) FROM RequestHistory WHERE Number = $n;
            INSERT INTO Notification VALUES($n, 'N-03', '承認完了', $applicant, '送信済み');
            """;
        command.Parameters.AddWithValue("$n", number);
        command.Parameters.AddWithValue("$status", status);
        command.Parameters.AddWithValue("$reviewer", Reviewer);
        command.Parameters.AddWithValue("$applicant", Applicant);
        command.ExecuteNonQuery();
        transaction.Commit();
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
