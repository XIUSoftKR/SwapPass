<div align="center">

<img src="../../../extension/icons/icon128.png" width="96" height="96" alt="SwapPass">

# SwapPass

**Riot 계정의 Xbox Game Pass 연동을 관리합니다.**

Game Pass가 연결된 계정을 찾아 주고, 저장한 Riot 계정을 클릭 한 번으로 바꿔 연결을 옮길 수 있게 해 줍니다.

[English](../../../README.md) · **한국어** · [日本語](../ja/README.md) · [简体中文](../zh-CN/README.md) · [繁體中文](../zh-TW/README.md) · [Deutsch](../de/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md)

[웹사이트](https://swappass.xiu.kr/) · [개인정보처리방침](https://swappass.xiu.kr/privacy/) · [버그 신고](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="../../images/hero.png" width="820" alt="SwapPass 팝업: 맨 위에 Game Pass가 연결된 계정, 그 아래에 저장한 Riot 계정 목록">

</div>

> [!NOTE]
> SwapPass는 비공식 도구입니다. Riot Games, Microsoft와 제휴하거나 후원·승인을 받은 것이 아닙니다.

## 왜 필요한가

Xbox Game Pass 혜택은 Riot 계정 하나에만 연결할 수 있습니다. 계정이 여러 개라면 연결을 옮길 때마다 로그아웃하고, 연결된 계정으로 로그인해 연결을 풀고, 다시 로그아웃하고, 다른 계정으로 로그인해 연결해야 합니다. SwapPass는 이 과정을 대신 합니다.

1. 저장한 계정 가운데 지금 Game Pass가 연결된 계정을 보여 줍니다.
2. Game Pass를 받을 계정을 고릅니다(클릭 한 번. 직전에 옮겨 온 계정은 카드에 바로 나옵니다).
3. SwapPass가 이전 계정의 연결을 해제하고 새 계정으로 Riot의 Xbox 연결 페이지를 엽니다. Microsoft가 물으면 Microsoft 계정을 한 번 고릅니다. 이때 Riot은 이전 계정을 게임 클라이언트를 포함한 모든 곳에서 로그아웃시킵니다. SwapPass는 옮기기 전에 알려 주고, 옮긴 뒤 바로 또는 필요할 때 그 계정에 다시 로그인하도록 돕습니다.

SwapPass는 "연결 옮기기"를 누를 때만 연결을 바꾸며, [account.riotgames.com](https://account.riotgames.com/) 페이지에서 Riot 버튼과 같은 요청을 보냅니다.

## 기능

- **Game Pass 연결을 클릭 한 번으로 옮기기**: 이전 계정의 연결을 해제하고 새 계정에 연결합니다. Microsoft가 물을 때만 Microsoft 계정을 고르면 됩니다.
- **연결된 계정 찾기**: 저장한 계정을 모두 확인해 Game Pass가 연결된 계정을 맨 위에 보여 줍니다.
- **클릭 한 번으로 전환**: 로그아웃도 재로그인도 없습니다. 열려 있는 Riot 탭은 새 계정으로 새로 고쳐집니다.
- **로그인하면 자동 저장**: Riot에 로그인하면 계정이 저장되고, 보고 있는 페이지에 알림이 뜹니다. 끌 수 있습니다.
- **오래 가는 로그인 돕기**: Riot은 "로그인 상태 유지"를 체크해야 로그인을 오래 유지합니다. SwapPass가 이 항목과 인증 코드 화면의 "이 기기 30일 동안 기억하기"를 대신 체크하고, 임시 로그인으로 저장된 계정을 표시합니다.
- **잘 보이는 결과 알림**: 저장, 전환, 확인 결과가 팝업 안이 아니라 보고 있는 페이지 위쪽에 뜹니다.
- **아이콘에서 바로 보기**: 툴바 아이콘에 지금 로그인한 계정의 머리글자가 뜨고, 다시 로그인해야 하는 계정이 생기면 "!"로 알려 줍니다. 끌 수 있습니다.
- **단축키**: Alt+Shift+S로 팝업을 열고, Alt+Shift+Z로 직전 계정으로 돌아갑니다. 키는 브라우저의 단축키 설정에서 바꿀 수 있습니다.
- **계정이 많아도 한눈에**: 목록이 넘치면 계정을 한 줄씩 보여 주고, 10개부터는 검색창이 생깁니다. Riot ID, 아이디, 국기, Game Pass 상태와 메모를 보여 줍니다.
- **자주 쓰는 계정을 맨 위에 고정**: 고정한 계정은 Game Pass가 연결된 계정보다도 위, 목록 맨 위에 있고 작은 핀 표시가 붙습니다. 고정 여부는 이 브라우저에만 저장됩니다.
- **3단계로 옮기고 다시 로그인도 간단하게**: 옮기기 전에 어떤 계정이 로그아웃되는지 보여 주고, 팝업과 Riot 페이지에서 같은 3단계를 표시합니다. 로그아웃된 계정에는 바로 또는 나중에 다시 로그인하며, Chrome이 저장한 비밀번호를 채워 두었다면 Enter 한 번이면 됩니다.
- **끝나기 전에 갱신, 지워도 되돌리기**: 3일 안에 끝나는 로그인을 버튼 하나로 갱신하고, 지운 계정은 10초 안에 되돌립니다.
- **설정, 기록, 백업**: 테마를 고르고, Game Pass를 옮긴 기록을 보고, 메모와 순서를 파일로 내보내거나 불러옵니다(로그인 정보는 넣지 않습니다). 툴바 아이콘을 오른쪽 클릭하면 최근 계정으로 바로 전환합니다.
- **라이트·다크 테마, 9개 언어**: 한국어, 영어, 일본어, 중국어(간체·번체), 독일어, 프랑스어, 스페인어, 포르투갈어(브라질).

## 설치

### Chrome 웹 스토어

[Chrome 웹 스토어에서 설치](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof)합니다. 업데이트는 자동으로 받습니다.

### 소스에서 설치

1. [최신 릴리스](https://github.com/XIUSoftKR/SwapPass/releases/latest)에서 `SwapPass-<버전>.zip`을 받아 압축을 풀거나, 이 저장소를 복제합니다.
2. `chrome://extensions`를 열고 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 눌러 압축을 푼 폴더(복제했다면 `extension/` 폴더)를 고릅니다.

이렇게 설치한 것과 Chrome 웹 스토어에서 설치한 것은 서로 다른 확장 프로그램이라 저장한 계정을 공유하지 않습니다.

## 개인정보와 보안

- 로그인 쿠키와 계정 정보는 **이 브라우저에만** 저장됩니다(`chrome.storage.local`). XIUSoft나 다른 누구에게도 보내지 않습니다.
- 확장 프로그램은 **`*.riotgames.com`하고만** 통신합니다. 광고, 분석 도구, 원격 코드가 없습니다.
- Riot 로그인 페이지에서 "로그인 상태 유지"와 "이 기기 30일 동안 기억하기"를 체크하고, 로그인되어 있던 계정이나 다시 로그인할 계정의 아이디를 채웁니다. 사용자가 다시 로그인이나 연결된 계정 찾기를 시작하면 Riot의 Google·Xbox 등 로그인 버튼을 한 번 누르고, Chrome이 비밀번호를 채워 둔 상태에서 Enter를 누르면 로그인 버튼을 한 번 누릅니다. 이를 위해 로그인한 아이디를 이 브라우저에 저장합니다. **비밀번호는 읽거나 저장하지 않습니다**.
- 결과 알림은 보고 있는 페이지에 그려집니다. Riot 페이지, 그리고 다른 사이트에서는 그 탭에서 팝업을 연 뒤에만 뜹니다. 알림만 그릴 뿐 **페이지 내용은 읽지 않습니다**.
- 저장된 로그인 정보는 **암호화되지 않습니다**. 이 브라우저 프로필을 쓸 수 있는 사람은 그 계정을 쓸 수 있으니, 여러 사람이 쓰는 컴퓨터에서는 SwapPass를 쓰지 마십시오.
- Riot 사이트에서 직접 로그아웃하면 그 계정의 저장본은 쓸 수 없게 됩니다. 계정은 SwapPass로 바꾸십시오.

전체 방침은 [swappass.xiu.kr/privacy](https://swappass.xiu.kr/privacy/)에 있습니다. 취약점 신고는 [SECURITY.md](../../../SECURITY.md)를 보십시오.

## 개발과 기여

동작 방식, 권한별 이유, 개발 방법은 [영어 README](../../../README.md)에, 기여 방법은 [CONTRIBUTING.md](../../../CONTRIBUTING.md)에 있습니다(영어). 이 번역이 영어본과 다르면 영어본이 기준입니다.

## 라이선스

코드는 [MIT 라이선스](../../../LICENSE)로 공개합니다. SwapPass와 XIUSoft의 이름·로고, 마스코트 그림은 여기에 포함되지 않습니다.

<div align="center">
<sub>만든 곳 <a href="https://xiu.kr/">XIUSoft</a></sub>
</div>
