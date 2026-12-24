/* ---------- CLOUD SAVE: Google sign-in and Firestore, only on the hosted web version ---------- */
/* The web config is meant to be public. The data is protected by firestore.rules. */
const FIREBASE = {
  apiKey: 'AIzaSyDb3Doysn1tU8vv5qWDf9gTtAyjfN17y6c',
  authDomain: 'sincere-site-3drm3.firebaseapp.com',
  projectId: 'sincere-site-3drm3',
  storageBucket: 'sincere-site-3drm3.firebasestorage.app',
  messagingSenderId: '655578285134',
  appId: '1:655578285134:web:a251deea974fde1204ef1f'
};

const CLOUD = (() => {
  const MARK = 'empire-tycoon-cloud';
  let auth: any = null, db: any = null, user: any = null;
  let ready = false, clash: any = null, busy = false, last = 0, status = '';

  const mark = () => { try { const m = JSON.parse(localStorage.getItem(MARK)); return m && user && m.uid === user.uid ? m : null } catch { return null } };
  const setMark = (saved: number) => { try { localStorage.setItem(MARK, JSON.stringify({ uid: user.uid, saved })) } catch {} };
  const clearMark = () => { try { localStorage.removeItem(MARK) } catch {} };
  const doc = () => db.collection('saves').doc(user.uid);
  const local = () => playing ? S : readSave(null);
  const parse = (c: any) => { try { const d = JSON.parse(c.data); return d && d.v === 1 && isFinite(d.cash) ? d : null } catch { return null } };

  function show() {
    const b = document.getElementById('csb');
    if (b) b.hidden = !auth || !!user;
    if (ui && ui.v === 'set') redraw();
  }
  const say = (s: string) => { status = s; show() };
  const fail = (e: any) => say(e && e.code === 'permission-denied' ? 'The cloud refused. Check the Firestore rules.' : 'Not synced yet. It will try again.');

  function ask() {
    let el = document.getElementById('cloudask');
    if (!el) {
      el = document.createElement('div'); el.id = 'cloudask'; document.body.append(el);
      el.style.cssText = 'position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:16px;background:#0f262ccc';
    }
    const row = (title: string, d: any) => `<p><b>${title}</b><br>${esc(d.name)} · cash ${fmt(d.cash)} · earned ${fmt(d.earned)}<br>${new Date(d.saved).toLocaleString()}</p>`;
    el.innerHTML = `<div style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(380px,100%);display:grid;gap:12px">
      <h3>Which save do you want to keep?</h3>${row('Cloud', parse(clash))}${row('This device', local())}
      <p class="note" style="margin:0">The other one will be replaced.</p>
      <button type="button" class="b" data-a="cuse|cloud">Use cloud save</button>
      <button type="button" class="b alt" data-a="cuse|local">Keep this device</button></div>`;
  }
  const closeAsk = () => document.getElementById('cloudask')?.remove();

  /* put the cloud save on this device and start again from it */
  function apply(c: any) {
    try { localStorage.setItem(KEY, c.data) } catch { return say('This browser is blocking saves.') }
    setMark(c.saved); playing = false; location.reload();
  }

  /* first look after signing in: never replace a company without asking */
  async function sync() {
    const who = user;
    try {
      const snap = await doc().get();
      if (user !== who) return;
      const c = snap.exists ? snap.data() : null, mine = local(), has = !!(mine && mine.started);
      if (c && parse(c)) {
        const m = mark();
        if (!has) return apply(c);
        if (!(m && m.saved === c.saved) && mine.saved !== c.saved) { clash = c; return ask() }
        setMark(c.saved);
      }
      ready = true; say('Signed in');
      if (has) write(!c);
    } catch (e) { fail(e); setTimeout(() => { if (user === who && !ready && !clash) sync() }, 30000) }
  }

  async function write(force = false) {
    const d = local();
    if (!user || !ready || clash || busy || !d || !d.started) return;
    busy = true; last = Date.now();
    const next = { saved: d.saved, data: JSON.stringify(d) }, m = mark(), ref = doc();
    try {
      let other: any = null;
      await db.runTransaction(async (t: any) => {
        other = null;
        const snap = await t.get(ref), c = snap.exists ? snap.data() : null;
        /* someone else wrote since we last looked: ask instead of overwriting */
        if (!force && c && parse(c) && c.saved !== next.saved && (!m || m.saved !== c.saved)) { other = c; return }
        t.set(ref, next);
      });
      if (other) { clash = other; ready = false; ask() }
      else { setMark(next.saved); say('Saved to cloud at ' + new Date().toLocaleTimeString()) }
    } catch (e) { fail(e) }
    busy = false;
  }

  function signIn() {
    if (!auth) return;
    auth.signInWithPopup(new (window as any).firebase.auth.GoogleAuthProvider()).catch((e: any) => {
      const code = e && e.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      const why = code === 'auth/unauthorized-domain' ? 'This web address is not in Firebase authorized domains.'
        : code === 'auth/operation-not-allowed' ? 'Google sign-in is not turned on in Firebase.'
        : code === 'auth/popup-blocked' ? 'Your browser blocked the sign-in window. Allow pop-ups and try again.'
        : 'Sign-in failed. Open the game in Chrome or Safari and try again.';
      toast(why, 'bad'); say(why);
    });
  }

  const script = (src: string) => new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = no; document.head.append(s) });
  async function start() {
    if (!/(\.github\.io|\.web\.app|\.firebaseapp\.com|^localhost)$/.test(location.hostname)) return;
    try {
      for (const p of ['app', 'auth', 'firestore']) await script(`https://cdn.jsdelivr.net/npm/firebase@10.14.1/firebase-${p}-compat.js`);
      const fb = (window as any).firebase;
      fb.initializeApp(FIREBASE); auth = fb.auth(); db = fb.firestore();
    } catch (e) { auth = null; return }
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'csb'; b.className = 'b alt'; b.dataset.a = 'csign'; b.textContent = 'Sign in with Google (cloud save)';
    document.getElementById('sf').append(b);
    auth.onAuthStateChanged((u: any) => { user = u; ready = false; clash = null; status = u ? 'Checking the cloud…' : ''; closeAsk(); show(); if (u) sync() });
  }
  start();

  return {
    signIn,
    signOut() { clearMark(); auth && auth.signOut() },
    use(which: string) {
      if (!clash) return;
      const c = clash; clash = null; closeAsk();
      if (which === 'cloud') return apply(c);
      ready = true; write(true);
    },
    /* called after every local save; writes at most once a minute unless asked to now */
    push(now?: boolean) { if (clash) return; if (now || Date.now() - last > 60000) write() },
    wipe() { if (user && ready) { doc().delete().catch(fail); clearMark() } },
    signedIn: () => !!user && ready,
    panel() {
      if (!auth) return '';
      return `<h3 class="sec">Cloud save</h3>` + (user
        ? `<p class="note">${esc(user.email || 'Signed in')}<br>${esc(status)}</p><button type="button" class="b alt" data-a="csignout">Sign out</button>`
        : `<p class="note">Sign in to keep your company on any device.</p><button type="button" class="b alt" data-a="csign">Sign in with Google</button>`);
    }
  };
})();
