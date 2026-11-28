# 為 SwapPass 做出貢獻

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · [日本語](../ja/CONTRIBUTING.md) · [简体中文](../zh-CN/CONTRIBUTING.md) · **繁體中文** · [Deutsch](../de/CONTRIBUTING.md) · [Français](../fr/CONTRIBUTING.md) · [Español](../es/CONTRIBUTING.md) · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> 本文為譯文。如與[英文版](../../../CONTRIBUTING.md)不一致，以英文版為準。

感謝您撥出時間。這是一個小專案，所以流程很簡單。issue 和提取要求可以用您自己的語言撰寫；程式碼、註解和提交訊息使用英文。

## 開始之前

- **錯誤和想法**：除了小修正以外的任何變更，請先建立 [issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)，讓我們能就方向達成共識。
- **安全性問題**：請勿建立 issue。請遵循[安全性政策](SECURITY.md)。
- **請勿在 issue、提取要求或螢幕截圖中分享真實的 Cookie、工作階段值或帳號憑證。**不想公開的 Riot ID 請遮蔽。

## 適合本專案的變更

SwapPass 只有一個用途：管理 Xbox Game Pass 連結到哪個 Riot 帳號。適合的變更：

- 對切換、儲存和「檢查所有帳號」的修正
- 因應 Riot 帳號網站的變動
- 翻譯修正
- 無障礙和小幅的介面改進

不在範圍內的變更：

- 任何將遊戲操作、遊戲用戶端或 Riot 登入表單自動化的內容
- 新的主機權限、遠端程式碼、分析工具或廣告
- 對其他網站的支援

## 環境設定

除了 Node.js 和 Python 3 之外，不需要安裝任何東西。

1. Fork 並複製存放區。
2. 開啟 `chrome://extensions`，開啟**開發人員模式**，按一下**載入未封裝項目**，然後選擇 `extension/` 資料夾。
3. 每次變更後，按下 SwapPass 卡片上的重新載入按鈕。

## 進行變更

- **文字**：所有使用者看得到的字串都在 `scripts/build-locales.py` 中，每則訊息一列，共九個項目。請編輯該表格並執行 `python3 scripts/build-locales.py`。請勿手動編輯 `extension/_locales/`。
- **文件**：翻譯後的文件和 issue 表單由 `python3 scripts/build-docs.py` 根據 `docs/i18n/strings/` 產生。請編輯字串，而不是產生的檔案。
- **風格**：純 JavaScript，沒有建置步驟，沒有相依套件。請遵循您變更之處周圍的程式碼風格。
- **權限**：新增權限或主機的提取要求必須說明為什麼範圍更小的做法行不通。
- **檢查**：推送之前請執行 `sh scripts/check.sh`。CI 執行的是同一個指令碼。請在提取要求中說明您在真實瀏覽器中試過什麼。

## 提交訊息

提交遵循 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)：`type(scope): summary`，使用英文、小寫、祈使語氣，最多約 72 個字元。類型：`feat`、`fix`、`docs`、`style`、`refactor`、`test`、`build`、`ci`、`chore`。範例：`fix(session): restore the renewed cookie after a check`。

## 提取要求

- 每個提取要求只處理一個主題。
- 標題請寫得像提交訊息；它會成為合併提交。
- 請填寫範本。只要是看得見的變更，附上螢幕截圖會有幫助。
- 對於使用者看得到的變更，請在 `CHANGELOG.md` 的「Unreleased」下方加上一行。
- 請保持 `extension/manifest.json` 中的版本不變；維護者會在發行時修改它。

## 授權

參與貢獻即表示您同意您的貢獻以 [MIT 授權](../../../LICENSE)發布。
