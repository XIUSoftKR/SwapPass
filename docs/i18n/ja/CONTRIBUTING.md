# SwapPass へのコントリビュート

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · **日本語** · [简体中文](../zh-CN/CONTRIBUTING.md) · [繁體中文](../zh-TW/CONTRIBUTING.md) · [Deutsch](../de/CONTRIBUTING.md) · [Français](../fr/CONTRIBUTING.md) · [Español](../es/CONTRIBUTING.md) · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> これは翻訳です。[英語版](../../../CONTRIBUTING.md)と異なる場合は、英語版が適用されます。

お時間を割いていただきありがとうございます。小さなプロジェクトなので、手順は簡単です。Issue とプルリクエストはご自身の言語で書いてかまいません。コード、コメント、コミットメッセージは英語です。

## 始める前に

- **バグとアイデア**：小さな修正より大きなものは、方向性を合わせられるよう、まず [Issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose) を作成してください。
- **セキュリティの問題**：Issue は作成しないでください。[セキュリティポリシー](SECURITY.md)に従ってください。
- Issue、プルリクエスト、スクリーンショットで、**実際の Cookie、セッションの値、アカウントの認証情報を絶対に共有しないでください**。公開したくない Riot ID はぼかしてください。

## プロジェクトに合うもの

SwapPass の目的は 1 つです。Xbox Game Pass がどの Riot アカウントに連携されているかを管理することです。プロジェクトに合う変更は次のとおりです。

- 切り替え、保存、「すべてのアカウントを確認」の修正
- Riot のアカウントサイトの変更への対応
- 翻訳の修正
- アクセシビリティとインターフェースの小さな改善

対象外の変更は次のとおりです。

- ゲームプレイ、ゲームクライアント、Riot のログインフォームを自動化するもの
- 新しいホスト権限、リモートコード、分析ツール、広告
- 他のサイトへの対応

## セットアップ

Node.js と Python 3 のほかにインストールするものはありません。

1. リポジトリをフォークしてクローンします。
2. `chrome://extensions` を開き、**デベロッパー モード**をオンにして、**パッケージ化されていない拡張機能を読み込む**をクリックし、`extension/` フォルダを選びます。
3. 変更するたびに、SwapPass のカードの再読み込みボタンを押します。

## 変更を加える

- **テキスト**：ユーザーに表示される文字列はすべて `scripts/build-locales.py` にあり、メッセージごとに 1 行、9 つの項目があります。この表を編集して `python3 scripts/build-locales.py` を実行してください。`extension/_locales/` を手作業で編集しないでください。
- **ドキュメント**：翻訳されたドキュメントと Issue フォームは、`python3 scripts/build-docs.py` によって `docs/i18n/strings/` から生成されます。生成されたファイルではなく、文字列を編集してください。
- **スタイル**：素の JavaScript で、ビルド手順も依存関係もありません。変更箇所の周囲のコードに合わせてください。
- **権限**：権限またはホストを追加するプルリクエストでは、より狭い範囲のものでは実現できない理由を説明する必要があります。
- **チェック**：push する前に `sh scripts/check.sh` を実行してください。CI も同じスクリプトを実行します。実際のブラウザで何を試したかをプルリクエストに書いてください。

## コミットメッセージ

コミットは [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) に従います。`type(scope): summary` の形式で、英語、小文字、命令形、最大でおよそ 72 文字です。type は `feat`、`fix`、`docs`、`style`、`refactor`、`test`、`build`、`ci`、`chore` です。例：`fix(session): restore the renewed cookie after a check`。

## プルリクエスト

- 1 つのプルリクエストで扱うトピックは 1 つにしてください。
- タイトルはコミットメッセージのように書いてください。マージコミットになります。
- テンプレートに記入してください。目に見える変更にはスクリーンショットがあると助かります。
- ユーザーに見える変更については、`CHANGELOG.md` の「Unreleased」の下に 1 行追加してください。
- `extension/manifest.json` のバージョンはそのままにしてください。メンテナーがリリース時に変更します。

## ライセンス

コントリビュートすることで、ご自身のコントリビューションが [MIT ライセンス](../../../LICENSE)で公開されることに同意したものとみなされます。
