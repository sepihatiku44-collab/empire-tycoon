/* ---------- CLOUD SAVE: Google sign-in and Supabase, only on the hosted web version ---------- */
/* The publishable key is meant to be public. Row level security (supabase/saves.sql) protects the data. */
const SUPA_URL = 'https://iiyzjmcytjpfivcppmle.supabase.co';
const SUPA_KEY = 'sb_publishable_KdsQrcrQdlEHDBTOc00YeA_uYN11_Mc';

const CLOUD = (() => {
  const MARK = 'empire-tycoon-cloud';
  let sb: any = null, user: any = null;
  let ready = false, clash: any = null, busy = false, last = 0, status = '';

  const mark = () => { try { const m = JSON.parse(localStorage.getItem(MARK)); return m && user && m.uid === user.id ? m : null } catch { return null } };
  const setMark = (saved: number) => { try { localStorage.setItem(MARK, JSON.stringify({ uid: user.id, saved })) } catch {} };
  const clearMark = () => { try { localStorage.removeItem(MARK) } catch {} };
  const table = () => sb.from('saves');
  const must = (r: any) => { if (r.error) throw r.error; return r.data };
  const fetchRow = async (): Promise<any> => must(await table().select('saved,data').eq('user_id', user.id).maybeSingle());
  const local = () => playing ? S : readSave(null);
  const parse = (c: any) => { try { const d = JSON.parse(c.data); return d && d.v === 1 && isFinite(d.cash) ? d : null } catch { return null } };

  function show() {
    const b = document.getElementById('csb');
    if (b) b.hidden = !sb || !!user;
    if (ui && ui.v === 'set') redraw();
  }
  const say = (s: string) => { status = s; show() };
  const fail = (e: any) => say(e && (e.code === '42501' || e.code === '42P01' || e.code === 'PGRST205') ? 'The cloud refused. Check the saves table and its policy.' : 'Not synced yet. It will try again.');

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
      const c = await fetchRow();
      if (user !== who) return;
      const mine = local(), has = !!(mine && mine.started);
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
    const next = { user_id: user.id, saved: d.saved, data: JSON.stringify(d) }, m = mark();
    try {
      let other: any = null;
      if (force) must(await table().upsert(next));
      else {
        /* only replace the row we last saw, so another device is never overwritten */
        const hit = m ? must(await table().update(next).eq('user_id', user.id).eq('saved', m.saved).select('saved')) : [];
        if (!hit.length) {
          const c = await fetchRow();
          if (c && parse(c) && c.saved !== next.saved) other = c;
          else must(await table().upsert(next));
        }
      }
      if (other) { clash = other; ready = false; ask() }
      else { setMark(next.saved); say('Saved to cloud at ' + new Date().toLocaleTimeString()) }
    } catch (e) { fail(e) }
    busy = false;
  }

  async function signIn() {
    if (!sb) return;
    if (playing) save();
    /* the page leaves for Google and comes back to this same address */
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    if (error) { toast('Sign-in failed. Try again.', 'bad'); say('Sign-in failed. Try again.') }
  }

  const script = (src: string) => new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = no; document.head.append(s) });
  async function start() {
    if (!/(\.github\.io|^localhost)$/.test(location.hostname)) return;
    const back = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1)).get('error_description');
    try {
      await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js');
      sb = (window as any).supabase.createClient(SUPA_URL, SUPA_KEY);
    } catch (e) { sb = null; return }
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'csb'; b.className = 'b alt'; b.dataset.a = 'csign'; b.textContent = 'Sign in with Google (cloud save)';
    document.getElementById('sf').append(b);
    if (back) toast('Sign-in failed: ' + back, 'bad');
    sb.auth.onAuthStateChange((_: string, session: any) => {
      const u = session ? session.user : null;
      if ((u && u.id) === (user && user.id)) return show();
      user = u; ready = false; clash = null; status = u ? 'Checking the cloud…' : ''; closeAsk(); show();
      /* Supabase must not be called from inside its own auth callback */
      if (u) setTimeout(sync, 0);
    });
  }
  start();

  return {
    signIn,
    signOut() { clearMark(); sb && sb.auth.signOut() },
    use(which: string) {
      if (!clash) return;
      const c = clash; clash = null; closeAsk();
      if (which === 'cloud') return apply(c);
      ready = true; write(true);
    },
    /* called after every local save; writes at most once a minute unless asked to now */
    push(now?: boolean) { if (clash) return; if (now || Date.now() - last > 60000) write() },
    wipe() { if (user && ready) { table().delete().eq('user_id', user.id).then(must).catch(fail); clearMark() } },
    signedIn: () => !!user && ready,
    panel() {
      if (!sb) return '';
      return `<h3 class="sec">Cloud save</h3>` + (user
        ? `<p class="note">${esc(user.email || 'Signed in')}<br>${esc(status)}</p><button type="button" class="b alt" data-a="csignout">Sign out</button>`
        : `<p class="note">Sign in to keep your company on any device.</p><button type="button" class="b alt" data-a="csign">Sign in with Google</button>`);
    }
  };
})();
