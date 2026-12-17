using Microsoft.Data.Sqlite;
using SpecRipresa;

namespace PurchaseTests;

/// <summary>PurchaseApp と同じ SQLite ファイルを開き、テストデータの削除と照合用の読み出しを行う。</summary>
public sealed class PurchaseDatabase(string path)
{
    public static readonly TableSchema[] Registration =
    [
        new("PurchaseRequest", "購入申請", "申請番号", new Dictionary<string, string>
        {
            ["Applicant"] = "申請者", ["ItemName"] = "品名", ["Amount"] = "申請金額", ["Status"] = "状態",
            ["Reviewer"] = "決裁者", ["Reason"] = "差し戻し理由"
        }),
        new("RequestHistory", "処理履歴", "履歴番号", new Dictionary<string, string>
        {
            ["Action"] = "操作", ["Actor"] = "担当者", ["Status"] = "処理後の状態", ["Amount"] = "申請金額"
        }),
        new("Notification", "通知履歴", "通知番号", new Dictionary<string, string>
        {
            ["Type"] = "通知種別", ["Recipient"] = "宛先", ["Delivery"] = "配信状態"
        })
    ];

    // 各テーブルで行を特定する列。履歴と通知は申請番号の中で一意な番号で照合する。
    private static readonly Dictionary<string, string> Keys = new()
    {
        ["PurchaseRequest"] = "Number", ["RequestHistory"] = "Seq", ["Notification"] = "NoticeNo"
    };

    /// <summary>申請・履歴・通知・見積書をすべて削除する。DB 初期化と事後処理の両方で使う。</summary>
    public void Clear() => Execute("DELETE FROM PurchaseRequest; DELETE FROM RequestHistory; DELETE FROM Notification; DELETE FROM Quote;");

    /// <summary>
    /// 機能の単独実行の DB 初期化。サンプルの申請 REQ-001 と見積書を、承認待ちまたは承認済みの状態で登録する。
    /// 業務では前の機能が画面から登録するため使わない。
    /// </summary>
    public void Seed(bool approved)
    {
        Clear();
        Execute($"""
            INSERT INTO PurchaseRequest VALUES('{Sample.Number}', '{Sample.Applicant}', '{Sample.Item}', {Sample.Amount}, '{Sample.Purpose}',
              '{(approved ? "承認済み" : "承認待ち")}', {(approved ? $"'{Sample.Reviewer}'" : "NULL")}, NULL);
            INSERT INTO RequestHistory VALUES('{Sample.Number}', 1, '下書き作成', '{Sample.Applicant}', '下書き', {Sample.Amount});
            INSERT INTO RequestHistory VALUES('{Sample.Number}', 2, '申請', '{Sample.Applicant}', '承認待ち', {Sample.Amount});
            INSERT INTO Notification VALUES('{Sample.Number}', 'N-01', '申請受付', '{Sample.Applicant}', '送信済み');
            INSERT INTO Notification VALUES('{Sample.Number}', 'N-02', '承認依頼', '{Sample.Reviewer}', '送信済み');
            INSERT INTO Quote VALUES('{Sample.Number}', {Sample.Amount});
            """);
        if (approved)
        {
            Execute($"""
                INSERT INTO RequestHistory VALUES('{Sample.Number}', 3, '承認', '{Sample.Reviewer}', '承認済み', {Sample.Amount});
                INSERT INTO Notification VALUES('{Sample.Number}', 'N-03', '承認完了', '{Sample.Applicant}', '送信済み');
                """);
        }
    }

    /// <summary>見積金額を登録する。業務で申請と承認の間に行う準備。</summary>
    public void RegisterQuote(string number, long amount)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "INSERT INTO Quote VALUES($n, $a)";
        command.Parameters.AddWithValue("$n", number);
        command.Parameters.AddWithValue("$a", amount);
        command.ExecuteNonQuery();
    }

    /// <summary>申請の状態。申請がなければ null。</summary>
    public string? Status(string number)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT Status FROM PurchaseRequest WHERE Number = $n";
        command.Parameters.AddWithValue("$n", number);
        return command.ExecuteScalar() as string;
    }

    public string? LatestNumber()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT MAX(Number) FROM PurchaseRequest";
        return command.ExecuteScalar() as string;
    }

    /// <summary>申請番号に紐づく行を照合用に読み出す。</summary>
    public TableSet Snapshot(string number)
    {
        using var connection = Open();
        var set = new TableSet();
        foreach (var table in Registration)
        {
            using var command = connection.CreateCommand();
            command.CommandText = $"SELECT {Keys[table.Id]}, {string.Join(", ", table.Columns.Keys)} FROM {table.Id} WHERE Number = $n ORDER BY 1";
            command.Parameters.AddWithValue("$n", number);
            using var reader = command.ExecuteReader();
            var rows = new List<Row>();
            while (reader.Read())
            {
                var row = Row.Key(Convert.ToString(reader.GetValue(0), System.Globalization.CultureInfo.InvariantCulture)!);
                for (int i = 1; i < reader.FieldCount; i++) row.With(reader.GetName(i), reader.IsDBNull(i) ? null : reader.GetValue(i));
                rows.Add(row);
            }
            set[table.Id] = rows;
        }
        return set;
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
