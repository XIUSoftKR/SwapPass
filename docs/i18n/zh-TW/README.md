<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**管理 Riot 帳號的 Xbox Game Pass 連結。**

找出已連結 Game Pass 的帳號，並可一鍵切換已儲存的 Riot 帳號，方便轉移連結。

[English](../../../README.md) · [한국어](../ko/README.md) · [日本語](../ja/README.md) · [简体中文](../zh-CN/README.md) · **繁體中文** · [Deutsch](../de/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md)

[網站](https://swappass.xiu.kr/zh-hant/) · [隱私權政策](https://swappass.xiu.kr/zh-hant/privacy/) · [回報問題](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="SwapPass 彈出視窗：最上方是已連結 Game Pass 的帳號，下方是已儲存的 Riot 帳號清單">

</div>

> [!NOTE]
> SwapPass 是非官方工具，與 Riot Games 和 Microsoft 沒有關聯，也未獲得其認可或贊助。

## 為什麼需要它

Xbox Game Pass 權益只能連結一個 Riot 帳號。如果您有多個帳號，每次轉移連結都要登出、登入已連結的帳號並解除連結、再次登出、登入另一個帳號再連結。SwapPass 會替您完成這些步驟。

1. 顯示已儲存的帳號中目前連結了 Game Pass 的那一個。
2. 選擇要接收 Game Pass 的帳號（點一下；上次轉出的帳號會直接顯示在卡片上）。
3. SwapPass 解除舊帳號的連結，並以新帳號開啟 Riot 的 Xbox 連結頁面。如果 Microsoft 詢問，只需選擇一次 Microsoft 帳號。此時 Riot 會讓舊帳號在所有地方登出，包括遊戲用戶端。SwapPass 會在轉移前提醒你，並在轉移後協助你重新登入該帳號，可以立即登入，也可以等需要時再登入。

只有在您點擊「轉移連結」時，SwapPass 才會變更連結，它從 [account.riotgames.com](https://account.riotgames.com/) 頁面傳送與 Riot 按鈕相同的請求。

## 功能

- **一鍵轉移 Game Pass 連結**：解除舊帳號的連結並連結到新帳號；只有 Microsoft 詢問時才需選擇 Microsoft 帳號。
- **尋找已連結的帳號**：檢查所有已儲存的帳號，把連結了 Game Pass 的帳號顯示在最上方。
- **一鍵切換**：不必登出，也不必重新登入。已開啟的 Riot 分頁會以新帳號重新載入。
- **登入時自動儲存**：登入 Riot 後帳號會被儲存，並在您正在檢視的頁面上顯示通知。可以關閉。
- **協助取得長期有效的登入**：只有勾選「保持登入狀態」，Riot 才會長期保持登入。SwapPass 會替您勾選此項以及驗證碼頁面上的「30 天內記住此裝置」，並標出以臨時登入儲存的帳號。
- **醒目的結果通知**：儲存、切換和檢查的結果顯示在您正在檢視的頁面頂端，而不是彈出視窗裡。
- **圖示一看便知**：工具列圖示顯示目前登入帳號的首字母；有帳號需要重新登入時顯示「!」。可以關閉。
- **鍵盤快速鍵**：Alt+Shift+S 開啟彈出視窗，Alt+Shift+Z 切換回上一個帳號。可在瀏覽器的快速鍵設定中變更。
- **帳號再多也一目了然**：清單放不下時每個帳號只占一行，從 10 個帳號起會出現搜尋欄。顯示 Riot ID、使用者名稱、國旗、Game Pass 狀態和備註。
- **常用帳號置頂**：置頂的帳號顯示在清單最上方，甚至排在已連結 Game Pass 的帳號之上，並帶有小圖釘標記。置頂設定只儲存在此瀏覽器中。
- **分三步轉移，重新登入也簡單**：轉移前會顯示哪個帳號將被登出，彈出視窗和 Riot 頁面顯示相同的三個步驟。被登出的帳號可以立即或稍後重新登入；如果 Chrome 已填好儲存的密碼，按一次 Enter 即可。
- **到期前更新，刪除可復原**：一鍵更新三天內到期的登入；刪除的帳號可在 10 秒內復原。
- **設定、紀錄與備份**：選擇主題，查看 Game Pass 的轉移紀錄，將備註和順序匯出為檔案或再匯入（不含登入資訊）。在工具列圖示上按右鍵可直接切換到最近使用的帳號。
- **淺色與深色主題，9 種語言**：韓文、英文、日文、簡體中文、繁體中文、德文、法文、西班牙文、葡萄牙文（巴西）。

## 安裝

### Chrome 線上應用程式商店

從 [Chrome 線上應用程式商店安裝](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof)。更新會自動推送。

### 從原始碼安裝

1. 從[最新發行版本](https://github.com/XIUSoftKR/SwapPass/releases/latest)下載 `SwapPass-<版本>.zip` 並解壓縮，或複製本存放區。
2. 開啟 `chrome://extensions`，開啟**開發人員模式**。
3. 按一下**載入未封裝項目**，選擇解壓縮後的資料夾（如果是複製的，選擇 `extension/` 資料夾）。

這樣安裝的擴充功能與從 Chrome 線上應用程式商店安裝的是兩個不同的擴充功能，不共用已儲存的帳號。

## 隱私與安全

- 登入 Cookie 和帳號資訊**僅儲存在此瀏覽器中**（`chrome.storage.local`），不會傳送給 XIUSoft 或任何其他人。
- 擴充功能**只與 `*.riotgames.com` 通訊**。沒有廣告、分析工具或遠端程式碼。
- 在 Riot 登入頁面，擴充功能會勾選「保持登入狀態」和「30 天內記住此裝置」，並填入先前登入的帳號或要重新登入的帳號的使用者名稱。當您開始重新登入或尋找已連結的帳號時，它會按一次 Riot 的 Google、Xbox 等登入按鈕；如果 Chrome 已填好密碼，您按下 Enter 時它會按一次登入按鈕。為此，它會在此瀏覽器中儲存登入所用的使用者名稱。它**從不讀取或儲存密碼**。
- 結果通知繪製在您正在檢視的頁面上：Riot 頁面，以及在其他網站上僅當您在該分頁開啟過彈出視窗之後。指令碼只繪製通知，**不讀取頁面內容**。
- 已儲存的登入資訊**未加密**。能使用此瀏覽器設定檔的人都能使用這些帳號，因此請勿在共用電腦上使用 SwapPass。
- 在 Riot 網站上直接登出會使該帳號的儲存副本失效。請使用 SwapPass 切換帳號。

完整政策請見 [swappass.xiu.kr/privacy](https://swappass.xiu.kr/zh-hant/privacy/)。回報漏洞請參閱 [SECURITY.md](../../../SECURITY.md)。

## 開發與貢獻

運作方式、各項權限的用途和開發方法請見[英文 README](../../../README.md)，貢獻方式請見 [CONTRIBUTING.md](../../../CONTRIBUTING.md)（英文）。本譯文與英文版不一致時，以英文版為準。

## 授權

程式碼以 [MIT 授權](../../../LICENSE)發布。SwapPass 和 XIUSoft 的名稱、標誌以及吉祥物圖畫不在其範圍內。

<div align="center">
<sub>製作 <a href="https://xiu.kr/zh-hant/">XIUSoft</a></sub>
</div>
