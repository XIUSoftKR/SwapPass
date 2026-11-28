# Contribuir a SwapPass

[English](../../../CONTRIBUTING.md) · [한국어](../ko/CONTRIBUTING.md) · [日本語](../ja/CONTRIBUTING.md) · [简体中文](../zh-CN/CONTRIBUTING.md) · [繁體中文](../zh-TW/CONTRIBUTING.md) · [Deutsch](../de/CONTRIBUTING.md) · [Français](../fr/CONTRIBUTING.md) · **Español** · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> Esta es una traducción. Si difiere de la [versión en inglés](../../../CONTRIBUTING.md), prevalece la versión en inglés.

Gracias por dedicarle tiempo. Este es un proyecto pequeño, así que el proceso es ligero. Puedes escribir las incidencias y los pull requests en tu propio idioma; el código, los comentarios y los mensajes de commit van en inglés.

## Antes de empezar

- **Errores e ideas**: abre primero una [incidencia](https://github.com/XIUSoftKR/SwapPass/issues/new/choose) para cualquier cosa mayor que una corrección pequeña, para que podamos acordar el rumbo.
- **Problemas de seguridad**: no abras una incidencia. Sigue la [política de seguridad](SECURITY.md).
- **Nunca compartas cookies reales, valores de sesión ni credenciales de cuentas** en incidencias, pull requests o capturas de pantalla. Difumina los Riot ID que no quieras hacer públicos.

## Qué encaja en el proyecto

SwapPass tiene un único propósito: gestionar a qué cuenta de Riot está vinculado un Xbox Game Pass. Cambios que encajan:

- correcciones del cambio de cuenta, del guardado y de «comprobar todas»
- adaptación a los cambios en el sitio de cuentas de Riot
- correcciones de traducción
- accesibilidad y pequeñas mejoras de la interfaz

Cambios que quedan fuera del alcance:

- cualquier cosa que automatice el juego, el cliente del juego o el formulario de inicio de sesión de Riot
- nuevos permisos de host, código remoto, analítica o anuncios
- compatibilidad con otros sitios

## Preparación

No hay que instalar nada aparte de Node.js y Python 3.

1. Haz un fork del repositorio y clónalo.
2. Abre `chrome://extensions`, activa el **Modo de desarrollador**, haz clic en **Cargar descomprimida** y elige la carpeta `extension/`.
3. Después de cada cambio, pulsa el botón de recarga de la tarjeta de SwapPass.

## Hacer un cambio

- **Texto**: todas las cadenas visibles para el usuario están en `scripts/build-locales.py`, una fila por mensaje con nueve entradas. Edita la tabla y ejecuta `python3 scripts/build-locales.py`. No edites `extension/_locales/` a mano.
- **Documentos**: los documentos traducidos y los formularios de incidencias se generan a partir de `docs/i18n/strings/` con `python3 scripts/build-docs.py`. Edita las cadenas, no los archivos generados.
- **Estilo**: JavaScript puro, sin paso de compilación y sin dependencias. Sigue el código que rodea tu cambio.
- **Permisos**: un pull request que añada un permiso o un host debe explicar por qué no sirve nada más restringido.
- **Comprobaciones**: ejecuta `sh scripts/check.sh` antes de hacer push. La CI ejecuta el mismo script. Describe en el pull request lo que has probado en un navegador real.

## Mensajes de commit

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): summary`, en inglés, en minúsculas, en imperativo y con unos 72 caracteres como máximo. Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`. Ejemplo: `fix(session): restore the renewed cookie after a check`.

## Pull requests

- Mantén un solo tema por pull request.
- Escribe el título como un mensaje de commit; se convierte en el commit de fusión.
- Rellena la plantilla. Las capturas de pantalla ayudan con todo lo que sea visible.
- Añade una línea a `CHANGELOG.md` bajo «Unreleased» para los cambios visibles para el usuario.
- Deja la versión de `extension/manifest.json` como está; los mantenedores la cambian al publicar una versión.

## Licencia

Al contribuir, aceptas que tu contribución se publique bajo la [licencia MIT](../../../LICENSE).
