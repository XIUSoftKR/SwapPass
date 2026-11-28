# Politique de sécurité

[English](../../../SECURITY.md) · [한국어](../ko/SECURITY.md) · [日本語](../ja/SECURITY.md) · [简体中文](../zh-CN/SECURITY.md) · [繁體中文](../zh-TW/SECURITY.md) · [Deutsch](../de/SECURITY.md) · **Français** · [Español](../es/SECURITY.md) · [Português (Brasil)](../pt-BR/SECURITY.md)

> Ceci est une traduction. Si elle diffère de la [version anglaise](../../../SECURITY.md), la version anglaise fait foi.

SwapPass stocke des cookies de connexion Riot dans le navigateur ; les signalements de sécurité sont donc pris au sérieux.

## Signaler une vulnérabilité

Merci de **ne pas** ouvrir d’issue publique pour un problème de sécurité.

- Écrivez à **contact@xiu.kr** avec l’objet `SwapPass security`, ou
- utilisez le [signalement privé de vulnérabilités](https://github.com/XIUSoftKR/SwapPass/security/advisories/new) de GitHub.

Indiquez la version de l’extension, la version de votre navigateur, ce que vous avez observé et, si possible, les étapes pour le reproduire. N’incluez jamais de vrais cookies, de valeurs de session ni d’identifiants de compte dans un signalement.

Vous pouvez attendre une première réponse sous 7 jours. Une fois le correctif publié, le signalement est crédité dans le journal des modifications, sauf si vous préférez qu’il ne le soit pas.

## Versions prises en charge

Seule la dernière version publiée sur le Chrome Web Store et dans ce dépôt est prise en charge.

## Ce qu’il faut savoir sur la conception

- Les sessions enregistrées se trouvent dans `chrome.storage.local`, sur l’appareil. Elles **ne sont pas chiffrées** : toute personne ayant accès au profil du navigateur peut s’en servir. N’utilisez pas SwapPass sur un ordinateur partagé.
- L’extension n’a d’accès d’hôte qu’à `*.riotgames.com` et n’envoie aucune requête à une autre origine.
- Le script de contenu sur la page de connexion de Riot (`extension/hint.js`) se contente de repérer la case « Rester connecté » et de dessiner une bulle à côté. Il ne lit pas les champs du formulaire, ne modifie pas les éléments de la page et n’envoie rien.
- `extension/notice.js` se contente de dessiner la bulle de notification de SwapPass à partir d’une valeur de `chrome.storage.local`. Il ne lit pas la page. Il s’exécute sur les pages de Riot et, via `activeTab`, dans l’onglet où l’utilisateur a ouvert la fenêtre ; l’extension n’a aucun accès permanent aux autres sites.
- Il n’y a ni code distant, ni outil d’analyse, ni composant serveur.
