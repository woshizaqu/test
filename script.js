const storage = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
};

const qs = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const THEME_KEY = 'resume_theme';
const LANG_KEY = 'resume_lang';
const SKILLS_KEY = 'resume_skills_order';

const i18n = {
  zh: {
    'site.title': '个人简历 · Your Name',
    brand: '我的简历',
    'a11y.skip': '跳到主要内容',
    'nav.about': '关于我',
    'nav.skills': '技能',
    'nav.projects': '项目',
    'nav.experience': '经历',
    'nav.contact': '联系',
    'hero.name': 'Your Name',
    'hero.role': '前端工程师 · 专注 Web 交互体验',
    'hero.summary': '热爱打造精致、高性能且可访问的 Web 应用，追求优雅的用户体验与工程效率。',
    'hero.viewProjects': '查看项目',
    'hero.print': '打印/导出 PDF',
    'skills.title': '技能',
    'skills.desc': '拖拽以调整展示顺序，自动保存。',
    'projects.title': '项目',
    'exp.title': '经历',
    'edu.title': '教育',
    'contact.title': '联系',
    'contact.name': '姓名',
    'contact.email': '邮箱',
    'contact.message': '留言',
    'contact.send': '发送邮件',
    'contact.copy': '复制邮箱',
    'contact.mailto': '使用默认邮箱客户端',
    'footer.top': '回到顶部',
    'help.title': '快捷键'
  },
  en: {
    'site.title': 'Resume · Your Name',
    brand: 'My Resume',
    'a11y.skip': 'Skip to main content',
    'nav.about': 'About',
    'nav.skills': 'Skills',
    'nav.projects': 'Projects',
    'nav.experience': 'Experience',
    'nav.contact': 'Contact',
    'hero.name': 'Your Name',
    'hero.role': 'Front-end Engineer · Web Interactions',
    'hero.summary': 'I craft accessible, high-performance web apps with delightful UX and solid engineering.',
    'hero.viewProjects': 'View Projects',
    'hero.print': 'Print / Export PDF',
    'skills.title': 'Skills',
    'skills.desc': 'Drag to reorder. Auto-saved.',
    'projects.title': 'Projects',
    'exp.title': 'Experience',
    'edu.title': 'Education',
    'contact.title': 'Contact',
    'contact.name': 'Name',
    'contact.email': 'Email',
    'contact.message': 'Message',
    'contact.send': 'Send Email',
    'contact.copy': 'Copy Email',
    'contact.mailto': 'Use default mail client',
    'footer.top': 'Back to top',
    'help.title': 'Keyboard Shortcuts'
  }
};

function applyLanguage(lang) {
  const dict = i18n[lang] || i18n.zh;
  qsa('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      if ('placeholder' in el) el.placeholder = dict[key];
      else el.textContent = dict[key];
    }
  });
  document.title = dict['site.title'];
  storage.set(LANG_KEY, lang);
  qs('#langToggle').textContent = lang === 'zh' ? '中/EN' : 'EN/中';
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
}

function initTheme() {
  const persisted = storage.get(THEME_KEY, null);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = persisted || (prefersDark ? 'dark' : 'light');
  setTheme(theme);
}

function setTheme(theme) {
  document.documentElement.classList.remove('theme-dark', 'theme-light');
  document.documentElement.classList.add(theme === 'dark' ? 'theme-dark' : 'theme-light');
  storage.set(THEME_KEY, theme);
}

function toggleTheme() {
  const isDark = document.documentElement.classList.contains('theme-dark');
  setTheme(isDark ? 'light' : 'dark');
}

function scrollSpy() {
  const links = qsa('.site-nav a');
  const sections = links.map(a => qs(a.getAttribute('href'))).filter(Boolean);
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const id = '#' + entry.target.id;
      const link = links.find(a => a.getAttribute('href') === id);
      if (!link) return;
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0.01 });
  sections.forEach(s => observer.observe(s));
}

function initSkillsDnD() {
  const list = qs('#skillsList');
  if (!list) return;
  const saved = storage.get(SKILLS_KEY, null);
  if (saved) {
    const map = new Map(saved.map(id => [id, true]));
    const items = qsa('.chip', list).sort((a,b) => {
      const ai = saved.indexOf(a.dataset.id);
      const bi = saved.indexOf(b.dataset.id);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
    items.forEach(it => list.appendChild(it));
  }

  let dragEl = null;
  qsa('.chip', list).forEach(chip => {
    chip.addEventListener('dragstart', e => {
      dragEl = chip;
      chip.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    chip.addEventListener('dragend', () => {
      chip.classList.remove('dragging');
      storage.set(SKILLS_KEY, qsa('.chip', list).map(c => c.dataset.id));
    });
  });
  list.addEventListener('dragover', e => {
    e.preventDefault();
    const after = getDragAfterElement(list, e.clientX, e.clientY);
    if (!dragEl) return;
    if (after == null) list.appendChild(dragEl); else list.insertBefore(dragEl, after);
  });

  function getDragAfterElement(container, x, y) {
    const els = qsa('.chip:not(.dragging)', container);
    let closest = { offset: Number.NEGATIVE_INFINITY, element: null };
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      const offset = y - rect.top - rect.height / 2;
      if (offset < 0 && offset > closest.offset) { closest = { offset, element: el }; }
    }
    return closest.element;
  }
}

function initProjects() {
  const grid = qs('#projectsGrid');
  const search = qs('#projectSearch');
  if (!grid || !search) return;
  const items = qsa('.project', grid);
  function filter() {
    const q = search.value.trim().toLowerCase();
    items.forEach(card => {
      const hay = [
        card.dataset.title || '',
        card.dataset.tags || '',
        card.textContent || ''
      ].join(' ').toLowerCase();
      const match = hay.includes(q);
      card.style.display = match ? '' : 'none';
    });
  }
  search.addEventListener('input', filter);
  filter();

  const modal = qs('#projectModal');
  const title = qs('#projectModalTitle');
  const desc = qs('#projectModalDesc');
  const link = qs('#projectModalLink');
  function open(card) {
    title.textContent = card.dataset.title || card.querySelector('h3')?.textContent || '';
    desc.textContent = card.dataset.description || '';
    const href = card.dataset.link || '#';
    link.href = href; link.textContent = href;
    showModal(modal);
  }
  items.forEach(card => {
    card.addEventListener('click', () => open(card));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card); } });
  });
}

function showModal(modal) {
  if (!modal) return;
  modal.hidden = false;
  const focusable = qsa('button, [href], input, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(el => !el.hasAttribute('disabled'));
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  function trap(e) {
    if (e.key !== 'Tab') return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  modal.addEventListener('keydown', trap);
  const close = e => { if (e.target.hasAttribute('data-close') || e.key === 'Escape') { hide(); } };
  modal.addEventListener('click', close);
  window.addEventListener('keydown', close);
  function hide() {
    modal.hidden = true;
    modal.removeEventListener('keydown', trap);
    modal.removeEventListener('click', close);
    window.removeEventListener('keydown', close);
  }
}

function initTimeline() {
  const items = qsa('.tl-item');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in-view'); });
  }, { threshold: 0.15 });
  items.forEach(it => io.observe(it));
  qsa('.tl-toggle').forEach(btn => {
    const panel = btn.parentElement?.querySelector('.tl-panel');
    if (!panel) return;
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
    });
  });
}

function initKeyboard() {
  const search = qs('#projectSearch');
  const helpModal = qs('#helpModal');
  function toggleHelp() { helpModal.hidden ? showModal(helpModal) : helpModal.hidden = true; }
  window.addEventListener('keydown', e => {
    if (e.key === '?') { e.preventDefault(); toggleHelp(); }
    if (e.key.toLowerCase() === 't') { e.preventDefault(); toggleTheme(); }
    if (e.key.toLowerCase() === 'l') { e.preventDefault(); toggleLanguage(); }
    if (e.key === '/') { e.preventDefault(); search?.focus(); }
    if (e.key.toLowerCase() === 'g') { e.preventDefault(); qs('.site-nav a.active')?.focus(); }
  });
  qs('#helpToggle')?.addEventListener('click', toggleHelp);
}

function toggleLanguage() {
  const current = storage.get(LANG_KEY, 'zh');
  const next = current === 'zh' ? 'en' : 'zh';
  applyLanguage(next);
}

function initContact() {
  const form = qs('#contactForm');
  const msg = qs('#formMsg');
  const mailto = qs('#mailtoLink');
  const copy = qs('#copyEmail');
  const emailAddress = 'your.name@example.com';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(emailAddress); msg.textContent = '已复制邮箱地址'; msg.style.color = 'var(--success)'; }
    catch { msg.textContent = '复制失败，请手动复制'; msg.style.color = 'var(--danger)'; }
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();
    if (!name || !email || !message) { msg.textContent = '请填写完整'; msg.style.color = 'var(--danger)'; return; }
    const subject = encodeURIComponent(`[联系] ${name}`);
    const body = encodeURIComponent(`${message}\n\n来自：${name} <${email}>`);
    const href = `mailto:${emailAddress}?subject=${subject}&body=${body}`;
    mailto.href = href;
    msg.textContent = '已生成邮件链接，可点击“使用默认邮箱客户端”发送';
    msg.style.color = 'var(--muted)';
  });
}

function initParticles() {
  const canvas = qs('#bgCanvas');
  const toggle = qs('#particlesToggle');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let running = false;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function init() {
    particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: Math.random() * 1.8 + 0.6
    }));
  }

  function step() {
    if (!running) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
      if (p.y < 0 || p.y > innerHeight) p.vy *= -1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(step);
  }

  function start() {
    if (running) return; running = true; resize(); init(); step(); toggle.setAttribute('aria-pressed', 'true');
  }
  function stop() {
    running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); toggle.setAttribute('aria-pressed', 'false');
  }
  toggle.addEventListener('click', () => running ? stop() : start());
  window.addEventListener('resize', () => running && resize());

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) { stop(); canvas.style.display = 'none'; }
}

function initPrint() {
  qs('#printBtn')?.addEventListener('click', () => window.print());
}

function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

function initNavHandlers() {
  // close modals on backdrop or close button handled in showModal
  // set footer year
  const y = new Date().getFullYear();
  const yearEl = qs('#year'); if (yearEl) yearEl.textContent = String(y);
}

document.addEventListener('DOMContentLoaded', () => {
  // Theme & Lang
  initTheme();
  const lang = storage.get(LANG_KEY, 'zh');
  applyLanguage(lang);
  qs('#themeToggle')?.addEventListener('click', toggleTheme);
  qs('#langToggle')?.addEventListener('click', toggleLanguage);

  scrollSpy();
  initSkillsDnD();
  initProjects();
  initTimeline();
  initKeyboard();
  initContact();
  initParticles();
  initPrint();
  initPWA();
  initNavHandlers();
});

