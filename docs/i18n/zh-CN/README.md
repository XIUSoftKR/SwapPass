<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**管理 Riot 账号的 Xbox Game Pass 关联。**

找出已关联 Game Pass 的账号，并可一键切换已保存的 Riot 账号，方便转移关联。

[English](../../../README.md) · [한국어](../ko/README.md) · [日本語](../ja/README.md) · **简体中文** · [繁體中文](../zh-TW/README.md) · [Deutsch](../de/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md)

[网站](https://swappass.xiu.kr/zh-hans/) · [隐私政策](https://swappass.xiu.kr/zh-hans/privacy/) · [报告问题](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="SwapPass 弹出窗口：最上方是已关联 Game Pass 的账号，下方是已保存的 Riot 账号列表">

</div>

> [!NOTE]
> SwapPass 是非官方工具，与 Riot Games 和 Microsoft 没有关联，也未获得其认可或赞助。

## 为什么需要它

Xbox Game Pass 权益只能关联一个 Riot 账号。如果您有多个账号，每次转移关联都要退出登录、登录已关联的账号并解除关联、再次退出、登录另一个账号再关联。SwapPass 会替您完成这些步骤。

1. 显示已保存的账号中当前关联了 Game Pass 的那一个。
2. 选择要接收 Game Pass 的账号（点击一次；上次转出的账号会直接显示在卡片上）。
3. SwapPass 解除旧账号的关联，并以新账号打开 Riot 的 Xbox 关联页面。如果 Microsoft 询问，只需选择一次 Microsoft 账号。此时 Riot 会让旧账号在所有地方退出登录，包括游戏客户端。SwapPass 会在转移前提醒你，并在转移后帮你重新登录该账号，可以立即登录，也可以等需要时再登录。

只有在您点击“转移关联”时，SwapPass 才会更改关联，它从 [account.riotgames.com](https://account.riotgames.com/) 页面发送与 Riot 按钮相同的请求。

## 功能

- **一键转移 Game Pass 关联**：解除旧账号的关联并关联到新账号；只有 Microsoft 询问时才需选择 Microsoft 账号。
- **查找已关联的账号**：检查所有已保存的账号，把关联了 Game Pass 的账号显示在最上方。
- **一键切换**：无需退出，也无需重新登录。已打开的 Riot 标签页会以新账号重新加载。
- **登录时自动保存**：登录 Riot 后账号会被保存，并在您正在查看的页面上显示通知。可以关闭。
- **帮助获得长期有效的登录**：只有勾选“保持登录状态”，Riot 才会长期保持登录。SwapPass 会替您勾选此项以及验证码页面上的“30 天内记住此设备”，并标出以临时登录保存的账号。
- **醒目的结果通知**：保存、切换和检查的结果显示在您正在查看的页面顶部，而不是弹出窗口里。
- **图标一看便知**：工具栏图标显示当前登录账号的首字母；有账号需要重新登录时显示“!”。可以关闭。
- **键盘快捷键**：Alt+Shift+S 打开弹出窗口，Alt+Shift+Z 切换回上一个账号。可在浏览器的快捷键设置中更改。
- **账号再多也一目了然**：列表放不下时每个账号只占一行，从 10 个账号起会出现搜索框。显示 Riot ID、用户名、国旗、Game Pass 状态和备注。
- **常用账号置顶**：置顶的账号显示在列表最上方，甚至排在已关联 Game Pass 的账号之上，并带有小图钉标记。置顶设置只保存在此浏览器中。
- **分三步转移，重新登录也简单**：转移前会显示哪个账号将被退出登录，弹出窗口和 Riot 页面显示相同的三个步骤。被退出的账号可以立即或稍后重新登录；如果 Chrome 已填好保存的密码，按一次 Enter 即可。
- **到期前续期，删除可撤销**：一键续期三天内过期的登录；删除的账号可在 10 秒内撤销。
- **设置、记录与备份**：选择主题，查看 Game Pass 的转移记录，将备注和顺序导出为文件或再导入（不含登录信息）。右键点击工具栏图标可直接切换到最近使用的账号。
- **浅色和深色主题，9 种语言**：韩语、英语、日语、简体中文、繁体中文、德语、法语、西班牙语、葡萄牙语（巴西）。

## 安装

### Chrome 应用商店

从 [Chrome 应用商店安装](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof)。更新会自动推送。

### 从源代码安装

1. 从[最新发布版本](https://github.com/XIUSoftKR/SwapPass/releases/latest)下载 `SwapPass-<版本>.zip` 并解压，或克隆本仓库。
2. 打开 `chrome://extensions`，开启**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择解压后的文件夹（如果是克隆的，选择 `extension/` 文件夹）。

这样安装的扩展与从 Chrome 应用商店安装的是两个不同的扩展，不共享已保存的账号。

## 隐私与安全

- 登录 Cookie 和账号信息**仅保存在此浏览器中**（`chrome.storage.local`），不会发送给 XIUSoft 或任何其他人。
- 扩展程序**只与 `*.riotgames.com` 通信**。没有广告、分析工具或远程代码。
- 在 Riot 登录页面，扩展会勾选“保持登录状态”和“30 天内记住此设备”，并填入之前登录的账号或要重新登录的账号的用户名。当您开始重新登录或查找已关联的账号时，它会点击一次 Riot 的 Google、Xbox 等登录按钮；如果 Chrome 已填好密码，您按下 Enter 时它会点击一次登录按钮。为此，它会在此浏览器中保存登录所用的用户名。它**从不读取或保存密码**。
- 结果通知绘制在您正在查看的页面上：Riot 页面，以及在其他网站上仅当您在该标签页打开过弹出窗口之后。脚本只绘制通知，**不读取页面内容**。
- 已保存的登录信息**未加密**。能使用此浏览器个人资料的人都能使用这些账号，因此请勿在共用电脑上使用 SwapPass。
- 在 Riot 网站上直接退出登录会使该账号的保存副本失效。请使用 SwapPass 切换账号。

完整政策见 [swappass.xiu.kr/privacy](https://swappass.xiu.kr/zh-hans/privacy/)。报告漏洞请参阅 [SECURITY.md](../../../SECURITY.md)。

## 开发与贡献

工作原理、各项权限的用途和开发方法见[英文 README](../../../README.md)，贡献方法见 [CONTRIBUTING.md](../../../CONTRIBUTING.md)（英文）。本译文与英文版不一致时，以英文版为准。

## 许可证

代码以 [MIT 许可证](../../../LICENSE)发布。SwapPass 和 XIUSoft 的名称、标志以及吉祥物图画不在其范围内。

<div align="center">
<sub>制作 <a href="https://xiu.kr/zh-hans/">XIUSoft</a></sub>
</div>
