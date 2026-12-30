<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**Gerencie o vínculo do Xbox Game Pass nas suas contas Riot.**

Encontra a conta à qual o seu Game Pass está vinculado e alterna entre as suas contas Riot salvas com um clique, para você mover o vínculo.

[English](../../../README.md) · [한국어](../ko/README.md) · [日本語](../ja/README.md) · [简体中文](../zh-CN/README.md) · [繁體中文](../zh-TW/README.md) · [Deutsch](../de/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · **Português (Brasil)**

[Site](https://swappass.xiu.kr/pt-br/) · [Política de Privacidade](https://swappass.xiu.kr/pt-br/privacy/) · [Relatar um bug](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="A janela do SwapPass: no topo a conta vinculada ao Game Pass e, abaixo, a lista de contas Riot salvas">

</div>

> [!NOTE]
> O SwapPass é uma ferramenta não oficial. Não é afiliado à Riot Games nem à Microsoft, nem é endossado ou patrocinado por elas.

## Por quê

Os benefícios do Xbox Game Pass só podem ser vinculados a uma conta Riot. Se você joga em várias contas, mover o vínculo significa sair, entrar na conta vinculada, desvincular, sair de novo, entrar na outra conta e vincular. O SwapPass faz isso por você.

1. Mostra qual das suas contas salvas está com o Game Pass vinculado agora.
2. Você escolhe a conta que deve recebê-lo (um clique; a conta de onde você o moveu por último aparece no cartão).
3. O SwapPass desvincula a conta antiga e abre a página de vinculação do Xbox da Riot com a nova. Se a Microsoft pedir, você escolhe sua conta Microsoft uma vez. A Riot então desconecta a conta antiga em todos os lugares, inclusive no cliente do jogo; o SwapPass avisa antes e depois ajuda você a entrar nela de novo, na hora ou quando precisar.

O SwapPass só altera o vínculo quando você escolhe “Mover o vínculo”, enviando a partir de [account.riotgames.com](https://account.riotgames.com/) as mesmas solicitações que os botões da Riot.

## Recursos

- **Move o vínculo do Game Pass com um clique.** Desvincula a conta antiga e vincula a nova; você só escolhe a conta Microsoft se a Microsoft pedir.
- **Encontra a conta vinculada.** Verifica todas as contas salvas e mostra no topo a que tem o Game Pass.
- **Troca com um clique.** Sem sair e sem entrar de novo. As abas da Riot abertas recarregam com a nova conta.
- **Salva contas ao entrar.** Uma conta nova é salva automaticamente e um aviso na página informa você. Pode ser desativado.
- **Ajuda a ter um login que dura.** A Riot só mantém o login se “Manter-me conectado” estiver marcado. O SwapPass marca essa caixa e a de lembrar o dispositivo por 30 dias na página do código, e indica as contas salvas a partir de um login temporário.
- **Resultados bem visíveis.** Salva, alternada, verificada: o resultado aparece no topo da página que você está vendo, não dentro da janela.
- **O ícone avisa.** O ícone da barra de ferramentas mostra as iniciais da conta conectada e um "!" quando uma conta salva precisa entrar de novo. Pode ser desativado.
- **Atalhos de teclado.** Alt+Shift+S abre a janela e Alt+Shift+Z volta para a conta anterior. As teclas podem ser alteradas na página de atalhos do navegador.
- **Clara mesmo com muitas contas.** Quando a lista não cabe, cada conta ocupa uma linha, e a partir de 10 contas aparece um campo de busca. Mostra Riot ID, nome de usuário, bandeira, status do Game Pass e a sua nota.
- **Fixa no topo as contas que você mais usa.** As contas fixadas ficam no topo da lista, até acima da vinculada ao Game Pass, e ganham um pequeno alfinete. A fixação fica salva apenas neste navegador.
- **Mover em três etapas e entrar de novo com facilidade.** Antes de mover, o SwapPass mostra qual conta será desconectada; o popup e a página da Riot mostram as mesmas três etapas. Você entra de novo nessa conta na hora ou mais tarde. Se o Chrome preencheu a senha salva, basta pressionar Enter uma vez.
- **Renovar a tempo, desfazer a exclusão.** Um botão renova os logins que expiram em três dias; uma conta excluída pode ser recuperada por dez segundos.
- **Configurações, histórico e backup.** Escolha o tema, veja as movimentações anteriores e salve notas e ordem em um arquivo (nunca os logins). Clique com o botão direito no ícone para trocar para uma conta recente.
- **Temas claro e escuro, nove idiomas.** Coreano, inglês, japonês, chinês (simplificado e tradicional), alemão, francês, espanhol e português do Brasil.

## Instalação

### Chrome Web Store

[Instale pela Chrome Web Store](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof). As atualizações chegam automaticamente.

### A partir do código-fonte

1. Baixe `SwapPass-<versão>.zip` da [versão mais recente](https://github.com/XIUSoftKR/SwapPass/releases/latest) e descompacte, ou clone este repositório.
2. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta descompactada (ou a pasta `extension/` do clone).

Uma instalação desse tipo e uma feita pela Chrome Web Store são extensões separadas e não compartilham as contas salvas.

## Privacidade e segurança

- Os cookies de login e os dados da conta ficam **somente no seu navegador** (`chrome.storage.local`). Nada é enviado à XIUSoft nem a ninguém.
- A extensão se comunica **somente com `*.riotgames.com`**. Sem anúncios, sem análise, sem código remoto.
- Nas páginas de login da Riot, a extensão marca “Manter-me conectado” e lembrar o dispositivo por 30 dias, e preenche o nome de usuário da conta que estava conectada ou em que você vai entrar de novo. Quando você começa a entrar de novo ou a procurar a conta vinculada, ela aciona uma vez o botão do Google, Xbox ou outro da Riot; se o Chrome preencheu a senha e você pressiona Enter, ela aciona o botão de login uma vez. Para isso, guarda neste navegador o nome de usuário de um login. Ela **nunca lê nem salva a senha**.
- Os avisos de resultado são desenhados na página que você está vendo: nas páginas da Riot e, em outro site, somente depois de você abrir a janela ali. O script desenha o aviso e **não lê a página**.
- As sessões salvas **não são criptografadas**. Qualquer pessoa que possa usar o seu perfil do navegador pode usá-las; por isso, não use o SwapPass em um computador compartilhado.
- Sair no site da Riot invalida a cópia salva dessa conta. Troque de conta pelo SwapPass.

A política completa está em [swappass.xiu.kr/privacy](https://swappass.xiu.kr/pt-br/privacy/). Para relatar uma vulnerabilidade, veja [SECURITY.md](../../../SECURITY.md).

## Desenvolvimento e contribuição

O funcionamento, o motivo de cada permissão e o desenvolvimento estão no [README em inglês](../../../README.md), e como contribuir em [CONTRIBUTING.md](../../../CONTRIBUTING.md) (em inglês). Se esta tradução divergir do texto em inglês, vale o inglês.

## Licença

O código é publicado sob a [Licença MIT](../../../LICENSE). Os nomes e logotipos SwapPass e XIUSoft e a ilustração do mascote não estão incluídos.

<div align="center">
<sub>Feito por <a href="https://xiu.kr/pt-br/">XIUSoft</a></sub>
</div>
