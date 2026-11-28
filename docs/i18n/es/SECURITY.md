# Política de seguridad

[English](../../../SECURITY.md) · [한국어](../ko/SECURITY.md) · [日本語](../ja/SECURITY.md) · [简体中文](../zh-CN/SECURITY.md) · [繁體中文](../zh-TW/SECURITY.md) · [Deutsch](../de/SECURITY.md) · [Français](../fr/SECURITY.md) · **Español** · [Português (Brasil)](../pt-BR/SECURITY.md)

> Esta es una traducción. Si difiere de la [versión en inglés](../../../SECURITY.md), prevalece la versión en inglés.

SwapPass guarda cookies de inicio de sesión de Riot en el navegador, por lo que los informes de seguridad se toman en serio.

## Informar de una vulnerabilidad

Por favor, **no** abras una incidencia pública para un problema de seguridad.

- Escribe a **contact@xiu.kr** con el asunto `SwapPass security`, o
- usa el [informe privado de vulnerabilidades](https://github.com/XIUSoftKR/SwapPass/security/advisories/new) de GitHub.

Incluye la versión de la extensión, la versión de tu navegador, lo que observaste y, si puedes, los pasos para reproducirlo. Nunca incluyas en un informe cookies reales, valores de sesión ni credenciales de cuentas.

Puedes esperar una primera respuesta en un plazo de 7 días. Cuando se publique la corrección, el informe se reconoce en el registro de cambios, salvo que prefieras lo contrario.

## Versiones compatibles

Solo se da soporte a la última versión publicada en Chrome Web Store y en este repositorio.

## Qué conviene saber sobre el diseño

- Las sesiones guardadas residen en `chrome.storage.local`, en el dispositivo. **No están cifradas**: cualquiera con acceso al perfil del navegador puede usarlas. No uses SwapPass en un ordenador compartido.
- La extensión solo tiene acceso de host a `*.riotgames.com` y no hace ninguna solicitud a ningún otro origen.
- El script de contenido de la página de inicio de sesión de Riot (`extension/hint.js`) solo localiza la casilla «Mantener sesión iniciada» y dibuja un globo junto a ella. No lee los campos del formulario, no cambia los elementos propios de la página y no envía nada.
- `extension/notice.js` solo dibuja el globo de aviso propio de SwapPass a partir de un valor de `chrome.storage.local`. No lee la página. Se ejecuta en las páginas de Riot y, mediante `activeTab`, en la pestaña donde el usuario abrió la ventana; la extensión no tiene acceso permanente a otros sitios.
- No hay código remoto, ni analítica, ni ningún componente de servidor.
