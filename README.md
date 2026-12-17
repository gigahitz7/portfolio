# 진호영 포트폴리오 — 나를 소개하는 웹페이지

> 대전 코디세이 AI 올인원 1기 · AI/SW 도구학습 1-1 미션
> 외부 라이브러리 없이 **순수 HTML / CSS / JavaScript**로 만든 반응형 포트폴리오

- **배포 URL**: https://gigahitz7.github.io/portfolio/
- **저장소 URL**: https://github.com/gigahitz7/portfolio

## 스크린샷

| 데스크톱 | 모바일 | 다크 모드 |
| --- | --- | --- |
| ![desktop](images/screenshot-desktop.png) | ![mobile](images/screenshot-mobile.png) | ![dark](images/screenshot-dark.png) |

## 사용 기술

- HTML5 (시맨틱 마크업: `header`, `nav`, `main`, `section`, `article`, `footer`)
- CSS3 (CSS 변수, Flexbox, Grid, 미디어 쿼리, transition/animation)
- JavaScript ES6+ (DOM API, 이벤트, `fetch` + `async/await`, Intersection Observer, localStorage)
- GitHub REST API (`https://api.github.com/users/gigahitz7/repos`)
- 웹 폰트: Google Fonts (Noto Sans KR)
- 배포: GitHub Pages

## 폴더 구조와 파일별 역할

```
portfolio/
├── index.html        # 메인 페이지
├── css/
│   └── style.css     # 전체 스타일 (모바일 퍼스트)
├── js/
│   └── main.js       # 상태 관리 + 이벤트 + API 연동
├── images/
│   ├── profile.jpg   # 프로필 사진
│   └── screenshot-*.png  # 제출용 스크린샷
└── README.md
```

| 파일 | 책임 (한 가지 역할만 맡김) |
| --- | --- |
| `index.html` | **구조와 의미**만 담당. 스타일·동작 코드는 넣지 않음 (인라인 `style`, `onclick` 없음) |
| `css/style.css` | **보이는 모습**만 담당. 변수 → 기본(모바일) → 컴포넌트 → 768px → 1024px 순서로 작성 |
| `js/main.js` | **동작과 상태**만 담당. `state` 객체 → `render` 함수 → 이벤트 연결 → `init()` 순서 |
| `images/` | 프로필 사진과 README용 스크린샷 |

역할을 나누면 "디자인만 바꿀 때는 CSS만, 기능만 바꿀 때는 JS만" 열면 되므로 수정 범위가 좁아지고 실수가 줄어든다.

---

## 설계 설명 (왜 이렇게 만들었는가)

### 1. 시맨틱 태그를 쓴 이유와 선택 기준

`div`로만 감싸면 브라우저·검색엔진·스크린리더가 "이 영역이 무엇인지" 알 수 없다.
시맨틱 태그는 **태그 이름 자체가 영역의 의미**를 알려 주므로 다음 세 가지 이점이 있다.

1. **접근성** — 스크린리더가 `nav`, `main` 같은 랜드마크로 바로 이동할 수 있다.
2. **검색 최적화(SEO)** — 검색엔진이 본문(`main`)과 부가 영역(`header`, `footer`)을 구분한다.
3. **가독성·유지보수** — 코드만 보고도 구조가 보여, 클래스 이름에 의존하지 않아도 된다.

**선택 기준**: "이 영역을 한 단어로 부르면 무엇인가?"를 먼저 묻고, 그 단어에 맞는 태그가 있으면 그 태그를, 없을 때만 `div`를 쓴다. `div`는 스타일을 위한 묶음(예: `.container`)에만 사용했다.

| 태그 | 사용 위치 | 이 태그를 고른 이유 |
| --- | --- | --- |
| `<header>` | 로고 + 메뉴 + 테마 버튼 영역 | 모든 페이지 상단에 반복되는 **소개·탐색 머리 영역**이기 때문 |
| `<nav>` | 섹션 이동 메뉴 | 페이지 안 **주요 이동 링크 묶음**이라서. `aria-label="주 메뉴"`로 용도를 명시 |
| `<main>` | Hero ~ Contact 전체 | 페이지의 **핵심 본문은 하나**이므로 한 번만 사용 |
| `<section>` | Hero, About, Skills, Projects, Contact | 각각 **제목(`h1`/`h2`)을 가진 독립 주제 단위**이고, 앵커 링크(`#about` 등)의 목적지가 되기 때문 |
| `<article>` | About 자기소개 글, Projects 카드 하나하나 | 따로 떼어 내도 **그 자체로 의미가 완결되는 콘텐츠**(소개글, 저장소 카드)라서 |
| `<footer>` | 저작권, 소셜 링크 | 페이지의 **마무리·부가 정보** 영역이라서 |
| `<form>` + `<label for>` | Contact 문의 폼 | 입력 묶음임을 알리고, `label`을 클릭하면 해당 입력칸에 포커스가 가도록 `for`–`id`를 맞춤 |

제목 계층도 지켰다: 페이지 제목 `h1`(Hero) 1개 → 섹션 제목 `h2` → 카드·소제목 `h3`.

### 2. 모바일 퍼스트를 택한 이유

CSS를 **작은 화면 기준으로 먼저 작성**하고, `@media (min-width: …)`로 큰 화면 스타일을 **덧붙이는** 방식이다.

1. **점진적 확장(Progressive Enhancement)** — 가장 좁고 제약이 많은 화면에서 핵심 콘텐츠가 먼저 완성된다. 화면이 넓어질 때 기능·여백을 "추가"만 하면 되므로, 큰 화면 스타일을 "덮어써서 지우는" 코드가 적다.
2. **성능** — 모바일 기기는 기본 스타일만 적용하고 `min-width` 미디어 쿼리 블록은 건너뛴다. 덜 강력한 기기일수록 계산할 스타일이 적다.
3. **실제 사용 환경** — 포트폴리오 링크는 메신저·SNS로 공유되어 휴대폰에서 처음 열리는 경우가 많다.
4. **콘텐츠 우선순위** — 좁은 화면에서는 꼭 필요한 것만 보여야 하므로, 무엇이 핵심인지 먼저 정하게 된다.

**작은 화면 기본 배치 (768px 미만)**: 메뉴는 숨기고 햄버거 버튼 표시, About은 사진 위·글 아래 세로 배치, Skills는 2열, Projects 카드는 1열, Footer는 가운데 세로 정렬.

| 구간 | 전환 지점 | 바뀌는 것 |
| --- | --- | --- |
| 모바일 (기본) | 0 ~ 767px | 위 기본 배치 |
| 태블릿 | `@media (min-width: 768px)` | 햄버거 숨김·메뉴 가로 펼침, About 사진·글 가로 배치, Footer 좌우 정렬 |
| 데스크톱 | `@media (min-width: 1024px)` | 큰 제목 글자, 메뉴·About 간격 확대 |

### 3. Flexbox와 Grid를 나눠 쓴 기준

- **Flexbox = 한 줄(1차원) 정렬용**. 네비게이션처럼 "로고 왼쪽, 메뉴 오른쪽"으로 한 축을 따라 배치하고 간격을 나눌 때 사용. (`.nav`, `.hero__cta`, `.about__content`, `.footer__inner`)
- **Grid = 바둑판(2차원) 목록 배치용**. 카드처럼 행과 열이 함께 필요한 목록에 사용. `repeat(auto-fit, minmax(260px, 1fr))`로 **화면 폭에 맞춰 열 개수가 자동으로** 바뀌어, 미디어 쿼리 없이도 1열 → 2열 → 3열이 된다. (`.projects__grid`, `.skills__list`)

### 4. CSS 변수 활용 범위

`:root`에 정의하고, `[data-theme="dark"]`에서 **색상 변수만** 다시 정의한다. 그래서 다크 모드는 속성 하나만 바꾸면 전체가 바뀐다.

| 분류 | 변수 | 용도 |
| --- | --- | --- |
| 색상 | `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-primary`, `--color-error` 등 | 배경·카드·글자·강조·오류 색 (다크 모드에서 교체) |
| 타이포 | `--font-base`, `--fs-sm` ~ `--fs-hero` | 글꼴과 글자 크기 단계 (반응형에서 `--fs-hero`만 키움) |
| 간격 | `--space-xs` ~ `--space-xl` | 여백 단계를 통일 |
| 기타 | `--radius`, `--shadow`, `--transition`, `--header-height` | 모서리, 그림자, 애니메이션 속도, 고정 헤더 높이 |

## 주요 기능

| 기능 | 구현 방법 |
| --- | --- |
| 반응형 레이아웃 | 모바일 퍼스트, 브레이크포인트 **768px**(태블릿) / **1024px**(데스크톱) — 이유는 아래 [설계 설명](#2-모바일-퍼스트를-택한-이유) 참고 |
| 햄버거 메뉴 | 모바일에서만 표시, `classList.toggle('active')`로 열고 닫기 |
| 부드러운 스크롤 | `scroll-behavior: smooth` + 메뉴 클릭 시 `scrollIntoView({ behavior: 'smooth' })` |
| 네비게이션 스타일 변경 | 스크롤 **60px** 이상에서 `.scrolled` 클래스 추가 → 배경색·그림자 |
| 스크롤 탑 버튼 | 스크롤 **300px** 이상에서 표시, 클릭 시 맨 위로 이동 |
| 다크 모드 | `[data-theme="dark"]` CSS 변수 교체, 설정은 **localStorage**에 저장 |
| 스크롤 애니메이션 | Intersection Observer, **threshold 0.2** |
| GitHub API | 로딩(스피너) / 성공(카드) / 에러(재시도 버튼) / 빈 상태 4가지 UI |
| 폼 검증 | 필수값 + 이메일 형식 검사, 필드 아래 에러 메시지, 제출 시 `preventDefault()` 후 성공 메시지 |

### 기준값 (자유 변경 항목)

`js/main.js` 상단 상수로 관리합니다.

```js
const NAV_SCROLL_THRESHOLD = 60;   // 네비 배경 변경 기준(px)
const SCROLL_TOP_THRESHOLD = 300;  // 스크롤 탑 버튼 노출 기준(px)
const REVEAL_THRESHOLD = 0.2;      // Intersection Observer 임계값
```

### 인터랙션별 동작 조건

| 기능 | 언제 열리고/나타나는가 | 언제 닫히고/사라지는가 |
| --- | --- | --- |
| 햄버거 메뉴 | 768px 미만에서 햄버거 버튼 클릭 → `#nav-menu`에 `.active` 추가 | 버튼을 다시 클릭하거나, 메뉴 링크를 클릭해 이동하면 `.active` 제거 |
| 부드러운 스크롤 | 메뉴 링크 클릭 시 `preventDefault()` 후 `scrollIntoView({ behavior: 'smooth' })` | 고정 헤더에 제목이 가리지 않도록 `scroll-padding-top: 64px` 적용 |
| 네비 배경 변경 | `scrollY >= 60` → `header.scrolled` (반투명 배경 + 그림자) | `scrollY < 60` → 투명 배경 |
| 스크롤 탑 버튼 | `scrollY >= 300` → `.show` (페이드 인) | `scrollY < 300` → 숨김, 클릭 시 `scrollTo({ top: 0, behavior: 'smooth' })` |
| 스크롤 애니메이션 | 섹션이 화면에 **20% 이상** 보이면(`threshold: 0.2`) `.visible` 추가 → 아래에서 떠오름 | 한 번 나타나면 `unobserve()`로 관찰 종료 (다시 숨지 않음) |

### 다크 모드 초기값 결정 순서

페이지를 열 때 `getInitialTheme()`이 아래 우선순위로 테마를 정한다.

1. **localStorage에 저장된 값**(`'light'` 또는 `'dark'`)이 있으면 → 그 값을 사용 (사용자가 직접 고른 설정이 최우선)
2. 저장값이 없으면 → **시스템 설정** `prefers-color-scheme: dark`이면 `'dark'`
3. 둘 다 아니면 → `'light'`

토글 버튼을 누르면 `setTheme()`이 `state.theme` 변경 → `localStorage` 저장 → `renderTheme()` 순서로 실행되므로, 새로고침해도 1번 규칙으로 같은 테마가 복원된다.

### GitHub API 상태와 오류 구분

| 상황 | 판단 기준 | 화면 |
| --- | --- | --- |
| 로딩 | `fetch` 시작 직후 `status: 'loading'` | 스피너 + "로딩 중..." |
| 성공 | `response.ok` 이고 (포크 제외) 저장소가 1개 이상 | 카드 목록 + 언어 필터 |
| 빈 상태 | `response.ok` 인데 저장소가 0개 | "표시할 프로젝트가 없습니다." |
| 에러 ① 요청 한도 초과 | HTTP **403** (인증 없이 시간당 60회 초과) | "프로젝트를 불러올 수 없습니다." + "요청 한도(시간당 60회)를 초과했습니다" 안내 + 다시 시도 |
| 에러 ② 기타 HTTP 오류 | `response.ok === false` (404, 500 등) | 같은 메시지 + "요청 실패 (HTTP 상태코드)" + 다시 시도 |
| 에러 ③ 네트워크 오류 | `fetch` 자체가 실패(오프라인 등) → `catch` | 같은 메시지 + 브라우저 오류 내용 + 다시 시도 |

### 폼 검증 시점

- **제출 버튼을 누를 때**: 세 필드를 모두 검사하고, 틀린 필드 아래에 에러 메시지 + 빨간 테두리, 첫 번째 틀린 필드로 포커스 이동.
- **한 번 제출을 시도한 뒤부터는 입력할 때마다(`input` 이벤트) 즉시 재검사**해 고치는 순간 에러가 사라진다.
  처음부터 실시간으로 검사하지 않는 이유: 아직 다 입력하지도 않았는데 빨간 경고가 뜨면 사용자 경험이 나쁘기 때문.
- 모두 통과하면 `preventDefault()`로 페이지 이동을 막고 성공 메시지를 표시한 뒤 폼을 비운다.

### 이벤트 위임을 쓴 이유

"다시 시도" 버튼과 언어 필터 버튼은 API 응답 후 `innerHTML`로 **다시 만들어지는** 요소다.
각 버튼에 직접 `addEventListener`를 걸면, 다시 그릴 때마다 리스너를 또 연결해야 하고 빠뜨리면 버튼이 동작하지 않는다.
그래서 **변하지 않는 부모**(`#projects-status`, `#filter`)에 리스너를 **한 번만** 걸고, `event.target.closest()`로 어떤 버튼이 눌렸는지 판단한다.
→ 리스너 수가 버튼 개수와 상관없이 1개로 유지되고, 렌더링 코드와 이벤트 코드가 분리되어 관리가 쉽다.

## 상태 → 렌더링 흐름

모든 화면 변화는 **이벤트 → `state` 변경 → `render` 함수 → DOM 업데이트** 순서로 일어납니다.
DOM을 이벤트 핸들러 안에서 직접 고치지 않고, **항상 `state`를 바꾼 뒤 `render` 함수가 `state`를 보고 화면을 다시 그린다.**
(React의 "상태가 바뀌면 다시 렌더링" 개념과 같은 구조)

```js
const state = {
  theme: 'light',
  menuOpen: false,
  projects: { status: 'idle', items: [], errorMessage: '', filter: 'All' },
  form: { values: {...}, errors: {...}, submitted: false },
};
```

| 상태 | 책임 | 바꾸는 곳 | 그리는 함수 |
| --- | --- | --- | --- |
| `theme` | 현재 테마 | `setTheme()` (토글 클릭) | `renderTheme()` |
| `menuOpen` | 모바일 메뉴 열림 여부 | 햄버거 클릭, 메뉴 링크 클릭 | `renderMenu()` |
| `projects.status / items / errorMessage` | API 요청 단계와 결과 | `fetchProjects()` | `renderProjects()` |
| `projects.filter` | 선택된 언어 | 필터 버튼 클릭 | `renderProjects()` + `renderFilter()` |
| `form.values / errors / submitted` | 입력값, 필드별 오류, 제출 시도 여부 | `input`, `submit` 이벤트 | `renderFieldError()` |

### 예시: 다크 모드 버튼을 한 번 누르면

```
① click 이벤트          themeToggle.addEventListener('click', …)
② 상태 변경             state.theme = 'dark'  (+ localStorage.setItem('theme', 'dark'))
③ 렌더 함수 호출        renderTheme()
④ DOM 업데이트          <html data-theme="dark">, 버튼 아이콘 🌙 → ☀️
⑤ CSS가 반응            [data-theme="dark"] 변수들이 적용되어 전체 색이 바뀜
```

### 예시: 저장소 데이터가 카드가 되기까지 (filter → map)

```
GitHub 응답 배열 (30개 필드짜리 객체들)
  │ data.filter(({ fork }) => !fork)              ← 1단계 정리: 포크 저장소 제외 → state.projects.items
  ▼
items
  │ items.filter(({ language }) => … === filter)  ← 2단계 선택: 현재 필터 언어만 남김 ('All'이면 그대로)
  ▼
visible
  │ visible.map(createCardHTML)                    ← 3단계 변환: 객체 1개 → 카드 HTML 문자열 1개
  │   (구조분해로 name, html_url, description, language, stargazers_count, updated_at만 꺼냄)
  ▼
['<article…>', '<article…>', …].join('')       ← 4단계 출력: 하나의 문자열로 합쳐 gridEl.innerHTML에 넣음
```

1. **다크 모드** — 토글 클릭 → `state.theme` 변경 + localStorage 저장 → `renderTheme()`이 `data-theme` 속성 변경 → 전체 CSS 변수 교체
2. **GitHub API** — `fetchProjects()` → `status: loading → success / empty / error` → `renderProjects()`가 스피너·카드·에러 메시지 중 하나를 그림
3. **폼 검증** — `input`/`submit` 이벤트 → `state.form.errors` 변경 → `renderFieldError()`가 에러 메시지 표시/숨김
4. **언어 필터(보너스)** — 필터 버튼 클릭 → `state.projects.filter` 변경 → `filter()`로 걸러진 카드만 다시 렌더링

## 코드 규칙 체크

- `var` 미사용, `const` / `let`만 사용
- HTML `onclick` 미사용, 모든 이벤트는 `addEventListener`
- 인라인 `style="..."` 미사용
- `script`는 `defer`로 연결
- API 응답 문자열은 `escapeHTML()`로 이스케이프 후 `innerHTML`에 삽입 (XSS 방지)

## 보너스 과제

- [x] 언어별 프로젝트 필터 (`array.filter()`)
- [x] Hero 타이핑 효과
- [x] 시스템 다크 모드 감지 (`prefers-color-scheme`) — 저장된 설정이 없을 때 적용
- [ ] 폼 실제 전송 (Formspree / EmailJS)

## 실행 방법

1. VS Code에서 폴더 열기
2. Live Server 확장으로 `index.html` 실행

## GitHub API 주의사항

인증 없이 호출하면 **시간당 60회** 제한이 있습니다. 한도를 넘으면 403 응답이 오고, 화면에 에러 메시지와 "다시 시도" 버튼이 표시됩니다.
