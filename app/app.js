'use strict';
const URL_ = 'https://wwleerpfltuscbivtgiv.supabase.co', KEY = 'sb_publishable_ME68xRKyqGOwg98DwIQN3g_dZQ6u3BE';      // public by design
const HELP = 'https://github.com/ivke-dev/pulse-launcher-releases/issues';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cents = c => '€' + (Number(c || 0) / 100).toFixed(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ERR = { wrong: 'Wrong username or password.', slow_down: 'Too many tries. Wait a while and try again.', offline: 'Could not reach the Pulse server.', not_set_up: 'This is not switched on yet. Try again later.',
  bad_code: 'That code is not right. Use the newest one.', guard_locked: 'Too many wrong codes. Wait 10 minutes.', expired: 'That took too long. Try again.', denied: 'Declined on your phone.',
  other_phone: 'Pulse Guard is already on another phone.', not_this_phone: 'Pulse Guard moved to another phone.', no_guard: 'Turn on Pulse Guard first.', no_balance: 'Not enough balance.', gone: 'Someone was faster. It is sold.',
  own_listing: 'That is your own listing.', owned: 'You already own this.', banned: 'You are banned from Pulse.', not_friends: 'You are not friends any more.', auth: 'Sign in again.' };
const why = r => ERR[r && (r.result || r.error)] || 'Something went wrong. Try again.';

/* ---------- server ---------- */
async function rpc(name, args) {
  try {
    const r = await fetch(`${URL_}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(15000) });
    if (r.status === 404) return { result: 'not_set_up' };
    return r.ok ? (await r.json()) || {} : { result: 'server' };
  } catch (e) { return { result: 'offline' }; }
}
let me = null;
try { me = JSON.parse(localStorage.getItem('pulse_app') || 'null'); } catch (e) {}
const ask = (name, args) => rpc(name, { p_pid: me.pid, p_secret: me.token, ...args });

/* ---------- the key of this phone: stored so that not even this page can read it, only use it ---------- */
const store = (mode, run) => new Promise((ok, no) => {
  const o = indexedDB.open('pulse', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('keys');
  o.onerror = () => no(o.error);
  o.onsuccess = () => { const t = o.result.transaction('keys', mode), q = run(t.objectStore('keys')); t.oncomplete = () => { o.result.close(); ok(q.result); }; t.onerror = t.onabort = () => no(t.error); };
});
let key = null;
const ALPHA = '23456789BCDFGHJKMNPQRTVWXY', STEP = 30000;
const sign = async data => new Uint8Array(await crypto.subtle.sign('HMAC', key, data));
const signature = async text => [...await sign(new TextEncoder().encode(text))].map(b => b.toString(16).padStart(2, '0')).join('');
async function codeAt(step) {
  const b = new DataView(new ArrayBuffer(8)); b.setBigInt64(0, BigInt(step));
  const h = await sign(b.buffer), v0 = new DataView(h.buffer).getUint32(h[31] & 15) & 0x7fffffff;
  let v = v0, c = ''; for (let i = 0; i < 5; i++) { c += ALPHA[v % 26]; v = Math.floor(v / 26); }
  return c;
}
let drift = Number(localStorage.getItem('pulse_drift')) || 0;            // server clock minus phone clock
const now = () => Date.now() + drift;

/* ---------- small things ---------- */
async function copy(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* the Android app has no clipboard permission: the old way */ }
  const i = document.createElement('textarea'); i.value = t; i.readOnly = true; i.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(i); i.select();
  const ok = document.execCommand('copy'); i.remove(); return ok;
}
let toastWait;
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastWait); toastWait = setTimeout(() => { $('toast').hidden = true; }, 3500); }
const shown = {};
function put(id, html) { if (shown[id] === html) return; shown[id] = html; $(id).innerHTML = html; pictures($(id)); }          // redraw only what changed
const pics = {};
function pictures(root) {
  root.querySelectorAll('img[data-pic]').forEach(async i => {
    const id = i.dataset.pic;
    pics[id] = pics[id] || rpc('pulse_image', { p_id: Number(id) }).then(r => r && /^image\/(png|jpeg|webp|gif)$/.test(r.mime) ? `data:${r.mime};base64,${r.b64.replace(/\s/g, '')}` : '');
    const u = await pics[id]; if (u) i.src = u; else i.remove();
  });
}
const https = u => /^https:\/\//.test(u || '') ? u : '';
const letter = n => esc([...String(n || '?')][0].toUpperCase());
function avatar(p) {
  const pic = p.avatar_img ? `<img data-pic="${Number(p.avatar_img)}" alt="">` : https(p.avatar) ? `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">` : letter(p.name || p.persona);
  return `<span class="ava${p.online ? ' on' : ''}">${pic}</span>`;
}
function styled(name, look) {
  const c = ((look && look.name_data && look.name_data.colors) || []).filter(x => /^#[0-9a-f]{6}$/i.test(x));
  return c.length > 1 ? `<span class="made" style="--g:${c.join(',')}">${esc(name)}</span>` : esc(name);
}
/* A question from the bottom of the screen. inner = extra fields; run(form) returns an error text or nothing when done */
function sheet(title, text, inner, go, run) {
  const d = $('sheet'), f = $('sheetForm');
  f.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p>${inner}<p class="msg" role="alert"></p><button class="btn main" value="go">${esc(go)}</button><button class="btn" value="no" formnovalidate>Cancel</button>`;
  f.onsubmit = async e => {
    if (e.submitter && e.submitter.value === 'no') return;
    e.preventDefault();
    const b = f.querySelector('.main'), m = f.querySelector('.msg'); b.disabled = true; m.textContent = '';
    const bad = await run(f); b.disabled = false;
    if (bad) m.textContent = bad; else d.close();
  };
  d.showModal(); const i = f.querySelector('input'); if (i) i.focus();
}

/* ---------- signing in ---------- */
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const inApp = /PulseApp\//.test(navigator.userAgent), android = /Android/.test(navigator.userAgent);
let waiting = 0;
function installBox() {
  const box = $('install'); box.hidden = installed || inApp || (!ios && !android);
  if (!box.hidden) box.innerHTML = ios ? '<b>Put Pulse on your home screen first</b><p>In Safari tap Share, then “Add to Home Screen”, and open Pulse from there. Pulse Guard only works in the installed app on an iPhone.</p>'
    : '<b>Get the Pulse app</b><p>Download it, open the file and allow the install. Then sign in there.</p><a class="btn" href="../Pulse.apk" download>Download for Android</a>';
}
addEventListener('beforeinstallprompt', e => e.preventDefault());            // the real app is better than a shortcut
function showLogin(msg) {
  waiting++; $('app').hidden = $('bar').hidden = $('chat').hidden = true; $('login').hidden = false; $('loginForm').hidden = false; $('waitForm').hidden = true; $('loginMsg').textContent = msg || ''; installBox();
}
async function signedIn(r) {
  me = { pid: r.pulse_id, user: r.username, token: r.token }; localStorage.setItem('pulse_app', JSON.stringify(me));
  $('pass').value = $('waitCode').value = ''; waiting++;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  open_();
}
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const b = e.submitter || $('loginForm').querySelector('button'), user = $('user').value.trim();
  if (!user || !$('pass').value) { $('loginMsg').textContent = 'Enter your username and password.'; return; }
  b.disabled = true; $('loginMsg').textContent = '';
  const r = await rpc('pulse_account_login', { p_username: user, p_password: $('pass').value }); b.disabled = false;
  if (r.result === 'ok') return signedIn(r);
  if (r.result !== 'guard') { $('loginMsg').textContent = why(r); return; }
  // this phone has the key itself (signed out earlier): no need to approve on another one
  try {
    const own = JSON.parse(localStorage.getItem('pulse_guard_of') || '{}')[user.toLowerCase()];
    key = own ? (await store('readonly', s => s.get(own.pid))) || null : null;
    for (const ahead of key ? [0, 1] : []) {                  // a code works once: the next one if this one was just used
      const s = await rpc('pulse_guard_login', { p_ask: r.ask, p_code: await codeAt(Math.floor(now() / STEP) + ahead) }); if (s.result === 'ok') return signedIn(s);
    }
    key = null;
  } catch (e) { key = null; }
  $('loginForm').hidden = true; $('waitForm').hidden = false; $('waitMatch').textContent = r.match; $('waitMsg').textContent = ''; $('waitForm').dataset.ask = r.ask;
  const turn = ++waiting;
  while (turn === waiting) {
    await sleep(2500); if (turn !== waiting) return;
    const s = await rpc('pulse_guard_login', { p_ask: r.ask });
    if (turn !== waiting) return;
    if (s.result === 'ok') return signedIn(s);
    if (s.result !== 'wait' && s.result !== 'offline') return showLogin(why(s));
  }
});
$('waitForm').addEventListener('submit', async e => {
  e.preventDefault(); const c = $('waitCode').value.trim(); if (!c) return;
  const s = await rpc('pulse_guard_login', { p_ask: $('waitForm').dataset.ask, p_code: c });
  if (s.result === 'ok') signedIn(s); else $('waitMsg').textContent = why(s);
});
$('waitBack').addEventListener('click', () => showLogin());
async function signOut(msg) {
  const old = me; me = null; key = null; home = null; localStorage.removeItem('pulse_app'); for (const k in shown) { $(k).innerHTML = ''; delete shown[k]; }
  if (old && !msg) rpc('pulse_account_logout', { p_pid: old.pid, p_secret: old.token });
  showLogin(msg);
}

/* ---------- home: asked again and again while the app is open ---------- */
let home = null, tab = 'guard', asking = false;
async function refresh() {
  if (!me || asking) return;
  asking = true; const mine = me, sent = Date.now(), r = await ask('pulse_phone_home'); asking = false;
  if (me !== mine) return;
  if (r.error === 'auth') return signOut('You were signed out. Sign in again.');
  $('offline').hidden = !r.result;
  if (r.result) return draw();
  drift = Math.abs(Number(r.now) - Date.now()) > 2000 ? Math.round(Number(r.now) - (sent + Date.now()) / 2) : 0; localStorage.setItem('pulse_drift', drift);
  const fresh = (r.asks || []).filter(a => !home || !home.asks.some(b => b.id === a.id));
  home = r;
  if (key) {
    const all = JSON.parse(localStorage.getItem('pulse_guard_of') || '{}'), own = all[me.user.toLowerCase()];
    if (!r.linked || (own && own.at !== r.linked)) {                 // turned off with the recovery code, or moved to another phone
      key = null; await store('readwrite', s => s.delete(me.pid)); delete all[me.user.toLowerCase()]; toast(r.linked ? ERR.not_this_phone : 'Pulse Guard was turned off.');
    } else if (!own) all[me.user.toLowerCase()] = { pid: me.pid, at: r.linked };
    localStorage.setItem('pulse_guard_of', JSON.stringify(all));
  }
  if (fresh.length && key) { if (navigator.vibrate) navigator.vibrate(60); if (tab !== 'guard' && $('chat').hidden) show('guard'); }
  draw();
}
async function open_() {
  $('login').hidden = true; $('app').hidden = $('bar').hidden = false;
  try { key = (await store('readonly', s => s.get(me.pid))) || null; } catch (e) { key = null; }
  show('guard'); refresh();
}
let pollAt = 0;
setInterval(() => {
  if (!me || document.hidden) return;
  if (!$('chat').hidden) loadChat();
  if (Date.now() - pollAt > (tab === 'guard' ? 2900 : 7900)) { pollAt = Date.now(); refresh(); }
}, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) { pollAt = Date.now(); refresh(); tick(); } });

const TABS = ['guard', 'friends', 'market', 'news', 'me'];
function show(t) {
  const moved = t !== tab; tab = t;
  TABS.forEach(x => { $('v-' + x).hidden = x !== t; });
  document.querySelectorAll('.bar button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('bar').style.setProperty('--i', TABS.indexOf(t));
  if (moved) { const l = document.querySelector('.lens'); l.classList.remove('move'); void l.offsetWidth; l.classList.add('move'); scrollTo(0, 0); }
  if (t === 'market') loadMarket(); if (t === 'news') loadNews();
  draw();
}
$('bar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
function badge(t, n) { const e = document.querySelector(`.bar [data-tab=${t}] em`); e.hidden = !n; e.textContent = n > 9 ? '9+' : n; }
function draw() {
  if (!me) return;
  const f = home ? home.friends : [];
  badge('guard', home && key ? home.asks.length : 0); badge('friends', home ? f.reduce((n, x) => n + Number(x.unread || 0), 0) + home.incoming.length : 0);
  if (tab === 'guard') drawGuard(); if (tab === 'friends') drawFriends(); if (tab === 'me') drawMe();
}

/* ---------- Guard ---------- */
const BEAT = 'M0 40H118l8-9 8 9h8l6 7 12-39 12 49 9-17h10l9-9 9 9H400';
function drawGuard() {
  if (!key) {
    if (!home) return put('v-guard', '<h1>Pulse Guard</h1><div class="glass empty">Loading…</div>');
    return put('v-guard', '<h1>Pulse Guard</h1>' + (home.linked
      ? `<div class="glass card"><h2>It is on another phone</h2><ol class="steps"><li>Open Pulse on that phone and turn Pulse Guard off under You.</li><li>No longer have it? In Pulse on your PC choose “Forgot password?” and use your recovery code. That turns Pulse Guard off.</li></ol></div>`
      : `<div class="glass card"><h2>Protect your account with this phone</h2><ul class="steps"><li>Nobody signs in to your account without your OK.</li><li>You approve what you buy and sell on the Market here.</li><li>You get a code that works without internet.</li></ul>
        <button class="btn main" id="turnOn" style="width:100%"${ios && !installed ? ' disabled' : ''}>Turn on Pulse Guard</button>${ios && !installed ? '<p class="note">Add Pulse to your home screen first: Share, “Add to Home Screen”.</p>' : ''}</div>`));
  }
  const asks = home ? home.asks : [];
  put('v-guard', '<h1>Pulse Guard</h1>' + asks.map(a => `<article class="glass ask"><h2>${esc(a.act === 'login' ? 'Is this you signing in?' : a.title)}</h2><p>${esc(a.detail)}</p>
      <p class="num"><b>${Number(a.match)}</b><span>${a.act === 'login' ? 'The sign-in screen must show the same number.' : 'Pulse on your PC must show the same number.'}</span></p>
      <div class="two"><button class="btn no" data-answer="${Number(a.id)}">Decline</button><button class="btn yes" data-answer="${Number(a.id)}" data-yes>Approve</button></div></article>`).join('')
    + `<button class="glass codebox" id="copyCode" aria-label="Copy your code"><small>${esc(me.user)}</small><b id="code"></b>
      <svg class="beat" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="${BEAT}"/><path class="left" id="beat" pathLength="1" d="${BEAT}"/></svg><small>Tap to copy</small></button>
      <p class="note" style="color:var(--muted)">Use this code when you cannot approve. Never tell it to anyone, not even the Pulse team.</p>`);
  tick(true);
}
let stepShown = 0;
async function tick(force) {
  if (!key || tab !== 'guard' || !$('code')) return;
  const step = Math.floor(now() / STEP); if (step === stepShown && !force) return;
  const c = await codeAt(step); if (!$('code') || (step === stepShown && $('code').textContent === c)) return;
  stepShown = step; $('code').textContent = c;
  const b = $('beat'); b.style.animation = 'none'; void b.getBoundingClientRect(); b.style.animation = ''; b.style.setProperty('--at', `-${(now() % STEP) / 1000}s`);
}
setInterval(tick, 500);
$('v-guard').addEventListener('click', async e => {
  const a = e.target.closest('[data-answer]');
  if (a) {
    const id = Number(a.dataset.answer), yes = 'yes' in a.dataset; a.parentNode.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const r = await answer(id, yes);
    toast(r.result === 'ok' ? (yes ? 'Approved' : 'Declined. If that was not you, change your password.') : why(r));
    if (home && r.result !== 'offline') home.asks = home.asks.filter(x => x.id !== id); delete shown['v-guard']; draw(); return;
  }
  if (e.target.closest('#copyCode')) { toast(await copy($('code').textContent) ? 'Code copied' : 'Could not copy. Type it instead.'); }
  if (e.target.closest('#turnOn')) turnOn();
});
const answer = async (id, yes) => ask('pulse_phone_answer', { p_ask: id, p_ok: yes, p_sig: await signature(`answer:${id}:${yes ? 'yes' : 'no'}`) });
function turnOn() {
  sheet('Turn on Pulse Guard', 'Enter your Pulse password. Keep your recovery code safe: it is the way back in if you lose this phone.',
    '<input type="password" name="pw" autocomplete="current-password" placeholder="Password" aria-label="Password" maxlength="72"><input name="old" inputmode="numeric" autocomplete="one-time-code" placeholder="Code from your authenticator app" aria-label="Code from your authenticator app" maxlength="7" hidden>', 'Turn on', async f => {
      const phone = ios ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Browser';
      const r = await ask('pulse_phone_link', { p_password: f.pw.value, p_name: phone, p_code: f.old.value.replace(/\D/g, '') });
      if (r.result === 'old_code') { f.old.hidden = false; f.old.focus(); return 'Pulse Guard is on with an authenticator app. Enter its 6-digit code to move it here.'; }
      if (r.result !== 'ok') return r.result === 'wrong' ? 'Wrong password.' : why(r);
      try {
        key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(r.key.replace(/\s/g, '')), c => c.charCodeAt(0)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        await store('readwrite', s => s.put(key, me.pid));
        const all = JSON.parse(localStorage.getItem('pulse_guard_of') || '{}'); delete all[me.user.toLowerCase()]; localStorage.setItem('pulse_guard_of', JSON.stringify(all));
      } catch (e) { if (key) await ask('pulse_phone_unlink', { p_sig: await signature('unlink') }); key = null; return 'This browser cannot keep the key. Turn private mode off and try again.'; }
      toast('Pulse Guard is on'); await refresh(); draw();
    });
}

/* ---------- Friends ---------- */
function drawFriends() {
  if (!home) return put('v-friends', '<h1>Friends</h1><div class="glass empty">Loading…</div>');
  const list = [...home.friends].sort((a, b) => (Number(b.unread) > 0) - (Number(a.unread) > 0) || !!b.playing - !!a.playing || b.online - a.online || String(a.persona).localeCompare(b.persona));
  put('v-friends', '<h1>Friends</h1>' + (home.incoming.length ? `<div class="glass list">${home.incoming.map(p => `<div class="row">${avatar(p)}<div class="who"><b>${esc(p.persona || p.pulse_id)}</b><small>wants to be friends</small></div>
      <button class="btn" data-friend="${esc(p.pulse_id)}">Decline</button><button class="btn main" data-friend="${esc(p.pulse_id)}" data-yes>Accept</button></div>`).join('')}</div>` : '')
    + (list.length ? `<div class="glass list">${list.map(p => `<button class="row" data-chat="${esc(p.pulse_id)}">${avatar(p)}<span><b>${styled(p.persona || p.pulse_id, p.look)}</b>
      <small class="${p.playing ? 'play' : ''}">${p.playing ? 'Playing ' + esc(p.playing) : p.online ? 'Online' : 'Offline'}</small></span>${Number(p.unread) ? `<em>${Number(p.unread)}</em>` : ''}</button>`).join('')}</div>` : '<div class="glass empty">No friends yet.</div>')
    + '<button class="btn" id="addFriend">Add a friend</button>');
}
$('v-friends').addEventListener('click', async e => {
  const c = e.target.closest('[data-chat]'), r = e.target.closest('[data-friend]');
  if (c) openChat(c.dataset.chat);
  if (r) { r.disabled = true; const x = await ask('pulse_friend_respond', { p_other: r.dataset.friend, p_accept: 'yes' in r.dataset }); if (x.result !== 'ok') toast(why(x)); refresh(); }
  if (e.target.closest('#addFriend')) sheet('Add a friend', 'Enter a username or a Pulse ID.', '<input name="who" autocapitalize="none" spellcheck="false" maxlength="40" aria-label="Username or Pulse ID">', 'Send request', async f => {
    const q = f.who.value.trim(); if (q.length < 2) return 'Enter at least 2 letters.';
    const s = await ask('pulse_search', { p_kind: 'people', p_query: q }); if (!s.people) return why(s);
    const p = s.people.find(x => (x.username || '').toLowerCase() === q.toLowerCase() || x.pulse_id === q.toUpperCase() || (x.name || '').toLowerCase() === q.toLowerCase());
    if (!p) return 'No player with that name.';
    const a = await ask('pulse_friend_request', { p_target: p.pulse_id });
    if (a.result !== 'sent' && a.result !== 'accepted') return { self: 'That is you.', already: 'You are already friends.' }[a.result] || why(a);
    toast(a.result === 'sent' ? 'Request sent to ' + p.name : `You and ${p.name} are friends now`); refresh();
  });
});

/* ---------- Chat ---------- */
let chatWith = null, msgs = [];
function openChat(id) {
  const p = home.friends.find(x => x.pulse_id === id); if (!p) return;
  chatWith = id; msgs = []; $('chatName').textContent = p.persona || id; $('chatState').textContent = p.playing ? 'Playing ' + p.playing : p.online ? 'Online' : 'Offline';
  $('chatLog').innerHTML = ''; $('chat').hidden = false; history.pushState({ chat: 1 }, ''); $('chatBack').focus(); loadChat();
}
function closeChat() { $('chat').hidden = true; chatWith = null; refresh(); const b = document.querySelector('.bar [aria-current]'); if (b) b.focus(); }
$('chatBack').addEventListener('click', () => history.back());
addEventListener('popstate', () => { if (!$('chat').hidden) closeChat(); });
async function loadChat() {
  const id = chatWith, r = await ask('pulse_get_messages', { p_with: id, p_after: msgs.length ? msgs[msgs.length - 1].id : 0 });
  if (id !== chatWith || !r.messages) { if (r.error && id === chatWith) toast(why(r)); return; }
  const add = r.messages.filter(m => !msgs.some(x => x.id === m.id)); if (!add.length) return;
  const log = $('chatLog'), low = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  msgs.push(...add);
  log.insertAdjacentHTML('beforeend', add.map(m => { const pic = /^\[img:(\d{1,12})\]$/.exec(m.body.trim()); return `<div class="bub${m.mine ? ' me' : ''}">${pic ? `<img data-pic="${pic[1]}" alt="Picture">` : esc(m.body)}</div>`; }).join(''));
  pictures(log); if (low || add.some(m => m.mine)) log.scrollTop = log.scrollHeight;
}
$('chatForm').addEventListener('submit', async e => {
  e.preventDefault(); const t = $('chatText').value.trim(); if (!t) return; $('chatText').value = '';
  const r = await ask('pulse_send_message', { p_to: chatWith, p_body: t });
  if (r.result !== 'ok') { $('chatText').value = t; toast('Not sent. ' + why(r)); } else loadChat();
});

/* ---------- Market ---------- */
let listings = [];
async function loadMarket() {
  if (!listings.length) put('mkList', '<div class="glass empty">Loading…</div>');
  const r = await ask('pulse_market_list', { p_query: $('mkQ').value.trim() }); if (!r.listings) return put('mkList', `<div class="glass empty">${esc(why(r))}</div>`);
  listings = r.listings;
  put('mkList', listings.map(l => {
    const g = l.game, i = l.item || {}, name = g ? g.title : i.name || 'Item', src = https(g ? g.banner_url : i.image_url);
    const pic = i.kind === 'namestyle' ? styled(me.user, { name_data: i.data }) : src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : i.image_id ? `<img data-pic="${Number(i.image_id)}" alt="">` : letter(name);
    return `<article class="glass item"><div class="pic">${pic}</div><b>${esc(name)}</b><small>from ${esc((l.seller || {}).name || 'a player')}</small><button class="btn" data-buy="${Number(l.id)}" aria-label="Buy ${esc(name)} for ${cents(l.price_cents)}">${cents(l.price_cents)}</button></article>`;
  }).join('') || '<div class="glass empty">Nothing for sale right now.</div>');
}
$('mkForm').addEventListener('submit', e => { e.preventDefault(); $('mkQ').blur(); loadMarket(); });
$('mkList').addEventListener('click', e => {
  const b = e.target.closest('[data-buy]'), l = b && listings.find(x => x.id === Number(b.dataset.buy)); if (!l) return;
  if (!key) { toast('Turn on Pulse Guard first.'); return show('guard'); }
  const name = l.game ? l.game.title : l.item.name;
  sheet('Buy ' + name + '?', `${cents(l.price_cents)} from your Pulse balance. You have ${cents(home && home.balance_cents)}.`, '', 'Buy', async () => {
    const q = await ask('pulse_guard_ask', { p_act: 'buy', p_args: { id: l.id } }); if (q.result !== 'ok') return why(q);
    const a = await answer(q.id, true); if (a.result !== 'ok') return why(a);
    const r = await ask('pulse_guard_act', { p_ask: q.id }); if (r.result !== 'ok') return why(r);
    toast(name + ' is yours'); loadMarket(); refresh();
  });
});

/* ---------- News ---------- */
async function loadNews() {
  if (!shown['v-news']) put('v-news', '<h1>News</h1><div class="glass empty">Loading…</div>');
  let list;
  try { const r = await fetch(`${URL_}/rest/v1/pulse_news?select=id,title,body,image_url,created_at&published=is.true&order=created_at.desc&limit=20`, { headers: { apikey: KEY } }); list = r.ok ? await r.json() : null; } catch (e) { list = null; }
  if (!list) { if (!/<article/.test(shown['v-news'])) put('v-news', `<h1>News</h1><div class="glass empty">${ERR.offline}</div>`); return; }
  const bold = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const body = t => String(t || '').split(/\r?\n/).filter(x => x.trim()).map(x => /^\s*[-*] /.test(x) ? `<ul><li>${bold(x.replace(/^\s*[-*] /, ''))}</li></ul>` : `<p>${bold(x.replace(/^#+\s*/, ''))}</p>`).join('');
  put('v-news', '<h1>News</h1>' + (list.map(n => `<article class="glass post">${https(n.image_url) ? `<img src="${esc(n.image_url)}" alt="" loading="lazy">` : ''}<div><small>${esc(new Date(n.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }))}</small><h2>${esc(n.title)}</h2>${body(n.body)}</div></article>`).join('') || '<div class="glass empty">No news yet.</div>'));
}

/* ---------- You ---------- */
function drawMe() {
  const p = home ? home.me : { name: me.user };
  put('v-me', `<h1>You</h1><div class="glass meTop">${avatar({ ...p, online: false })}<div><h2>${styled(p.name || me.user, p.look)}</h2><p style="color:var(--muted)">@${esc(me.user)}</p></div></div>
    <div class="facts"><div class="glass"><b>${p.level === undefined ? '…' : Number(p.level)}</b><small>Pulse level</small></div><div class="glass"><b>${home ? cents(home.balance_cents) : '…'}</b><small>Balance</small></div></div>
    <div class="glass card"><h2>Your Pulse ID</h2><p style="color:var(--muted);user-select:all;-webkit-user-select:all;overflow-wrap:anywhere">${esc(me.pid)}</p></div>
    ${key ? '<button class="btn no" id="guardOff">Turn off Pulse Guard</button>' : ''}<button class="btn" id="signOut">Sign out</button><p class="note"><a href="${HELP}" target="_blank" rel="noopener">Report a problem</a></p>`);
}
$('v-me').addEventListener('click', e => {
  if (e.target.closest('#signOut')) sheet('Sign out?', key ? 'Pulse Guard stays on for your account. This phone keeps its key, so the codes are back when you sign in here again.' : 'You can sign in again at any time.', '', 'Sign out', async () => { signOut(); });
  if (e.target.closest('#guardOff')) sheet('Turn off Pulse Guard?', 'Your password alone will be enough to sign in, and you cannot buy or sell on the Market.', '', 'Turn off', async () => {
    const r = await ask('pulse_phone_unlink', { p_sig: await signature('unlink') }); if (r.result !== 'ok') return why(r);
    await store('readwrite', s => s.delete(me.pid)); key = null; if (home) home.linked = null; toast('Pulse Guard is off'); show('me');
  });
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (me && me.token) open_(); else showLogin();
