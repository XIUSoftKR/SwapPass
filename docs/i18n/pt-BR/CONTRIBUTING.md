# Como contribuir com o SwapPass

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · [日本語](../ja/CONTRIBUTING.md) · [简体中文](../zh-CN/CONTRIBUTING.md) · [繁體中文](../zh-TW/CONTRIBUTING.md) · [Deutsch](../de/CONTRIBUTING.md) · [Français](../fr/CONTRIBUTING.md) · [Español](../es/CONTRIBUTING.md) · **Português (Brasil)**

> Esta é uma tradução. Se ela divergir da [versão em inglês](../../../CONTRIBUTING.md), vale a versão em inglês.

Obrigado por dedicar seu tempo. Este é um projeto pequeno, então o processo é leve. Você pode escrever issues e pull requests no seu próprio idioma; código, comentários e mensagens de commit ficam em inglês.

## Antes de começar

- **Bugs e ideias**: abra primeiro uma [issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose) para qualquer coisa maior que uma correção pequena, para que possamos combinar a direção.
- **Problemas de segurança**: não abra uma issue. Siga a [política de segurança](SECURITY.md).
- **Nunca compartilhe cookies reais, valores de sessão ou credenciais de contas** em issues, pull requests ou capturas de tela. Desfoque os Riot IDs que você não quer tornar públicos.

## O que combina com o projeto

O SwapPass tem um único propósito: gerenciar a qual conta Riot um Xbox Game Pass está vinculado. Mudanças que combinam:

- correções na troca de conta, no salvamento e em “verificar todas”
- adaptação a mudanças no site de contas da Riot
- correções de tradução
- acessibilidade e pequenas melhorias de interface

Mudanças que estão fora do escopo:

- qualquer coisa que automatize o jogo, o cliente do jogo ou o formulário de login da Riot
- novas permissões de host, código remoto, análise ou anúncios
- suporte a outros sites

## Configuração

Não há nada para instalar além do Node.js e do Python 3.

1. Faça um fork do repositório e clone-o.
2. Abra `chrome://extensions`, ative o **Modo do desenvolvedor**, clique em **Carregar sem compactação** e escolha a pasta `extension/`.
3. Depois de cada mudança, pressione o botão de recarregar no cartão do SwapPass.

## Como fazer uma mudança

- **Texto**: todas as strings exibidas ao usuário ficam em `scripts/build-locales.py`, uma linha por mensagem com nove entradas. Edite a tabela e execute `python3 scripts/build-locales.py`. Não edite `extension/_locales/` manualmente.
- **Documentos**: os documentos traduzidos e os formulários de issue são gerados a partir de `docs/i18n/strings/` por `python3 scripts/build-docs.py`. Edite as strings, não os arquivos gerados.
- **Estilo**: JavaScript puro, sem etapa de build e sem dependências. Siga o código ao redor da sua mudança.
- **Permissões**: um pull request que adicione uma permissão ou um host deve explicar por que nada mais restrito funciona.
- **Verificações**: execute `sh scripts/check.sh` antes de fazer push. A CI executa o mesmo script. Descreva no pull request o que você testou em um navegador real.

## Mensagens de commit

Os commits seguem o [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): summary`, em inglês, em minúsculas, no imperativo e com cerca de 72 caracteres no máximo. Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`. Exemplo: `fix(session): restore the renewed cookie after a check`.

## Pull requests

- Mantenha um único assunto por pull request.
- Escreva o título como uma mensagem de commit; ele se torna o commit de merge.
- Preencha o modelo. Capturas de tela ajudam em tudo o que for visível.
- Adicione uma linha ao `CHANGELOG.md` em “Unreleased” para mudanças visíveis ao usuário.
- Deixe a versão em `extension/manifest.json` como está; os mantenedores a alteram no momento do lançamento.

## Licença

Ao contribuir, você concorda que a sua contribuição seja publicada sob a [Licença MIT](../../../LICENSE).
