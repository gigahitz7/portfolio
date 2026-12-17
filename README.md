# 진호영 포트폴리오 — 나를 소개하는 웹페이지

> 대전 코디세이 AI 올인원 1기 · AI/SW 도구학습 1-1 미션
> 외부 라이브러리 없이 **순수 HTML / CSS / JavaScript**로 만든 반응형 포트폴리오

- **배포 URL**: https://gigahitz7.github.io/portfolio/ <!-- 저장소 이름에 맞게 수정 -->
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

## 폴더 구조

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

## 주요 기능

| 기능 | 구현 방법 |
| --- | --- |
| 반응형 레이아웃 | 모바일 퍼스트, 브레이크포인트 **768px**(태블릿) / **1024px**(데스크톱) |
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

## 상태 → 렌더링 흐름

모든 화면 변화는 **이벤트 → `state` 변경 → `render` 함수 → DOM 업데이트** 순서로 일어납니다.

```js
const state = {
  theme: 'light',
  menuOpen: false,
  projects: { status: 'idle', items: [], errorMessage: '', filter: 'All' },
  form: { values: {...}, errors: {...}, submitted: false },
};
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
