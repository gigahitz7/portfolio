/* =========================================================
   설정값 (README에 명시)
   ========================================================= */
const GITHUB_USERNAME = 'gigahitz7';
const API_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=100`;
const NAV_SCROLL_THRESHOLD = 60;     // 네비 배경 변경 기준(px)
const SCROLL_TOP_THRESHOLD = 300;    // 스크롤 탑 버튼 노출 기준(px)
const REVEAL_THRESHOLD = 0.2;        // Intersection Observer 임계값
const THEME_KEY = 'theme';
const REPO_CACHE_KEY = 'repo-cache';
const REPO_CACHE_TTL = 10 * 60 * 1000; // 저장소 목록 캐시 유지 시간: 10분 (API 요청 한도 절약)
// 문의 폼 실제 전송 (FormSubmit AJAX 엔드포인트, 회원가입 없이 이메일로 전달)
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/gigahitz7@gmail.com';
const NAME_MIN = 2;                  // 이름 최소 글자 수
const MESSAGE_MIN = 10;              // 메시지 최소 글자 수
const TYPING_WORDS = ['AI 개발자를 향해 항해 중', '생명공학 × AI', '웹을 처음부터 만드는 중'];

/* =========================================================
   상태(state) — 화면은 항상 이 상태를 보고 그려진다
   이벤트 → 상태 변경 → render 함수 호출 → DOM 업데이트
   ========================================================= */
const state = {
  theme: 'light',                       // 'light' | 'dark'
  themeSource: 'default',               // 'saved'(직접 선택) | 'system'(시스템 설정) | 'default'(기본값)
  menuOpen: false,
  projects: {
    status: 'idle',                     // 'idle' | 'loading' | 'success' | 'error' | 'empty'
    items: [],
    errorType: '',                      // 'rate-limit' | 'http' | 'network'
    errorMessage: '',
    filter: 'All',
    fromCache: false,                   // 캐시에서 꺼낸 목록인지
  },
  form: {
    values: { name: '', email: '', message: '' },
    errors: { name: '', email: '', message: '' },
    submitted: false,                   // 제출을 한 번이라도 시도했는지 (이후 실시간 재검사)
    sendStatus: 'idle',                 // 'idle' | 'sending' | 'success' | 'error'
  },
};

/* =========================================================
   DOM 선택
   ========================================================= */
const root = document.documentElement;
const header = document.querySelector('#header');
const hamburger = document.querySelector('#hamburger');
const navMenu = document.querySelector('#nav-menu');
const navLinks = document.querySelectorAll('.nav__link');
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('.theme-toggle__icon');
const themeBadge = document.querySelector('.theme-toggle__badge');
const scrollTopBtn = document.querySelector('#scroll-top');
const statusEl = document.querySelector('#projects-status');
const gridEl = document.querySelector('#projects-grid');
const filterEl = document.querySelector('#filter');
const form = document.querySelector('#contact-form');
const submitBtn = document.querySelector('#contact-submit');
const formStatusEl = document.querySelector('#form-status');
const typingEl = document.querySelector('#typing');
const yearEl = document.querySelector('#year');

/* =========================================================
   유틸
   ========================================================= */
// API로 받은 문자열을 innerHTML에 넣기 전에 이스케이프 (XSS 방지)
const escapeHTML = (str = '') =>
  String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);

const formatDate = (iso) => new Date(iso).toLocaleDateString('ko-KR');
const formatTime = (date) => date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

// localStorage / sessionStorage는 사생활 보호 모드 등에서 막힐 수 있으므로 감싸서 사용
const storage = {
  get: (store, key) => { try { return store.getItem(key); } catch { return null; } },
  set: (store, key, value) => { try { store.setItem(key, value); } catch { /* 저장 실패 시 무시 */ } },
};

/* =========================================================
   [흐름 1] 다크 모드: 클릭 → state.theme 변경 → renderTheme
   ========================================================= */
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

// 초기 테마 우선순위: ① localStorage 저장값 → ② 시스템 다크 모드 설정 → ③ light
const getInitialTheme = () => {
  const saved = storage.get(localStorage, THEME_KEY);
  if (saved === 'light' || saved === 'dark') return { theme: saved, source: 'saved' };
  // 보너스: 저장값이 없으면 시스템 설정(prefers-color-scheme) 따라가기
  if (systemDark.matches) return { theme: 'dark', source: 'system' };
  return { theme: 'light', source: 'default' };
};

const THEME_SOURCE_TEXT = {
  saved: '직접 선택한 설정',
  system: '시스템 설정을 따르는 중',
  default: '기본값',
};

const renderTheme = () => {
  const { theme, themeSource } = state;
  const next = theme === 'dark' ? '라이트' : '다크';
  root.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  // 현재 테마가 어디서 왔는지 UI에 표시: 시스템 설정을 따를 때만 'AUTO' 배지
  themeBadge.classList.toggle('show', themeSource === 'system');
  const label = `현재 ${theme === 'dark' ? '다크' : '라이트'} 모드 (${THEME_SOURCE_TEXT[themeSource]}). 클릭하면 ${next} 모드로 바꾸고 저장합니다.`;
  themeToggle.setAttribute('aria-label', label);
  themeToggle.setAttribute('title', label);
};

const setTheme = (theme) => {
  state.theme = theme;
  state.themeSource = 'saved';
  storage.set(localStorage, THEME_KEY, theme);
  renderTheme();
};

themeToggle.addEventListener('click', () => {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
});

// 직접 고른 적이 없다면, 사용 중에 시스템 테마가 바뀌어도 따라간다
systemDark.addEventListener('change', ({ matches }) => {
  if (state.themeSource === 'saved') return;
  state.theme = matches ? 'dark' : 'light';
  state.themeSource = matches ? 'system' : 'default';
  renderTheme();
});

/* =========================================================
   햄버거 메뉴: 클릭 → state.menuOpen 변경 → renderMenu
   ========================================================= */
const renderMenu = () => {
  const { menuOpen } = state;
  if (menuOpen) {
    navMenu.classList.add('active');
  } else {
    navMenu.classList.remove('active');
  }
  hamburger.classList.toggle('active', menuOpen);
  hamburger.setAttribute('aria-expanded', String(menuOpen));
  hamburger.setAttribute('aria-label', menuOpen ? '메뉴 닫기' : '메뉴 열기');
};

hamburger.addEventListener('click', () => {
  state.menuOpen = !state.menuOpen;
  renderMenu();
});

/* =========================================================
   부드러운 스크롤: 메뉴 클릭 → 해당 섹션으로 이동 + 모바일 메뉴 닫기
   ========================================================= */
navLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const targetId = link.getAttribute('href');
    const target = document.querySelector(targetId);
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', targetId);
    state.menuOpen = false;
    renderMenu();
  });
});

/* =========================================================
   스크롤 이벤트: 네비 배경(60px), 스크롤 탑 버튼(300px)
   ========================================================= */
const handleScroll = () => {
  const { scrollY } = window;
  header.classList.toggle('scrolled', scrollY >= NAV_SCROLL_THRESHOLD);
  scrollTopBtn.classList.toggle('show', scrollY >= SCROLL_TOP_THRESHOLD);
};

window.addEventListener('scroll', handleScroll, { passive: true });

scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* =========================================================
   스크롤 애니메이션 (Intersection Observer)
   ========================================================= */
const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) {
        target.classList.add('visible');
        observer.unobserve(target); // 한 번 나타나면 관찰 종료
      }
    });
  },
  { threshold: REVEAL_THRESHOLD }
);

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* =========================================================
   [흐름 2] GitHub API: 호출 → status 변경 → renderProjects
   ========================================================= */
const setProjectsState = (patch) => {
  state.projects = { ...state.projects, ...patch };
  renderProjects();
};

const createCardHTML = ({ name, html_url, description, language, stargazers_count, updated_at }) => `
  <article class="project-card">
    <h3 class="project-card__title">
      <a href="${escapeHTML(html_url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(name)}</a>
    </h3>
    <p class="project-card__desc">${escapeHTML(description || '설명이 없는 저장소입니다.')}</p>
    <div class="project-card__meta">
      <span>💻 ${escapeHTML(language || 'N/A')}</span>
      <span>⭐ ${stargazers_count}</span>
      <span>🕒 ${formatDate(updated_at)}</span>
    </div>
  </article>
`;

const renderFilter = () => {
  const { items, filter, status } = state.projects;
  if (status !== 'success') {
    filterEl.innerHTML = '';
    return;
  }
  const languages = ['All', ...new Set(items.map(({ language }) => language || 'N/A'))];
  filterEl.innerHTML = languages
    .map((lang) => `
      <button type="button" class="filter__btn ${lang === filter ? 'active' : ''}" data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">
        ${escapeHTML(lang)}
      </button>`)
    .join('');
};

// 오류 종류별 짧은 제목 (어떤 오류인지 한눈에 구분)
const ERROR_TITLE = {
  'rate-limit': 'GitHub 요청 한도 초과',
  http: 'GitHub 서버 응답 오류',
  network: '네트워크 연결 오류',
};

const renderProjects = () => {
  const { status, items, errorType, errorMessage, filter } = state.projects;
  gridEl.innerHTML = '';

  // status 하나만 보고 어떤 화면을 그릴지 결정한다 (상태 → 렌더링)
  if (status === 'loading') {
    statusEl.innerHTML = `
      <div class="status-box">
        <div class="spinner" aria-hidden="true"></div>
        <p>로딩 중...</p>
      </div>`;
  } else if (status === 'error') {
    statusEl.innerHTML = `
      <div class="status-box status-box--error">
        <p>프로젝트를 불러올 수 없습니다.</p>
        <p class="status-detail"><strong>${escapeHTML(ERROR_TITLE[errorType] || '알 수 없는 오류')}</strong> · ${escapeHTML(errorMessage)}</p>
        <button type="button" class="btn btn--outline" id="retry-btn">다시 시도</button>
      </div>`;
  } else if (status === 'empty') {
    statusEl.innerHTML = '<div class="status-box"><p>표시할 프로젝트가 없습니다.</p></div>';
  } else if (status === 'success') {
    // 2단계 선택: 현재 필터 언어만 남김 ('All'이면 전체)
    const visible = filter === 'All'
      ? items
      : items.filter(({ language }) => (language || 'N/A') === filter);
    statusEl.textContent = '';
    // 3단계 변환 + 4단계 출력: 객체 → 카드 HTML 문자열 → 하나로 합쳐 삽입
    gridEl.innerHTML = visible.map(createCardHTML).join('');
  }

  renderFilter();
};

// 오류에 종류(type)를 붙여서 catch에서 구분할 수 있게 만든다
const createApiError = (type, message) => Object.assign(new Error(message), { type });

const readCache = () => {
  const raw = storage.get(sessionStorage, REPO_CACHE_KEY);
  if (!raw) return null;
  try {
    const { savedAt, items } = JSON.parse(raw);
    return Date.now() - savedAt < REPO_CACHE_TTL ? items : null;
  } catch {
    return null;
  }
};

const fetchProjects = async ({ useCache = true } = {}) => {
  // 10분 안에 받아 둔 목록이 있으면 API를 다시 부르지 않는다 (새로고침해도 요청 한도 소모 X)
  const cached = useCache ? readCache() : null;
  if (cached) {
    setProjectsState({ status: cached.length ? 'success' : 'empty', items: cached, fromCache: true });
    return;
  }

  setProjectsState({ status: 'loading', errorType: '', errorMessage: '' });
  try {
    const response = await fetch(API_URL);

    // [에러 ①] 인증 없는 GitHub API는 시간당 60회 제한 → 초과 시 403
    //          응답 헤더의 초기화 시각(x-ratelimit-reset)으로 "언제 다시 되는지" 안내
    if (response.status === 403) {
      const reset = Number(response.headers.get('x-ratelimit-reset'));
      const when = reset ? `${formatTime(new Date(reset * 1000))} 이후 다시 시도해 주세요.` : '약 1시간 뒤 다시 시도해 주세요.';
      throw createApiError('rate-limit', `시간당 60회를 넘었습니다. ${when}`);
    }
    // [에러 ②] 그 밖의 HTTP 오류 (404, 500 등) — 서버까지는 연결됐지만 실패 응답
    if (!response.ok) {
      throw createApiError('http', `HTTP ${response.status} 응답을 받았습니다. 잠시 뒤 다시 시도해 주세요.`);
    }

    const data = await response.json();
    // 1단계 정리: 포크한 저장소는 제외
    const repos = data.filter(({ fork }) => !fork);
    storage.set(sessionStorage, REPO_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), items: repos }));

    if (repos.length === 0) {
      // [빈 상태] 요청은 성공했지만 보여 줄 저장소가 없음
      setProjectsState({ status: 'empty', items: [], fromCache: false });
    } else {
      // [성공 상태] 카드 목록 렌더링 (필터는 All로 초기화)
      setProjectsState({ status: 'success', items: repos, filter: 'All', fromCache: false });
    }
  } catch (error) {
    // [에러 ③] fetch 자체가 실패하면(오프라인, DNS 오류 등) type이 없는 TypeError가 온다
    //          → 서버에 닿지도 못한 '네트워크 오류'로 분류 (①②는 서버가 응답한 경우)
    const type = error.type || 'network';
    const message = error.type ? error.message : '인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
    setProjectsState({ status: 'error', errorType: type, errorMessage: message });
  }
};

// 동적으로 생기는 버튼(재시도/필터)은 이벤트 위임으로 처리
// → innerHTML로 버튼이 다시 만들어져도 부모에 건 리스너 1개가 계속 동작 (재연결 불필요)
statusEl.addEventListener('click', (event) => {
  // 재시도는 캐시를 건너뛰고 API를 다시 호출
  if (event.target.closest('#retry-btn')) fetchProjects({ useCache: false });
});

/* [흐름 4] 필터 클릭 → state.projects.filter 변경 → 목록 다시 렌더링 */
filterEl.addEventListener('click', (event) => {
  const btn = event.target.closest('.filter__btn');
  if (!btn) return;
  setProjectsState({ filter: btn.dataset.lang });
});

/* =========================================================
   [흐름 3] 폼: 입력/제출 → 유효성 상태 변경 → 에러 메시지 렌더링
   ========================================================= */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 필드별로 "무엇이 왜 틀렸는지"를 구체적으로 알려 준다
const validators = {
  name: (value) => {
    const name = value.trim();
    if (!name) return '이름을 입력해 주세요.';
    if (name.length < NAME_MIN) return `이름은 ${NAME_MIN}자 이상 입력해 주세요.`;
    return '';
  },
  email: (value) => {
    const email = value.trim();
    if (!email) return '이메일을 입력해 주세요.';
    if (!email.includes('@')) return "이메일에 '@'가 빠졌어요. (예: you@example.com)";
    const [, domain = ''] = email.split('@');
    if (!domain.includes('.')) return "'@' 뒤 도메인을 확인해 주세요. (예: gmail.com)";
    return EMAIL_REGEX.test(email) ? '' : '이메일에 공백이나 \'@\'가 여러 개 있는지 확인해 주세요.';
  },
  message: (value) => {
    const message = value.trim();
    if (!message) return '메시지를 입력해 주세요.';
    if (message.length < MESSAGE_MIN) return `메시지를 ${MESSAGE_MIN}자 이상 입력해 주세요. (현재 ${message.length}자)`;
    return '';
  },
};

const renderFieldError = (field) => {
  const message = state.form.errors[field];
  const errorEl = document.querySelector(`#${field}-error`);
  const group = errorEl.closest('.form-group');
  const input = document.querySelector(`#${field}`);
  errorEl.textContent = message;
  group.classList.toggle('invalid', Boolean(message));
  input.setAttribute('aria-invalid', String(Boolean(message)));
};

const validateField = (field) => {
  const value = state.form.values[field];
  state.form.errors[field] = validators[field](value);
  renderFieldError(field);
  return !state.form.errors[field];
};

// 전송 상태(sendStatus) → 버튼과 안내 문구
const SEND_TEXT = {
  idle: '',
  sending: '',
  success: '메시지가 전송되었습니다. 감사합니다! 확인 후 답장드릴게요.',
  error: '전송에 실패했어요. 잠시 뒤 다시 시도하거나 아래 Email 링크로 보내 주세요.',
};

const renderSendStatus = () => {
  const { sendStatus } = state.form;
  const sending = sendStatus === 'sending';
  submitBtn.disabled = sending;
  submitBtn.textContent = sending ? '보내는 중...' : 'Send';
  formStatusEl.textContent = SEND_TEXT[sendStatus];
  formStatusEl.classList.toggle('form-status--error', sendStatus === 'error');
};

const setSendStatus = (sendStatus) => {
  state.form.sendStatus = sendStatus;
  renderSendStatus();
};

// input 이벤트: 값이 바뀔 때마다 상태 갱신, 이미 제출을 시도했다면 즉시 재검증
form.addEventListener('input', (event) => {
  const { name, value } = event.target;
  if (!(name in state.form.values)) return;
  state.form.values[name] = value;
  if (state.form.sendStatus !== 'sending') setSendStatus('idle');
  if (state.form.submitted) validateField(name);
});

const sendMessage = async ({ name, email, message }) => {
  const response = await fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      _subject: `[포트폴리오 문의] ${name.trim()}님`,
      _template: 'table',
      _captcha: 'false',
    }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.form.sendStatus === 'sending') return;
  state.form.submitted = true;

  const fields = Object.keys(state.form.values);
  const results = fields.map(validateField);
  const isValid = results.every(Boolean);

  if (!isValid) {
    const firstInvalid = fields.find((field) => state.form.errors[field]);
    document.querySelector(`#${firstInvalid}`).focus();
    setSendStatus('idle');
    return;
  }

  // 스팸 봇이 숨은 칸(_honey)을 채웠다면 실제 전송 없이 끝낸다
  if (form.elements._honey.value) {
    setSendStatus('success');
    return;
  }

  setSendStatus('sending');
  try {
    await sendMessage(state.form.values);
    setSendStatus('success');
    form.reset();
    state.form.values = { name: '', email: '', message: '' };
    state.form.submitted = false;
  } catch {
    // 실패하면 입력 내용은 그대로 두어 다시 보낼 수 있게 한다
    setSendStatus('error');
  }
});

/* =========================================================
   보너스: 타이핑 효과
   ========================================================= */
const startTyping = () => {
  let wordIndex = 0;
  let charIndex = 0;
  let deleting = false;

  const tick = () => {
    const word = TYPING_WORDS[wordIndex];
    charIndex += deleting ? -1 : 1;
    typingEl.textContent = word.slice(0, charIndex);

    let delay = deleting ? 50 : 110;
    if (!deleting && charIndex === word.length) {
      deleting = true;
      delay = 1600;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % TYPING_WORDS.length;
      delay = 400;
    }
    setTimeout(tick, delay);
  };

  tick();
};

/* =========================================================
   초기화
   ========================================================= */
const init = () => {
  const { theme, source } = getInitialTheme();
  state.theme = theme;
  state.themeSource = source;
  renderTheme();
  renderMenu();
  renderSendStatus();
  handleScroll();
  yearEl.textContent = new Date().getFullYear();
  startTyping();
  fetchProjects();
};

init();
