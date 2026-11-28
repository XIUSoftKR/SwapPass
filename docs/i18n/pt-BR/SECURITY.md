# Política de segurança

[English](../../../SECURITY.md) · [한국어](../ko/SECURITY.md) · [日本語](../ja/SECURITY.md) · [简体中文](../zh-CN/SECURITY.md) · [繁體中文](../zh-TW/SECURITY.md) · [Deutsch](../de/SECURITY.md) · [Français](../fr/SECURITY.md) · [Español](../es/SECURITY.md) · **Português (Brasil)**

> Esta é uma tradução. Se ela divergir da [versão em inglês](../../../SECURITY.md), vale a versão em inglês.

O SwapPass armazena cookies de login da Riot no navegador, por isso os relatos de segurança são levados a sério.

## Como relatar uma vulnerabilidade

Por favor, **não** abra uma issue pública para um problema de segurança.

- Envie um e-mail para **contact@xiu.kr** com o assunto `SwapPass security`, ou
- use o [relato privado de vulnerabilidades](https://github.com/XIUSoftKR/SwapPass/security/advisories/new) do GitHub.

Inclua a versão da extensão, a versão do seu navegador, o que você observou e, se puder, os passos para reproduzir. Nunca inclua cookies reais, valores de sessão ou credenciais de contas em um relato.

Você pode esperar uma primeira resposta em até 7 dias. Quando a correção for lançada, o relato recebe crédito no registro de alterações, a menos que você prefira o contrário.

## Versões com suporte

Somente a versão mais recente publicada na Chrome Web Store e neste repositório tem suporte.

## O que saber sobre o design

- As sessões salvas ficam em `chrome.storage.local`, no dispositivo. Elas **não são criptografadas**: qualquer pessoa com acesso ao perfil do navegador pode usá-las. Não use o SwapPass em um computador compartilhado.
- A extensão tem acesso de host somente a `*.riotgames.com` e não faz nenhuma solicitação a nenhuma outra origem.
- O script de conteúdo na página de login da Riot (`extension/hint.js`) apenas localiza a caixa “Manter-me conectado” e desenha um balão ao lado dela. Ele não lê os campos do formulário, não altera os elementos da própria página e não envia nada.
- `extension/notice.js` apenas desenha o balão de aviso do próprio SwapPass a partir de um valor em `chrome.storage.local`. Ele não lê a página. É executado nas páginas da Riot e, por meio de `activeTab`, na aba em que o usuário abriu a janela; a extensão não tem acesso permanente a outros sites.
- Não há código remoto, nem análise, nem componente de servidor.
