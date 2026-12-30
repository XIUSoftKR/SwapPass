<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**Gestiona la vinculación de Xbox Game Pass de tus cuentas de Riot.**

Encuentra la cuenta a la que está vinculado tu Game Pass y cambia entre tus cuentas de Riot guardadas con un clic, para que puedas mover la vinculación.

[English](../../../README.md) · [한국어](../ko/README.md) · [日本語](../ja/README.md) · [简体中文](../zh-CN/README.md) · [繁體中文](../zh-TW/README.md) · [Deutsch](../de/README.md) · [Français](../fr/README.md) · **Español** · [Português (Brasil)](../pt-BR/README.md)

[Sitio web](https://swappass.xiu.kr/es/) · [Política de privacidad](https://swappass.xiu.kr/es/privacy/) · [Informar de un error](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="La ventana de SwapPass: arriba la cuenta vinculada a Game Pass y debajo la lista de cuentas de Riot guardadas">

</div>

> [!NOTE]
> SwapPass es una herramienta no oficial. No está afiliada a Riot Games ni a Microsoft, ni cuenta con su aprobación o patrocinio.

## Por qué

Las ventajas de Xbox Game Pass solo se pueden vincular a una cuenta de Riot. Si juegas con varias cuentas, mover la vinculación implica cerrar sesión, entrar en la cuenta vinculada, desvincularla, cerrar sesión otra vez, entrar en la otra cuenta y vincularla. SwapPass lo hace por ti.

1. Muestra cuál de tus cuentas guardadas tiene Game Pass vinculado ahora.
2. Eliges la cuenta que debe recibirlo (un clic; la cuenta desde la que lo moviste la última vez aparece en la tarjeta).
3. SwapPass desvincula la cuenta anterior y abre la página de vinculación de Xbox de Riot con la nueva. Si Microsoft lo pide, eliges tu cuenta de Microsoft una vez. Riot cierra entonces la sesión de la cuenta anterior en todas partes, incluido el cliente del juego; SwapPass te avisa antes y después te ayuda a volver a entrar en ella, en ese momento o cuando la necesites.

SwapPass solo cambia la vinculación cuando eliges «Mover el vínculo», y envía desde [account.riotgames.com](https://account.riotgames.com/) las mismas solicitudes que los botones de Riot.

## Funciones

- **Mueve la vinculación de Game Pass con un clic.** Desvincula la cuenta anterior y vincula la nueva; solo eliges tu cuenta de Microsoft si Microsoft lo pide.
- **Encuentra la cuenta vinculada.** Comprueba todas las cuentas guardadas y muestra arriba la que tiene Game Pass.
- **Cambio con un clic.** Sin cerrar ni iniciar sesión. Las pestañas de Riot abiertas se recargan con la nueva cuenta.
- **Guarda las cuentas al iniciar sesión.** Una cuenta nueva se guarda automáticamente y un aviso en la página te lo dice. Se puede desactivar.
- **Ayuda a conseguir una sesión que dure.** Riot solo mantiene la sesión si «Mantener sesión iniciada» está marcado. SwapPass marca esa casilla y la de recordar el dispositivo durante 30 días en la página del código, y señala las cuentas guardadas desde una sesión temporal.
- **Resultados bien visibles.** Guardada, cambiada, comprobada: el resultado aparece en la parte superior de la página que estás viendo, no dentro de la ventana.
- **El icono te lo dice.** El icono de la barra de herramientas muestra las iniciales de la cuenta activa y un «!» cuando una cuenta guardada necesita iniciar sesión de nuevo. Se puede desactivar.
- **Atajos de teclado.** Alt+Mayús+S abre la ventana y Alt+Mayús+Z vuelve a la cuenta anterior. Las teclas se cambian en la página de atajos del navegador.
- **Clara incluso con muchas cuentas.** Cuando la lista no cabe, cada cuenta ocupa una línea, y a partir de 10 cuentas aparece un campo de búsqueda. Se muestran Riot ID, nombre de usuario, bandera, estado de Game Pass y tu nota.
- **Fija arriba las cuentas que más usas.** Las cuentas fijadas quedan arriba de la lista, incluso por encima de la vinculada a Game Pass, y llevan una pequeña chincheta. Lo fijado se guarda solo en este navegador.
- **Mover en tres pasos y volver a entrar fácilmente.** Antes de mover, SwapPass muestra qué cuenta se cerrará; la ventana y la página de Riot muestran los mismos tres pasos. Puedes volver a entrar en esa cuenta en el momento o más tarde. Si Chrome ha rellenado la contraseña guardada, basta con pulsar Intro una vez.
- **Renovar a tiempo, deshacer al eliminar.** Un botón renueva las sesiones que caducan en tres días; una cuenta eliminada se recupera durante diez segundos.
- **Ajustes, historial y copia.** Elige el tema, consulta los movimientos anteriores y guarda notas y orden en un archivo (nunca los inicios de sesión). Con clic derecho en el icono cambias a una cuenta reciente.
- **Temas claro y oscuro, nueve idiomas.** Coreano, inglés, japonés, chino (simplificado y tradicional), alemán, francés, español y portugués de Brasil.

## Instalación

### Chrome Web Store

[Instálala desde Chrome Web Store](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof). Las actualizaciones llegan solas.

### Desde el código fuente

1. Descarga `SwapPass-<versión>.zip` de la [última versión](https://github.com/XIUSoftKR/SwapPass/releases/latest) y descomprímelo, o clona este repositorio.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Haz clic en **Cargar descomprimida** y elige la carpeta descomprimida (o la carpeta `extension/` del clon).

Una instalación de este tipo y una desde Chrome Web Store son extensiones distintas y no comparten las cuentas guardadas.

## Privacidad y seguridad

- Las cookies de inicio de sesión y los datos de la cuenta se guardan **solo en tu navegador** (`chrome.storage.local`). No se envía nada a XIUSoft ni a nadie más.
- La extensión se comunica **solo con `*.riotgames.com`**. Sin anuncios, sin analítica, sin código remoto.
- En las páginas de inicio de sesión de Riot, la extensión marca «Mantener sesión iniciada» y recordar el dispositivo durante 30 días, y rellena el nombre de usuario de la cuenta que tenía la sesión iniciada o en la que vuelves a entrar. Cuando inicias sesión de nuevo o buscas la cuenta vinculada, pulsa una vez el botón de Google, Xbox u otro de Riot; si Chrome ha rellenado la contraseña y pulsas Intro, pulsa una vez el botón de inicio de sesión. Para ello guarda en este navegador el nombre de usuario de un inicio de sesión. **Nunca lee ni guarda la contraseña**.
- Los avisos de resultado se dibujan en la página que estás viendo: en las páginas de Riot, y en otro sitio solo después de abrir allí la ventana. El script dibuja el aviso y **no lee la página**.
- Las sesiones guardadas **no están cifradas**. Cualquiera que pueda usar tu perfil del navegador puede usarlas, así que no uses SwapPass en un ordenador compartido.
- Cerrar sesión en el sitio de Riot invalida la copia guardada de esa cuenta. Cambia de cuenta con SwapPass.

La política completa está en [swappass.xiu.kr/privacy](https://swappass.xiu.kr/es/privacy/). Para informar de una vulnerabilidad, consulta [SECURITY.md](../../../SECURITY.md).

## Desarrollo y contribución

El funcionamiento, el motivo de cada permiso y el desarrollo están en el [README en inglés](../../../README.md), y cómo contribuir en [CONTRIBUTING.md](../../../CONTRIBUTING.md) (en inglés). Si esta traducción difiere del texto en inglés, prevalece el inglés.

## Licencia

El código se publica bajo la [licencia MIT](../../../LICENSE). Los nombres y logotipos de SwapPass y XIUSoft y la ilustración de la mascota no están incluidos.

<div align="center">
<sub>Creado por <a href="https://xiu.kr/es/">XIUSoft</a></sub>
</div>
