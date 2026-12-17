using Microsoft.Data.Sqlite;

namespace PurchaseApp;

public sealed record RequestRow(string Number, string ItemName, string Applicant, long Amount, string Status);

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
        """);

    public List<RequestRow> Requests(string applicant)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT Number, ItemName, Applicant, Amount, Status FROM PurchaseRequest WHERE Applicant = $a ORDER BY Number DESC";
        command.Parameters.AddWithValue("$a", applicant);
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
