/* Ultra Foot Quiz : mode démo sans serveur (GitHub Pages).
   Reprend la logique de server.py dans le navigateur ; les données restent
   dans le localStorage de l'appareil. Chargé uniquement par la version démo,
   après data.js (window.DEMO_DATA = { questions, optEn }). */
(function () {
  'use strict';
  const D = window.DEMO_DATA;
  if (!D) return;
  const QUESTIONS = D.questions, OPT_EN = D.optEn;
  const QBYID = {}; QUESTIONS.forEach((q) => { QBYID[q.id] = q; });
  const QUIZ_LEN = 10, TIME_LIMIT_MS = 20000, BASE_POINTS = { 1: 100, 2: 150, 3: 200 };
  const CATEGORIES = ['history', 'players', 'clubs', 'competitions', 'kits', 'transfers', 'anecdotes'];
  const SESSION_DAYS = 60, KEY = 'ufq_demo_db';
  const USERNAME_RE = /^[\p{L}\p{N}_.\-]{3,20}$/u, COLOR_RE = /^#[0-9a-fA-F]{6}$/;
  const ACHIEVEMENTS = [
    ['first_kick', '⚽', 'quizzes', 1], ['hat_trick', '🎩', 'best_streak', 3], ['combo5', '🔥', 'best_streak', 5],
    ['perfect', '💯', 'perfects', 1], ['daily1', '📅', 'daily_count', 1], ['daily3', '🗓️', 'best_daily_streak', 3],
    ['daily7', '🏟️', 'best_daily_streak', 7], ['explorer', '🧭', 'categories', CATEGORIES.length],
    ['pts5k', '🥉', 'total_points', 5000], ['pts25k', '🥈', 'total_points', 25000], ['pts100k', '🥇', 'total_points', 100000],
    ['speedster', '⚡', 'fast_answers', 10], ['expert', '🧠', 'hard_correct', 25], ['scout', '🔎', 'career_correct', 15],
    ['kitman', '👕', 'kit_correct', 10], ['specialist', '🎯', 'best_cat_correct', 30], ['survivor', '🛡️', 'best_survival', 15],
    ['marathon', '🏃', 'quizzes', 50],
  ];

  class ApiError extends Error { constructor(status, code) { super(code); this.status = status; } }
  const now = () => Math.floor(Date.now() / 1000);
  const DAY = 86400000;

  // ---- hasard déterministe
  function hashStr(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
  function rngFrom(seed) { let a = hashStr(String(seed)); return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { rnd = rnd || Math.random; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  // ---- jours UTC
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const dayNumber = () => Math.floor((Date.now() - Date.UTC(2024, 0, 1)) / DAY);
  const isoToDay = (iso) => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);

  function bi(t) { return Array.isArray(t) ? t : [t, OPT_EN[t] || t]; }
  function optionsOf(q) { return q.t === 'tf' ? [['Vrai', 'True'], ['Faux', 'False']] : q.o.map(bi); }
  const sortedIds = () => QUESTIONS.map((q) => q.id).sort();

  function dailyIds() {
    const n = dayNumber(), perCycle = Math.max(1, Math.floor(QUESTIONS.length / QUIZ_LEN));
    const cycle = Math.floor(n / perCycle), slot = n % perCycle;
    return shuffle(sortedIds(), rngFrom('daily-' + cycle)).slice(slot * QUIZ_LEN, (slot + 1) * QUIZ_LEN);
  }
  function seededPick(pool, seed, k, difficulty) {
    pool = shuffle(pool.slice().sort((a, b) => (a.id < b.id ? -1 : 1)), rngFrom(seed));
    if (difficulty) pool = pool.filter((q) => q.d === difficulty).concat(pool.filter((q) => q.d !== difficulty));
    return pool.slice(0, k).map((q) => q.id);
  }
  function buildIds(mode, category, difficulty) {
    const n = dayNumber();
    if (mode === 'daily') return dailyIds();
    if (mode === 'category') return seededPick(QUESTIONS.filter((q) => q.cat === category), `cat-${category}-${n}-${difficulty}`, QUIZ_LEN, difficulty);
    if (mode === 'level') return seededPick(QUESTIONS.filter((q) => q.d === difficulty), `lvl-${difficulty}-${n}`, QUIZ_LEN);
    return shuffle(Object.keys(QBYID));
  }

  // ---- « base de données » locale
  function load() {
    try { const db = JSON.parse(localStorage.getItem(KEY)); if (db && db.users) return db; } catch (e) {}
    return { nextId: 1, users: [], sessions: {}, results: [], answers: [], achievements: {} };
  }
  function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }

  async function hashPassword(pw, salt) {
    salt = salt || Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    let h;
    if (crypto.subtle) {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
      h = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
    } else h = 'plain:' + pw;
    return [h, salt];
  }
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
  const publicUser = (u) => ({ id: u.id, username: u.username, avatar: u.avatar, color: u.color, country: u.country, lang: u.lang, createdAt: u.created_at });
  const findByName = (db, name) => db.users.find((u) => u.username.toLowerCase() === String(name).toLowerCase());

  function currentUser(db, tok, required) {
    const s = tok && db.sessions[tok];
    const u = s && s.created_at > now() - SESSION_DAYS * 86400 ? db.users.find((x) => x.id === s.user_id) : null;
    if (required && !u) throw new ApiError(401, 'auth_required');
    return u || null;
  }

  function consecutiveRuns(days) {
    const ds = Array.from(new Set(days.map(isoToDay))).sort((a, b) => a - b);
    let best = 0, cur = 0, prev = null;
    ds.forEach((d) => { cur = prev !== null && d - prev === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d; });
    const today = isoToDay(todayISO());
    return [ds.length && today - ds[ds.length - 1] <= 1 ? cur : 0, best];
  }

  function userStats(db, uid) {
    const R = db.results.filter((r) => r.user_id === uid), A = db.answers.filter((a) => a.user_id === uid);
    const sum = (arr, f) => arr.reduce((t, x) => t + f(x), 0);
    const s = {
      quizzes: R.length, total_points: sum(R, (r) => r.points), best_streak: Math.max(0, ...R.map((r) => r.best_streak)),
      correct: sum(R, (r) => r.correct), answered: sum(R, (r) => r.total),
      perfects: R.filter((r) => r.correct === r.total && r.total >= QUIZ_LEN).length,
      best_survival: Math.max(0, ...R.filter((r) => r.mode === 'survival').map((r) => r.correct)),
    };
    const dailyDays = Array.from(new Set(R.filter((r) => r.mode === 'daily').map((r) => r.day)));
    s.daily_count = dailyDays.length;
    [s.daily_streak, s.best_daily_streak] = consecutiveRuns(dailyDays);
    s.daily_done_today = dailyDays.includes(todayISO());
    s.categories = new Set(R.filter((r) => r.mode === 'category').map((r) => r.category)).size;
    s.fast_answers = A.filter((a) => a.correct && a.ms < 3000).length;
    s.hard_correct = A.filter((a) => a.correct && a.diff === 3).length;
    s.career_correct = A.filter((a) => a.correct && a.qtype === 'career').length;
    s.kit_correct = A.filter((a) => a.correct && a.qtype === 'jersey').length;
    const per = {};
    A.forEach((a) => { const p = per[a.cat] || (per[a.cat] = { correct: 0, answered: 0 }); p.answered++; if (a.correct) p.correct++; });
    s.per_category = per;
    s.best_cat_correct = Math.max(0, ...Object.values(per).map((p) => p.correct));
    s.accuracy = s.answered ? Math.round(100 * s.correct / s.answered) : 0;
    return s;
  }

  function checkAchievements(db, uid, stats) {
    const have = db.achievements[uid] || (db.achievements[uid] = {});
    const fresh = [];
    ACHIEVEMENTS.forEach(([code, , metric, target]) => { if (!have[code] && (stats[metric] || 0) >= target) { have[code] = now(); fresh.push(code); } });
    return fresh;
  }

  function periodStart(period) {
    const d = new Date();
    if (period === 'day') return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000;
    if (period === 'week') return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)) / 1000;
    if (period === 'month') return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000;
    return 0;
  }
  function leaderboard(db, period, country) {
    const since = periodStart(period), agg = {};
    db.results.forEach((r) => {
      if (r.created_at < since) return;
      const u = db.users.find((x) => x.id === r.user_id);
      if (!u || (country && u.country !== country)) return;
      const a = agg[u.id] || (agg[u.id] = { u, points: 0, quizzes: 0, correct: 0, total: 0 });
      a.points += r.points; a.quizzes++; a.correct += r.correct; a.total += r.total;
    });
    return Object.values(agg)
      .sort((a, b) => b.points - a.points || b.correct - a.correct || a.u.id - b.u.id)
      .map((a, i) => ({ rank: i + 1, id: a.u.id, username: a.u.username, avatar: a.u.avatar, color: a.u.color, country: a.u.country,
        points: a.points, quizzes: a.quizzes, accuracy: a.total ? Math.round(100 * a.correct / a.total) : 0 }));
  }

  function clientQuestion(q, order) {
    const opts = optionsOf(q);
    const out = { id: q.id, type: q.t, cat: q.cat, difficulty: q.d, q: q.q, options: order.map((i) => opts[i]) };
    if (q.career) out.career = q.career.map(bi);
    if (q.kit) out.kit = q.kit;
    return out;
  }

  const QUIZZES = {};
  function getQuiz(db, tok, b) {
    const quiz = QUIZZES[String(b.quizId || '')];
    if (!quiz) throw new ApiError(404, 'quiz_not_found');
    const u = currentUser(db, tok);
    if (quiz.user_id && (!u || u.id !== quiz.user_id)) throw new ApiError(403, 'forbidden');
    return quiz;
  }

  // ---- routes
  const routes = {
    'GET /api/config': (db) => {
      const counts = {}; CATEGORIES.forEach((c) => { counts[c] = QUESTIONS.filter((q) => q.cat === c).length; });
      const d = new Date();
      return { categories: CATEGORIES, counts, totalQuestions: QUESTIONS.length, quizLength: QUIZ_LEN, timeLimitMs: TIME_LIMIT_MS,
        basePoints: BASE_POINTS, today: todayISO(), nextDailyAt: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1),
        players: db.users.length, demo: true };
    },
    'POST /api/register': async (db, b) => {
      const username = String(b.username || '').trim(), password = String(b.password || '');
      if (!USERNAME_RE.test(username)) throw new ApiError(400, 'bad_username');
      if (password.length < 6) throw new ApiError(400, 'weak_password');
      if (findByName(db, username)) throw new ApiError(409, 'username_taken');
      const [h, salt] = await hashPassword(password);
      const u = { id: db.nextId++, username, pass_hash: h, salt, avatar: String(b.avatar || '⚽').slice(0, 4), color: '#c6ff3d',
        country: String(b.country || '').slice(0, 2).toUpperCase(), lang: b.lang === 'en' ? 'en' : 'fr', created_at: now() };
      db.users.push(u);
      const t = token(); db.sessions[t] = { user_id: u.id, created_at: now() };
      return { token: t, user: publicUser(u) };
    },
    'POST /api/login': async (db, b) => {
      const u = findByName(db, String(b.username || '').trim());
      if (!u) throw new ApiError(401, 'bad_credentials');
      const [h] = await hashPassword(String(b.password || ''), u.salt);
      if (h !== u.pass_hash) throw new ApiError(401, 'bad_credentials');
      const t = token(); db.sessions[t] = { user_id: u.id, created_at: now() };
      return { token: t, user: publicUser(u) };
    },
    'POST /api/logout': (db, b, tok) => { if (tok) delete db.sessions[tok]; return { ok: true }; },
    'GET /api/me': (db, b, tok) => {
      const u = currentUser(db, tok, true), ranks = {};
      ['week', 'month', 'all'].forEach((p) => {
        const board = leaderboard(db, p), mine = board.find((r) => r.id === u.id);
        ranks[p] = { rank: mine ? mine.rank : null, points: mine ? mine.points : 0, of: board.length };
      });
      return { user: publicUser(u), stats: userStats(db, u.id), ranks };
    },
    'PUT /api/me': (db, b, tok) => {
      const u = currentUser(db, tok, true);
      if ('username' in b) {
        const name = String(b.username).trim();
        if (!USERNAME_RE.test(name)) throw new ApiError(400, 'bad_username');
        const other = findByName(db, name);
        if (other && other.id !== u.id) throw new ApiError(409, 'username_taken');
        u.username = name;
      }
      if ('avatar' in b) u.avatar = String(b.avatar).slice(0, 4) || '⚽';
      if ('color' in b) { if (!COLOR_RE.test(String(b.color))) throw new ApiError(400, 'bad_color'); u.color = b.color; }
      if ('country' in b) u.country = String(b.country).slice(0, 2).toUpperCase();
      if (b.lang === 'fr' || b.lang === 'en') u.lang = b.lang;
      return { user: publicUser(u) };
    },
    'POST /api/me/password': async (db, b, tok) => {
      const u = currentUser(db, tok, true);
      const [h] = await hashPassword(String(b.current || ''), u.salt);
      if (h !== u.pass_hash) throw new ApiError(401, 'bad_credentials');
      if (String(b.new || '').length < 6) throw new ApiError(400, 'weak_password');
      [u.pass_hash, u.salt] = await hashPassword(String(b.new));
      return { ok: true };
    },
    'DELETE /api/me': async (db, b, tok) => {
      const u = currentUser(db, tok, true);
      const [h] = await hashPassword(String(b.password || ''), u.salt);
      if (h !== u.pass_hash) throw new ApiError(401, 'bad_credentials');
      db.users = db.users.filter((x) => x.id !== u.id);
      db.results = db.results.filter((x) => x.user_id !== u.id);
      db.answers = db.answers.filter((x) => x.user_id !== u.id);
      delete db.achievements[u.id];
      Object.keys(db.sessions).forEach((k) => { if (db.sessions[k].user_id === u.id) delete db.sessions[k]; });
      return { ok: true };
    },
    'POST /api/quiz/start': (db, b, tok) => {
      const u = currentUser(db, tok), mode = b.mode;
      const category = mode === 'category' ? b.category : null;
      let difficulty = parseInt(b.difficulty, 10) || null;
      if (!['daily', 'category', 'level', 'survival'].includes(mode)) throw new ApiError(400, 'bad_mode');
      if (mode === 'category' && !CATEGORIES.includes(category)) throw new ApiError(400, 'bad_category');
      if (mode === 'level' && ![1, 2, 3].includes(difficulty)) throw new ApiError(400, 'bad_difficulty');
      if (![1, 2, 3].includes(difficulty)) difficulty = null;
      if (mode === 'daily' && u && db.results.some((r) => r.user_id === u.id && r.mode === 'daily' && r.day === todayISO())) throw new ApiError(409, 'daily_done');
      const ids = buildIds(mode, category, difficulty), questions = [], orders = [];
      ids.forEach((id) => {
        const q = QBYID[id], order = optionsOf(q).map((_, i) => i);
        if (q.t !== 'tf') shuffle(order);
        orders.push(order); questions.push(clientQuestion(q, order));
      });
      const quizId = token();
      QUIZZES[quizId] = { user_id: u ? u.id : null, mode, category, difficulty, ids, orders, next: 0, points: 0, correct: 0,
        streak: 0, best_streak: 0, answers: [], finished: false, timer: b.timer !== false, day: todayISO() };
      return { quizId, mode, category, difficulty, questions, timeLimitMs: TIME_LIMIT_MS };
    },
    'POST /api/quiz/answer': (db, b, tok) => {
      const quiz = getQuiz(db, tok, b), idx = b.index;
      if (quiz.finished || idx !== quiz.next || idx >= quiz.ids.length) throw new ApiError(409, 'out_of_order');
      const q = QBYID[quiz.ids[idx]], order = quiz.orders[idx];
      const ms = Math.max(0, Math.min(parseInt(b.ms, 10) || TIME_LIMIT_MS, TIME_LIMIT_MS));
      const answer = order.indexOf(q.c), correct = Number.isInteger(b.choice) && b.choice === answer;
      let points = 0;
      if (correct) {
        quiz.streak++; quiz.correct++;
        const base = BASE_POINTS[q.d], speed = quiz.timer ? Math.round(base * 0.5 * (1 - ms / TIME_LIMIT_MS)) : 0;
        points = Math.round((base + speed) * (1 + Math.min(Math.max(quiz.streak - 2, 0) * 0.1, 0.5)));
        if (quiz.user_id && (db.answers.some((a) => a.user_id === quiz.user_id && a.qid === q.id && a.day === quiz.day && a.correct)
          || quiz.answers.some((a) => a.qid === q.id && a.correct))) points = 0;
      } else quiz.streak = 0;
      quiz.best_streak = Math.max(quiz.best_streak, quiz.streak);
      quiz.points += points;
      quiz.answers.push({ qid: q.id, correct, ms, points });
      quiz.next++;
      const over = quiz.next >= quiz.ids.length || (quiz.mode === 'survival' && !correct);
      return { correct, answer, points, totalPoints: quiz.points, streak: quiz.streak, explanation: q.x, over,
        repeat: correct && points === 0 && !!quiz.user_id };
    },
    'POST /api/quiz/finish': (db, b, tok) => {
      const quiz = getQuiz(db, tok, b);
      if (quiz.finished) throw new ApiError(409, 'already_finished');
      quiz.finished = true;
      const total = quiz.answers.length, uid = quiz.user_id;
      const summary = { points: quiz.points, correct: quiz.correct, total, bestStreak: quiz.best_streak, mode: quiz.mode, saved: false, newAchievements: [] };
      if (uid && total) {
        const t = now();
        quiz.answers.forEach((a) => { const q = QBYID[a.qid]; db.answers.push({ user_id: uid, qid: q.id, cat: q.cat, diff: q.d, qtype: q.t, correct: a.correct ? 1 : 0, ms: a.ms, points: a.points, day: quiz.day, created_at: t }); });
        db.results.push({ user_id: uid, mode: quiz.mode, category: quiz.category, difficulty: quiz.difficulty, correct: quiz.correct, total, points: quiz.points, best_streak: quiz.best_streak, day: quiz.day, created_at: t });
        const stats = userStats(db, uid);
        summary.newAchievements = checkAchievements(db, uid, stats);
        summary.saved = true;
        const mine = leaderboard(db, 'week').find((r) => r.id === uid);
        summary.weekRank = mine ? mine.rank : null;
        summary.dailyStreak = stats.daily_streak;
      }
      delete QUIZZES[b.quizId];
      return summary;
    },
    'GET /api/leaderboard': (db, b, tok, qs) => {
      const u = currentUser(db, tok);
      const period = ['day', 'week', 'month', 'all'].includes(qs.get('period')) ? qs.get('period') : 'week';
      const country = (qs.get('country') || '').toUpperCase().slice(0, 2) || null;
      const board = leaderboard(db, period, country);
      return { period, rows: board.slice(0, 100), me: (u && board.find((r) => r.id === u.id)) || null, players: board.length };
    },
    'GET /api/achievements': (db, b, tok) => {
      const u = currentUser(db, tok), stats = u ? userStats(db, u.id) : {}, unlocked = (u && db.achievements[u.id]) || {};
      return { achievements: ACHIEVEMENTS.map(([code, icon, metric, target]) => ({ code, icon, target, progress: Math.min(stats[metric] || 0, target), unlockedAt: unlocked[code] || null })) };
    },
  };

  window.DemoAPI = {
    async call(path, opts, tok) {
      opts = opts || {};
      const [p, query] = path.split('?');
      const fn = routes[(opts.method || 'GET') + ' ' + p];
      if (!fn) throw new Error('not_found');
      const db = load();
      // copie profonde du corps, comme un vrai aller-retour réseau
      const body = opts.body ? JSON.parse(JSON.stringify(opts.body)) : {};
      try {
        const out = await fn(db, body, tok, new URLSearchParams(query || ''));
        save(db);
        return JSON.parse(JSON.stringify(out));
      } catch (e) {
        if (e instanceof ApiError) throw new Error(e.message);
        console.error(e);
        throw new Error('server');
      }
    },
  };

  // petit bandeau « version démo », qui suit la langue choisie
  document.addEventListener('DOMContentLoaded', () => {
    const el = document.createElement('div');
    el.className = 'demo-pill';
    const txt = () => { el.textContent = document.documentElement.lang === 'en' ? 'Demo · scores saved on this device' : 'Démo · scores enregistrés sur cet appareil'; };
    txt();
    new MutationObserver(txt).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    document.body.appendChild(el);
  });
})();
