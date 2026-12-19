const REPO = 'ivke-dev/pulse-launcher-releases';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (d, opts) => new Date(d).toLocaleDateString('en-GB', opts || { day: 'numeric', month: 'long', year: 'numeric' });

/* The pulse line: flat, with one heartbeat per entry. beats: [{x: 0..1, size: 0..1, html}] */
function pulseLine(host, beats, { height, animate, onPick }) {
  const draw = () => {
    const w = host.clientWidth, base = height * .72, u = w < 640 ? 10 : 19;
    const peak = b => height * (.16 + .3 * b.size);
    let d = `M0 ${base}`;
    for (const b of beats) {
      const x = b.x * w, h = peak(b);
      d += ` H${x - 3.2 * u} l${u * .8} ${-height * .06} l${u * .8} ${height * .06} h${u * .4} l${u * .4} ${height * .07} L${x} ${base - h} L${x + u * .9} ${base + h * .42} L${x + u * 1.5} ${base} h${u * .6} l${u * .9} ${-height * .08} l${u * .9} ${height * .08}`;
    }
    d += ` H${w}`;
    const hits = onPick ? beats.map((b, i) => `<rect class="hit" data-i="${i}" x="${b.x * w - 4 * u}" y="0" width="${8 * u}" height="${height}"/>`).join('') : '';
    host.querySelector('svg').outerHTML = `<svg class="line${animate ? ' draw' : ''}" height="${height}" viewBox="0 0 ${w} ${height}" aria-hidden="true"><path d="${d}" pathLength="1"/>${hits}</svg>`;
    host.querySelectorAll('.tip').forEach(t => t.remove());
    beats.forEach(b => {
      const t = document.createElement('div');
      t.className = 'tip'; t.innerHTML = b.html;
      host.append(t);
      const half = t.offsetWidth / 2 + 12;       // keeps the label on the screen
      t.style.cssText = `left:${Math.min(Math.max(b.x * w, half), w - half)}px;top:${base - peak(b) - 54}px;--d:${(.3 + b.x * 1.5).toFixed(2)}s`;
    });
    if (onPick) host.querySelector('svg').onclick = e => { const r = e.target.closest('[data-i]'); if (r) onPick(+r.dataset.i); };
  };
  draw();
  let last = host.clientWidth;
  new ResizeObserver(() => { if (host.clientWidth !== last) { last = host.clientWidth; animate = false; draw(); } }).observe(host);
}

/* Release notes are simple Markdown: paragraphs, "- " lists and bold */
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '$1');
function notes(md) {
  const lines = (md || '').replace(/\r/g, '').split('\n').map(l => l.trim())
    .filter(l => l && !/^(\*\*|#+\s*)What.s new/i.test(l) && !/^Download \*\*PulseLauncherSetup/i.test(l));
  let html = '', list = false;
  for (const l of lines) {
    const item = /^[-*] (.*)/.exec(l);
    if (!!item !== list) { html += item ? '<ul>' : '</ul>'; list = !!item; }
    html += item ? `<li>${inline(item[1])}</li>` : `<p>${inline(l.replace(/^#+\s*/, ''))}</p>`;
  }
  return html + (list ? '</ul>' : '') || '<p>Fixes and small improvements.</p>';
}

/* Live list from GitHub. If it can't be reached: the copy saved with this site */
async function releases() {
  for (const url of [`https://api.github.com/repos/${REPO}/releases?per_page=100`, 'releases.json']) {
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      const list = (await r.json()).filter(x => !x.draft && !x.prerelease);
      if (list.length) return list;
    } catch (e) { /* try the next one */ }
  }
  return [];
}
const number = r => r.tag_name.replace(/^v/, '');

const allReleases = releases();       // the assistant reads it too
allReleases.then(list => {
  if (!list.length) return;
  const now = list[0], setup = now.assets.find(a => /setup\.exe$/i.test(a.name));
  if (setup) document.querySelectorAll('[data-download]').forEach(a => { a.href = setup.browser_download_url; });
  document.querySelectorAll('[data-meta]').forEach(m => { m.textContent = `Free. Version ${number(now)} from ${day(now.published_at)}${setup ? `, ${Math.round(setup.size / 1e6)} MB` : ''}. Windows 10 and 11, 64-bit.`; });
  if ($('latestVer')) {
    $('latestVer').textContent = number(now);
    $('latestWhen').textContent = 'Latest version, released ' + day(now.published_at);
    $('latestNotes').innerHTML = notes(now.body);
  }
  if ($('log')) {
    $('log').innerHTML = list.map((r, i) => `<article class="rel" id="${esc(r.tag_name)}"><div><h2>${esc(number(r))}</h2>
      <time datetime="${esc(r.published_at)}">${day(r.published_at)}</time>${i ? '' : '<span class="tag">Latest version</span>'}</div><div class="notes">${notes(r.body)}</div></article>`).join('');
    // One beat per day with releases: the more versions that day, the taller
    const days = [];
    for (const r of [...list].reverse()) {
      const key = new Date(r.published_at).toDateString(), d = days.find(x => x.key === key);
      if (d) { d.n++; d.last = r; } else days.push({ key, n: 1, last: r });
    }
    const shown = days.slice(innerWidth < 640 ? -3 : -8), most = Math.max(...shown.map(d => d.n));
    pulseLine($('beats'), shown.map((d, i) => ({ x: (i + .5) / shown.length, size: d.n / most,
      html: `<b>${day(d.last.published_at, { day: 'numeric', month: 'short' })}</b>${d.n > 1 ? d.n + ' versions' : esc(number(d.last))}` })),
      { height: 250, animate: true, onPick: i => $(shown[i].last.tag_name).scrollIntoView() });
    if (location.hash) { const el = $(location.hash.slice(1)); if (el) el.scrollIntoView(); }
  }
});

if ($('day')) pulseLine($('day'), [
  { x: .18, size: .25, html: '<b>Stardew Valley</b>08:10, 40 min' },
  { x: .52, size: .55, html: '<b>Hades II</b>13:30, 1h 15m' },
  { x: .83, size: 1, html: '<b>Valheim</b>20:05, 2h 30m' },
], { height: innerWidth < 640 ? 210 : 250, animate: true });

/* Tour tabs */
const tabs = [...document.querySelectorAll('[role=tab]')];
function pick(t, focus) {
  tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(x.getAttribute('aria-controls')).hidden = !on; });
  if (focus) t.focus();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t));
  t.addEventListener('keydown', e => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true); }
  });
});

/* iPhone or Android: on a phone the buttons open the app, on a computer they show how to get it */
if ($('phone')) {
  const ua = navigator.userAgent, mine = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : '';
  const choose = p => {
    document.querySelectorAll('[data-choose]').forEach(b => b.setAttribute('aria-pressed', b.dataset.choose === p));
    document.querySelectorAll('[data-steps]').forEach(l => { l.hidden = l.dataset.steps !== p; });
  };
  document.querySelectorAll('[data-choose]').forEach(b => b.addEventListener('click', () => choose(b.dataset.choose)));
  document.querySelectorAll('[data-phone]').forEach(a => a.addEventListener('click', e => {
    if (a.dataset.phone === mine) return;
    e.preventDefault(); choose(a.dataset.phone); $('phone').scrollIntoView();
  }));
  if (mine) {
    choose(mine); document.body.classList.add('on-phone');
    document.querySelectorAll('[data-steps] li:first-child').forEach((li, i) => { li.innerHTML = `Open the app with the button below, in <b>${i ? 'Chrome' : 'Safari'}</b>.`; });
  }
}

/* Points: 100 for every 30 minutes */
if ($('hours')) {
  const range = $('hours'), update = () => {
    const h = +range.value, week = h * 200;
    range.style.setProperty('--p', (h - range.min) / (range.max - range.min) * 100 + '%');
    $('hoursText').textContent = h === 1 ? '1 hour' : h + ' hours';
    $('pts').textContent = week.toLocaleString('en-US');
    document.querySelectorAll('[data-price]').forEach(el => {
      const days = Math.ceil(el.dataset.price / week * 7);
      el.textContent = days === 1 ? 'Yours in a day' : `Yours in ${days} days`;
    });
  };
  range.addEventListener('input', update); update();
}
