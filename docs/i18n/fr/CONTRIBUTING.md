# Contribuer à SwapPass

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · [日本語](../ja/CONTRIBUTING.md) · [简体中文](../zh-CN/CONTRIBUTING.md) · [繁體中文](../zh-TW/CONTRIBUTING.md) · [Deutsch](../de/CONTRIBUTING.md) · **Français** · [Español](../es/CONTRIBUTING.md) · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> Ceci est une traduction. Si elle diffère de la [version anglaise](../../../CONTRIBUTING.md), la version anglaise fait foi.

Merci d’y consacrer du temps. C’est un petit projet, le processus est donc léger. Vous pouvez rédiger les issues et les pull requests dans votre langue ; le code, les commentaires et les messages de commit sont en anglais.

## Avant de commencer

- **Bugs et idées** : ouvrez d’abord une [issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose) pour tout ce qui dépasse un petit correctif, afin que nous puissions nous accorder sur la direction.
- **Problèmes de sécurité** : n’ouvrez pas d’issue. Suivez la [politique de sécurité](SECURITY.md).
- **Ne partagez jamais de vrais cookies, de valeurs de session ni d’identifiants de compte** dans les issues, les pull requests ou les captures d’écran. Floutez les Riot ID que vous ne voulez pas rendre publics.

## Ce qui correspond au projet

SwapPass n’a qu’un seul but : gérer le compte Riot auquel un Xbox Game Pass est associé. Les modifications qui y correspondent :

- les correctifs pour le changement de compte, l’enregistrement et « tout vérifier »
- la prise en compte des changements du site de compte de Riot
- les corrections de traduction
- l’accessibilité et les petites améliorations de l’interface

Les modifications hors du périmètre :

- tout ce qui automatise le jeu, le client de jeu ou le formulaire de connexion de Riot
- de nouvelles autorisations d’hôte, du code distant, des outils d’analyse ou de la publicité
- la prise en charge d’autres sites

## Mise en place

Il n’y a rien à installer en dehors de Node.js et de Python 3.

1. Forkez et clonez le dépôt.
2. Ouvrez `chrome://extensions`, activez le **Mode développeur**, cliquez sur **Charger l’extension non empaquetée** et choisissez le dossier `extension/`.
3. Après chaque modification, appuyez sur le bouton d’actualisation de la carte SwapPass.

## Faire une modification

- **Texte** : chaque chaîne visible par l’utilisateur se trouve dans `scripts/build-locales.py`, une ligne par message avec neuf entrées. Modifiez le tableau et exécutez `python3 scripts/build-locales.py`. Ne modifiez pas `extension/_locales/` à la main.
- **Documents** : les documents traduits et les formulaires d’issue sont générés à partir de `docs/i18n/strings/` par `python3 scripts/build-docs.py`. Modifiez les chaînes, pas les fichiers générés.
- **Style** : JavaScript simple, sans étape de build ni dépendances. Suivez le code qui entoure votre modification.
- **Autorisations** : une pull request qui ajoute une autorisation ou un hôte doit expliquer pourquoi rien de plus restreint ne convient.
- **Vérifications** : exécutez `sh scripts/check.sh` avant de pousser. La CI exécute le même script. Décrivez dans la pull request ce que vous avez essayé dans un vrai navigateur.

## Messages de commit

Les commits suivent [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) : `type(scope): summary`, en anglais, en minuscules, à l’impératif, d’environ 72 caractères au plus. Types : `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`. Exemple : `fix(session): restore the renewed cookie after a check`.

## Pull requests

- Un seul sujet par pull request.
- Rédigez le titre comme un message de commit ; il devient le commit de fusion.
- Remplissez le modèle. Les captures d’écran aident pour tout ce qui est visible.
- Ajoutez une ligne à `CHANGELOG.md` sous « Unreleased » pour les changements visibles par l’utilisateur.
- Laissez la version de `extension/manifest.json` telle quelle ; les mainteneurs la modifient au moment de la publication.

## Licence

En contribuant, vous acceptez que votre contribution soit publiée sous la [licence MIT](../../../LICENSE).
