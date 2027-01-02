# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · オフライン読み取り専用ローカルプラグイン

## 概要

`dsh-gongwen-word-check` は、公文書起案者・事務局担当者・校正担当者向けの DeepSeek Harness（DSH）オフライン読み取り専用監査プラグインです。1 つ以上の公文書台帳（JSON、YAML、CSV、TSV）を読み込み、同梱ルールセット `rules/gongwen-word-check.yaml`（`GW-001`–`GW-007`）に基づき、文書番号の六角括弧形式、発出日時の解析可否、機関定義の文書種別一覧、主送先、件名文字数上限、文書番号の重複、テンプレートプレースホルダー残存を行・列単位で検出します。

![dsh-gongwen-word-check ツールカード](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## クイックスタート

1. プラグインをインストールします。

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. プロファイルパッチで有効化します（未設定時は `rules/gongwen-word-check.yaml` を自動使用します）。

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. 登録を確認し、同梱サンプルを実行します（ソースから利用する場合は先に `pnpm run build` を実行）。

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

同梱サンプル `samples/quickstart/input/GW-001-unsafe.json` の期待結果は `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` および `skipped: 1` です。アンインストールは `dsh plugin --profile <name> remove dsh-gongwen-word-check` を実行してください。Excel / WPS から書き出す場合は **CSV UTF-8** を選択してください。

## 主な機能

- **データ駆動の 7 ルール台帳監査**：文書番号形式（`GW-001`）、発出日（`GW-002`）、機関別文書種別一覧（`GW-003`）、主送先（`GW-004`）、件名長上限（`GW-005`）、単一・複数ファイル間の文書番号重複（`GW-006`）、プレースホルダー残存（`GW-007`）を検証します。
- **複数形式の読み取り専用解析**：`file`、`files`、インライン `material` で JSON / YAML / CSV / TSV を受け付け、元ファイルは一切変更しません。
- **明示的スキップと引用ガード**：`GW-003` は初期状態で `docKinds` が空のため `skipped` として明示報告され、読み込み時に引用と重大度上限（`warn` / `info`）を検証します。
- **Web UI ツールカードとスキル統合**：`./client` で専用ツールカードを提供し、対応プロファイルでは `gongwen-word-check` スキルと `/gongwen` コマンドを登録します。

## 動作の仕組み

メモリ上で決定論的なルール照合を行い、構造化された `issues`、`skipped`、`clean`、`execution`、`warnings` を返却します。必要に応じて Markdown レポートや SARIF を出力できます。

![dsh-gongwen-word-check フロー図](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## コマンド・ツール・UI

- **ツール**：`gongwen_word_check`（`file`、`files`、`material` 対応。詳細は [docs/configuration.md](docs/configuration.md)）。
- **スキルとコマンド**：`gongwen-word-check` スキルと `/gongwen` コマンドを登録します。
- **UI**：`./client` 経由で Web UI ツールカードを提供します。補足資料は [docs/DETAIL.md](docs/DETAIL.md) を参照してください。

## 設定

主な設定キーは `rulesFile`、`disabledRules`、`onlyRules`、`docKinds`、`maxTitleLength`、`placeholderTerms`、`maxMaterialBytes` です。全スキーマとルール一覧は [docs/configuration.md](docs/configuration.md) を参照してください。

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## セキュリティ境界・権限・制限事項

- **権限**：純ローカル読み取り専用 ESM プラグイン（`network: false`、`writes: []`）。外部通信やファイル書き込みは一切行いません。
- **監査範囲**：台帳のテキスト項目のみを対象とし、文書レイアウト（フォント、余白、印影位置）や句読点規則は検査しません。出力は人手レビュー用の差分提示です。
- **ローカル既定値**：`GW-005` の 60 文字上限は GB/T 9704-2012 の規定値ではなくローカル既定値です。`GW-007` は秘匿件名への誤検知を避けるため「某」を既定語彙から除外しています。

## 互換性

- **ホストとランタイム**：DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`、Node.js `^24.22.3 || >=26.13.1`、`pnpm@11.28.5`。
- **詳細**：[docs/compatibility.md](docs/compatibility.md) と [CHANGELOG.md](CHANGELOG.md) を参照してください。

## 拡張と応用

- **カスタムルールセット**：`rules/gongwen-word-check.yaml` を複製して `rulesFile` に指定することで、TypeScript を変更せずにルールや語彙を差し替えられます。
- **複数ファイル重複検出と CI**：`files` で複数台帳を一括検証し、`GW-006` 重複チェックや SARIF 出力を CI に組み込めます。

## FAQ

**漢数字の日付「二〇二六年三月十五日」が警告になるのはなぜですか？**
`GW-002` は GB/T 9704-2012 7.3.5.4 に基づきアラビア数字の日付（`2026-03-15` や `2026年3月15日`）を解析するためです。必要に応じて統一表記にするか `disabledRules` で無効化できます。

**`docKinds` を未設定のままにすると `GW-003` は自動合格になりますか？**
いいえ。未設定時は `skipped` に理由付きで記録され、未実施チェックが隠れることはありません。

**Excel や Word ファイルを直接読み込めますか？**
直接対応するのは JSON / YAML / CSV / TSV です。Excel や Word は事前に UTF-8 CSV/TSV へ書き出して渡してください。

## エコシステムと相互運用

PerryLink が保守する DeepSeek Harness プラグインファミリーの一員であり、`dsh-gongwen-flow-check` と連携して利用できます。一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` は型チェック、単体テスト、`check:client`、`check:citations`、README 同期検証、自己完結検証、ロックファイル検証を実行します。ライセンスは [Apache-2.0](LICENSE) です。
