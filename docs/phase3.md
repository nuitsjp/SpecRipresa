# 技術検証の結果（Issue #1 フェーズ3）

## 結論

Friendly による .NET 10 の WPF アプリの操作と値の取得、Windows Graphics Capture（WGC）による録画、手順と動画・画像の対応付け、失敗時の区間の切り出しは、手元の Windows 11 と GitHub Actions の Windows ランナーの両方で動作しました。フェーズ4に進むうえで妨げになる問題は見つかっていません。

ただし、Friendly を .NET 9 以降で使うには**独自のシリアライザーが必須**です。また、画面がロックされた状態での録画は確認していません（下記「確認できていないこと」）。

検証用のプログラム（[spikes/Phase3](https://github.com/nuitsjp/SpecRipresa/tree/b13ec90/spikes/Phase3)）と CI の定義（[phase3.yml](https://github.com/nuitsjp/SpecRipresa/blob/b13ec90/.github/workflows/phase3.yml)）は、フェーズ4で `src` の各プロジェクトに移したため削除しました。リンク先はコミット b13ec90 の時点のものです。

## 検証の内容

PurchaseApp を起動し、F-01 相当の4手順（品名・金額・購入理由の入力、申請）と F-04 相当の2手順（承認者への切り替え、承認）を続けて実行しました。F-01 と F-04 の間で2秒間録画を止め、伴走モードの判定待ちを模擬しています。結果は3つの条件で比べました。

| 条件 | 内容 | 結果（手元） | 結果（CI） |
| --- | --- | --- | --- |
| pass | すべての期待値が一致する | 合格。動画と画像を残さない | 同じ |
| fail | 承認後に「差し戻す」が表示されるという誤った期待値を置く | 手順6で不合格。F-04 の区間の動画（0.40秒）と手順5・6の画像だけを残す | 同じ（0.35秒） |
| crash | 承認の直前に PurchaseApp を強制終了する | 手順6で通信エラーとして不合格。F-04 の区間の動画（0.15秒）と、手順5の前後と手順6の操作前の画像を残す | 同じ（0.20秒） |

当時の実行方法は次のとおりです（Windows、.NET 10 SDK、FFmpeg が必要）。

```powershell
dotnet build samples/PurchaseApp -c Release
dotnet build spikes/Phase3 -c Release
spikes/Phase3/bin/Release/net10.0-windows10.0.22621.0/Phase3.exe samples/PurchaseApp/bin/Release/net10.0-windows/PurchaseApp.exe .generated/phase3/fail fail
```

出力フォルダーには `record.json`（手順ごとの開始・終了の動画内の秒数、取得値、合否）と、残した画像・動画ができます。

## 確認できたこと

1. **Friendly で .NET 10 のアプリを操作できる**: `Codeer.Friendly.Windows` 2.18.0 と `RM.Friendly.WPFStandardControls` 1.65.0 で、`x:Name` の付いたコントロールに入力・クリックし、`Text` などの値を読み取れました。テスト側のプロジェクトは `UseWPF` を有効にし、警告 NU1701 を抑止します（パッケージは .NET Framework 向けのみのため）。
2. **独自シリアライザーが必須**: 既定の Friendly は BinaryFormatter でプロセス間通信を行うため、.NET 9 以降では接続時に `PlatformNotSupportedException` になります。Friendly の [CustomSerializer.md](https://github.com/Codeer-Software/Friendly/blob/master/CustomSerializer.md) に従い、MessagePack 3.1.12 の `ICustomSerializer` 実装（[FriendlySerializer.cs](https://github.com/nuitsjp/SpecRipresa/blob/b13ec90/spikes/Phase3/FriendlySerializer.cs)）を `WindowsAppFriend.SetCustomSerializer` に渡すと動作しました。このシリアライザーと MessagePack は**テスト対象のプロセスにも読み込まれます**。
3. **WGC で対象ウィンドウだけを録画できる**: `IGraphicsCaptureItemInterop.CreateForWindow` でウィンドウを指定し、受け取ったフレームを一定のフレームレート（20fps）で FFmpeg に渡しました。黄色い枠は `IsBorderRequired = false` で消せます。このプロパティを使うため、ターゲットフレームワークを `net10.0-windows10.0.22621.0` にしました。
4. **手順と動画の位置を対応付けられる**: 書き込んだフレーム数から動画内の秒数を求め、手順の開始・終了と呼び出しの開始・終了に記録しました。fail の F-04 の動画は、F-01 終了時の画面→承認者への切り替え→承認済みの順に並び、記録した区間と一致しました。
5. **判定待ちを動画から除ける**: 一時停止中はフレームを書かないため、2秒の待機を含む実行時間 3.5 秒に対して動画は 1.4 秒でした。待機の前後で区間の秒数に空きはありません。
6. **失敗・異常終了でも区間を残せる**: 録画は Matroska（mkv）に書くため、途中で止めても再生できます。アプリを強制終了した場合も、失敗した呼び出しの開始から停止までを WebM に切り出せました。
7. **操作の反映を待つ**: 操作後に新しいフレームが届くまで待ち（上限1秒）、その後に操作後の画像を保存しました。固定の待機は入れていません。1手順は 0.15〜0.35 秒でした。
8. **CI で動く**: GitHub Actions の `windows-2025` ランナーで、ビルド、操作、録画、結果の判定まで成功しました（[実行記録](https://github.com/nuitsjp/SpecRipresa/actions/runs/50008417053)）。

## 確認できていないこと

- **画面がロックされた状態**（#3）: 手元の PC はロックせず、CI のランナーは常にサインインした画面で動きます。無人の実機でロックされた場合に WGC がフレームを受け取れるかは確認していません。
- **他のウィンドウに隠れた状態**（#4）: 手元の実行中に他のウィンドウが重なった可能性はありますが、意図して隠した状態は試していません。
- **ウィンドウの大きさが変わる場合**（#5）: 録画開始時の大きさに切り詰める処理を入れましたが、実際に大きさが変わる画面では試していません。

## フェーズ4以降への影響

- **SpecRipresa.Wpf.Friendly** に MessagePack のシリアライザーを含め、`SetCustomSerializer` の呼び出しも隠します。対象プロセスに読み込まれるアセンブリなので、依存関係は MessagePack だけに保ちます。
- **SpecRipresa.Capture** は `net10.0-windows10.0.22621.0` を対象にします。動画の書き出しは FFmpeg に依存しています。配布（フェーズ6）で FFmpeg を同梱するか、Media Foundation で書き出すかは、その時点で決めます。
- **マウスポインターは映らない**: Friendly の `Emulate*` はマウスを動かさないため、どこを操作したかは動画から分かりません。モックのように操作位置を示すには、操作したコントロールの位置を記録して表示側で重ねる必要があります。どこまで対応するかはフェーズ4で決めます。
- 動画が短い（1手順 0.2 秒前後）ため、Studio のプレーヤーでは手順単位の頭出しと低速再生が必要です。モックの再生速度の切り替えをそのまま使えます。
