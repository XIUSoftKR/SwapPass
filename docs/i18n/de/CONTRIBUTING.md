# Zu SwapPass beitragen

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · [日本語](../ja/CONTRIBUTING.md) · [简体中文](../zh-CN/CONTRIBUTING.md) · [繁體中文](../zh-TW/CONTRIBUTING.md) · **Deutsch** · [Français](../fr/CONTRIBUTING.md) · [Español](../es/CONTRIBUTING.md) · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> Dies ist eine Übersetzung. Weicht sie von der [englischen Fassung](../../../CONTRIBUTING.md) ab, gilt die englische Fassung.

Danke, dass du dir die Zeit nimmst. Dies ist ein kleines Projekt, daher ist der Ablauf unkompliziert. Issues und Pull Requests kannst du in deiner eigenen Sprache schreiben; Code, Kommentare und Commit-Nachrichten sind auf Englisch.

## Bevor du anfängst

- **Fehler und Ideen**: Eröffne für alles, was über eine kleine Korrektur hinausgeht, zuerst ein [Issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose), damit wir uns auf die Richtung einigen können.
- **Sicherheitsprobleme**: Eröffne kein Issue. Folge der [Sicherheitsrichtlinie](SECURITY.md).
- **Teile niemals echte Cookies, Sitzungswerte oder Zugangsdaten** in Issues, Pull Requests oder Screenshots. Mache Riot IDs unkenntlich, wenn sie nicht öffentlich werden sollen.

## Was zum Projekt passt

SwapPass hat einen einzigen Zweck: zu verwalten, mit welchem Riot-Konto ein Xbox Game Pass verknüpft ist. Änderungen, die passen:

- Korrekturen für das Wechseln, das Speichern und „Alle prüfen“
- Anpassungen an Änderungen auf der Kontoseite von Riot
- Korrekturen an Übersetzungen
- Barrierefreiheit und kleine Verbesserungen der Oberfläche

Änderungen, die außerhalb des Projektumfangs liegen:

- alles, was das Spiel, den Spielclient oder das Anmeldeformular von Riot automatisiert
- neue Host-Berechtigungen, Remote-Code, Analyse oder Werbung
- Unterstützung für andere Websites

## Einrichtung

Außer Node.js und Python 3 muss nichts installiert werden.

1. Forke und klone das Repository.
2. Öffne `chrome://extensions`, schalte den **Entwicklermodus** ein, klicke auf **Entpackte Erweiterung laden** und wähle den Ordner `extension/`.
3. Drücke nach jeder Änderung die Schaltfläche zum Neuladen auf der SwapPass-Karte.

## Eine Änderung vornehmen

- **Text**: Jeder für Nutzer sichtbare Text steht in `scripts/build-locales.py`, eine Zeile pro Meldung mit neun Einträgen. Bearbeite die Tabelle und führe `python3 scripts/build-locales.py` aus. Bearbeite `extension/_locales/` nicht von Hand.
- **Dokumente**: Die übersetzten Dokumente und Issue-Formulare werden von `python3 scripts/build-docs.py` aus `docs/i18n/strings/` erzeugt. Bearbeite die Texte, nicht die erzeugten Dateien.
- **Stil**: reines JavaScript, kein Build-Schritt, keine Abhängigkeiten. Orientiere dich am Code rund um deine Änderung.
- **Berechtigungen**: Ein Pull Request, der eine Berechtigung oder einen Host hinzufügt, muss erklären, warum nichts Engeres ausreicht.
- **Prüfungen**: Führe `sh scripts/check.sh` aus, bevor du pushst. Die CI führt dasselbe Skript aus. Beschreibe im Pull Request, was du in einem echten Browser ausprobiert hast.

## Commit-Nachrichten

Commits folgen [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): summary`, auf Englisch, in Kleinbuchstaben, im Imperativ, höchstens etwa 72 Zeichen. Typen: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`. Beispiel: `fix(session): restore the renewed cookie after a check`.

## Pull Requests

- Behandle pro Pull Request nur ein Thema.
- Schreibe den Titel wie eine Commit-Nachricht; er wird zum Merge-Commit.
- Fülle die Vorlage aus. Bei allem Sichtbaren helfen Screenshots.
- Ergänze bei für Nutzer sichtbaren Änderungen eine Zeile in `CHANGELOG.md` unter „Unreleased“.
- Lass die Version in `extension/manifest.json` unverändert; die Maintainer ändern sie beim Release.

## Lizenz

Mit deinem Beitrag erklärst du dich damit einverstanden, dass er unter der [MIT-Lizenz](../../../LICENSE) veröffentlicht wird.
