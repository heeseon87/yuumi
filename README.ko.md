# yuumi

[English](README.md)

yuumi는 [Claude Code](https://code.claude.com/docs)용 플러그인 마켓플레이스입니다. Claude의 설명을 그림으로 바꾸고, 계획의 빈틈을 찾고, 남이 쓴 변경을 리뷰하기 전에 이해하도록 돕는 스킬이 들어 있습니다. 사용량 한도를 너무 빨리 쓰고 있는지 보여 주는 상태줄도 있습니다.

![/yuumi:ww-mini가 JWT를 설명한 그림 네 개 중 두 개. 세 칸 만화와, 앱과 서버 두 대와 데이터베이스 사이의 화살표 흐름도](docs/images/ww-mini.ko.webp)

*`/yuumi:ww-mini JWT가 access token과 refresh token으로 나뉜 이유`의 결과입니다. 그림 네 개 중 두 개이고, 업로드를 빼고 19초 만에 완성됐습니다.*

## 설치

Claude Code에서 입력합니다.

```
/plugin marketplace add heeseon87/yuumi
/plugin install yuumi@yuumi
/reload-plugins
```

그다음 지금 하는 일에 대해 물어보세요.

```
/yuumi:explain 방금 돌린 마이그레이션이 왜 테이블을 잠갔어?
```

마켓플레이스에는 [`duet`](#duet) 플러그인도 있습니다. Duet 앱을 쓸 때만 필요합니다.

## 어떤 명령을 쓰면 되나요?

| 하고 싶은 일 | 명령 |
|---|---|
| 터미널에서 바로 이해하기 | [`/yuumi:explain`](#터미널에서-explain) |
| 30초쯤 만에 그림 페이지 받기 | [`/yuumi:ww-mini`](#페이지로-ww와-ww-mini) |
| 두고 볼 만한 페이지를 공들여 만들기 | [`/yuumi:ww`](#페이지로-ww와-ww-mini) |
| 긴 세션의 답을 매번 그림으로 이어 보기 | [`/yuumi:ww-live`](#세션-내내-ww-live) |
| 만들기 전에 계획에서 빠진 것 찾기 | [`/yuumi:interview`](#interview-계획의-빈틈-찾기) |
| 긴 글의 여러 곳을 한 번에 고치기 | [`/yuumi:edit`](#edit-고칠-자리에-메모-남기기) |
| 남이 올린 PR 이해하기 | [`/yuumi:review`](#review-판단하기-전에-이해하기) |
| 한도, 컨텍스트, 브랜치를 늘 보기 | [`/yuumi:statusline-setup`](#상태줄) |
| 터미널을 크레파스와 종이 느낌으로 바꾸기 | [`/yuumi:crayon-theme-setup`](#크레파스-터미널-테마) |

## 그림으로 설명하기

모두 뒤에 주제를 붙여서 씁니다. 페이지를 만드는 스킬은 주제가 없으면 지금 대화에서 한 작업을 설명합니다. 주제가 내 시스템에 있는 것이면 실제 이름과 값으로 그립니다.

### 터미널에서: `explain`

`/yuumi:explain`은 기억할 한 문장으로 시작하고, 거기에 이르는 몇 단계를 그림으로 보여 줍니다. 그 분야 1년 차에 맞춘 설명입니다. 다음은 `/yuumi:explain DB 데드락은 왜 생겨?`가 그린 그림 다섯 개 중 세 번째입니다.

```
3. 이제 각자 상대가 쥔 행이 필요해서, 기다림이 원을 이루고 아무도 끝나지 못해.

 ┌───────────────┐    needs jisu     ┌───────────────┐
 │ TX1           │──────────────────>│ TX2           │
 │ [LOCK: minsu] │     DEADLOCK      │ [LOCK: jisu]  │   커밋해야 락을 놓는데,
 │ waiting       │<──────────────────│ waiting       │   락을 못 받아서 커밋을 못 해.
 └───────────────┘    needs minsu    └───────────────┘
```

### 페이지로: `ww`와 `ww-mini`

그림은 크고 글은 적은 웹 페이지를 만듭니다. 그 분야 3년 차에 맞춘 설명입니다. 시스템의 각 부분이 차례로 영향을 주고받는 내용은 그 부분들을 캐릭터로 삼아 만화로 풀어내고, 나머지는 가장 잘 드러나는 그림으로 그립니다. 만화로만 받고 싶으면 `/yuumi:ww 만화로 TLS 핸드셰이크 설명해 줘`처럼 적으면 됩니다.

가장 큰 차이는 누가 그리느냐입니다.

| | `ww` | `ww-mini` |
|---|---|---|
| 그리는 쪽 | Claude가 직접 그리고, 결과를 보면서 다듬음 | Claude는 짧은 이야기만 쓰고, 스크립트가 준비된 캐릭터와 아이콘으로 그림 |
| 시간 | 몇 분 | 30초 안팎 |
| 어울리는 때 | 전용 그림이 필요한 주제 | 평소에 생기는 질문 |
| 저장되는 곳 | 주제마다 Claude 아티팩트 하나 | 하루에 아티팩트 하나(`mini <날짜>`), 주제마다 탭 하나 |

아티팩트는 claude.ai에 저장되는 페이지이고, 공유하기 전까지는 나만 볼 수 있습니다. 세션에 아티팩트 도구가 없으면 `ww-mini`는 내 컴퓨터에 만든 파일을 링크합니다.

### 세션 내내: `ww-live`

한 번 켜고 평소처럼 질문하면 됩니다. Claude가 먼저 텍스트로 답하고, 그 답을 작은 그림으로 만들어 같은 페이지의 질문 아래에 이어 붙입니다.

```
/yuumi:ww-live JWT access token을 15분으로 잡는 이유가 뭐야?
그럼 refresh token이 유출되면 어떻게 돼?
```

![이어지는 페이지. 질문이 말풍선으로 들어가고 그 아래에 답이 만화나 표로 그려져 있음](docs/images/ww-live.ko.webp)

- 시험해 보니 그림은 답이 끝나고 5초에서 8초 뒤에 나왔습니다. 첫 그림은 11초에서 16초가 걸렸습니다.
- 어떤 그림이 어울리는지는 답마다 Claude가 고릅니다. 만화로만 보고 싶으면 "이제부터는 만화로 그려 줘"처럼 한 번만 말하면 됩니다.
- `/yuumi:ww-live off`로 끕니다. `/clear`를 해도 꺼집니다.
- "고마워"에 하는 대답처럼 아주 짧은 답은 그리지 않습니다.
- **질문이 페이지에 올라갑니다.** 질문마다 앞의 240자가 비공개 아티팩트에 저장됩니다. 24자 이상의 긴 코드는 가리지만, 짧은 비밀번호는 가리지 못합니다.

### 스타일만: `artifact-style`

`/yuumi:artifact-style`은 Claude에게 부탁한 어떤 페이지든 같은 크레파스 스타일로 만듭니다.

## 계획, 글, 리뷰

### `interview`: 계획의 빈틈 찾기

`/yuumi:interview plan.md`는 계획을 읽고 정해지지 않은 것을 묻습니다. 중간에 한 단계가 실패하면 어떻게 되는지, 어떻게 되돌릴지, 일부러 만들지 않는 것은 무엇인지 같은 질문입니다. 한 번에 몇 개씩 묻고, 답에 따라 다음 질문을 정합니다. 끝나면 질문과 답을 나열하는 대신, 정한 내용을 계획 파일의 본문에 반영합니다.

### `edit`: 고칠 자리에 메모 남기기

고치고 싶은 자리에 중괄호로 적습니다.

```markdown
캐시를 쓰면 요청이 빨라진다.
{너무 모호함, 벤치마크 숫자를 넣어 줘}
```

그다음 `/yuumi:edit draft.md`를 실행합니다. Claude가 메모마다 주변 글을 고치고, 중괄호를 지우고, 바꾼 것을 정리해 줍니다. 파일을 여러 개 적을 수 있고, 한 파일에서 바꾼 이름은 다른 파일에도 맞춥니다. 파일을 적지 않으면 Markdown 파일에서 메모를 찾습니다. 코드나 JSON처럼 원래 글에 속한 중괄호는 건드리지 않습니다.

### `review`: 판단하기 전에 이해하기

`/yuumi:review 128`처럼 PR 번호, 브랜치, diff, 파일을 받습니다. 변경이 왜 필요했는지부터 시작해서, 어떤 순서로 볼지 정하고, 다음에 무엇이 나올지 예상해 보게 합니다. 판단은 리뷰하는 사람의 몫이라서 결론을 대신 내리지 않습니다. 버그 목록이 필요하면 Claude Code에 있는 `/code-review`를 쓰세요.

## 상태줄

![상태줄. 첫 줄에는 버전, 모델, effort, 폴더, 브랜치가 있고, 둘째 줄에는 5시간 한도, 주간 한도, 세션 시간, 컨텍스트가 있음](docs/images/statusline.webp)

한 번만 설정하고 Claude Code를 다시 시작하면 됩니다.

```
/yuumi:statusline-setup
```

첫 줄에는 Claude Code 버전, 모델과 컨텍스트 크기, effort, 폴더, git 브랜치가 나옵니다. 버전 뒤의 `⇡`는 새 버전이 나왔다는 뜻입니다.

둘째 줄에는 왼쪽부터 다음이 나옵니다.

- **5시간 한도와 주간 한도**, 그리고 초기화까지 남은 시간. 색은 쓴 양을 지나간 시간과 비교한 결과입니다. 색이 없으면 지난 시간에 비해 덜 쓴 것이고, 초록, 노랑, 주황으로 갈수록 더 앞서 쓴 것입니다. 그림에서 58%가 초록인 이유는 5시간의 절반쯤이 지났기 때문입니다.
- **특정 모델의 주간 한도.** 요금제에 있을 때만 나옵니다.
- **세션이 이어진 시간.**
- **컨텍스트가 찬 정도.** 40%부터 노랑, 70%부터 주황입니다.

아이콘이 보이려면 JetBrainsMono Nerd Font 같은 [Nerd Font](https://www.nerdfonts.com/font-downloads)와 24비트 색을 지원하는 터미널이 필요합니다.

<details>
<summary>Nerd Font 설치하기</summary>

**macOS**

```bash
brew install --cask font-jetbrains-mono-nerd-font
```

**Windows**

```powershell
winget install JanDeDobbeleer.OhMyPosh --source winget
oh-my-posh font install
```

**Linux**

```bash
mkdir -p ~/.local/share/fonts && cd ~/.local/share/fonts
curl -fLO https://github.com/ryanoasis/nerd-fonts/releases/latest/download/JetBrainsMono.zip
unzip JetBrainsMono.zip -d JetBrainsMono && fc-cache -fv
```

그다음 터미널 설정에서 글꼴을 `JetBrainsMono Nerd Font`로 고릅니다. WSL에서는 글꼴을 Windows에 설치하고 Windows Terminal에서 고릅니다.

</details>

## 크레파스 터미널 테마

`/yuumi:crayon-theme-setup`은 터미널에 종이 색과 종이 질감을 입힙니다. Ghostty나 cmux, Claude Code, zsh의 agnoster 프롬프트, herdr에 적용됩니다. 바꿀 내용을 먼저 보여 주고, 설치되지 않은 프로그램은 건너뛰고, 고치는 파일은 모두 백업합니다. 되돌리려면 같은 명령에 테마를 지워 달라고 하면 됩니다.

종이 질감은 Ghostty 1.3.1 이상이나 cmux에서만 나옵니다.

## Duet

[Duet](https://github.com/heeseon87/duet)은 설계 캔버스와 코드 리뷰를 브라우저 한 화면에 보여 주는 별도의 앱입니다. `duet` 플러그인은 이 앱을 터미널의 Claude Code와 연결합니다. Claude가 설계 지도를 그리고 고칠 수 있고, Duet에 쓴 코멘트와 결정이 Claude에게 전달됩니다.

1. [Duet을 설치](https://github.com/heeseon87/duet#설치)하고 저장소에서 `duet`으로 실행합니다.
2. Claude Code에서 `/plugin install duet@yuumi`와 `/reload-plugins`를 실행합니다.
3. `/duet`으로 세션을 연결합니다. 이 명령을 치기 전에는 아무것도 연결되지 않습니다.

| 명령 | 하는 일 |
|---|---|
| `/duet` | 연결하고 지도 목록을 보여 줌 |
| `/duet <지도>` | 연결하고 이 터미널이 기준으로 삼을 지도를 정함 |
| `/duet new <이름> [제목]` | 빈 지도를 만듦 |
| `/duet off` | 연결을 끊음 |

## 필요한 것

- **Node.js 22 이상.** `PATH`에 있어야 합니다.
- **Google Chrome이나 Chromium.** `ww`가 자기가 만든 페이지를 검사할 때 씁니다. 다른 위치에 설치했다면 `CHROME=/path/to/chrome`을 지정하세요. `ww-mini`와 `ww-live`에는 필요 없습니다.
- **운영체제.** 상태줄은 macOS, Linux, Windows를 지원합니다. 그림 스킬은 macOS에서만 시험했습니다.
- **Duet**에는 [별도의 요구 사항](https://github.com/heeseon87/duet#설치)이 있습니다.

## 내 컴퓨터에서 하는 일

- **훅.** `yuumi` 플러그인은 세션이 시작될 때 작은 스크립트로 상태줄을 최신으로 맞춥니다. 프롬프트를 보낼 때와 턴이 끝날 때 도는 스크립트도 하나 있는데, live 페이지를 켜지 않았다면 아무 일도 하지 않습니다.
- **파일.** 상태줄은 `~/.claude/hud/`에 복사되고 `~/.claude/settings.json`이 그 파일을 가리킵니다. `ww-mini`와 `ww-live`는 이야기를 `~/.yuumi/mini/`에 보관하고, 페이지를 작업 폴더에 `mini-<날짜>.html`로 씁니다.
- **네트워크.** 상태줄은 npm 레지스트리에서 Claude Code의 최신 버전을 확인합니다. 특정 모델의 주간 한도를 보여 주려고 `api.anthropic.com`에도 묻는데, 이때 Claude Code가 컴퓨터에 저장해 둔 로그인 정보를 씁니다. 토큰을 다른 곳으로 보내지는 않습니다. macOS에서는 처음에 `node`의 키체인 접근을 허용할지 물을 수 있습니다.

## 업데이트, 고치기, 지우기

- **업데이트:** `/plugin update yuumi@yuumi`. 상태줄은 다음 세션을 시작할 때 따라서 바뀝니다.
- **상태줄 고치기:** `/yuumi:statusline-doctor`가 문제를 찾고, 고칠 수 있는 것은 고칩니다.
- **지우기:** 크레파스 테마를 쓴다면 먼저 지웁니다. 그다음 `/plugin uninstall yuumi@yuumi`를 실행하고, `~/.claude/settings.json`에서 `statusLine`을 지우고, `~/.claude/hud/statusline.mjs`를 지웁니다.

**Windows**에서 Node 설치를 바꿨다면 `/yuumi:statusline-setup`을 다시 실행하세요.

**yuumi 1.x**를 `npx skills`로 설치했었다면 `npx skills remove -g`로 예전 `yuumi-*` 스킬을 지우세요. 그대로 두면 스킬이 두 번씩 나옵니다.

## 왜 yuumi인가요?

유미는 *리그 오브 레전드*에서 팀원의 등에 올라타는 고양이입니다. 싸움은 팀원이 하고, 유미는 그 위에서 도우면서 승리를 함께 나눕니다. 코딩 에이전트와 일할 때는 우리가 그 고양이입니다.

---

yuumi를 직접 고치려면 [AGENTS.md](AGENTS.md)부터 읽어 주세요. MIT 라이선스입니다.
