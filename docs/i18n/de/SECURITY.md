# Sicherheitsrichtlinie

[English](../../../SECURITY.md) · [한국어](../ko/SECURITY.md) · [日本語](../ja/SECURITY.md) · [简体中文](../zh-CN/SECURITY.md) · [繁體中文](../zh-TW/SECURITY.md) · **Deutsch** · [Français](../fr/SECURITY.md) · [Español](../es/SECURITY.md) · [Português (Brasil)](../pt-BR/SECURITY.md)

> Dies ist eine Übersetzung. Weicht sie von der [englischen Fassung](../../../SECURITY.md) ab, gilt die englische Fassung.

SwapPass speichert Anmelde-Cookies von Riot im Browser, deshalb werden Sicherheitsmeldungen ernst genommen.

## Eine Sicherheitslücke melden

Bitte eröffne für ein Sicherheitsproblem **kein** öffentliches Issue.

- Schreibe eine E-Mail an **contact@xiu.kr** mit dem Betreff `SwapPass security`, oder
- nutze die [private Meldung von Sicherheitslücken](https://github.com/XIUSoftKR/SwapPass/security/advisories/new) von GitHub.

Gib die Version der Erweiterung, die Version deines Browsers, deine Beobachtung und, wenn möglich, die Schritte zum Reproduzieren an. Nimm niemals echte Cookies, Sitzungswerte oder Zugangsdaten in eine Meldung auf.

Du kannst innerhalb von 7 Tagen mit einer ersten Antwort rechnen. Sobald eine Korrektur veröffentlicht ist, wird die Meldung im Changelog gewürdigt, sofern du nichts anderes wünschst.

## Unterstützte Versionen

Unterstützt wird nur das neueste Release, das im Chrome Web Store und in diesem Repository veröffentlicht ist.

## Was du über den Aufbau wissen solltest

- Gespeicherte Sitzungen liegen in `chrome.storage.local` auf dem Gerät. Sie sind **nicht verschlüsselt**: Wer Zugriff auf das Browserprofil hat, kann sie verwenden. Nutze SwapPass nicht auf einem gemeinsam genutzten Computer.
- Die Erweiterung hat Host-Zugriff nur auf `*.riotgames.com` und sendet keine Anfrage an einen anderen Ursprung.
- Das Content-Skript auf der Anmeldeseite von Riot (`extension/hint.js`) sucht nur das Kästchen „Angemeldet bleiben“ und zeichnet eine Sprechblase daneben. Es liest keine Formularfelder, ändert keine Elemente der Seite selbst und sendet nichts.
- `extension/notice.js` zeichnet nur die eigene Hinweisblase von SwapPass aus einem Wert in `chrome.storage.local`. Es liest die Seite nicht. Es läuft auf Riot-Seiten und über `activeTab` in dem Tab, in dem das Popup geöffnet wurde; die Erweiterung hat keinen dauerhaften Zugriff auf andere Websites.
- Es gibt keinen Remote-Code, keine Analyse und keine Serverkomponente.
