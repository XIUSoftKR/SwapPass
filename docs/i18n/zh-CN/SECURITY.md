# 安全政策

[English](../../../SECURITY.md) · [한국어](../ko/SECURITY.md) · [日本語](../ja/SECURITY.md) · **简体中文** · [繁體中文](../zh-TW/SECURITY.md) · [Deutsch](../de/SECURITY.md) · [Français](../fr/SECURITY.md) · [Español](../es/SECURITY.md) · [Português (Brasil)](../pt-BR/SECURITY.md)

> 本文为译文。如与[英文版](../../../SECURITY.md)不一致，以英文版为准。

SwapPass 会在浏览器中保存 Riot 登录 Cookie，因此我们会认真对待安全报告。

## 报告漏洞

请**不要**为安全问题创建公开的 issue。

- 请发送邮件至 **contact@xiu.kr**，主题写 `SwapPass security`，或者
- 使用 GitHub 的[私密漏洞报告](https://github.com/XIUSoftKR/SwapPass/security/advisories/new)。

请写明扩展程序版本、浏览器版本、您观察到的现象，并尽可能附上重现步骤。请勿在报告中包含真实的 Cookie、会话值或账号凭据。

您会在 7 天内收到首次回复。修复发布后，除非您另有要求，否则会在更新日志中对报告者致谢。

## 支持的版本

仅支持在 Chrome 应用商店和本仓库中发布的最新版本。

## 关于设计需要了解的事项

- 已保存的会话存放在设备上的 `chrome.storage.local` 中。它们**未加密**：任何能访问该浏览器个人资料的人都可以使用它们。请勿在共用电脑上使用 SwapPass。
- 扩展程序只拥有对 `*.riotgames.com` 的主机访问权限，不会向任何其他来源发出请求。
- Riot 登录页面上的内容脚本（`extension/hint.js`）只会找到“保持登录状态”复选框，并在其旁边绘制一个气泡。它不读取表单字段，不更改页面自身的元素，也不发送任何内容。
- `extension/notice.js` 只根据 `chrome.storage.local` 中的一个值绘制 SwapPass 自己的通知气泡。它不读取页面。它在 Riot 页面上运行，并通过 `activeTab` 在用户打开弹出窗口的标签页上运行；扩展程序对其他网站没有常驻访问权限。
- 没有远程代码，没有分析工具，也没有服务器组件。
