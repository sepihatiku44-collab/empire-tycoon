/* ---------- CLOUD SAVE: email sign-in and Supabase, only on the hosted web version ---------- */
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

  /* Cloud-first sync policy. Preserve a recovery copy before replacing a divergent local save. */
  const equivalent = (a: any, b: any) => !!a && !!b && a.saved === b.saved
    && a.name === b.name && a.cash === b.cash && a.earned === b.earned;
  const backupLocal = (mine: any): boolean => {
    if (!mine || !mine.started || !user) return true;
    try {
      const key = 'empire-tycoon-recovery-' + user.id;
      const old = localStorage.getItem(key);
      // Keep the latest recoverable local progress, never replace a newer backup with older data.
      const prior = old ? JSON.parse(old) : null;
      if (!prior || !(Number(prior.saved) >= Number(mine.saved))) localStorage.setItem(key, JSON.stringify(mine));
      return true;
    } catch { return false }
  };
  const useCloud = (c: any, mine: any): boolean => {
    const remote = parse(c);
    if (!remote) return false;
    if (equivalent(mine, remote)) { setMark(c.saved); ready = true; say('Cloud save selected'); return true }
    if (!backupLocal(mine)) { clash = c; say('Cloud found, but device backup failed. Choose a save.'); ask(); return true }
    apply(c); return true;
  };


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

  const recoveryKey = () => 'empire-tycoon-recovery-' + user.id;
  const readRecovery = (): any => {
    if (!user) return null;
    try {
      const raw = localStorage.getItem(recoveryKey());
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && d.v === 1 && d.started && Number.isFinite(d.cash) && Number.isFinite(d.saved) ? d : null;
    } catch { return null }
  };
  const closeRecovery = () => document.getElementById('cloudrecovery')?.remove();
  function recoveryPanel() {
    if (!user) return;
    const d = readRecovery();
    if (!d) { toast('No recovery backup on this device', 'bad'); return }
    closeRecovery();
    const box = document.createElement('div');
    box.id = 'cloudrecovery';
    box.style.cssText = 'position:fixed;inset:0;z-index:30;display:grid;place-items:center;padding:16px;background:#0f262cdd';
    box.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Recovery backup" style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(410px,100%);display:grid;gap:12px">
      <h3>Recovery backup</h3><p>${esc(d.name)} · ${fmt(d.cash)} cash · saved ${new Date(d.saved).toLocaleString()}</p>
      <p class="note">This is an old copy kept on this device. Export it before restoring. Restoring will replace the current device copy; replacing the Cloud copy requires your confirmation and is checked by the server.</p>
      <button type="button" class="b alt" data-recovery="export">Download backup JSON</button>
      <button type="button" class="b" data-recovery="restore">Restore to this device</button>
      <button type="button" class="b alt" data-recovery="cancel">Cancel</button></div>`;
    document.body.append(box);
    box.querySelector<HTMLElement>('[data-recovery="cancel"]').onclick = closeRecovery;
    box.querySelector<HTMLElement>('[data-recovery="export"]').onclick = () => {
      const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'empire-tycoon-recovery.json'; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    box.querySelector<HTMLElement>('[data-recovery="restore"]').onclick = () => {
      if (!confirm('Restore this backup on this device? You will then choose whether to keep the Cloud save or upload the restored copy.')) return;
      try {
        const current = local();
        if (current && current.started) localStorage.setItem('empire-tycoon-before-restore-' + user.id, JSON.stringify(current));
        localStorage.setItem(KEY, JSON.stringify(d));
        sessionStorage.setItem('empire-tycoon-restore-pending', user.id);
        playing = false; location.reload();
      } catch { toast('Restore could not be saved. No change made to the cloud.', 'bad') }
    };
  }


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
        const m = mark(), remote = parse(c);
        // An unchanged cloud baseline may safely accept fresh progress made on this device.
        // A player explicitly restoring a backup must approve replacing the cloud.
        try {
          if (sessionStorage.getItem('empire-tycoon-restore-pending') === who.id) {
            sessionStorage.removeItem('empire-tycoon-restore-pending');
            clash = c; return ask();
          }
        } catch {}
        if (has && m && m.saved === c.saved) {
          if (mine.saved < remote.saved || (mine.saved === remote.saved && !equivalent(mine, remote))) {
            if (playing) { clash = c; return ask(); }
            return useCloud(c, mine);
          }
          ready = true; say('Cloud save active');
          if (mine.saved > remote.saved) write();
          return;
        }
        // A genuinely newer local save without a shared baseline requires a decision:
        // silently replacing it with an older cloud copy could lose progress.
        if (has && mine.saved > remote.saved && !equivalent(mine, remote)) {
          clash = c; return ask();
        }
        // Otherwise prefer a valid cloud snapshot without repeated prompts.
        if (playing && !equivalent(mine, remote)) { clash = c; return ask(); }
        if (useCloud(c, mine)) return;
      }
      try { sessionStorage.removeItem('empire-tycoon-restore-pending') } catch {}
      ready = true; say('Signed in');
      if (has) write(!c);
    } catch (e) { fail(e); setTimeout(() => { if (user === who && !ready && !clash) sync() }, 30000) }
  }

  /* Nothing is written straight to the database. The server checks every save against the last one with the game's own
     rules (src/guard.ts) and keeps it only if the company could really have grown that much. */
  async function write(force = false) {
    const d = local();
    if (!user || !ready || clash || busy || !d || !d.started) return;
    busy = true; last = Date.now();
    const m = mark();
    try {
      const { data: r, error } = await sb.functions.invoke('save', { body: { saved: d.saved, base: m ? m.saved : 0, force, data: JSON.stringify(d) } });
      if (error) throw error;
      if (r.refused) refused(r);
      else if (r.clash) {
        // Never reload a running game on an asynchronous Cloud conflict.
        ready = false;
        if (parse(r)) { clash = r; ask(); say('Cloud conflict. Choose which save to keep.'); }
        else say('Cloud conflict response was invalid. Local save kept.');
      }
      else { setMark(d.saved); say('Saved to cloud at ' + new Date().toLocaleTimeString()) }
    } catch (e) { fail(e) }
    busy = false;
  }
  /* A rejected Cloud Save must NEVER force navigation or replace live progress. */
  function refused(r: any) {
    ready = false;
    const mine = local();
    if (!r.data || !parse(r)) return say('Cloud save rejected. Your device progress is kept; cloud sync is paused.');
    const backedUp = backupLocal(mine);
    const prior = document.getElementById('cloudrefused');
    prior?.remove();
    const box = document.createElement('div');
    box.id = 'cloudrefused';
    box.style.cssText = 'position:fixed;inset:0;z-index:24;display:grid;place-items:center;padding:16px;background:#0f262cdd;overflow:auto';
    box.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Cloud save not accepted" style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(420px,100%);display:grid;gap:12px">
      <h3>Cloud save could not be accepted</h3>
      <p class="note">Reason: ${esc(String(r.refused||'validation error'))}. The game has NOT reset your company. Cloud sync is paused to protect your progress.</p>
      <p class="note">${backedUp?'A recovery backup was saved on this device.':'Automatic recovery backup was unavailable. Keep this tab and export your company before restoring anything.'}</p>
      <button type="button" class="b" data-cloud-decision="offline">Keep playing on this device</button>
      <button type="button" class="b alt" data-cloud-decision="restore" ${backedUp?'':'disabled'}>Restore last verified Cloud save (restarts game)</button></div>`;
    document.body.append(box);
    box.querySelector<HTMLElement>('[data-cloud-decision="offline"]').onclick = () => {
      box.remove(); clash = null;
      say('Playing on this device. Cloud sync paused: '+String(r.refused||'validation error'));
      toast('Device progress kept. Cloud sync is paused.', 'bad');
    };
    box.querySelector<HTMLElement>('[data-cloud-decision="restore"]').onclick = () => {
      if (!backedUp || !confirm('Restore the last checked Cloud save? This restarts the game. Your device recovery backup is kept.')) return;
      box.remove();
      apply(r);
    };
    say('Cloud save rejected. No automatic restart; choose how to continue.');
  }

  /* the public leaderboard row exists only while the player has switched it on; the server writes it from the checked save */
  async function publish() {
    if (!user || !playing) return;
    if (!S.set.share) { must(await sb.from('players').delete().eq('user_id', user.id)); return }
    save(); await write();
  }

  function newPassword() {
    if (document.getElementById('cloudpw')) return;
    const el = document.createElement('div'); el.id = 'cloudpw';
    el.style.cssText = 'position:fixed;inset:0;z-index:21;display:grid;place-items:center;padding:16px;background:#0f262ccc';
    el.innerHTML = `<form style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(380px,100%);display:grid;gap:12px">
      <h3>Choose a new password</h3><label>New password<input name="password" type="password" required minlength="6" autocomplete="new-password" style="width:100%;box-sizing:border-box;padding:12px;font-size:16px"></label>
      <p class="note" role="alert" style="margin:0"></p><button type="submit" class="b">Save password</button></form>`;
    document.body.append(el);
    const form = el.querySelector('form');
    form.onsubmit = async (e: Event) => {
      e.preventDefault();
      const { error } = await sb.auth.updateUser({ password: String(new FormData(form).get('password')) });
      if (error) el.querySelector('p').textContent = error.message; else { el.remove(); toast('Password changed', 'good') }
    };
  }

  const closeLogin = () => document.getElementById('cloudin')?.remove();
  function signIn() {
    if (!sb || document.getElementById('cloudin')) return;
    const el = document.createElement('div'); el.id = 'cloudin';
    el.style.cssText = 'position:fixed;inset:0;z-index:19;display:grid;place-items:center;padding:16px;background:#0f262ccc;overflow:auto';
    const field = 'width:100%;box-sizing:border-box;margin-top:4px;padding:12px;font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)';
    el.innerHTML = `<form style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(380px,100%);display:grid;gap:12px;text-align:left">
      <h3>Cloud save</h3>
      <label>Email<input name="email" type="email" required autocomplete="email" style="${field}"></label>
      <label>Password (6 characters or more)<input name="password" type="password" required minlength="6" autocomplete="current-password" style="${field}"></label>
      <p class="note" role="alert" style="margin:0"></p>
      <button type="submit" class="b" value="in">Sign in</button>
      <button type="submit" class="b alt" value="up">Create account</button>
      <button type="button" class="b alt" data-forgot>Forgot password?</button>
      <button type="button" class="b alt" data-cancel>Cancel</button></form>`;
    document.body.append(el);
    const form = el.querySelector('form'), note = el.querySelector('p');
    el.querySelector<HTMLElement>('[data-cancel]').onclick = closeLogin;
    el.querySelector<HTMLElement>('[data-forgot]').onclick = async () => {
      const email = String(new FormData(form).get('email')).trim();
      if (!email.includes('@')) { note.textContent = 'Type your email first.'; return }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      note.textContent = error ? error.message : 'If that address has an account, a reset email is on its way.';
    };
    form.onsubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      const create = (e.submitter as HTMLButtonElement)?.value === 'up', data = new FormData(form);
      const login = { email: String(data.get('email')).trim(), password: String(data.get('password')) };
      note.textContent = 'Please wait…';
      try {
        const { data: got, error } = create ? await sb.auth.signUp(login) : await sb.auth.signInWithPassword(login);
        if (error) note.textContent = error.message;
        else if (!got.session) note.textContent = 'Check your email to confirm the account, then sign in.';
        else closeLogin();
      } catch (err) { note.textContent = 'No connection. Try again.' }
    };
  }

  const script = (src: string) => new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = no; document.head.append(s) });
  async function start() {
    if (!/(\.github\.io|^localhost)$/.test(location.hostname)) return;
    try {
      await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js');
      sb = (window as any).supabase.createClient(SUPA_URL, SUPA_KEY);
    } catch (e) { sb = null; return }
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'csb'; b.className = 'b alt'; b.dataset.a = 'csign'; b.textContent = 'Sign in (cloud save)';
    document.getElementById('sf').append(b);
    sb.auth.onAuthStateChange((event: string, session: any) => {
      if (event === 'PASSWORD_RECOVERY') setTimeout(newPassword, 0);
      const u = session ? session.user : null;
      if ((u && u.id) === (user && user.id)) return show();
      user = u; ready = false; clash = null; status = u ? 'Checking the cloud…' : ''; closeAsk(); show();
      /* Supabase must not be called from inside its own auth callback */
      if (u) setTimeout(sync, 0);
      setTimeout(() => SHOP.signedChange(), 0);
    });
  }
  start();
  try { const why = sessionStorage.getItem('empire-tycoon-refused'); if (why) { sessionStorage.removeItem('empire-tycoon-refused'); setTimeout(() => toast(`Save not accepted (${why}). Back to your last checked save`, 'bad'), 2500) } } catch {}

  return {
    signIn,
    recoveryPanel,
    available: () => !!sb,
    userId: () => user ? user.id as string : '',
    /* the signed-in client, or nothing */
    db: (): any => user ? sb : null,
    async players(): Promise<any[]> { return must(await sb.from('players').select('user_id,name,worth,score,city,taxpayer').order('worth', { ascending: false }).limit(50)) },
    publish: () => publish(),
    signOut() { clearMark(); sb && sb.auth.signOut() },
    use(which: string) {
      if (!clash) return;
      const c = clash; clash = null; closeAsk();
      if (which === 'cloud') return useCloud(c, local());
      ready = true; write(true);
    },
    /* called after every local save; writes at most once a minute unless asked to now */
    push(now?: boolean) { if (clash) return; if (now || Date.now() - last > 60000) write() },
    wipe() { if (user && ready) { table().delete().eq('user_id', user.id).then(must).catch(fail); sb.from('players').delete().eq('user_id', user.id).then(must).catch(fail); clearMark() } },
    signedIn: () => !!user && ready,
    panel() {
      if (!sb) return '';
      return `<h3 class="sec">Cloud save</h3>` + (user
        ? `<p class="note">${esc(user.email || 'Signed in')}<br>${esc(status)}</p>${readRecovery()?'<button type="button" class="b alt" data-a="crecovery">Recovery backup</button>':''}<button type="button" class="b alt" data-a="csignout">Sign out</button>`
        : `<p class="note">Sign in to keep your company on any device.</p><button type="button" class="b alt" data-a="csign">Sign in with email</button>`);
    }
  };
})();
