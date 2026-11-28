# 보안 정책

[English](../../../SECURITY.md) · **한국어** · [日本語](../ja/SECURITY.md) · [简体中文](../zh-CN/SECURITY.md) · [繁體中文](../zh-TW/SECURITY.md) · [Deutsch](../de/SECURITY.md) · [Français](../fr/SECURITY.md) · [Español](../es/SECURITY.md) · [Português (Brasil)](../pt-BR/SECURITY.md)

> 이 문서는 번역본입니다. [영어본](../../../SECURITY.md)과 다르면 영어본이 기준입니다.

SwapPass는 Riot 로그인 쿠키를 브라우저에 저장하므로 보안 신고를 중요하게 다룹니다.

## 취약점 신고

보안 문제는 공개 이슈로 올리지 **마십시오**.

- 제목을 `SwapPass security`로 하여 **contact@xiu.kr**로 메일을 보내거나,
- GitHub의 [비공개 취약점 신고](https://github.com/XIUSoftKR/SwapPass/security/advisories/new)를 이용해 주십시오.

확장 프로그램 버전, 브라우저 버전, 관찰한 내용, 가능하면 재현 방법을 적어 주십시오. 실제 쿠키, 세션 값, 계정 인증 정보는 신고에 절대 넣지 마십시오.

7일 안에 첫 답장을 드립니다. 수정본이 나오면, 원하지 않는 경우가 아니면 변경 기록에 신고자를 적습니다.

## 지원 버전

Chrome 웹 스토어와 이 저장소에 게시된 최신 릴리스만 지원합니다.

## 설계에 대해 알아 둘 점

- 저장된 세션은 기기의 `chrome.storage.local`에 있습니다. **암호화되지 않으므로** 브라우저 프로필에 접근할 수 있는 사람은 누구나 쓸 수 있습니다. 여러 사람이 쓰는 컴퓨터에서는 SwapPass를 쓰지 마십시오.
- 확장 프로그램의 호스트 접근 권한은 `*.riotgames.com`뿐이며, 다른 출처로는 요청을 보내지 않습니다.
- Riot 로그인 페이지의 콘텐츠 스크립트(`extension/hint.js`)는 "로그인 상태 유지" 체크박스를 찾아 그 옆에 말풍선을 그릴 뿐입니다. 입력란을 읽지 않고, 페이지의 요소를 바꾸지 않으며, 아무것도 보내지 않습니다.
- `extension/notice.js`는 `chrome.storage.local`의 값으로 SwapPass의 알림 말풍선만 그립니다. 페이지를 읽지 않습니다. Riot 페이지에서, 그리고 `activeTab`을 통해 이용자가 팝업을 연 탭에서 실행됩니다. 확장 프로그램은 다른 사이트에 상시 접근 권한이 없습니다.
- 원격 코드, 분석 도구, 서버 구성 요소가 없습니다.
