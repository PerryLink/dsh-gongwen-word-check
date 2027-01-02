# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · Node `^24.22.3 || >=26.13.1` · 軸1 執行隔離：Plugin Local-Only（外掛零外聯） · 軸2 端到端資料邊界：`Egress: Unknown (Host-Managed)`

## 簡介

`dsh-gongwen-word-check` 是一款面向文秘、公文起草人與辦公室核稿人的 DeepSeek Harness（DSH）純本地唯讀核查外掛。外掛讀取一份或多份公文台帳（JSON、YAML、CSV 或 TSV），依據隨包規則庫 `rules/gongwen-word-check.yaml`（`GW-001`–`GW-007`）逐行核對發文字號六角括號形式、成文日期可解析性、本機關文種清單、主送機關填寫、標題長度上限、文號唯一性及範本預留位置殘留，輸出精確到行與欄的覆核差異清單。

![dsh-gongwen-word-check 工具卡片截圖](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. 在 profile patch 中啟用外掛（未帶 `config` 時自動使用隨包預設規則庫 `rules/gongwen-word-check.yaml`）：

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. 驗證外掛已載入，並執行隨包範例（從原始碼安裝需先執行 `pnpm run build`）：

```sh
# macOS / Linux
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
# Windows (PowerShell)
dsh --profile <name> --dump-config | Select-String 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

> **裝完後第一句試試**：`用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。`（隨包範例：`samples/quickstart/input/GW-001-unsafe.json`，也可使用 `/gongwen <台帳檔案路徑>`）。
> **Excel / Word 轉檔提示**：本外掛純本地唯讀解析 `JSON / YAML / CSV / TSV`；請先在 Excel 或 WPS 中另存為 **CSV UTF-8（逗號分隔）**。

範例輸出摘要為 `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` 與 `skipped: 1`（對應 `samples/quickstart/expected/result.json`）。解除安裝請執行 `dsh plugin --profile <name> remove dsh-gongwen-word-check`。

## 核心能力

- **資料驅動的七條公文台帳規則**：涵蓋發文字號格式（`GW-001`）、成文日期（`GW-002`）、本機關文種清單（`GW-003`）、主送機關（`GW-004`）、標題長度上限（`GW-005`）、台帳內及跨檔案文號查重（`GW-006`）與範本預留位置排查（`GW-007`）。
- **多格式唯讀解析**：支援透過 `file`、`files` 或內聯 `material` 傳入 JSON、YAML、CSV、TSV，原件永不修改，並隨報告回傳非致命解析提示 `warnings`。
- **透明的未執行報告與引文守衛**：`GW-003` 文種清單出廠為空，未設定時自動進入 `skipped` 而非靜默通過；載入期強制校驗規則引文與嚴重級上限（`warn` / `info`）。
- **完整接入面**：內建 Web 專用工具卡（`./client`），並在支援 skills/commands 的 profile 中註冊 `gongwen-word-check` 技能與 `/gongwen` 命令。

## 工作原理

外掛在記憶體中進行純確定性規則比對：解析台帳檔案後，將每一行與版本化 YAML 規則庫逐條比對，輸出結構化的 `issues`、`skipped`、`clean`、`execution` 與 `warnings`，並可按需渲染 Markdown 報告或匯出 SARIF。

![dsh-gongwen-word-check 核對邊界與流程](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## 命令、工具與介面

- **工具**：`gongwen_word_check`（支援 `file`、`files`、`material` 參數；完整參數與規則對照表見 [配置與規則參考](docs/configuration.md)）。
- **技能與命令**：在啟用 skills/commands 的 profile 中提供 `gongwen-word-check` 技能與 `/gongwen` 命令；未啟用時直接呼叫工具仍可正常運作。
- **介面**：透過 `./client` 註冊 Web 專用工具卡，在 DSH Web UI 中呈現結構化差異清單；另附細節說明見 [docs/DETAIL.zh.md](docs/DETAIL.zh.md)。

## 配置

常用設定鍵包括 `rulesFile`、`disabledRules`、`onlyRules`、`docKinds`、`maxTitleLength`、`placeholderTerms` 與 `maxMaterialBytes`。完整參數型別、預設值與規則表見 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## 安全邊界、權限與已知限制

- **執行權限**：純本地唯讀 ESM 外掛，`network: false`、`writes: []`，不連網、不呼叫外部模型、不修改使用者原件。
- **核對邊界**：僅核對**公文台帳登記的文字**，不檢查公文正本版式（字型、字號、頁邊距、印章位置）或標點、數字規範；所有結果僅作人工覆核差異提示，不構成合規或責任定性結論。
- **本地閾值說明**：`GW-005` 預設 60 字上限為本規則庫本地設定而非 GB/T 9704-2012 數值；`GW-007` 預留位置詞表有意排除「某」字，避免誤傷涉密事由正當標題。

## 相容性

- **宿主與執行環境**：DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式）、Node.js `^24.22.3 || >=26.13.1`、套件管理器 `pnpm@11.28.5`。
- **詳細矩陣**：歷史版本相容紀錄與驗證環境見 [docs/compatibility.md](docs/compatibility.md) 與 [CHANGELOG.md](CHANGELOG.md)。

## 擴展與進階

- **自訂規則庫**：複製 `rules/gongwen-word-check.yaml` 並將 `rulesFile` 指向新路徑，即可在不改動 TypeScript 程式碼的前提下替換規則與詞表。
- **跨檔案查重與批次流程**：透過 `files` 一次傳入多份台帳即可跨檔案偵測 `GW-006` 重號，或結合 `output.render` 與 SARIF 輸出接入 CI 覆核流程。

## FAQ

**成文日期寫成漢字「二〇二六年三月十五日」為何會報錯？**
`GW-002` 依據 GB/T 9704-2012 7.3.5.4 辨識阿拉伯數字日期（如 `2026-03-15` 或 `2026年3月15日`），漢字日期會如實提示無法解析，建議統一寫法或透過 `disabledRules` 停用該條。

**未設定本機關文種清單時，`GW-003` 會靜默通過嗎？**
不會。`docKinds` 出廠為空，未設定時 `GW-003` 會明確出現在 `skipped` 清單中並說明原因，確保空 `issues` 不會掩蓋未執行的檢查。

**支援直接讀取 Excel 或 Word 嗎？**
外掛直接讀取 JSON、YAML、CSV 與 TSV；Excel/Word 可先匯出為 UTF-8 CSV/TSV 後再傳入。

## 生態與互操作

本外掛屬於 PerryLink 維護的 DeepSeek Harness 外掛家族，可與同系列公文流程核查外掛 `dsh-gongwen-flow-check` 搭配使用。完整外掛清單與狀態見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` 依序執行型別檢查、單元測試、用戶端語法檢查（`check:client`）、引文守衛（`check:citations`）、README 同步校驗、自包含校驗與鎖檔案檢查。本專案採用 [Apache-2.0](LICENSE) 授權條款。
