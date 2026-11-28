# 安全性政策

[English](../../../SECURITY.md) · [한국어](../ko/SECURITY.md) · [日本語](../ja/SECURITY.md) · [简体中文](../zh-CN/SECURITY.md) · **繁體中文** · [Deutsch](../de/SECURITY.md) · [Français](../fr/SECURITY.md) · [Español](../es/SECURITY.md) · [Português (Brasil)](../pt-BR/SECURITY.md)

> 本文為譯文。如與[英文版](../../../SECURITY.md)不一致，以英文版為準。

SwapPass 會在瀏覽器中儲存 Riot 登入 Cookie，因此我們會認真看待安全性回報。

## 回報漏洞

請**不要**為安全性問題建立公開的 issue。

- 請寄電子郵件至 **contact@xiu.kr**，主旨填寫 `SwapPass security`，或者
- 使用 GitHub 的[私人漏洞回報](https://github.com/XIUSoftKR/SwapPass/security/advisories/new)。

請寫明擴充功能版本、瀏覽器版本、您觀察到的現象，並盡可能附上重現步驟。請勿在回報中包含真實的 Cookie、工作階段值或帳號憑證。

您會在 7 天內收到首次回覆。修正發布後，除非您另有要求，否則會在變更記錄中向回報者致謝。

## 支援的版本

僅支援在 Chrome 線上應用程式商店和本存放區中發布的最新版本。

## 關於設計需要瞭解的事項

- 已儲存的工作階段存放在裝置上的 `chrome.storage.local` 中。它們**未加密**：任何能存取該瀏覽器設定檔的人都可以使用它們。請勿在共用電腦上使用 SwapPass。
- 擴充功能只擁有對 `*.riotgames.com` 的主機存取權，不會向任何其他來源發出要求。
- Riot 登入頁面上的內容指令碼（`extension/hint.js`）只會找出「保持登入狀態」核取方塊，並在其旁邊繪製一個提示泡泡。它不讀取表單欄位，不變更頁面本身的元素，也不傳送任何內容。
- `extension/notice.js` 只根據 `chrome.storage.local` 中的一個值繪製 SwapPass 自己的通知泡泡。它不讀取頁面。它在 Riot 頁面上執行，並透過 `activeTab` 在使用者開啟彈出視窗的分頁上執行；擴充功能對其他網站沒有常駐的存取權。
- 沒有遠端程式碼，沒有分析工具，也沒有伺服器元件。
