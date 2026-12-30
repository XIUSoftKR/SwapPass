<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**Gérez l’association Xbox Game Pass de vos comptes Riot.**

Trouve le compte auquel votre Game Pass est associé et passe d’un compte Riot enregistré à l’autre en un clic, pour déplacer l’association.

[English](../../../README.md) · [한국어](../ko/README.md) · [日本語](../ja/README.md) · [简体中文](../zh-CN/README.md) · [繁體中文](../zh-TW/README.md) · [Deutsch](../de/README.md) · **Français** · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md)

[Site web](https://swappass.xiu.kr/fr/) · [Politique de confidentialité](https://swappass.xiu.kr/fr/privacy/) · [Signaler un bug](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="La fenêtre de SwapPass : en haut le compte associé au Game Pass, puis la liste des comptes Riot enregistrés">

</div>

> [!NOTE]
> SwapPass est un outil non officiel. Il n’est ni affilié à Riot Games ou Microsoft, ni approuvé ou sponsorisé par eux.

## Pourquoi

Les avantages du Xbox Game Pass ne peuvent être associés qu’à un seul compte Riot. Si vous jouez sur plusieurs comptes, déplacer l’association oblige à se déconnecter, se connecter au compte associé, le dissocier, se déconnecter de nouveau, se connecter à l’autre compte et l’associer. SwapPass le fait pour vous.

1. Il indique lequel de vos comptes enregistrés est actuellement associé au Game Pass.
2. Vous choisissez le compte qui doit le recevoir (un clic ; le compte d’où vous l’avez déplacé la dernière fois est proposé dans la carte).
3. SwapPass délie l’ancien compte et ouvre la page de liaison Xbox de Riot avec le nouveau. Si Microsoft le demande, vous choisissez une fois votre compte Microsoft. Riot déconnecte alors l’ancien compte partout, client de jeu compris ; SwapPass vous prévient avant et vous aide ensuite à vous y reconnecter, tout de suite ou au besoin.

SwapPass ne modifie l’association que lorsque vous choisissez « Déplacer le lien », en envoyant depuis [account.riotgames.com](https://account.riotgames.com/) les mêmes requêtes que les boutons de Riot.

## Fonctionnalités

- **Déplace l’association Game Pass en un clic.** Délie l’ancien compte et lie le nouveau ; vous ne choisissez votre compte Microsoft que si Microsoft le demande.
- **Trouve le compte associé.** Vérifie tous les comptes enregistrés et affiche en haut celui qui a le Game Pass.
- **Changement en un clic.** Ni déconnexion ni reconnexion. Les onglets Riot ouverts se rechargent avec le nouveau compte.
- **Enregistre les comptes à la connexion.** Un nouveau compte est enregistré automatiquement et une notification sur la page vous le dit. Désactivable.
- **Aide à obtenir une connexion durable.** Riot ne vous garde connecté que si « Rester connecté » est coché. SwapPass coche cette case et celle qui mémorise l’appareil pendant 30 jours sur la page du code, et signale les comptes enregistrés à partir d’une connexion temporaire.
- **Des résultats bien visibles.** Enregistré, changé, vérifié : le résultat s’affiche en haut de la page que vous regardez, pas dans la fenêtre.
- **L’icône vous renseigne.** L’icône de la barre d’outils affiche les initiales du compte connecté, et un « ! » quand un compte enregistré doit se reconnecter. Désactivable.
- **Raccourcis clavier.** Alt+Maj+S ouvre la fenêtre, Alt+Maj+Z revient au compte précédent. Les touches se changent sur la page des raccourcis du navigateur.
- **Lisible même avec beaucoup de comptes.** Quand la liste ne tient plus, chaque compte occupe une ligne, et un champ de recherche apparaît à partir de 10 comptes. Riot ID, nom d’utilisateur, drapeau, état du Game Pass et votre note sont affichés.
- **Épingle en haut les comptes les plus utilisés.** Les comptes épinglés restent en haut de la liste, même au-dessus du compte lié au Game Pass, et portent une petite épingle. L’épinglage est enregistré uniquement dans ce navigateur.
- **Déplacement en trois étapes, reconnexion facile.** Avant le déplacement, SwapPass indique quel compte sera déconnecté ; le popup et la page de Riot montrent les mêmes trois étapes. Le compte déconnecté se reconnecte tout de suite ou plus tard. Si Chrome a rempli le mot de passe enregistré, il suffit d’appuyer une fois sur Entrée.
- **Renouveler à temps, annuler une suppression.** Un bouton renouvelle les connexions qui expirent dans les trois jours ; un compte supprimé se récupère pendant dix secondes.
- **Paramètres, historique et sauvegarde.** Choisissez le thème, consultez les déplacements passés et enregistrez notes et ordre dans un fichier (jamais les connexions). Un clic droit sur l’icône permet de passer à un compte récent.
- **Thèmes clair et sombre, neuf langues.** Coréen, anglais, japonais, chinois (simplifié et traditionnel), allemand, français, espagnol et portugais du Brésil.

## Installation

### Chrome Web Store

[Installer depuis le Chrome Web Store](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof). Les mises à jour arrivent automatiquement.

### Depuis les sources

1. Téléchargez `SwapPass-<version>.zip` depuis la [dernière version](https://github.com/XIUSoftKR/SwapPass/releases/latest) et décompressez-le, ou clonez ce dépôt.
2. Ouvrez `chrome://extensions` et activez le **Mode développeur**.
3. Cliquez sur **Charger l’extension non empaquetée** et choisissez le dossier décompressé (ou le dossier `extension/` du clone).

Une installation de ce type et une installation depuis le Chrome Web Store sont deux extensions distinctes qui ne partagent pas les comptes enregistrés.

## Confidentialité et sécurité

- Les cookies de connexion et les informations de compte sont stockés **uniquement dans votre navigateur** (`chrome.storage.local`). Rien n’est envoyé à XIUSoft ni à qui que ce soit.
- L’extension ne communique **qu’avec `*.riotgames.com`**. Pas de publicité, pas d’outil d’analyse, pas de code distant.
- Sur les pages de connexion de Riot, l’extension coche « Rester connecté » et la mémorisation de l’appareil pendant 30 jours, et saisit le nom d’utilisateur du compte qui était connecté ou à reconnecter. Quand vous lancez une reconnexion ou la recherche du compte lié, elle appuie une fois sur le bouton Google, Xbox ou autre de Riot ; si Chrome a rempli le mot de passe et que vous appuyez sur Entrée, elle appuie une fois sur le bouton de connexion. Pour cela, elle conserve dans ce navigateur le nom d’utilisateur d’une connexion. Elle **ne lit et n’enregistre jamais le mot de passe**.
- Les notifications de résultat sont dessinées sur la page que vous regardez : sur les pages de Riot, et sur un autre site seulement après y avoir ouvert la fenêtre. Le script dessine la notification et **ne lit pas la page**.
- Les sessions enregistrées **ne sont pas chiffrées**. Toute personne pouvant utiliser votre profil de navigateur peut s’en servir : n’utilisez pas SwapPass sur un ordinateur partagé.
- Se déconnecter sur le site de Riot invalide la copie enregistrée de ce compte. Changez de compte avec SwapPass.

La politique complète se trouve sur [swappass.xiu.kr/privacy](https://swappass.xiu.kr/fr/privacy/). Pour signaler une vulnérabilité, voir [SECURITY.md](../../../SECURITY.md).

## Développement et contribution

Le fonctionnement, la raison de chaque autorisation et le développement sont décrits dans le [README anglais](../../../README.md), la contribution dans [CONTRIBUTING.md](../../../CONTRIBUTING.md) (en anglais). Si cette traduction diffère du texte anglais, celui-ci fait foi.

## Licence

Le code est publié sous [licence MIT](../../../LICENSE). Les noms et logos SwapPass et XIUSoft ainsi que l’illustration de la mascotte n’en font pas partie.

<div align="center">
<sub>Créé par <a href="https://xiu.kr/fr/">XIUSoft</a></sub>
</div>
