/* Ultra Foot Quiz : application front (vanilla JS, sans build). */
(function () {
  'use strict';
  const A = window.Art, PAL = A.C;

  // ------------------------------------------------------------------ état & préférences
  const PREF_KEY = 'ufq-prefs-v2', TOKEN_KEY = 'ufq-token';
  const defaults = { lang: (navigator.language || 'fr').startsWith('fr') ? 'fr' : 'en', theme: 'light', sfx: true, ambiance: true, volume: 0.5, timer: true };
  const state = {
    prefs: Object.assign({}, defaults, safeJSON(localStorage.getItem(PREF_KEY))),
    token: localStorage.getItem(TOKEN_KEY),
    me: null, config: null, quiz: null, badges: null, boardPeriod: 'week', boardCountry: '',
  };

  const CAT_ICONS = { history: '📜', players: '🕵️', clubs: '🏟️', competitions: '🏆', kits: '👕', transfers: '💸', anecdotes: '🤯' };
  const CAT_ART = {
    history: { g: [PAL.blue, PAL.lime], word: '1930' },
    players: { g: [PAL.red, PAL.gold], word: 'QUI ?' },
    clubs: { g: [PAL.lime, PAL.grass], word: 'CLUBS', ink: true },
    competitions: { g: [PAL.blue, PAL.sky], word: 'CUP' },
    kits: { g: [PAL.red, PAL.blue], kit: true },
    transfers: { g: [PAL.ink, PAL.brick], word: '€€€' },
    anecdotes: { g: [PAL.lime, PAL.blue], word: 'WTF?!' },
  };
  const AVATARS = ['⚽', '🥅', '🧤', '👟', '🏆', '🦁', '🐓', '🦅', '🐺', '🐉', '🔥', '⚡', '👑', '🎯', '🧠', '🐐'];
  const COLORS = ['#d4f43c', '#3a3aff', '#ff3b1f', '#ffc93c', '#5fae3a', '#8fb6ff', '#c8461b', '#fffbe3'];
  const COUNTRIES = ['FR', 'BE', 'CH', 'CA', 'LU', 'MC', 'SN', 'CI', 'CM', 'MA', 'DZ', 'TN', 'ML', 'CD', 'CG', 'GA', 'BF', 'GN', 'MG', 'HT', 'BJ', 'TG', 'GB', 'IE', 'ES', 'PT', 'IT', 'DE', 'NL', 'AT', 'PL', 'HR', 'RS', 'SE', 'NO', 'DK', 'GR', 'RO', 'TR', 'US', 'MX', 'BR', 'AR', 'CO', 'UY', 'CL', 'NG', 'GH', 'EG', 'ZA', 'JP', 'KR', 'AU', 'IN', 'SA', 'QA'];

  function safeJSON(s) { try { return JSON.parse(s) || {}; } catch (e) { return {}; } }
  function savePrefs() { localStorage.setItem(PREF_KEY, JSON.stringify(state.prefs)); applyPrefs(); }
  function applyPrefs() {
    document.documentElement.lang = state.prefs.lang;
    document.documentElement.dataset.theme = state.prefs.theme;
    const dark = state.prefs.theme === 'dark';
    document.querySelector('meta[name=theme-color]').content = dark ? '#1c1f7a' : '#3a3aff';
    document.documentElement.style.setProperty('--grass', `url("${A.grassTile(dark)}")`);
    const bd = document.querySelector('.grid-backdrop'); if (bd && !bd.firstChild) bd.innerHTML = A.pitchLines();
    Sound.configure({ sfx: state.prefs.sfx, ambiance: state.prefs.ambiance, volume: state.prefs.volume });
  }

  // ------------------------------------------------------------------ utilitaires
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const L = () => state.prefs.lang;
  const li = () => (L() === 'fr' ? 0 : 1);
  function t(key, vars) {
    let s = (I18N[L()] && I18N[L()][key]);
    if (s == null) s = I18N.fr[key] != null ? I18N.fr[key] : key;
    if (typeof s === 'string' && vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ''));
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmt(n) { return new Intl.NumberFormat(L() === 'fr' ? 'fr-FR' : 'en-GB').format(n || 0); }
  function fmtDate(ts) { return new Date(ts * 1000).toLocaleDateString(L() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function flag(cc) { return cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '🌍'; }
  function countryName(cc) { try { return new Intl.DisplayNames([L()], { type: 'region' }).of(cc); } catch (e) { return cc; } }
  function sortedCountries() { return COUNTRIES.map((c) => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1], L())); }
  function vibrate(p) { if (navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  function countdownText() {
    if (!state.config) return '';
    const ms = Math.max(0, state.config.nextDailyAt - Date.now());
    const h = Math.floor(ms / 3.6e6), m = Math.floor(ms % 3.6e6 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function api(path, opts) {
    opts = opts || {};
    const headers = { 'Content-Type': 'application/json' };
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    if (window.DemoAPI) return window.DemoAPI.call(path, opts, state.token);
    let res;
    try {
      res = await fetch(path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    } catch (e) { throw new Error('network'); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && data.error === 'auth_required' && state.token) { setToken(null); state.me = null; }
    if (!res.ok) throw new Error(data.error || 'generic');
    return data;
  }
  function errMsg(e) { const k = 'err_' + e.message; return I18N.fr[k] ? t(k) : t('err_generic'); }
  function setToken(tok) { state.token = tok; if (tok) localStorage.setItem(TOKEN_KEY, tok); else localStorage.removeItem(TOKEN_KEY); }
  async function loadMe() {
    if (!state.token) { state.me = null; return; }
    try { state.me = await api('/api/me'); } catch (e) { state.me = null; }
  }

  function toast(html, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = html;
    $('#toasts').appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 400); }, 4200);
  }

  const UI = {
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  };

  // ------------------------------------------------------------------ maillot SVG
  function jerseySVG(k) {
    const p = k.p, s = k.s, sl = k.sl || k.p;
    const body = 'M62 32 L84 20 Q100 34 116 20 L138 32 L176 58 L160 92 L142 82 L142 184 L58 184 L58 82 L40 92 L24 58 Z';
    let pat = '';
    switch (k.pat) {
      case 'stripes': for (let x = 46; x < 160; x += 24) pat += `<rect x="${x}" y="0" width="12" height="200" fill="${s}"/>`; break;
      case 'hoops': for (let y = 30; y < 200; y += 30) pat += `<rect x="0" y="${y}" width="200" height="15" fill="${s}"/>`; break;
      case 'halves': pat = `<rect x="100" y="0" width="100" height="200" fill="${s}"/>`; break;
      case 'sash': pat = `<polygon points="52,44 74,30 150,184 124,184" fill="${s}"/>`; break;
      case 'band': pat = `<rect x="80" y="0" width="40" height="200" fill="${s}"/>`; break;
      case 'hband': pat = `<rect x="0" y="92" width="200" height="30" fill="${s}"/>`; break;
      case 'hechter': pat = `<rect x="80" y="0" width="40" height="200" fill="#ffffff"/><rect x="86" y="0" width="28" height="200" fill="${s}"/>`; break;
      case 'chevron': pat = `<polygon points="58,36 100,92 142,36 142,56 100,112 58,56" fill="${s}"/>`; break;
      case 'checks': for (let y = 14; y < 200; y += 16) for (let x = 20; x < 190; x += 16) if (((x - 20) / 16 + (y - 14) / 16) % 2 === 0) pat += `<rect x="${x}" y="${y}" width="16" height="16" fill="${s}"/>`; break;
      default: pat = '';
    }
    const sleeves = k.pat === 'halves'
      ? `<path d="M62 32 L24 58 L40 92 L58 82 Z" fill="${p}"/><path d="M138 32 L176 58 L160 92 L142 82 Z" fill="${s}"/>`
      : `<path d="M62 32 L24 58 L40 92 L58 82 Z" fill="${sl}"/><path d="M138 32 L176 58 L160 92 L142 82 Z" fill="${sl}"/>`;
    const id = 'j' + Math.random().toString(36).slice(2, 8);
    return `<svg class="jersey" viewBox="0 0 200 200" role="img" aria-label="maillot">
      <defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
      <g clip-path="url(#${id})"><rect width="200" height="200" fill="${p}"/>${pat}${sleeves}</g>
      <path d="M84 20 Q100 34 116 20" fill="none" stroke="#000" stroke-width="5"/>
      <path d="M62 32 L58 82 M138 32 L142 82" fill="none" stroke="#000" stroke-width="3"/>
      <path d="${body}" fill="none" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
    </svg>`;
  }

  // vignettes des cartes de quiz : petites affiches (dégradé, mot géant, éclats)
  function poster(word, g, extra, cls) {
    const n = Math.max(2, [...word].length);
    return `<div class="thumb ${cls || ''}" style="--g1:${g[0]};--g2:${g[1]}">
      <span class="sp sp1">${A.sparkleSVG(PAL.lime)}</span><span class="sp sp2">${A.sparkleSVG(PAL.cream)}</span><span class="sp sp3">${A.sparkleSVG(PAL.cream)}</span>
      ${word ? `<span class="tw" style="--n:${n}">${esc(word)}</span>` : ''}${extra || ''}</div>`;
  }
  function thumbArt(kind, opts) {
    opts = opts || {};
    if (kind === 'daily') return poster(t('daily_short'), [PAL.blue, PAL.lime], `<span class="thumb-chip">⏱ ${countdownText()}</span><span class="thumb-ball">${A.ball()}</span>`);
    if (kind === 'survival') return poster('K.O.', [PAL.ink, PAL.red], `<span class="thumb-emoji">💀</span>`);
    if (kind === 'level') {
      const d = opts.d, g = [null, [PAL.lime, PAL.grass], [PAL.gold, PAL.red], [PAL.blue, PAL.ink]][d];
      return poster(t('diff_' + d).toUpperCase(), g, `<span class="thumb-dots">${'⚽'.repeat(d)}</span>`);
    }
    const a = CAT_ART[kind];
    if (a.kit) return poster('', a.g, `<div class="kit-art">${jerseySVG({ p: PAL.cream, s: PAL.blue, pat: 'stripes', sl: PAL.cream })}</div>`);
    return poster(a.word, a.g, `<span class="thumb-emoji">${CAT_ICONS[kind]}</span>`, a.ink ? 'ink' : '');
  }

  // ------------------------------------------------------------------ squelette
  function renderTopbar() {
    const u = state.me && state.me.user, route = currentRoute();
    const controls = `<button class="round-btn" id="tb-sound" title="${t('ambiance')}" aria-label="${t('ambiance')}">${state.prefs.ambiance ? UI.sound : UI.mute}</button>
        <div class="lang-switch" role="group" aria-label="${t('language')}">
          <button data-lang="fr" class="${L() === 'fr' ? 'on' : ''}">FR</button><button data-lang="en" class="${L() === 'en' ? 'on' : ''}">EN</button>
        </div>`;
    const isIndex = route === 'index';
    $('#topbar').innerHTML = `
      ${isIndex ? `<div class="topbar-left">${controls}</div>`
        : `<div class="topbar-left-group"><button class="round-btn back-btn" id="tb-back" title="${t('back')}" aria-label="${t('back')}">${UI.back}</button><a class="brand" href="#/" aria-label="${t('brand')}"><span class="brand-crest">${A.crest()}</span><span class="brand-word"><b>ULTRA FOOT</b><i>QUIZ</i></span></a></div>`}
      <div class="topbar-right">
        ${isIndex ? '' : controls}
        ${u ? `<a class="pill-btn user" href="#/settings"><span class="av" style="--c:${esc(u.color)}">${esc(u.avatar)}</span><span class="nm">${esc(u.username)}</span></a>`
            : `<a class="pill-btn" href="#/login"><span class="ico">${UI.user}</span><span class="nm">${t('login_signup')}</span></a>`}
      </div>`;
    $$('#topbar [data-lang]').forEach((b) => b.onclick = () => setLang(b.dataset.lang));
    const back = $('#tb-back');
    if (back) back.onclick = () => { if (navDepth > 0) history.back(); else location.hash = '#/'; };
    $('#tb-sound').onclick = () => {
      state.prefs.ambiance = !state.prefs.ambiance; savePrefs();
      if (state.prefs.ambiance) Sound.startAmbiance();
      renderTopbar();
    };
  }

  function renderMenu() {
    const route = currentRoute();
    const items = [['play', 'nav_play', 'play'], ['leaderboard', 'nav_board', 'board'], ['achievements', 'nav_badges', 'badges'], ['settings', 'nav_settings', 'settings']];
    const m = $('#menu');
    const lg = window.LEGAL[L()];
    m.innerHTML = `<div class="menu">${items.map(([r, k, ic]) => `<a href="#/${r}" class="menu-item ${route === r ? 'active' : ''}" aria-label="${t(k)}"><span class="menu-ico">${A.ICON[ic]()}</span><span class="menu-label">${t(k)}</span></a>`).join('')}</div>
      <footer class="legal-links"><a href="#/privacy">${lg.privacy_link}</a><span aria-hidden="true">·</span><a href="#/terms">${lg.terms_link}</a><span aria-hidden="true">·</span><span>© ${new Date().getUTCFullYear()} ${esc(lg.footer_by)}</span></footer>`;
    requestAnimationFrame(() => m.classList.add('visible'));
  }

  async function setLang(lang) {
    state.prefs.lang = lang; savePrefs();
    if (state.me) api('/api/me', { method: 'PUT', body: { lang } }).catch(() => {});
    render();
    if (state.quiz) renderQuizScreen();
  }

  // ------------------------------------------------------------------ routeur
  function currentRoute() { return (location.hash.replace(/^#\/?/, '').split('?')[0] || 'index'); }
  const VIEWS = { index: viewIndex, play: viewPlay, leaderboard: viewBoard, achievements: viewBadges, settings: viewSettings, login: () => viewAuth('login'), signup: () => viewAuth('signup'), privacy: (el) => viewLegal(el, 'privacy'), terms: (el) => viewLegal(el, 'terms') };

  function render() {
    const route = currentRoute();
    document.body.dataset.route = route;
    renderTopbar(); renderMenu();
    const fn = VIEWS[route] || viewIndex;
    const view = $('#view');
    view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
    fn(view);
  }

  let tickTimer = null;
  function startTicker(fn) { clearInterval(tickTimer); fn(); tickTimer = setInterval(fn, 1000); }

  // ------------------------------------------------------------------ vue : accueil (logo)
  function viewIndex(el) {
    if (window.Scene) Scene.render($('#scene'), state.prefs.theme === 'dark');
    el.innerHTML = `
      <section class="index">
        <h1 class="hero-brand" aria-label="Ultra Foot Quiz"><span class="hero-crest">${A.crest()}</span><span class="hero-word"><b>ULTRA FOOT</b><i>QUIZ</i></span></h1>
        <p class="index-tag">${t('tagline')}</p>
        <a class="big-btn" href="#/play">${t('index_cta')} <span class="arr">${UI.arrow}</span></a>
        <p class="index-daily" id="index-daily"></p>
      </section>
      <p class="scene-cap">${t('scene_cap')}</p>`;
    startTicker(() => { const d = $('#index-daily'); if (!d) return clearInterval(tickTimer); d.textContent = t('index_daily', { t: countdownText() }); });
  }

  // ------------------------------------------------------------------ pages légales
  function viewLegal(el, kind) {
    const lg = window.LEGAL[L()];
    el.innerHTML = `${pageTitle(lg[kind + '_title'], lg[kind + '_sub'])}
      <article class="legal-card"><p class="legal-date">${lg.updated}</p>${lg[kind]}</article>`;
  }

  // ------------------------------------------------------------------ vue : jouer
  function pageTitle(word, sub, suffix) { return `<div class="page-title">${A.posterTitle(word, suffix)}${sub ? `<p class="pt-sub">${sub}</p>` : ''}</div>`; }

  function ratioOf(cat) {
    const s = state.me && state.me.stats;
    const pc = s && s.per_category[cat];
    return pc && pc.answered ? Math.round(100 * pc.correct / pc.answered) : null;
  }

  function quizCard(o) {
    const ratio = o.ratio;
    return `<button class="qcard ${o.done ? 'done' : ''}" ${o.attrs}>
      ${o.thumb}
      ${o.done ? `<span class="done-badge">✓ ${t('done_badge')}</span>` : ''}
      <span class="qinfo">
        <span class="ratio ${ratio == null ? 'gray' : ''}" style="--ratio:${ratio == null ? 0 : ratio}"></span>
        <span class="qtitle"><b>${esc(o.title)}</b><small>${esc(o.sub)}</small></span>
        <span class="qstar">${A.ball()}</span>
      </span>
    </button>`;
  }

  function viewPlay(el) {
    const me = state.me, cfg = state.config || { counts: {}, categories: [] };
    const s = me && me.stats, doneToday = s && s.daily_done_today;
    const cards = [];
    cards.push(quizCard({ attrs: `data-mode="daily" ${doneToday ? 'disabled' : ''}`, thumb: thumbArt('daily'), title: t('daily_title'), sub: doneToday ? t('daily_next', { t: countdownText() }) : t('daily_sub'), done: doneToday, ratio: null }));
    cfg.categories.forEach((c) => cards.push(quizCard({ attrs: `data-cat="${c}"`, thumb: thumbArt(c), title: t('cat_' + c), sub: `${t('catd_' + c)} · ${t('questions_n', { n: cfg.counts[c] })}`, ratio: ratioOf(c) })));
    [1, 2, 3].forEach((d) => cards.push(quizCard({ attrs: `data-level="${d}"`, thumb: thumbArt('level', { d }), title: `${t('level_title')} · ${t('diff_' + d)}`, sub: t('level_sub'), ratio: null })));
    cards.push(quizCard({ attrs: 'data-mode="survival"', thumb: thumbArt('survival'), title: t('survival_title'), sub: t('survival_sub'), ratio: null }));

    el.innerHTML = `
      ${pageTitle('QUIZ', me ? t('hello', { name: esc(me.user.username) }) : t('hello_guest'), 'FC.')}
      ${me ? `<div class="chips">
        <span class="chip"><b>${fmt(me.ranks.week.points)}</b> ${t('stat_week')}</span>
        <span class="chip"><b>${me.ranks.week.rank ? '#' + me.ranks.week.rank : '–'}</b> ${t('stat_rank')}</span>
        <span class="chip"><b>🔥 ${t('days', { n: s.daily_streak })}</b> ${t('stat_streak')}</span>
        <span class="chip"><b>${s.accuracy}%</b> ${t('stat_acc')}</span>
      </div>` : `<p class="note">${t('daily_guest_note')} <a href="#/signup">${t('signup')}</a></p>`}
      <div class="shelf"><div class="shelf-scroll">${cards.join('')}</div></div>
      <p class="note center">${t('how_points')}</p>`;

    $$('[data-mode="daily"]', el).forEach((b) => b.onclick = () => startQuiz({ mode: 'daily' }));
    $$('[data-mode="survival"]', el).forEach((b) => b.onclick = () => startQuiz({ mode: 'survival' }));
    $$('[data-level]', el).forEach((b) => b.onclick = () => startQuiz({ mode: 'level', difficulty: +b.dataset.level }));
    $$('[data-cat]', el).forEach((b) => b.onclick = () => chooseDifficulty(b.dataset.cat));
    startTicker(() => { const c = $('.qcard[data-mode="daily"] .thumb-chip'); if (!c) return clearInterval(tickTimer); c.textContent = '⏱ ' + countdownText(); if (state.config && Date.now() > state.config.nextDailyAt) boot(); });
  }

  function chooseDifficulty(cat) {
    openSheet(`
      <div class="sheet-art">${thumbArt(cat)}</div>
      <h3 class="sheet-title">${t('cat_' + cat)}</h3><p class="muted">${t('catd_' + cat)}</p>
      <p class="label">${t('choose_diff')}</p>
      <div class="diff-pick">
        ${['', 1, 2, 3].map((d) => `<button class="pill-opt ${d === '' ? 'on' : ''}" data-d="${d}">${d ? '⚽'.repeat(d) + ' ' : '★ '}${t(d ? 'diff_' + d : 'diff_all')}</button>`).join('')}
      </div>
      <button class="big-btn block" id="sheet-start">${t('start')} <span class="arr">${UI.arrow}</span></button>`, (root, close) => {
      let diff = '';
      $$('.pill-opt', root).forEach((b) => b.onclick = () => { $$('.pill-opt', root).forEach((x) => x.classList.remove('on')); b.classList.add('on'); diff = b.dataset.d; Sound.click(); });
      $('#sheet-start', root).onclick = () => { close(); startQuiz({ mode: 'category', category: cat, difficulty: diff ? +diff : null }); };
    });
  }

  function openSheet(html, bind) {
    const root = $('#sheet-root');
    root.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet" role="dialog" aria-modal="true"><button class="round-btn sheet-x" aria-label="${t('quit')}">${UI.close}</button>${html}</div>`;
    requestAnimationFrame(() => root.classList.add('open'));
    const close = () => { root.classList.remove('open'); setTimeout(() => { root.innerHTML = ''; }, 300); };
    $('.sheet-backdrop', root).onclick = close; $('.sheet-x', root).onclick = close;
    bind(root, close);
  }

  // ------------------------------------------------------------------ quiz
  async function startQuiz(opts) {
    Sound.unlock();
    let data;
    try {
      data = await api('/api/quiz/start', { method: 'POST', body: Object.assign({ timer: state.prefs.timer }, opts) });
    } catch (e) { toast(errMsg(e), 'bad'); if (e.message === 'daily_done') { await loadMe(); render(); } return; }
    state.quiz = {
      id: data.quizId, mode: data.mode, opts, questions: data.questions, limit: data.timeLimitMs,
      i: 0, points: 0, streak: 0, correct: 0, answered: false, result: null, phase: 'intro', startedAt: 0, marks: [],
    };
    $('#quiz').hidden = false; document.body.classList.add('in-quiz');
    Sound.setIntensity(1);
    renderQuizScreen();
    setTimeout(() => { Sound.kickoff(); vibrate([40, 60, 160]); }, 350);
    setTimeout(() => { if (state.quiz && state.quiz.phase === 'intro') { state.quiz.phase = 'question'; renderQuizScreen(); } }, 1900);
  }

  let rafId = null, lastTickSec = null;
  function stopTimer() { cancelAnimationFrame(rafId); rafId = null; }

  function quizTitle(Q) {
    return Q.mode === 'daily' ? t('daily_title') : Q.mode === 'survival' ? t('survival_title') : Q.mode === 'level' ? `${t('level_title')} · ${t('diff_' + Q.opts.difficulty)}` : t('cat_' + Q.opts.category);
  }

  function renderQuizScreen() {
    const Q = state.quiz, root = $('#quiz');
    if (!Q) return;
    if (Q.phase === 'intro') {
      root.innerHTML = `<div class="kickoff">
        <span class="sp sp1">${A.sparkleSVG(PAL.lime)}</span><span class="sp sp2">${A.sparkleSVG(PAL.cream)}</span><span class="sp sp3">${A.sparkleSVG(PAL.lime)}</span>
        <div class="ko-whistle">${A.ICON.settings()}</div>
        <h2 class="ko-title">${esc(t('kickoff'))}</h2>
        <p class="ko-tag">${esc(quizTitle(Q))}</p>
        <div class="ko-ball">${A.ball()}</div></div>`;
      return;
    }
    if (Q.phase === 'results') return renderResults();
    const q = Q.questions[Q.i], n = Q.questions.length, lang = li(), isSurvival = Q.mode === 'survival';
    root.innerHTML = `
      <div class="quiz-top">
        <button class="round-btn" id="q-quit" title="${t('quit')}" aria-label="${t('quit')}">${UI.close}</button>
        ${isSurvival ? `<div class="q-count">${t('survival_x', { i: Q.i + 1 })}</div>` :
          `<div class="progress">${Q.questions.map((_, k) => `<span class="${k < Q.i ? (Q.marks[k] ? 'ok' : 'ko') : k === Q.i ? 'cur' : ''}"></span>`).join('')}</div>`}
        <div class="q-points"><b id="q-pts">${fmt(Q.points)}</b><small>${t('pts')}</small></div>
      </div>
      <div class="q-stage">
        <div class="q-card">
          <div class="q-head">
            <div class="q-meta">
              <span class="tag">${CAT_ICONS[q.cat]} ${t('cat_' + q.cat)}</span>
              <span class="tag ghost">${t('type_' + q.type)}</span>
              <span class="tag ghost">${'⚽'.repeat(q.difficulty)} ${t('diff_' + q.difficulty)}</span>
              ${Q.streak >= 2 ? `<span class="tag fire">🔥 ×${Q.streak}</span>` : ''}
            </div>
            ${state.prefs.timer ? `<div class="timer" id="timer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="tr-bg"/><circle cx="50" cy="50" r="42" class="tr-fg" id="timer-ring" pathLength="100"/></svg><b id="timer-n">${Math.round(Q.limit / 1000)}</b></div>` : ''}
          </div>
          ${isSurvival ? '' : `<p class="q-num">${t('question_x', { i: Q.i + 1, n })}</p>`}
          <h2 class="q-text">${esc(q.q[lang])}</h2>
          ${q.type === 'career' ? `<div class="career"><p class="label">${t('career_hint')}</p><ol>${q.career.map((c, k) => `<li style="--d:${k * 70}ms"><span>${k + 1}</span>${esc(c[lang])}</li>`).join('')}<li class="who" style="--d:${q.career.length * 70}ms">?</li></ol></div>` : ''}
          ${q.type === 'jersey' ? `<div class="jersey-wrap">${jerseySVG(q.kit)}</div>` : ''}
        </div>
        <div class="answers ${q.type === 'tf' ? 'tf' : ''}">
          ${q.options.map((o, k) => `<button class="answer" data-k="${k}" style="--d:${k * 60}ms"><span class="key">${q.type === 'tf' ? (k === 0 ? '✓' : '✗') : 'ABCD'[k]}</span><span class="txt">${esc(o[lang])}</span></button>`).join('')}
        </div>
        <div id="feedback"></div>
      </div>`;
    $('#q-quit').onclick = quitQuiz;
    $$('.answer', root).forEach((b) => b.onclick = () => answer(+b.dataset.k));
    if (Q.answered && Q.result) { showFeedback(true); return; }
    Q.startedAt = performance.now(); lastTickSec = null;
    if (state.prefs.timer) {
      stopTimer();
      const loop = () => {
        const left = Q.limit - (performance.now() - Q.startedAt);
        const sec = Math.max(0, Math.ceil(left / 1000));
        const tn = $('#timer-n'), tm = $('#timer'), ring = $('#timer-ring');
        if (ring) ring.style.strokeDashoffset = 100 - Math.max(0, left / Q.limit) * 100;
        if (tn && tn.textContent !== String(sec)) { tn.textContent = sec; if (tm) { tm.classList.toggle('hot', left < 5000); tm.classList.remove('tick'); void tm.offsetWidth; tm.classList.add('tick'); } }
        if (left < 5000 && sec !== lastTickSec && sec > 0) { lastTickSec = sec; Sound.tick(); }
        if (left <= 0) { answer(-1); return; }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }
  }

  async function answer(k) {
    const Q = state.quiz;
    if (!Q || Q.answered) return;
    Q.answered = true; stopTimer();
    const ms = Math.round(performance.now() - Q.startedAt);
    $$('.answer').forEach((b) => b.disabled = true);
    const picked = $(`.answer[data-k="${k}"]`); if (picked) picked.classList.add('picked');
    let r;
    try {
      r = await api('/api/quiz/answer', { method: 'POST', body: { quizId: Q.id, index: Q.i, choice: k, ms: state.prefs.timer ? ms : Q.limit } });
    } catch (e) { toast(errMsg(e), 'bad'); Q.answered = false; $$('.answer').forEach((b) => b.disabled = false); return; }
    r.choice = k; Q.result = r;
    Q.points = r.totalPoints; Q.streak = r.streak;
    if (r.correct) Q.correct++;
    Q.marks[Q.i] = r.correct;
    if (r.correct) { Sound.correct(); vibrate(30); } else { Sound.wrong(); vibrate([60, 40, 60]); }
    showFeedback(false);
  }

  function showFeedback(restore) {
    const Q = state.quiz, r = Q.result, lang = li();
    $$('.answer').forEach((b) => {
      const k = +b.dataset.k; b.disabled = true;
      if (k === r.answer) b.classList.add('right');
      else if (k === r.choice) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    const tm = $('#timer'); if (tm) tm.classList.add('stopped');
    const title = r.choice === -1 ? t('timeout') : r.correct ? t('correct') : t('wrong');
    $('#feedback').innerHTML = `
      <div class="feedback ${r.correct ? 'good' : 'bad'}">
        <div class="fb-sticker ${r.correct ? 'good' : 'bad'}">${esc(title)}</div>
        ${r.points ? `<span class="pop">+${fmt(r.points)} ${t('pts')}</span>` : ''}
        ${r.repeat ? `<p class="small muted">${t('repeat')}</p>` : ''}
        <p class="fb-label">${t('did_you_know')}</p>
        <p class="fb-text">${esc(r.explanation[lang])}</p>
        <button class="big-btn block" id="q-next">${r.over ? t('see_results') : t('next')} <span class="arr">${UI.arrow}</span></button>
      </div>`;
    const pts = $('#q-pts'); if (pts) pts.textContent = fmt(Q.points);
    $('#q-next').onclick = nextQuestion;
    if (!restore) $('#q-next').focus({ preventScroll: true });
    $('#feedback').scrollIntoView({ behavior: restore ? 'auto' : 'smooth', block: 'nearest' });
  }

  function nextQuestion() {
    const Q = state.quiz;
    if (!Q || !Q.answered) return;
    if (Q.result.over) return finishQuiz();
    Q.i++; Q.answered = false; Q.result = null;
    Sound.click();
    renderQuizScreen();
    $('#quiz').scrollTop = 0;
  }

  async function finishQuiz() {
    const Q = state.quiz;
    Q.phase = 'results';
    try { Q.summary = await api('/api/quiz/finish', { method: 'POST', body: { quizId: Q.id } }); }
    catch (e) { Q.summary = { points: Q.points, correct: Q.correct, total: Q.i + 1, bestStreak: 0, newAchievements: [], saved: false }; }
    Sound.fullTime(); vibrate([80, 80, 80, 80, 300]);
    renderResults();
    (Q.summary.newAchievements || []).forEach((code, i) => setTimeout(() => {
      const a = t('ach_' + code); Sound.badge();
      toast(`<b>${badgeIcon(code)} ${t('badge_unlocked')}</b><span>${esc(a[0])} · ${esc(a[1])}</span>`, 'good');
    }, 900 + i * 700));
    loadMe();
  }

  function renderResults() {
    const Q = state.quiz, s = Q.summary || {};
    const ratio = s.total ? s.correct / s.total : 0;
    const good = Q.mode === 'survival' ? s.correct >= 10 : ratio >= 0.8, ok = Q.mode === 'survival' ? s.correct >= 4 : ratio >= 0.5;
    const title = good ? t('res_title_great') : ok ? t('res_title_good') : t('res_title_meh');
    $('#quiz').innerHTML = `
      <div class="results">
        <div class="confetti" aria-hidden="true">${ok ? Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 0.15}s;--c:${COLORS[i % 5]}"></i>`).join('') : ''}</div>
        <p class="eyebrow">${esc(quizTitle(Q))}</p>
        <span class="sp sp1">${A.sparkleSVG(PAL.lime)}</span><span class="sp sp2">${A.sparkleSVG(PAL.cream)}</span>
        <h2 class="res-title ${good ? 'good' : ok ? 'ok' : 'meh'}">${esc(title)}</h2>
        <div class="score-board"><span class="sb-lbl">${esc(t('res_points').toUpperCase())}</span><span class="sb-digits"><b>${s.correct}</b><i>-</i><b>${s.total - s.correct}</b></span><span class="sb-lbl">✓ / ✗</span></div>
        <p class="muted">${t('res_score', { c: s.correct, t: s.total })}</p>
        <div class="chips center">
          <span class="chip"><b>${fmt(s.points)}</b> ${t('res_points')}</span>
          <span class="chip"><b>×${s.bestStreak || 0}</b> ${t('res_streak')}</span>
          ${s.saved && s.weekRank ? `<span class="chip"><b>#${s.weekRank}</b> ${t('res_rank')}</span>` : ''}
          ${s.saved && Q.mode === 'daily' && s.dailyStreak ? `<span class="chip"><b>🔥 ${s.dailyStreak}</b> ${t('stat_streak')}</span>` : ''}
        </div>
        ${(s.newAchievements || []).length ? `<div class="new-badges"><p class="label">${t('res_new_badges')}</p>${s.newAchievements.map((c) => `<span class="chip gold">${badgeIcon(c)} ${esc(t('ach_' + c)[0])}</span>`).join('')}</div>` : ''}
        ${!s.saved ? `<div class="cta-box"><p>${t('res_guest')}</p><a class="pill-btn dark" href="#/signup" data-close>${t('signup')}</a></div>` : ''}
        <div class="res-actions">
          ${Q.mode !== 'daily' ? `<button class="big-btn" id="r-replay">${t('res_replay')}</button>` : ''}
          <a class="pill-btn" href="#/leaderboard" data-close>${t('res_board')}</a>
          <a class="pill-btn" href="#/play" data-close>${t('res_home')}</a>
        </div>
      </div>`;
    const rp = $('#r-replay'); if (rp) rp.onclick = () => { const o = Q.opts; closeQuiz(); startQuiz(o); };
    $$('[data-close]', $('#quiz')).forEach((a) => a.addEventListener('click', () => closeQuiz()));
  }

  function badgeIcon(code) { const a = (state.badges || []).find((b) => b.code === code); return a ? a.icon : '🏅'; }

  function quitQuiz() {
    const Q = state.quiz;
    if (Q && Q.phase === 'question' && Q.i > 0 && !confirm(t('quit_confirm'))) return;
    closeQuiz();
  }
  function closeQuiz() {
    stopTimer(); state.quiz = null;
    const q = $('#quiz'); q.hidden = true; q.innerHTML = '';
    document.body.classList.remove('in-quiz');
    Sound.setIntensity(0.45);
    render();
  }

  // ------------------------------------------------------------------ vue : classement
  async function viewBoard(el) {
    el.innerHTML = `
      ${pageTitle(t('board_title').toUpperCase(), t('board_sub'))}
      <div class="board-controls">
        <div class="switch-pills" id="periods">${['day', 'week', 'month', 'all'].map((p) => `<button data-p="${p}" class="${state.boardPeriod === p ? 'on' : ''}">${t('p_' + p)}</button>`).join('')}</div>
        <select id="country" class="select"><option value="">🌍 ${t('all_countries')}</option>${sortedCountries().map(([c, n]) => `<option value="${c}" ${state.boardCountry === c ? 'selected' : ''}>${flag(c)} ${esc(n)}</option>`).join('')}</select>
      </div>
      <div id="board"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>`;
    $$('#periods button', el).forEach((b) => b.onclick = () => { state.boardPeriod = b.dataset.p; Sound.click(); viewBoard(el); });
    $('#country', el).onchange = (e) => { state.boardCountry = e.target.value; viewBoard(el); };
    let data;
    try { data = await api(`/api/leaderboard?period=${state.boardPeriod}&country=${state.boardCountry}`); }
    catch (e) { $('#board').innerHTML = `<p class="empty">${errMsg(e)}</p>`; return; }
    const rows = data.rows, meId = state.me && state.me.user.id;
    const top = rows.slice(0, 3), rest = rows.slice(3);
    const row = (r) => `<li class="${r.id === meId ? 'me' : ''}">
        <span class="rk">${r.rank}</span><span class="av" style="--c:${esc(r.color)}">${esc(r.avatar)}</span>
        <span class="who"><b>${esc(r.username)}${r.id === meId ? ` <em>· ${t('you')}</em>` : ''}</b><small>${flag(r.country)} ${t('quizzes_n', { n: r.quizzes })} · ${r.accuracy}%</small></span>
        <span class="pts">${fmt(r.points)}<small>${t('pts')}</small></span></li>`;
    const podColor = { 1: PAL.lime, 2: PAL.cream, 3: PAL.brick };
    $('#board').innerHTML = !rows.length ? `<div class="empty">${A.ball()}<p>${t('board_empty')}</p><a class="big-btn" href="#/play">${t('index_cta')}</a></div>` : `
      <div class="podium">${[top[1], top[0], top[2]].map((r, i) => { const pos = [2, 1, 3][i]; return r ? `<div class="pod p${pos} ${r.id === meId ? 'me' : ''}">
        <span class="av lg" style="--c:${esc(r.color)}">${esc(r.avatar)}</span><b>${esc(r.username)}</b><small>${flag(r.country)} ${fmt(r.points)} ${t('pts')}</small>
        <div class="step" style="--bg:${podColor[pos]}">${pos}</div></div>` : '<div class="pod empty-pod"></div>'; }).join('')}</div>
      ${rest.length ? `<ol class="board-list">${rest.map(row).join('')}</ol>` : ''}
      <p class="note center">${t('players_n', { n: data.players })}</p>`;
    const meBox = document.createElement('div');
    meBox.className = 'me-sticky';
    if (!state.me) meBox.innerHTML = `<span>${t('board_guest')}</span><a class="pill-btn" href="#/signup">${t('signup')}</a>`;
    else if (data.me) meBox.innerHTML = `<span>${t('your_rank')}</span><b>#${data.me.rank}</b><span>${fmt(data.me.points)} ${t('pts')}</span>`;
    else meBox.innerHTML = `<span>${t('not_ranked')}</span>`;
    $('#board').appendChild(meBox);
  }

  // ------------------------------------------------------------------ vue : succès
  async function viewBadges(el) {
    el.innerHTML = `${pageTitle(t('badges_title').toUpperCase(), '<span id="badge-sub"></span>')}<div id="badges"></div>`;
    let data;
    try { data = await api('/api/achievements'); } catch (e) { $('#badges').innerHTML = `<p class="empty">${errMsg(e)}</p>`; return; }
    state.badges = data.achievements;
    const list = data.achievements, unlocked = list.filter((a) => a.unlockedAt).length;
    $('#badge-sub').innerHTML = state.me ? t('badges_sub', { u: unlocked, t: list.length }) : '';
    const colors = [PAL.lime, PAL.blue, PAL.red, PAL.gold, PAL.sky];
    $('#badges').innerHTML = `
      ${state.me ? `<div class="overall"><span class="ratio" style="--ratio:${Math.round(100 * unlocked / list.length)}"></span></div>` : `<div class="cta-box"><p>${t('badges_guest')}</p><a class="pill-btn dark" href="#/signup">${t('signup')}</a></div>`}
      <div class="badge-grid">${list.map((a, i) => {
        const [name, desc] = t('ach_' + a.code);
        const pct = Math.round(100 * a.progress / a.target);
        return `<div class="badge ${a.unlockedAt ? 'on' : ''}" style="--d:${i * 30}ms">
          <div class="medal">${A.badgeCrest(a.icon, colors[i % colors.length], !a.unlockedAt)}</div>
          <b>${esc(name)}</b><small>${esc(desc)}</small>
          ${a.unlockedAt ? `<em>${t('unlocked_on', { d: fmtDate(a.unlockedAt) })}</em>` : `<span class="ratio gray-red" style="--ratio:${pct}"></span><em>${fmt(a.progress)} / ${fmt(a.target)}</em>`}
        </div>`;
      }).join('')}</div>`;
  }

  // ------------------------------------------------------------------ vue : paramètres
  function viewSettings(el) {
    const me = state.me, p = state.prefs;
    const toggle = (id, on, label, sub) => `<label class="row-toggle"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i class="switch"></i></label>`;
    el.innerHTML = `
      ${pageTitle(t('settings_title').toUpperCase())}
      ${me ? `
      <section class="card">
        <h3 class="card-title">${t('profile')}</h3>
        <div class="profile-head">
          <span class="av xl" id="pv-av" style="--c:${esc(me.user.color)}">${esc(me.user.avatar)}</span>
          <div><b class="pname">${esc(me.user.username)}</b><small class="muted">${flag(me.user.country)} ${t('member_since', { d: fmtDate(me.user.createdAt) })}</small></div>
        </div>
        <form id="profile-form" class="form">
          <label>${t('username')}<input name="username" value="${esc(me.user.username)}" maxlength="20" autocomplete="nickname"><small>${t('username_hint')}</small></label>
          <label>${t('country')}<select name="country" class="select"><option value="">🌍 —</option>${sortedCountries().map(([c, n]) => `<option value="${c}" ${me.user.country === c ? 'selected' : ''}>${flag(c)} ${esc(n)}</option>`).join('')}</select></label>
          <div class="field"><span>${t('avatar')}</span><div class="picker" id="avatars">${AVATARS.map((a) => `<button type="button" data-a="${a}" class="${me.user.avatar === a ? 'on' : ''}">${a}</button>`).join('')}</div></div>
          <div class="field"><span>${t('color')}</span><div class="picker colors" id="colors">${COLORS.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" class="${me.user.color === c ? 'on' : ''}" aria-label="${c}"></button>`).join('')}</div></div>
          <button class="pill-btn dark" type="submit">${t('save')}</button>
        </form>
      </section>
      <section class="card">
        <h3 class="card-title">${t('stats')}</h3>
        <div class="chips">
          <span class="chip"><b>${fmt(me.stats.total_points)}</b> ${t('total_points')}</span>
          <span class="chip"><b>${fmt(me.stats.quizzes)}</b> ${t('quizzes_played')}</span>
          <span class="chip"><b>${me.stats.accuracy}%</b> ${t('stat_acc')}</span>
          <span class="chip"><b>×${me.stats.best_streak}</b> ${t('best_streak')}</span>
          <span class="chip"><b>${me.ranks.all.rank ? '#' + me.ranks.all.rank : '–'}</b> ${t('p_all')}</span>
        </div>
      </section>` : `
      <section class="card cta-box"><p>${t('auth_sub')}</p><div class="row"><a class="pill-btn dark" href="#/signup">${t('signup')}</a><a class="pill-btn" href="#/login">${t('login')}</a></div></section>`}

      <section class="card">
        <h3 class="card-title">${t('prefs')}</h3>
        <div class="row-toggle"><span><b>${t('language')}</b></span><div class="switch-pills" id="s-lang"><button data-v="fr" class="${p.lang === 'fr' ? 'on' : ''}">Français</button><button data-v="en" class="${p.lang === 'en' ? 'on' : ''}">English</button></div></div>
        <div class="row-toggle"><span><b>${t('theme')}</b></span><div class="switch-pills" id="s-theme"><button data-v="light" class="${p.theme === 'light' ? 'on' : ''}">${t('theme_light')}</button><button data-v="dark" class="${p.theme === 'dark' ? 'on' : ''}">${t('theme_dark')}</button></div></div>
        ${toggle('s-amb', p.ambiance, '🏟️ ' + t('ambiance'), t('ambiance_sub'))}
        <label class="row-toggle"><span><b>🔊 ${t('volume')}</b></span><input type="range" id="s-vol" min="0" max="1" step="0.05" value="${p.volume}"></label>
        ${toggle('s-sfx', p.sfx, '📣 ' + t('sfx'))}
        ${toggle('s-timer', p.timer, '⏱️ ' + t('timer'), t('timer_sub'))}
      </section>

      ${me ? `
      <section class="card">
        <h3 class="card-title">${t('account')}</h3>
        <form id="pwd-form" class="form">
          <p class="label">${t('change_pwd')}</p>
          <label>${t('current_pwd')}<input type="password" name="current" autocomplete="current-password" required></label>
          <label>${t('new_pwd')}<input type="password" name="new" minlength="6" autocomplete="new-password" required><small>${t('pwd_hint')}</small></label>
          <button class="pill-btn" type="submit">${t('save')}</button>
        </form>
        <div class="row split"><button class="pill-btn" id="logout">${t('logout')}</button><button class="pill-btn danger" id="delete">${t('delete_account')}</button></div>
      </section>` : ''}`;

    $$('#s-lang button', el).forEach((b) => b.onclick = () => setLang(b.dataset.v));
    $$('#s-theme button', el).forEach((b) => b.onclick = () => { p.theme = b.dataset.v; savePrefs(); render(); });
    $('#s-amb', el).onchange = (e) => { p.ambiance = e.target.checked; savePrefs(); if (p.ambiance) Sound.startAmbiance(); renderTopbar(); };
    $('#s-vol', el).oninput = (e) => { p.volume = +e.target.value; savePrefs(); if (p.ambiance) Sound.startAmbiance(); };
    $('#s-sfx', el).onchange = (e) => { p.sfx = e.target.checked; savePrefs(); Sound.click(); };
    $('#s-timer', el).onchange = (e) => { p.timer = e.target.checked; savePrefs(); };
    if (!me) return;

    let avatar = me.user.avatar, color = me.user.color;
    $$('#avatars button', el).forEach((b) => b.onclick = () => { avatar = b.dataset.a; $$('#avatars button', el).forEach((x) => x.classList.toggle('on', x === b)); $('#pv-av').textContent = avatar; });
    $$('#colors button', el).forEach((b) => b.onclick = () => { color = b.dataset.c; $$('#colors button', el).forEach((x) => x.classList.toggle('on', x === b)); $('#pv-av').style.setProperty('--c', color); });
    $('#profile-form', el).onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        const r = await api('/api/me', { method: 'PUT', body: { username: f.get('username'), country: f.get('country'), avatar, color } });
        state.me.user = r.user; toast(t('saved'), 'good'); render();
      } catch (err) { toast(errMsg(err), 'bad'); }
    };
    $('#pwd-form', el).onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try { await api('/api/me/password', { method: 'POST', body: { current: f.get('current'), new: f.get('new') } }); e.target.reset(); toast(t('saved'), 'good'); }
      catch (err) { toast(errMsg(err), 'bad'); }
    };
    $('#logout', el).onclick = async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); setToken(null); state.me = null; location.hash = '#/'; render(); };
    $('#delete', el).onclick = () => openSheet(`
      <h3 class="sheet-title">${t('delete_account')}</h3><p class="muted">${t('delete_confirm')}</p>
      <form class="form" id="del-form"><label>${t('password')}<input type="password" name="password" required autocomplete="current-password"></label>
      <button class="pill-btn danger block" type="submit">${t('delete_account')}</button></form>`, (root, close) => {
      $('#del-form', root).onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api('/api/me', { method: 'DELETE', body: { password: new FormData(e.target).get('password') } });
          close(); setToken(null); state.me = null; toast(t('deleted')); location.hash = '#/'; render();
        } catch (err) { toast(errMsg(err), 'bad'); }
      };
    });
  }

  // ------------------------------------------------------------------ vue : connexion / inscription
  function viewAuth(mode) {
    const el = $('#view'), signup = mode === 'signup';
    el.innerHTML = `
      <div class="auth">
        <div class="auth-crest">${A.crest()}</div>
        <div class="card auth-box">
          <h1 class="auth-title">${signup ? t('auth_title_signup') : t('auth_title_login')}</h1>
          <p class="muted">${t('auth_sub')}</p>
          <form class="form" id="auth-form">
            <label>${t('username')}<input name="username" required maxlength="20" autocomplete="username">${signup ? `<small>${t('username_hint')}</small>` : ''}</label>
            <label>${t('password')}<input type="password" name="password" required minlength="${signup ? 6 : 1}" autocomplete="${signup ? 'new-password' : 'current-password'}">${signup ? `<small>${t('pwd_hint')}</small>` : ''}</label>
            ${signup ? `<label>${t('country')}<select name="country" class="select"><option value="">🌍 —</option>${sortedCountries().map(([c, n]) => `<option value="${c}">${flag(c)} ${esc(n)}</option>`).join('')}</select></label>` : ''}
            <p class="form-error" id="auth-err" role="alert"></p>
            <button class="big-btn block" type="submit">${signup ? t('signup') : t('login')} <span class="arr">${UI.arrow}</span></button>
          </form>
          <p class="note center">${signup ? t('have_account') : t('no_account')} <a href="#/${signup ? 'login' : 'signup'}">${signup ? t('login') : t('signup')}</a></p>
        </div>
      </div>`;
    $('#auth-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const body = { username: f.get('username'), password: f.get('password'), lang: L() };
      if (signup) { body.country = f.get('country'); body.avatar = AVATARS[Math.floor(Math.random() * 6)]; }
      try {
        const r = await api(signup ? '/api/register' : '/api/login', { method: 'POST', body });
        setToken(r.token);
        if (!signup && r.user.lang && r.user.lang !== L()) { state.prefs.lang = r.user.lang; savePrefs(); }
        await loadMe();
        Sound.unlock(); Sound.kickoff();
        location.hash = '#/play';
      } catch (err) { $('#auth-err').textContent = errMsg(err); }
    };
  }

  // ------------------------------------------------------------------ clavier
  document.addEventListener('keydown', (e) => {
    const Q = state.quiz;
    if (!Q || Q.phase !== 'question' || e.target.tagName === 'INPUT') return;
    if (!Q.answered) {
      const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
      const k = map[e.key.toLowerCase()];
      if (k != null && k < Q.questions[Q.i].options.length) answer(k);
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nextQuestion(); }
    if (e.key === 'Escape') quitQuiz();
  });

  // l'audio ne peut démarrer qu'après une interaction : ambiance lancée au premier geste
  const firstGesture = () => { Sound.unlock(); Sound.setIntensity(state.quiz ? 1 : 0.45); window.removeEventListener('pointerdown', firstGesture); window.removeEventListener('keydown', firstGesture); };
  window.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', firstGesture);

  // ------------------------------------------------------------------ démarrage
  async function boot() {
    applyPrefs();
    try { state.config = await api('/api/config'); } catch (e) { toast(t('err_network'), 'bad'); }
    await loadMe();
    if (state.me && state.me.user.lang && !localStorage.getItem(PREF_KEY)) { state.prefs.lang = state.me.user.lang; savePrefs(); }
    api('/api/achievements').then((d) => { state.badges = d.achievements; }).catch(() => {});
    render();
  }
  window.addEventListener('resize', () => { const h = $('#scene'); if (window.Scene && h) Scene.fit(h); });
  let navDepth = 0;
  window.addEventListener('hashchange', () => { navDepth++; if (state.quiz) closeQuiz(); else render(); window.scrollTo(0, 0); });
  boot();
})();
