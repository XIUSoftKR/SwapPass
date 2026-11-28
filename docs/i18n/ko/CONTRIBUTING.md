# SwapPass에 기여하기

[English](../../../CONTRIBUTING.md) · **한국어** · [日本語](../ja/CONTRIBUTING.md) · [简体中文](../zh-CN/CONTRIBUTING.md) · [繁體中文](../zh-TW/CONTRIBUTING.md) · [Deutsch](../de/CONTRIBUTING.md) · [Français](../fr/CONTRIBUTING.md) · [Español](../es/CONTRIBUTING.md) · [Português (Brasil)](../pt-BR/CONTRIBUTING.md)

> 이 문서는 번역본입니다. [영어본](../../../CONTRIBUTING.md)과 다르면 영어본이 기준입니다.

시간을 내 주셔서 감사합니다. 작은 프로젝트라 절차는 가볍습니다. 이슈와 풀 리퀘스트는 편한 언어로 쓰셔도 됩니다. 코드, 주석, 커밋 메시지는 영어로 씁니다.

## 시작하기 전에

- **버그와 아이디어**: 작은 수정보다 큰 일이라면 먼저 [이슈](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)를 열어 방향을 맞춥니다.
- **보안 문제**: 이슈를 열지 마십시오. [보안 정책](SECURITY.md)을 따라 주십시오.
- 이슈, 풀 리퀘스트, 스크린샷에 **실제 쿠키, 세션 값, 계정 인증 정보를 절대 올리지 마십시오**. 공개하고 싶지 않은 Riot ID는 가려 주십시오.

## 프로젝트에 맞는 것

SwapPass의 목적은 하나입니다. Xbox Game Pass가 어느 Riot 계정에 연결되는지 관리하는 것입니다. 맞는 변경:

- 전환, 저장, "전체 확인"의 수정
- Riot 계정 사이트의 변경에 대한 대응
- 번역 교정
- 접근성과 작은 인터페이스 개선

범위 밖의 변경:

- 게임 플레이, 게임 클라이언트, Riot 로그인 양식을 자동화하는 것
- 새 호스트 권한, 원격 코드, 분석 도구, 광고
- 다른 사이트 지원

## 준비

Node.js와 Python 3 말고는 설치할 것이 없습니다.

1. 저장소를 포크하고 복제합니다.
2. `chrome://extensions`를 열고 **개발자 모드**를 켠 뒤 **압축해제된 확장 프로그램을 로드합니다**를 눌러 `extension/` 폴더를 고릅니다.
3. 고칠 때마다 SwapPass 카드의 새로고침 버튼을 누릅니다.

## 변경하기

- **문구**: 이용자에게 보이는 모든 문구는 `scripts/build-locales.py`에 있고, 메시지 한 줄에 아홉 언어가 들어 있습니다. 표를 고치고 `python3 scripts/build-locales.py`를 실행합니다. `extension/_locales/`는 손으로 고치지 않습니다.
- **문서**: 번역 문서와 이슈 양식은 `docs/i18n/strings/`에서 `python3 scripts/build-docs.py`로 만듭니다. 만들어진 파일이 아니라 문구 파일을 고칩니다.
- **스타일**: 순수 JavaScript이고 빌드 단계와 의존성이 없습니다. 고치는 곳 주변의 코드를 따릅니다.
- **권한**: 권한이나 호스트를 추가하는 풀 리퀘스트는 더 좁은 방법으로 안 되는 이유를 설명해야 합니다.
- **검사**: push하기 전에 `sh scripts/check.sh`를 실행합니다. CI도 같은 스크립트를 돌립니다. 실제 브라우저에서 무엇을 해 보았는지 풀 리퀘스트에 적어 주십시오.

## 커밋 메시지

커밋은 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)를 따릅니다: `type(scope): summary`, 영어, 소문자, 명령형, 72자 안팎. type: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`. 예: `fix(session): restore the renewed cookie after a check`.

## 풀 리퀘스트

- 풀 리퀘스트 하나에는 주제 하나만 담습니다.
- 제목은 커밋 메시지처럼 씁니다. 병합 커밋이 됩니다.
- 템플릿을 채워 주십시오. 눈에 보이는 변경은 스크린샷이 도움이 됩니다.
- 이용자에게 보이는 변경은 `CHANGELOG.md`의 "Unreleased" 아래에 한 줄을 추가합니다.
- `extension/manifest.json`의 버전은 그대로 두십시오. 릴리스할 때 메인테이너가 바꿉니다.

## 라이선스

기여하면 그 기여물을 [MIT 라이선스](../../../LICENSE)로 공개하는 데 동의하는 것입니다.
