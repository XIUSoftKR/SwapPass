# 为 SwapPass 做贡献

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · [日本語](../ja/CONTRIBUTING.md) · **简体中文** · [繁體中文](../zh-TW/CONTRIBUTING.md) · [Deutsch](../de/CONTRIBUTING.md) · [Français](../fr/CONTRIBUTING.md) · [Español](../es/CONTRIBUTING.md) · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> 本文为译文。如与[英文版](../../../CONTRIBUTING.md)不一致，以英文版为准。

感谢您抽出时间。这是一个小项目，所以流程很简单。issue 和拉取请求可以用您自己的语言撰写；代码、注释和提交信息使用英文。

## 开始之前

- **错误和想法**：除小修复以外的任何改动，请先创建 [issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)，以便我们就方向达成一致。
- **安全问题**：请勿创建 issue。请遵循[安全政策](SECURITY.md)。
- **请勿在 issue、拉取请求或截图中分享真实的 Cookie、会话值或账号凭据。**不想公开的 Riot ID 请打码。

## 适合本项目的改动

SwapPass 只有一个用途：管理 Xbox Game Pass 关联到哪个 Riot 账号。适合的改动：

- 对切换、保存和“检查所有账号”的修复
- 应对 Riot 账号网站的变化
- 翻译更正
- 无障碍和小的界面改进

不在范围内的改动：

- 任何对游戏操作、游戏客户端或 Riot 登录表单进行自动化的内容
- 新的主机权限、远程代码、分析工具或广告
- 对其他网站的支持

## 环境设置

除了 Node.js 和 Python 3 之外，不需要安装任何东西。

1. Fork 并克隆仓库。
2. 打开 `chrome://extensions`，开启**开发者模式**，点击**加载已解压的扩展程序**，然后选择 `extension/` 文件夹。
3. 每次修改后，按 SwapPass 卡片上的重新加载按钮。

## 进行修改

- **文本**：所有面向用户的字符串都在 `scripts/build-locales.py` 中，每条消息一行，共九个条目。请编辑该表格并运行 `python3 scripts/build-locales.py`。请勿手动编辑 `extension/_locales/`。
- **文档**：翻译后的文档和 issue 表单由 `python3 scripts/build-docs.py` 根据 `docs/i18n/strings/` 生成。请编辑字符串，而不是生成的文件。
- **风格**：纯 JavaScript，没有构建步骤，没有依赖项。请遵循您所修改之处周围的代码风格。
- **权限**：添加权限或主机的拉取请求必须说明为什么范围更小的方案行不通。
- **检查**：推送之前请运行 `sh scripts/check.sh`。CI 运行的是同一个脚本。请在拉取请求中说明您在真实浏览器中试过什么。

## 提交信息

提交遵循 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)：`type(scope): summary`，使用英文、小写、祈使语气，最多约 72 个字符。类型：`feat`、`fix`、`docs`、`style`、`refactor`、`test`、`build`、`ci`、`chore`。示例：`fix(session): restore the renewed cookie after a check`。

## 拉取请求

- 每个拉取请求只包含一个主题。
- 标题请写得像提交信息；它会成为合并提交。
- 请填写模板。凡是看得见的改动，附上截图会有帮助。
- 对于用户可见的改动，请在 `CHANGELOG.md` 的“Unreleased”下添加一行。
- 请保持 `extension/manifest.json` 中的版本不变；维护者会在发布时修改它。

## 许可证

参与贡献即表示您同意您的贡献以 [MIT 许可证](../../../LICENSE)发布。
