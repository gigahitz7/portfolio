/* =========================================================
   설정값 (README에 명시)
   ========================================================= */
const GITHUB_USERNAME = 'gigahitz7';
const API_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=100`;
const NAV_SCROLL_THRESHOLD = 60;     // 네비 배경 변경 기준(px)
const SCROLL_TOP_THRESHOLD = 300;    // 스크롤 탑 버튼 노출 기준(px)
const REVEAL_THRESHOLD = 0.2;        // Intersection Observer 임계값
const THEME_KEY = 'theme';
const TYPING_WORDS = ['AI 개발자를 향해 항해 중', '생명공학 × AI', '웹을 처음부터 만드는 중'];

/* =========================================================
   상태(state) — 화면은 항상 이 상태를 보고 그려진다
   이벤트 → 상태 변경 → render 함수 호출 → DOM 업데이트
   ========================================================= */
const state = {
  theme: 'light',                       // 'light' | 'dark'
  menuOpen: false,
  projects: {
    status: 'idle',                     // 'idle' | 'loading' | 'success' | 'error' | 'empty'
    items: [],
    errorMessage: '',
    filter: 'All',
  },
  form: {
    values: { name: '', email: '', message: '' },
    errors: { name: '', email: '', message: '' },
    submitted: false,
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
const scrollTopBtn = document.querySelector('#scroll-top');
const statusEl = document.querySelector('#projects-status');
const gridEl = document.querySelector('#projects-grid');
const filterEl = document.querySelector('#filter');
const form = document.querySelector('#contact-form');
const successEl = document.querySelector('#form-success');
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

/* =========================================================
   [흐름 1] 다크 모드: 클릭 → state.theme 변경 → renderTheme
   ========================================================= */
// 초기 테마 우선순위: ① localStorage 저장값 → ② 시스템 다크 모드 설정 → ③ light
const getInitialTheme = () => {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  // 보너스: 저장값이 없으면 시스템 설정(prefers-color-scheme) 따라가기
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const renderTheme = () => {
  const { theme } = state;
  root.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
};

const setTheme = (theme) => {
  state.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  renderTheme();
};

themeToggle.addEventListener('click', () => {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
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
      <button type="button" class="filter__btn ${lang === filter ? 'active' : ''}" data-lang="${escapeHTML(lang)}">
        ${escapeHTML(lang)}
      </button>`)
    .join('');
};

const renderProjects = () => {
  const { status, items, errorMessage, filter } = state.projects;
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
      <div class="status-box">
        <p>프로젝트를 불러올 수 없습니다.</p>
        <p class="status-detail">${escapeHTML(errorMessage)}</p>
        <button type="button" class="btn btn--outline" id="retry-btn">다시 시도</button>
      </div>`;
  } else if (status === 'empty') {
    statusEl.innerHTML = '<div class="status-box"><p>표시할 프로젝트가 없습니다.</p></div>';
  } else if (status === 'success') {
    const visible = filter === 'All'
      ? items
      : items.filter(({ language }) => (language || 'N/A') === filter);
    statusEl.textContent = '';
    gridEl.innerHTML = visible.map(createCardHTML).join('');
  }

  renderFilter();
};

const fetchProjects = async () => {
  setProjectsState({ status: 'loading', errorMessage: '' });
  try {
    const response = await fetch(API_URL);

    // [에러 ①] 인증 없는 GitHub API는 시간당 60회 제한 → 초과 시 403
    if (response.status === 403) {
      throw new Error('GitHub API 요청 한도(시간당 60회)를 초과했습니다. 잠시 후 다시 시도해 주세요.');
    }
    // [에러 ②] 그 밖의 HTTP 오류 (404, 500 등)
    if (!response.ok) {
      throw new Error(`요청 실패 (HTTP ${response.status})`);
    }

    const data = await response.json();
    const repos = data.filter(({ fork }) => !fork); // 포크한 저장소는 제외

    if (repos.length === 0) {
      // [빈 상태] 요청은 성공했지만 보여 줄 저장소가 없음
      setProjectsState({ status: 'empty', items: [] });
    } else {
      // [성공 상태] 카드 목록 렌더링 (필터는 All로 초기화)
      setProjectsState({ status: 'success', items: repos, filter: 'All' });
    }
  } catch (error) {
    // [에러 상태] 403(요청 한도 초과) / 기타 HTTP 오류 / 네트워크 오류 모두 여기로 모임
    setProjectsState({ status: 'error', errorMessage: error.message });
  }
};

// 동적으로 생기는 버튼(재시도/필터)은 이벤트 위임으로 처리
// → innerHTML로 버튼이 다시 만들어져도 부모에 건 리스너 1개가 계속 동작 (재연결 불필요)
statusEl.addEventListener('click', (event) => {
  if (event.target.closest('#retry-btn')) fetchProjects();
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

const validators = {
  name: (value) => (value.trim() ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    if (!value.trim()) return '이메일을 입력해 주세요.';
    return EMAIL_REGEX.test(value.trim()) ? '' : '올바른 이메일 형식이 아닙니다. (예: you@example.com)';
  },
  message: (value) => (value.trim() ? '' : '메시지를 입력해 주세요.'),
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

// input 이벤트: 값이 바뀔 때마다 상태 갱신, 이미 제출을 시도했다면 즉시 재검증
form.addEventListener('input', (event) => {
  const { name, value } = event.target;
  if (!(name in state.form.values)) return;
  state.form.values[name] = value;
  successEl.textContent = '';
  if (state.form.submitted) validateField(name);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  state.form.submitted = true;

  const fields = Object.keys(state.form.values);
  const results = fields.map(validateField);
  const isValid = results.every(Boolean);

  if (!isValid) {
    const firstInvalid = fields.find((field) => state.form.errors[field]);
    document.querySelector(`#${firstInvalid}`).focus();
    successEl.textContent = '';
    return;
  }

  const { name } = state.form.values;
  successEl.textContent = `${name.trim()}님, 메시지가 전송되었습니다. 감사합니다!`;
  form.reset();
  state.form.values = { name: '', email: '', message: '' };
  state.form.submitted = false;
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
  state.theme = getInitialTheme();
  renderTheme();
  renderMenu();
  handleScroll();
  yearEl.textContent = new Date().getFullYear();
  startTyping();
  fetchProjects();
};

init();
