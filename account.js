// Акаунт і зв’язок із сервером. Гра працює й без нього, і без інтернету: дії чекають у черзі, а сервер перераховує їх пізніше.
// Файли входу Firebase вантажаться лише тоді, коли вони потрібні. Пароль іде прямо у Firebase, гра його не зберігає.
const ACC = (() => {
  const KEY = 'life-rpg-acc', FB = window.FB_CONFIG || null, SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-', MIN_AGE = 12, FREE_AGE = 13, PACK = 200, WAIT = 15000;
  const WEB = location.protocol.startsWith('http'), hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
  const blank = () => ({ uid: '', dev: hex(8), n: 0, q: [], pf: '', open: true, code: false, push: false });
  let A = blank(), M, auth, user = null, booting, busy = null, again = false, timer, first = 0, game = {}, note = ''; // note: що показати в налаштуваннях: '', 'net', 'login', 'quota', 'late'
  try { A = { ...A, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch {} };
  const linked = () => !!A.uid, fail = code => Object.assign(new Error(code), { code });

  // Вхід Firebase. Повертає, коли вже відомо, чи людина увійшла раніше.
  const boot = () => booting ??= (async () => {
    const [app, a] = await Promise.all([import(SDK + 'app.js'), import(SDK + 'auth.js')]); M = { ...app, ...a }; const { emulator, vapid, ...cfg } = FB;
    auth = M.getAuth(M.initializeApp(cfg)); if (emulator) M.connectAuthEmulator(auth, emulator, { disableWarnings: true });
    auth.languageCode = game.lang?.() || 'uk'; await auth.authStateReady(); user = auth.currentUser; M.onAuthStateChanged(auth, u => { user = u; }); return M;
  })().catch(e => { booting = null; throw fail('net'); });

  async function api(path, body, { method = 'POST', open = false, last = false } = {}) {
    const headers = body ? { 'content-type': 'application/json' } : {};
    if (!open || user) { await boot(); if (user) headers.authorization = 'Bearer ' + await user.getIdToken().catch(e => { throw fail(e.code === 'auth/network-request-failed' ? 'net' : 'login'); }); else if (!open) throw fail('login'); }
    let r; try { r = await fetch('/api/' + path, { method, headers, body: body && JSON.stringify(body), cache: 'no-store', keepalive: last }); } catch { throw fail('net'); }
    const j = await r.json().catch(() => null); if (r.ok && j) return j; throw fail(j?.error === 'auth' ? 'login' : j?.error || (r.status === 429 ? 'slow' : 'net'));
  }

  /* Синхронізація */
  const stable = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
  function push(a) { if (!linked()) return; A.q.push({ ...a, i: ++A.n }); keep(); later(); }
  const later = () => { clearTimeout(timer); first ||= Date.now(); timer = setTimeout(sync, Math.max(0, Math.min(WAIT, first + 60000 - Date.now()))); }; // пачками: через 15 секунд тиші, але не пізніше хвилини
  // Стан із сервера + дії, яких він ще не бачив
  function adopt(state, sent) {
    const S = game.state(), next = state; for (const a of A.q) RULES.run(next, a); RULES.use(S);
    if (JSON.stringify(RULES.prefsOf(S)) !== sent) Object.assign(next, { ...RULES.prefsOf(S), set: { ...S.set, rest: next.set.rest } }); // вигляд змінили, поки чекали відповідь
    if (stable(Object.fromEntries(Object.keys(next).map(k => [k, S[k]]))) !== stable(next)) game.adopt(next);
  }
  function sync(last) { clearTimeout(timer); if (!linked() || !WEB) return Promise.resolve(false); if (busy) { again = true; return busy; } return busy = send(last === true).finally(() => { busy = null; if (again) { again = false; later(); } }); }
  async function send(last) {
    const S = game.state(), acts = A.q.slice(0, PACK), pf = JSON.stringify(RULES.prefsOf(S)), had = note, uid = A.uid; if (S.demo || S.intro) return false; first = 0;
    try {
      const r = await api('sync', { dev: A.dev, acts, ...(pf !== A.pf ? { prefs: JSON.parse(pf) } : {}), ...(game.extra?.() || {}) }, { last }); if (A.uid !== uid) return false; // тим часом вийшли з акаунта
      game.sent?.(); A.q = A.q.filter(a => a.i > r.last); A.pf = pf; A.open = r.open; note = ''; RULES.setSkew(Math.abs(r.now - Date.now()) > 90000 ? r.now - Date.now() : 0);
      if (r.no.length) note = 'late'; adopt(r.state, pf); keep(); if (A.q.length) again = true; if (had !== note) game.changed?.(); return true;
    } catch (e) { note = ['login', 'quota', 'deleted'].includes(e.code) ? e.code : e.code === 'none' ? 'login' : 'net'; if (had !== note) game.changed?.(); if (note === 'net' || note === 'quota') timer = setTimeout(sync, note === 'net' ? 60000 : 36e5); return false; }
  }

  /* Вхід і вихід */
  const link = r => { Object.assign(A, { uid: user.uid, n: A.n, q: [], pf: '', open: r.open ?? A.open, code: !!r.code, push: !!r.push }); note = ''; RULES.setSkew(Math.abs(r.now - Date.now()) > 90000 ? r.now - Date.now() : 0); keep(); game.adopt(r.state, true); A.pf = JSON.stringify(RULES.prefsOf(game.state())); keep(); };
  const hello = () => api('account', { op: 'hello' }), tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Kyiv';
  const op = (name, x = {}) => api('account', { op: name, ...x });
  const fbErr = e => fail({ 'auth/email-already-in-use': 'used', 'auth/invalid-credential': 'wrong', 'auth/wrong-password': 'wrong', 'auth/user-not-found': 'wrong', 'auth/invalid-email': 'email', 'auth/missing-email': 'email', 'auth/weak-password': 'weak', 'auth/password-does-not-meet-requirements': 'weak', 'auth/too-many-requests': 'slow', 'auth/quota-exceeded': 'quota', 'auth/network-request-failed': 'net', 'auth/popup-blocked': 'popup', 'auth/popup-closed-by-user': 'closed', 'auth/cancelled-popup-request': 'closed', 'auth/user-disabled': 'disabled', 'auth/requires-recent-login': 'recent', 'auth/credential-already-in-use': 'taken', 'auth/provider-already-linked': 'taken' }[e.code] || (e.code?.startsWith('auth/') ? 'other' : e.code || 'other'));
  const act = f => async (...x) => { try { await boot(); return await f(...x); } catch (e) { throw fbErr(e); } };
  const back = () => ({ url: location.origin + '/' });
  return {
    on: !!FB && WEB, MIN_AGE, FREE_AGE, linked, push, sync, api, op, hello, link, boot: act(async () => user), keep, get a() { return A; }, get note() { return note; }, get user() { return user; }, get vapid() { return FB?.vapid; }, get cfg() { return FB; }, sdk: f => import(SDK + f + '.js'), get app() { return auth?.app; },
    init(g) {
      game = g; if (!this.on) return;
      document.addEventListener('visibilitychange', () => { if (document.hidden) sync(true); else sync(); }); addEventListener('online', () => sync()); sync();
    },
    signUp: act(async (email, pass) => { user = (await M.createUserWithEmailAndPassword(auth, email, pass)).user; M.sendEmailVerification(user, back()).catch(() => {}); return user; }),
    signIn: act(async (email, pass) => user = (await M.signInWithEmailAndPassword(auth, email, pass)).user),
    google: act(async () => user = (await M.signInWithPopup(auth, new M.GoogleAuthProvider())).user),
    code: act(async code => { const { token } = await api('account', { op: 'recover', code }, { open: true }); return user = (await M.signInWithCustomToken(auth, token)).user; }),
    // Відповідь однакова, чи є така пошта, чи ні
    forgot: act(async email => { try { await M.sendPasswordResetEmail(auth, email, back()); } catch (e) { if (e.code !== 'auth/user-not-found') throw e; } }),
    verify: act(() => M.sendEmailVerification(user, back())),
    refresh: act(async () => { await user.reload(); await user.getIdToken(true); user = auth.currentUser; return user.emailVerified; }),
    moveMail: act(email => M.verifyBeforeUpdateEmail(user, email, back())),
    addGoogle: act(() => M.linkWithPopup(user, new M.GoogleAuthProvider())),
    token: async () => { await boot(); if (!user) throw fail('login'); return user.getIdToken(); },
    ways: () => (user?.providerData || []).map(p => p.providerId),
    start: (hero, age, parent) => op('start', { hero, age, parent, tz: tz() }), replace: hero => op('replace', { hero, tz: tz() }), tz,
    // Вийти можна, коли сервер уже отримав усе, інакше останні дії загубляться
    async out(force) { if (linked() && !force && (A.q.length || JSON.stringify(RULES.prefsOf(game.state())) !== A.pf)) { await sync(); if (A.q.length) throw fail('unsent'); } await boot().then(() => M.signOut(auth)).catch(() => {}); user = null; clearTimeout(timer); A = blank(); note = ''; keep(); },
  };
})();
