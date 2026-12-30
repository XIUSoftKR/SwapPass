<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**Verwalte die Xbox-Game-Pass-Verknüpfung deiner Riot-Konten.**

Findet das Konto, mit dem dein Game Pass verknüpft ist, und wechselt mit einem Klick zwischen deinen gespeicherten Riot-Konten, damit du die Verknüpfung umziehen kannst.

[English](../../../README.md) · [한국어](../ko/README.md) · [日本語](../ja/README.md) · [简体中文](../zh-CN/README.md) · [繁體中文](../zh-TW/README.md) · **Deutsch** · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md)

[Website](https://swappass.xiu.kr/de/) · [Datenschutzerklärung](https://swappass.xiu.kr/de/privacy/) · [Fehler melden](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="Das SwapPass-Popup: oben das mit Game Pass verknüpfte Konto, darunter die Liste der gespeicherten Riot-Konten">

</div>

> [!NOTE]
> SwapPass ist ein inoffizielles Tool. Es steht in keiner Verbindung zu Riot Games oder Microsoft und wird von ihnen weder unterstützt noch gesponsert.

## Warum

Die Vorteile von Xbox Game Pass lassen sich nur mit einem Riot-Konto verknüpfen. Wer mehrere Konten nutzt, muss für jeden Umzug abmelden, sich beim verknüpften Konto anmelden, die Verknüpfung lösen, wieder abmelden, sich beim anderen Konto anmelden und verknüpfen. SwapPass erledigt das für dich.

1. Es zeigt, welches deiner gespeicherten Konten gerade mit Game Pass verknüpft ist.
2. Du wählst das Konto, das Game Pass bekommen soll (ein Klick; das Konto, von dem du zuletzt umgezogen bist, steht direkt in der Karte).
3. SwapPass löst die Verknüpfung beim alten Konto und öffnet Riots Xbox-Verknüpfungsseite als neues Konto. Fragt Microsoft, wählst du einmal dein Microsoft-Konto. Riot meldet das alte Konto dabei überall ab, auch im Spielclient; SwapPass warnt vorher und hilft dir danach, dich dort wieder anzumelden, sofort oder erst bei Bedarf.

SwapPass ändert die Verknüpfung nur, wenn du „Verknüpfung verschieben“ wählst, und sendet dabei von [account.riotgames.com](https://account.riotgames.com/) aus dieselben Anfragen wie Riots eigene Schaltflächen.

## Funktionen

- **Verschiebt die Game-Pass-Verknüpfung mit einem Klick.** Löst das alte Konto und verknüpft das neue; nur wenn Microsoft fragt, wählst du dein Microsoft-Konto.
- **Findet das verknüpfte Konto.** Prüft alle gespeicherten Konten und zeigt das Konto mit Game Pass ganz oben.
- **Wechsel mit einem Klick.** Kein Abmelden, kein Anmelden. Offene Riot-Tabs werden mit dem neuen Konto neu geladen.
- **Speichert Konten bei der Anmeldung.** Ein neues Konto wird automatisch gespeichert, und ein Hinweis auf der Seite sagt es dir. Lässt sich abschalten.
- **Hilft zu einer Anmeldung, die hält.** Riot hält dich nur angemeldet, wenn „Angemeldet bleiben“ angehakt ist. SwapPass setzt dieses Häkchen und das für „Dieses Gerät 30 Tage lang merken“ auf der Code-Seite für dich und kennzeichnet Konten, die aus einer temporären Anmeldung gespeichert wurden.
- **Gut sichtbare Ergebnisse.** Gespeichert, gewechselt, geprüft: Das Ergebnis erscheint oben auf der Seite, die du gerade ansiehst, nicht im Popup.
- **Das Symbol zeigt es an.** Das Symbol in der Symbolleiste zeigt die Anfangsbuchstaben des angemeldeten Kontos und ein „!“, wenn ein gespeichertes Konto neu angemeldet werden muss. Lässt sich abschalten.
- **Tastenkürzel.** Alt+Umschalt+S öffnet das Popup, Alt+Umschalt+Z wechselt zum vorherigen Konto zurück. Die Tasten lassen sich auf der Tastenkürzel-Seite des Browsers ändern.
- **Übersichtlich auch mit vielen Konten.** Passt die Liste nicht mehr, nimmt jedes Konto eine Zeile ein, und ab 10 Konten gibt es ein Suchfeld. Angezeigt werden Riot-ID, Benutzername, Flagge, Game-Pass-Status und deine Notiz.
- **Heftet häufig genutzte Konten oben an.** Angeheftete Konten stehen ganz oben in der Liste, sogar über dem mit Game Pass verknüpften Konto, und tragen eine kleine Stecknadel. Das Anheften wird nur in diesem Browser gespeichert.
- **In drei Schritten verschieben, einfach wieder anmelden.** Vor dem Verschieben siehst du, welches Konto abgemeldet wird; Popup und Riot-Seite zeigen dieselben drei Schritte. Das abgemeldete Konto meldest du sofort oder später wieder an. Hat Chrome das gespeicherte Passwort ausgefüllt, genügt einmal Enter.
- **Erneuern vor dem Ablauf, Löschen rückgängig machen.** Anmeldungen, die in drei Tagen enden, erneuerst du mit einem Knopf; ein gelöschtes Konto holst du innerhalb von zehn Sekunden zurück.
- **Einstellungen, Verlauf und Sicherung.** Wähle das Design, sieh dir bisherige Wechsel an und sichere Notizen und Reihenfolge als Datei (nie mit Anmeldedaten). Ein Rechtsklick auf das Symbol wechselt zu einem zuletzt genutzten Konto.
- **Helles und dunkles Design, neun Sprachen.** Koreanisch, Englisch, Japanisch, Chinesisch (vereinfacht und traditionell), Deutsch, Französisch, Spanisch und brasilianisches Portugiesisch.

## Installation

### Chrome Web Store

[Im Chrome Web Store installieren](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof). Updates kommen automatisch.

### Aus dem Quellcode

1. Lade `SwapPass-<Version>.zip` aus dem [neuesten Release](https://github.com/XIUSoftKR/SwapPass/releases/latest) herunter und entpacke es, oder klone dieses Repository.
2. Öffne `chrome://extensions` und schalte den **Entwicklermodus** ein.
3. Klicke auf **Entpackte Erweiterung laden** und wähle den entpackten Ordner (beim Klon den Ordner `extension/`).

Eine so installierte Erweiterung und eine aus dem Chrome Web Store sind getrennte Erweiterungen und teilen keine gespeicherten Konten.

## Datenschutz und Sicherheit

- Anmelde-Cookies und Kontodaten werden **nur in deinem Browser** gespeichert (`chrome.storage.local`). Nichts wird an XIUSoft oder andere gesendet.
- Die Erweiterung kommuniziert **nur mit `*.riotgames.com`**. Keine Werbung, keine Analyse, kein Remote-Code.
- Auf den Anmeldeseiten von Riot setzt die Erweiterung die Häkchen für „Angemeldet bleiben“ und „Dieses Gerät 30 Tage lang merken“ und trägt den Benutzernamen des Kontos ein, das angemeldet war oder wieder angemeldet werden soll. Startest du eine erneute Anmeldung oder die Suche nach dem verknüpften Konto, betätigt sie einmal den Riot-Knopf für Google, Xbox usw.; hat Chrome das Passwort ausgefüllt und du drückst Enter, betätigt sie einmal den Anmeldeknopf. Dafür speichert sie den Benutzernamen einer Anmeldung in diesem Browser. Das **Passwort liest und speichert sie nie**.
- Ergebnismeldungen werden auf der Seite gezeichnet, die du ansiehst: auf Riot-Seiten und auf anderen Websites nur, nachdem du dort das Popup geöffnet hast. Das Skript zeichnet nur die Meldung und **liest die Seite nicht**.
- Gespeicherte Sitzungen sind **nicht verschlüsselt**. Wer dein Browserprofil nutzen kann, kann sie verwenden. Nutze SwapPass daher nicht auf einem gemeinsam genutzten Computer.
- Wenn du dich auf der Riot-Website abmeldest, wird die gespeicherte Kopie dieses Kontos ungültig. Wechsle Konten stattdessen mit SwapPass.

Die vollständige Erklärung steht unter [swappass.xiu.kr/privacy](https://swappass.xiu.kr/de/privacy/). Sicherheitslücken meldest du wie in [SECURITY.md](../../../SECURITY.md) beschrieben.

## Entwicklung und Mitarbeit

Funktionsweise, Gründe für die Berechtigungen und Entwicklung stehen im [englischen README](../../../README.md), Hinweise zur Mitarbeit in [CONTRIBUTING.md](../../../CONTRIBUTING.md) (Englisch). Weicht diese Übersetzung vom englischen Text ab, gilt der englische.

## Lizenz

Der Code steht unter der [MIT-Lizenz](../../../LICENSE). Die Namen und Logos von SwapPass und XIUSoft sowie die Maskottchen-Grafik sind davon ausgenommen.

<div align="center">
<sub>Entwickelt von <a href="https://xiu.kr/de/">XIUSoft</a></sub>
</div>
