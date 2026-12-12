<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**Riot アカウントの Xbox Game Pass 連携を管理します。**

Game Pass が連携されているアカウントを見つけ、ログアウトせずに Riot アカウントを切り替えて連携を移せるようにします。

[English](../../../README.md) · [한국어](../ko/README.md) · **日本語** · [简体中文](../zh-CN/README.md) · [繁體中文](../zh-TW/README.md) · [Deutsch](../de/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md)

[ウェブサイト](https://swappass.xiu.kr/ja/) · [プライバシーポリシー](https://swappass.xiu.kr/ja/privacy/) · [バグを報告](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="SwapPass のポップアップ: 一番上に Game Pass 連携中のアカウント、その下に保存した Riot アカウントの一覧">

</div>

> [!CAUTION]
> **SwapPass の開発は終了しました（2026年12月）。** Game Pass の連携を移すには元の Riot アカウントで Xbox の連携を解除する必要があり、その際 Riot はそのアカウントをブラウザ・Riot クライアント・他のアプリなどすべての場所でログアウトさせます。Riot の外からは防げないため、ログアウトせずに移すという約束を守れなくなりました。Chrome ウェブストアからは取り下げました。インストール済みのものは引き続き使えます。コードは読み取り専用で残します。

> [!NOTE]
> SwapPass は非公式ツールです。Riot Games および Microsoft とは提携しておらず、承認や後援も受けていません。

## なぜ必要か

Xbox Game Pass の特典は Riot アカウント 1 つにしかリンクできません。複数のアカウントを使っている場合、リンクを移すたびにログアウトし、リンク中のアカウントでログインして解除し、またログアウトして、別のアカウントでログインしてリンクする必要があります。SwapPass はこれを代わりに行います。

1. 保存したアカウントのうち、現在 Game Pass がリンクされているものを表示します。
2. Game Pass を移すアカウントを選びます（ワンクリック。直前に移したアカウントはカードにすぐ表示されます）。
3. SwapPass が元のアカウントのリンクを解除し、新しいアカウントで Riot の Xbox リンクページを開きます。Microsoft に尋ねられたら Microsoft アカウントを一度選びます。

SwapPass がリンクを変えるのは「リンクを移す」を押したときだけで、[account.riotgames.com](https://account.riotgames.com/) のページから Riot のボタンと同じリクエストを送ります。

## 機能

- **Game Pass のリンクをワンクリックで移動**：元のアカウントのリンクを解除し、新しいアカウントにリンクします。Microsoft に尋ねられたときだけ Microsoft アカウントを選びます。
- **連携中のアカウントを検出**：保存したすべてのアカウントを確認し、Game Pass が連携されているものを一番上に表示します。
- **ワンクリックで切り替え**：ログアウトも再ログインも不要です。開いている Riot のタブは新しいアカウントで再読み込みされます。
- **ログイン時に自動保存**：Riot にログインするとアカウントが保存され、表示中のページにお知らせが出ます。オフにできます。
- **長く使えるログインを手助け**：Riot は「ログイン状態を保持」にチェックした場合のみログインを長く保ちます。SwapPass はログインページでそのチェックボックスを案内し、一時ログインで保存されたアカウントに印を付けます。
- **見やすい結果のお知らせ**：保存・切り替え・確認の結果は、ポップアップの中ではなく表示中のページの上部に出ます。
- **アカウントが多くても一目で**：一覧に収まらなくなると 1 行表示になり、10 件からは検索欄が出ます。Riot ID、ユーザー名、国旗、Game Pass の状態、メモを表示します。
- **ライト／ダークテーマ、9 言語**：韓国語、英語、日本語、中国語（簡体字・繁体字）、ドイツ語、フランス語、スペイン語、ポルトガル語（ブラジル）。

## インストール

### Chrome ウェブストア

[Chrome ウェブストアからインストール](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof)できます。更新は自動で届きます。

### ソースからインストール

1. [最新のリリース](https://github.com/XIUSoftKR/SwapPass/releases/latest)から `SwapPass-<バージョン>.zip` をダウンロードして展開するか、このリポジトリをクローンします。
2. `chrome://extensions` を開き、**デベロッパー モード**をオンにします。
3. **パッケージ化されていない拡張機能を読み込む**をクリックし、展開したフォルダ（クローンした場合は `extension/` フォルダ）を選びます。

この方法でインストールしたものと Chrome ウェブストアからインストールしたものは別の拡張機能で、保存したアカウントは共有されません。

## プライバシーとセキュリティ

- ログイン Cookie とアカウント情報は**このブラウザにのみ**保存されます（`chrome.storage.local`）。XIUSoft にも他の誰にも送信しません。
- 拡張機能が通信するのは **`*.riotgames.com` のみ**です。広告、分析ツール、リモートコードはありません。
- Riot のログインページでは「ログイン状態を保持」の横に案内を表示するだけです。入力内容を**読み取ったり変更したりせず**、チェックボックスを代わりに押すこともありません。
- 結果のお知らせは表示中のページに描画されます。Riot のページ、および他のサイトではそのタブでポップアップを開いた後にのみ表示されます。お知らせを描画するだけで、**ページの内容は読み取りません**。
- 保存されたログイン情報は**暗号化されません**。このブラウザのプロファイルを使える人はそのアカウントを使えるため、共用のコンピューターでは SwapPass を使わないでください。
- Riot のサイトで直接ログアウトすると、そのアカウントの保存データは使えなくなります。アカウントの切り替えは SwapPass で行ってください。

ポリシーの全文は [swappass.xiu.kr/privacy](https://swappass.xiu.kr/ja/privacy/) にあります。脆弱性の報告は [SECURITY.md](../../../SECURITY.md) をご覧ください。

## 開発とコントリビュート

仕組み、各権限の理由、開発方法は[英語の README](../../../README.md)に、コントリビュートの方法は [CONTRIBUTING.md](../../../CONTRIBUTING.md) にあります（英語）。この翻訳が英語版と異なる場合は英語版が基準です。

## ライセンス

コードは [MIT ライセンス](../../../LICENSE)で公開しています。SwapPass と XIUSoft の名称・ロゴ、マスコットのイラストは対象外です。

<div align="center">
<sub>制作 <a href="https://xiu.kr/ja/">XIUSoft</a></sub>
</div>
