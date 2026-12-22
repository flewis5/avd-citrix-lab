// ---- app.js ----
// ================= UTILITIES =================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ICONS = {
  start: 'M4 11l8-7 8 7v9H4z M10 20v-6h4v6',
  basics: 'M12 3l9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5 M3 16.5l9 4.5 9-4.5',
  design: 'M3 4h18v12H3z M8 20h8 M12 16v4 M7 8h4 M7 11h7',
  choose: 'M12 4v16 M7 20h10 M5 7h14 M5 7l-3 7h6z M19 7l-3 7h6z',
  lockdown: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
  console: 'M3 4h18v14H3z M3 8h18 M7 12h4 M7 15h7 M15 12h2',
  script: 'M3 5h18v14H3z M7 10l3 2-3 2 M12 15h5',
  costs: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M15 8.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.3 0 3 6 1.7 6 4.6 0 1.4-1.3 2.4-3 2.4-1.4 0-2.6-.6-3.2-1.6 M12 5.5V7 M12 17v1.5',
  missions: 'M5 21V4 M5 4h11l-2 4 2 4H5',
  academy: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 21V5 M8 7h7',
  interview: 'M4 4h16v12H8l-4 4z M8 9h8 M8 12h5',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  cloud: 'M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.3 9.3 4.4 4.4 0 0 0 7 18z',
  shield: 'M12 3l8 3v6c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V6z',
  server: 'M4 4h16v6H4z M4 14h16v6H4z M8 7h.01 M8 17h.01 M12 7h4 M12 17h4',
  disk: 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3z M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6',
  lock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4',
  copy: 'M8 8h12v12H8z M4 16V4h12',
  check: 'M5 12l5 5 9-10',
  user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2 20a7 7 0 0 1 14 0 M16 4a3.5 3.5 0 0 1 0 7 M18 13.5a6.5 6.5 0 0 1 4 6.5',
  laptop: 'M5 5h14v10H5z M2 19h20l-2-4H4z',
  alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2',
  play: 'M7 4l12 8-12 8z',
  refresh: 'M20 11a8 8 0 0 0-14.9-3.9 M4 4v4h4 M4 13a8 8 0 0 0 14.9 3.9 M20 20v-4h-4',
  key: 'M14 10a4 4 0 1 0-1.2 2.8L20 20 M17 17l2-2 M15 15l2-2',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  folder: 'M3 6h7l2 2h9v11H3z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  print: 'M7 9V4h10v5 M5 9h14v8h-3 M8 17H5 M8 14h8v6H8z',
  usb: 'M9 3h6v6H9z M7 9h10v8a5 5 0 0 1-10 0z M10 5h.01 M14 5h.01'
};
const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k] || ''}"/></svg>`;

let toastT = null;
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); }
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="scrim" data-a="closeModal"></div><div class="dialog" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = m.querySelector('button,input,select'); if (f) f.focus(); }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
async function copyText(txt) { try { await navigator.clipboard.writeText(txt); toast('Copied to the clipboard'); } catch (e) { toast('Copy was blocked here. Select the text and copy it yourself.'); } }
const topLevel = (() => { try { return window.self === window.top; } catch (e) { return false; } })();
// Saving files: inside the Claude artifact viewer the page asks the downloads capability; opened on its own (GitHub Pages, a local file) it uses a normal download link.
let DL = null;
try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(d => { if (d) { DL = d; if (S.tab === 'lockdown') render(); } }).catch(() => { }); } catch (e) { }
const viewerOk = name => /\.(md|txt|json|csv)$/i.test(name);
function canSave(name) { return (!!DL && viewerOk(name)) || topLevel; }
function download(name, text) {
  if (DL && viewerOk(name)) {
    DL.save({ filename: name, data: text }).then(r => { if (r && r.status === 'saved') toast('Saved ' + name); }).catch(e => {
      const c = e && e.code;
      if (c === 'declined') return;
      if (c === 'rate_limited') { toast('A save is already waiting for you. Try again in a moment.'); return; }
      if (c === 'too_large' || c === 'bad_request' || c === 'transform_error') { toast('That file could not be saved. Use Copy.'); return; }
      DL = null; render();
      toast(c === 'host_unavailable' ? 'This app cannot save files. Open the lab in a browser, or use Copy.' : 'Saving is not available here. Use Copy.');
    });
    return;
  }
  if (!topLevel) { toast('Download is not available here. Use Copy.'); return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { toast('Download is not available here. Use Copy.'); }
}

// ================= STATE =================
const KEY = 'avdlab:v1';
function freshState() {
  const c = detectCountry();
  return { tab: 'start', country: c, cur: COUNTRIES[c].cur, fx: PRICE_META.fx,
    design: Object.assign({}, DESIGN_DEFAULT), cost: { lic: 0, cx: PRICES.citrix },
    lock: { v: {}, plat: 'avd', preset: 'open', why: {}, out: 'rdp' },
    ch: { a: {}, scen: null },
    con: { p: 'pool', sec: 0, forms: {}, show: {}, checked: false, phase: {}, act: {} },
    term: { track: 'build', shell: 'ps', lines: [], env: {}, ran: {}, hist: [], hi: -1 },
    mission: null, missionsDone: {}, tickets: {}, quiz: {}, iv: {}, mod: 'm1', ivTopic: 'all', done: {}, hint: {}, solShown: {},
    mLevel: 'all', mHide: false, tLevel: 'all', tProv: 'all', tHide: false,
    bg: 'default', bgCustom: '#0f7c8b', bx: { i: 0 } };
}
let S = freshState();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw); const f = freshState(); S = Object.assign(f, v);
      S.design = Object.assign({}, DESIGN_DEFAULT, v.design || {}); S.cost = Object.assign(f.cost, v.cost || {});
      S.lock = Object.assign(f.lock, v.lock || {}); S.ch = Object.assign(f.ch, v.ch || {});
      S.con = Object.assign(f.con, v.con || {}); S.term = Object.assign(f.term, v.term || {}); S.bx = Object.assign(f.bx, v.bx || {});
    }
  } catch (e) { /* storage may be unavailable */ }
  try { if (window.claude && window.claude.hot && window.claude.hot.data && window.claude.hot.data.S) S = Object.assign(S, window.claude.hot.data.S); } catch (e) { }
}
let saveT = null;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { const c = Object.assign({}, S, { term: Object.assign({}, S.term, { lines: S.term.lines.slice(-250) }) }); localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } }, 250); }
try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ S })); } catch (e) { }

// ================= COUNTRY AND MONEY =================
function detectCountry() { try { return /^America\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 'us' : 'uk'; } catch (e) { return 'uk'; } }
const CTRY = () => COUNTRIES[S.country] || COUNTRIES.uk;
const sym = () => S.cur === 'GBP' ? '£' : '$';
const toLocal = usd => S.cur === 'GBP' ? usd * S.fx : usd;
function money(usd, small) {
  const v = toLocal(usd);
  if (small) return sym() + (v < 1 ? v.toFixed(4).replace(/0+$/, '') : v.toFixed(2));
  if (Math.abs(v) >= 1000) return sym() + Math.round(v).toLocaleString('en-GB');
  return sym() + v.toFixed(2);
}
const roundMoney = usd => sym() + Math.round(toLocal(usd)).toLocaleString('en-GB');
const hh = h => String(((h % 24) + 24) % 24).padStart(2, '0') + ':00';
// Country words in briefs and tickets: {where}, {rg}, {azName}, {m:22/25} (£22 in the UK, $25 in the US) and so on.
function loc(s) {
  if (s == null || String(s).indexOf('{') < 0) return s;
  const C = CTRY();
  const v = { where: C.where, city2: C.city2, site: C.site, rg: C.rg, law: C.law, tz: C.tz, tzShort: C.tzShort, azRegion: C.az.region, azName: C.az.name, azPair: C.az.pairName, dom: C.dom, abroad: C.abroad, short: C.short };
  return String(s).replace(/\{(\w+)(?::(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?))?\}/g, (all, k, uk, us) => {
    if (k === 'm' && uk) { const n = C.key === 'us' ? us : uk; return (C.cur === 'GBP' ? '£' : '$') + (n.indexOf('.') >= 0 ? (+n).toFixed(2) : n); }
    return v[k] != null ? v[k] : all;
  });
}

// ================= PROGRESS =================
function modDone(m) { return m.quiz.every((q, i) => S.quiz[m.id + ':' + i] === q.a); }
function progress() {
  const items = [S.done.basics, S.done.designed, S.done.chose, S.done.locked, S.done.costs].concat(CON_ORDER.map(p => S.done['con:' + p]), TRACK_ORDER.map(t => S.done['term:' + t]), MODULES.map(modDone));
  const md = MISSIONS.filter(m => S.missionsDone[m.id]).length; const ts = TICKETS.filter(t => S.tickets[t.id] === 'solved').length;
  return Math.round(100 * (items.filter(Boolean).length + 10 * md / MISSIONS.length + 8 * ts / TICKETS.length) / (items.length + 18));
}

// ================= SHELL =================
const TABS = [['start', 'Start here'], ['basics', 'VDI basics'], ['design', 'Design and size'], ['choose', 'AVD or Citrix?'], ['lockdown', 'Lockdown'], ['console', 'Console lab'], ['script', 'Script lab'], ['costs', 'Costs'], ['missions', 'Missions'], ['trouble', 'Troubleshooting'], ['videos', 'Videos'], ['handbook', 'Handbook'], ['academy', 'Academy'], ['interview', 'Interview prep']];
const VIEWS = {};
const after = [];
// Extra handlers for the shared add-ons (videos, handbook, troubleshooting): each returns true when it handled the event.
const ON_CHANGE = [], ON_INPUT = [], ON_KEY = [];
const BGS = [['default', 'Default', '#ffffff'], ['sky', 'Sky', '#3b82f6'], ['mint', 'Mint', '#10b981'], ['sand', 'Sand', '#d4a017'], ['lilac', 'Lilac', '#8b5cf6'], ['rose', 'Rose', '#f43f5e'], ['slate', 'Slate', '#64748b']];
const HEX = /^#[0-9a-f]{6}$/i;
function applyBg() {
  const r = document.documentElement;
  const k = S.bg === 'custom' || BGS.some(b => b[0] === S.bg) ? S.bg : 'default';
  r.setAttribute('data-bg', k);
  if (k === 'custom' && HEX.test(S.bgCustom || '')) r.style.setProperty('--tint', S.bgCustom); else r.style.removeProperty('--tint');
  $$('.bgsw .sw').forEach(b => { const on = (b.dataset.c || 'custom') === k; b.classList.toggle('on', on); if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', on); });
}
function renderTop() {
  applyBg();
  const pc = progress();
  $('#ring').style.setProperty('--p', pc); $('#ring span').textContent = pc + '%';
  $('#ring').setAttribute('aria-label', 'Progress ' + pc + ' per cent');
  $$('.curseg button').forEach(b => { const on = b.dataset.c === S.country; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const md = MISSIONS.filter(m => S.missionsDone[m.id]).length;
  $('#tabs').innerHTML = TABS.map(([id, l]) => `<button role="tab" class="${S.tab === id ? 'on' : ''}" data-a="tab" data-t="${id}" aria-selected="${S.tab === id}">${icon(id)}${l}${id === 'missions' ? ` <i class="badge ${md ? 'ok' : ''}">${md}/${MISSIONS.length}</i>` : ''}</button>`).join('');
}
function fixDesign() {
  const d = S.design; d.start = clamp(Math.round(+d.start || 8), 1, 20); d.end = clamp(Math.round(+d.end || 18), d.start + 2, 23);
  if (!WORK[d.work]) d.work = 'medium'; if (!PATTERNS[d.pat]) d.pat = 'office'; if (!['pooled', 'personal'].includes(d.pool)) d.pool = 'pooled';
}
function render() {
  const ae = document.activeElement; const fid = ae && ae.id; let selr = null;
  try { if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') && typeof ae.selectionStart === 'number') selr = [ae.selectionStart, ae.selectionEnd]; } catch (e) { }
  fixDesign(); evalMission();
  renderTop();
  const v = $('#view'); v.dataset.tab = S.tab;
  v.innerHTML = (VIEWS[S.tab] || VIEWS.start)();
  while (after.length) { try { after.shift()(); } catch (e) { console.error(e); } }
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus({ preventScroll: true }); if (selr) try { el.setSelectionRange(selr[0], selr[1]); } catch (e) { } } }
  save();
}
function go(tab) { S.tab = tab; try { if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab); } catch (e) { } render(); window.scrollTo({ top: 0 }); }

// ================= START =================
VIEWS.start = () => {
  const pc = progress(); const C = CTRY(); const r = designCalc(S.design, C);
  const anyCon = CON_ORDER.some(p => S.done['con:' + p]); const anyTerm = TRACK_ORDER.some(t => S.done['term:' + t]);
  const path = [
    ['basics', 'Learn the basics', 'VDI, multi-session, host pools, FSLogix and how a connection works, in plain English.', S.done.basics],
    ['design', 'Design and size a pool', 'Users, workload and hours in; hosts, a 24-hour autoscale chart and the bill out.', S.done.designed],
    ['choose', 'AVD or Citrix?', 'A decision tool, a side-by-side comparison and the cases where Citrix wins.', S.done.chose],
    ['lockdown', 'Lock it down', 'Build a policy set, then throw leak tests and help desk calls at it.', S.done.locked],
    ['console', 'Build it in the console lab', 'Host pool, scaling plan, FSLogix, Conditional Access, Intune and Citrix DaaS.', anyCon],
    ['script', 'Script it', 'Az PowerShell to build and run AVD, lock down the image, and the Citrix SDK.', anyTerm],
    ['costs', 'Check the costs', 'Always on, autoscale, personal desktops and Citrix, side by side.', S.done.costs],
    ['missions', 'Take on missions', 'Fifty client briefs and twenty fault tickets.', Object.keys(S.missionsDone).length > 0],
    ['trouble', 'Troubleshoot real faults', 'Twelve cases on simulated AVD and Citrix estates: read the logs, find the cause, fix it.', !!(S.trb && S.trb.c && Object.values(S.trb.c).some(x => x && x.done))],
    ['videos', 'Watch the videos', 'Explainers, a walkthrough of every console screen, and a fix-it video for every fault.', !!(S.vid && Object.keys(S.vid.watched || {}).length)],
    ['handbook', 'Keep the handbook open', 'PowerShell, ports, FSLogix settings, error messages and playbooks for AVD and Citrix.', !!(S.done['handbook:avd'] || S.done['handbook:citrix'])],
    ['academy', 'Learn and revise', 'Seven short modules, quizzes and interview prep.', MODULES.some(modDone)]];
  return `<div class="page">
  <section class="hero">
    <div>
      <h1>Azure Virtual Desktop, multi-session hosts and Citrix: design, lock down and run them</h1>
      <p class="lede">Size a pool of Windows 11 multi-session hosts, watch autoscale through a working day, decide when Citrix earns its place, and build a lockdown policy that stops data leaving without flooding the help desk.</p>
      <div class="gprog" aria-hidden="true"><span style="width:${pc}%"></span></div>
      <p class="muted">${pc}% of the lab complete. Your progress stays in this browser.</p>
      <p class="muted">Set for the ${C.label}: ${C.az.name}, prices in ${S.cur === 'GBP' ? 'pounds' : 'dollars'}. <button class="linkb" data-a="country" data-c="${C.key === 'uk' ? 'us' : 'uk'}">Switch to the ${C.key === 'uk' ? 'US' : 'UK'}</button></p>
      <div class="row" style="margin-top:12px"><button class="b primary" data-a="tab" data-t="design">${icon('design')} Design a host pool</button><button class="b" data-a="tab" data-t="basics">New to VDI? Start with the basics</button><button class="b" data-a="tab" data-t="lockdown">Lock it down</button></div>
    </div>
    <div>${archFigure('hero', { mode: 'avd', hi: [], users: Math.min(r.peak, 99), hosts: Math.min(r.total, 4), sess: r.sess, caption: 'How Azure Virtual Desktop fits together. Microsoft runs the service at the top; the hosts, profiles and identity are yours. Hosts only ever connect outbound.' })}</div>
  </section>
  <section class="block"><h2>Your path</h2><p class="sub">Work through in order, or jump in anywhere.</p>
    <div class="path">${path.map((p, i) => `<button class="pcard ${p[3] ? 'done' : ''}" data-a="tab" data-t="${p[0]}"><span class="pn">${p[3] ? '✓' : i + 1}</span><b>${p[1]}</b><span>${p[2]}</span></button>`).join('')}</div></section>
  <section class="block two">
    <div class="panel"><h2>New to VDI? Think hot-desking</h2>
      <p class="like"><b>Think of it like this.</b> A single-session desktop is a private office: one person, one room, paid for all day. A multi-session host is a well-run hot-desking floor: many people share the space, everyone brings their own locker (their FSLogix profile), and the building manager opens more floors only when people arrive.</p>
      <div class="rule5">${[['1', 'Microsoft runs the service', 'Gateway, broker and feed.'], ['2', 'You run the hosts', 'Windows 11 multi-session VMs.'], ['3', 'Profiles follow users', 'FSLogix on Azure Files.'], ['4', 'Autoscale saves money', 'Hosts off when nobody needs them.'], ['5', 'Lockdown keeps data in', 'Clipboard, drives, printers, screenshots.']].map(x => `<div><b>${x[0]}</b><span><strong>${x[1]}</strong>${x[2]}</span></div>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="b primary" data-a="tab" data-t="basics">Read VDI basics: about 12 minutes</button></div>
    </div>
    <div class="panel"><h2>What you need</h2>
      <p class="muted">Nothing to install to use this lab. To try the real thing from your own PC:</p>
      <div class="grid3" style="grid-template-columns:minmax(0,1fr)">
        <div class="tool"><b>${icon('laptop')} Windows App (the client)</b><code>winget install --id 9N1F85V9T8BN --source msstore</code></div>
        <div class="tool"><b><span class="pdot azure"></span> Az PowerShell with the AVD module</b><code>Install-Module Az -Scope CurrentUser</code><br><code>Get-Command -Module Az.DesktopVirtualization</code></div>
        <div class="tool"><b>${icon('server')} Citrix Workspace app and the DaaS PowerShell SDK</b><code>winget install -e --id Citrix.Workspace</code><br><span class="muted">The Remote PowerShell SDK installer is on the Citrix downloads site.</span></div>
      </div>
      <p class="muted" style="margin-top:10px">Studying for a certificate? AZ-140 (Azure Virtual Desktop Specialty) covers everything in the Design, Lockdown, Console and Script tabs.</p>
    </div>
  </section>
  <section class="block"><h2>Free and cheap ways to practise</h2><p class="sub">Terms change, so check them before you sign up, and set a budget alert on day one.</p>
    <div class="cards">
      <div class="card"><h3><span class="pdot azure"></span> Azure free account</h3><p>Credit for the first 30 days: enough for a host pool with one D4s v5 host running a few hours a day.</p></div>
      <div class="card"><h3>${icon('clock')} One small host, switched off</h3><p>A single host with a scaling plan and Start VM on Connect costs little: you pay mainly for the OS disk when it is off.</p></div>
      <div class="card"><h3>${icon('shield')} Practise the lockdown</h3><p>Every lockdown setting here is a registry value or Intune setting you can try on one host and test with Windows App.</p></div>
      <div class="card"><h3>${icon('server')} Citrix</h3><p>Ask a Citrix partner about a trial or lab licences. Citrix Tech Zone has free architecture guides and labs.</p></div>
    </div>
    <p class="muted" style="margin-top:10px">Prices here are ${C.adj} list prices checked on ${PRICE_META.checked}${S.cur === 'GBP' ? ', converted at £' + S.fx.toFixed(2) + ' to the dollar' : ', in US dollars'}. ${C.tax} Windows 11 multi-session hosts are billed at Linux compute rates because the users' licences cover Windows. Estimates only: confirm in the Azure pricing calculator.</p></section>
  </div>`;
};

// ================= DESIGN =================
function capLine(r) {
  const c = r.cap, W = r.W, Z = r.Z, d = S.design;
  if (!r.pooled) return `One desktop per person: ${esc(Z.name)} gives each user ${Z.vcpu} vCPUs and ${Z.ram} GB of memory${Z.vram ? ' and ' + Z.vram + ' GB of GPU memory' : ''}.`;
  const part = (k, t) => `<span class="${c.by === k ? 'lim' : ''}">${t}</span>`;
  return `${part('CPU', `CPU allows <b>${c.cpu}</b> (${W.upv} users per vCPU × ${Z.vcpu} vCPUs, less ${d.head}% headroom)`)}; ${part('memory', `memory allows <b>${c.mem}</b> ((${Z.ram} GB − 4 GB for Windows) ÷ ${W.ram} GB a user)`)}${c.gpu < Infinity ? '; ' + part('GPU memory', `GPU memory allows <b>${c.gpu}</b> (${Z.vram} GB ÷ ${W.vram} GB a user)`) : ''}. The host can carry <b>${c.rec}</b>, limited by ${c.by}.`;
}
function designSummary(r) {
  const d = S.design, C = CTRY();
  const rows = r.pooled ? [['Host pool type', 'Pooled'], ['Load balancing', d.auto ? 'Set by the scaling plan (breadth-first in ramp-up, depth-first off-peak)' : 'Breadth-first'], ['Max session limit', String(r.sess)], ['Session hosts', r.total + ' × ' + r.Z.name], ['Image', d.os === 'server' ? 'Windows Server 2025 Datacenter' : 'Windows 11 Enterprise multi-session + Microsoft 365 apps'], ['OS disk', (d.disk === 'premium' ? 'Premium SSD (P10)' : 'Standard SSD (E10)') + ', 128 GiB'], ['FSLogix share', 'Azure Files premium, ' + r.profGB + ' GiB'], ['Scaling plan', d.auto ? `Ramp-up ${hh(d.start - 1)}, peak ${hh(d.start)}, ramp-down ${hh(d.end)}, off-peak ${hh(Math.min(23, d.end + 2))}, ${C.azTz}` : 'None'], ['Start VM on Connect', d.svmoc ? 'Yes' : 'No']]
    : [['Host pool type', 'Personal, automatic assignment'], ['Desktops', r.total + ' × ' + r.Z.name], ['Image', 'Windows 11 Enterprise + Microsoft 365 apps'], ['Autoscale for personal desktops', d.auto ? 'Yes: stop after users disconnect' : 'No'], ['Start VM on Connect', d.svmoc ? 'Yes' : 'No']];
  return `<div class="kv">${rows.map(x => `<span>${esc(x[0])}</span><b>${esc(x[1])}</b>`).join('')}</div>`;
}
VIEWS.design = () => {
  const d = S.design, C = CTRY(); const r = designCalc(d, C); const pooled = r.pooled;
  const num = (k, label, min, max, step, unit, help) => `<label class="qrow"><span>${label}</span><div><div class="row" style="flex-wrap:nowrap"><input type="number" id="d-${k}" data-b="design.${k}" data-n value="${d[k]}" min="${min}" max="${max}" step="${step}" inputmode="decimal" style="max-width:120px"><span class="muted">${unit}</span></div>${help ? `<small class="muted">${help}</small>` : ''}</div></label>`;
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(d[k]) === String(v) ? 'on' : ''}" data-a="dSet" data-k="${k}" data-v="${v}" aria-pressed="${String(d[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  const hours = (k, from, to) => `<select id="d-${k}" data-b="design.${k}" data-n style="width:auto">${Array.from({ length: to - from + 1 }, (x, i) => from + i).map(h => `<option value="${h}" ${+d[k] === h ? 'selected' : ''}>${hh(h)}</option>`).join('')}</select>`;
  const sizeSel = (k, list) => `<select id="d-${k}" data-b="design.${k}">${list.map(s => `<option value="${s[0]}" ${d[k] === s[0] ? 'selected' : ''}>${s[1]}: ${s[3]} vCPU, ${s[4]} GB${s[5] ? ', ' + s[5] + ' GB GPU' : ''}, ${money(C.p[s[0]], 1)}/h</option>`).join('')}</select>`;
  const chk = (k, l, sub) => `<label class="tog"><input type="checkbox" data-b="design.${k}" ${d[k] ? 'checked' : ''}><span><b>${l}</b><small>${sub}</small></span><span></span></label>`;
  return `<div class="page">
    ${missionBar()}
    <div class="bhead"><div><h1>Design and size a host pool</h1><p class="sub">Tell the planner who the users are and when they work. It sizes the hosts with Microsoft's users-per-vCPU guidance and a memory check, runs a scaling plan through a working day and prices the result.</p></div><span class="pill info">${C.az.name}, ${S.cur === 'GBP' ? 'pounds' : 'dollars'}</span></div>
    <div class="dsum"><span><b>${r.total}</b> ${pooled ? 'hosts' : 'desktops'}</span><span><b>${r.sess}</b> a host</span><span><b>${money(r.perUser)}</b> a user</span><button class="b sm" data-a="dJump">See the results</button></div>
    <div class="split">
      <section class="panel sticky"><h2>The users</h2>
        <div class="qa" style="margin-top:12px">
          ${num('users', 'Users', 1, 5000, 1, 'named users')}
          ${num('conc', 'Signed in at peak', 10, 100, 5, '% of them')}
          <div class="qrow"><span>Workload</span><div>${seg('work', Object.entries(WORK).map(([k, w]) => [k, w.t]))}<small class="muted">${esc(r.W.who)}. ${r.W.vram ? 'Needs about ' + r.W.vram + ' GB of GPU memory each.' : WORK[d.work].upv + ' users per vCPU at most.'}</small></div></div>
          <div class="qrow"><span>Working pattern</span><div>${seg('pat', Object.entries(PATTERNS).map(([k, p]) => [k, p.t]))}<small class="muted">${esc(PATTERNS[d.pat].s)}</small></div></div>
          <div class="qrow"><span>Working day</span><div class="row" style="flex-wrap:nowrap">${hours('start', 1, 20)}<span class="muted">to</span>${hours('end', d.start + 2, 23)}</div></div>
        </div>
        <h2 style="margin-top:18px">The hosts</h2>
        <div class="qa" style="margin-top:12px">
          <div class="qrow"><span>Desktop type</span><div>${seg('pool', [['pooled', 'Pooled (shared)'], ['personal', 'Personal (one each)']])}</div></div>
          ${pooled ? `<label class="qrow"><span>Host size</span>${sizeSel('size', SIZES)}</label>
          ${num('maxs', 'Max session limit', 0, 200, 1, 'users a host', '0 = what the host can carry (' + r.cap.rec + ')')}
          ${num('head', 'Headroom', 0, 50, 5, '% of the CPU kept free')}
          <label class="qrow"><span>Operating system</span><select id="d-os" data-b="design.os"><option value="win11" ${d.os === 'win11' ? 'selected' : ''}>Windows 11 Enterprise multi-session</option><option value="server" ${d.os === 'server' ? 'selected' : ''}>Windows Server 2025 (RDS)</option></select></label>`
    : `<label class="qrow"><span>Desktop size</span>${sizeSel('psize', SIZES)}</label>`}
          <div class="qrow"><span>OS disk</span>${seg('disk', [['premium', 'Premium SSD'], ['standard', 'Standard SSD']])}</div>
          ${pooled ? num('prof', 'Profile size', 2, 100, 1, 'GB a user (FSLogix)') : ''}
        </div>
        <div class="togs" style="margin-top:12px">
          ${pooled ? chk('spare', 'Add a spare host', 'N+1: one failure or reboot does not leave people without a desktop.') : ''}
          ${chk('auto', pooled ? 'Scaling plan (autoscale)' : 'Autoscale for personal desktops', pooled ? 'Starts hosts before people arrive and stops them as they leave.' : 'Stops each desktop after the user disconnects.')}
          ${chk('svmoc', 'Start VM on Connect', 'The first person to connect starts a host, so nothing runs when nobody needs it.')}
        </div>
        ${pooled && d.auto ? `<details class="costd" style="margin-top:10px"><summary>Scaling plan settings</summary><div class="qa" style="margin-top:10px">
          ${num('rampMin', 'Ramp-up minimum', 0, 100, 5, '% of hosts on')}${num('rampThr', 'Ramp-up and peak threshold', 10, 100, 5, '% capacity used')}
          ${num('downMin', 'Ramp-down minimum', 0, 100, 5, '% of hosts on')}${num('downThr', 'Ramp-down and off-peak threshold', 10, 100, 5, '% capacity used')}</div>
          <p class="muted">When the sessions on running hosts pass the threshold, autoscale starts another host. Peak uses the ramp-up threshold; off-peak uses the ramp-down one.</p></details>` : ''}
      </section>
      <section>
        <div class="meter"><div><dt>${pooled ? 'Session hosts' : 'Personal desktops'}</dt><dd>${r.total}${pooled && d.spare ? ' <small>incl. 1 spare</small>' : ''}</dd></div><div><dt>${pooled ? 'Users a host' : 'Users each'}</dt><dd>${r.sess}</dd></div><div><dt>A month</dt><dd>${roundMoney(r.total$)}</dd></div><div><dt>A user a month</dt><dd>${money(r.perUser)}</dd></div></div>
        <p class="capl">${capLine(r)}</p>
        ${r.flags.length ? `<ul class="checks" style="margin-top:8px">${r.flags.map(f => `<li class="${f[0] === 'bad' ? '' : f[0] === 'warn' ? 'warn' : 'ok'}">${esc(f[1])}</li>`).join('')}</ul>` : '<div class="status ok">No problems found. Load test with real users before go-live.</div>'}
        <h2 style="margin-top:18px" id="dres">A working day</h2><p class="sub">${pooled ? `Peak: ${r.peak} people signed in, ${r.hostsPeak} host${r.hostsPeak > 1 ? 's' : ''} needed${d.spare ? ' plus the spare' : ''}.` : `Peak: ${r.peak} desktops in use.`} ${d.auto ? 'Bars show what autoscale keeps running each hour.' : 'Without autoscale, every host runs all day and night.'}</p>
        ${dayChart(r, d)}
        <h2 style="margin-top:18px">Monthly bill</h2>
        <table class="bill"><tbody>
          <tr><td><b>Compute</b><small>${Math.round(r.hostHours).toLocaleString('en-GB')} host hours × ${money(r.price, 1)}${d.os === 'server' && pooled ? ', plus the Windows Server charge' : ' (Linux rate: Windows comes with the users\' licences)'}</small></td><td class="n">${money(r.compute)}</td></tr>
          <tr><td><b>OS disks</b><small>${r.total} × ${d.disk === 'premium' ? 'P10 Premium SSD' : 'E10 Standard SSD'}, billed even when hosts are off</small></td><td class="n">${money(r.disks)}</td></tr>
          ${pooled ? `<tr><td><b>FSLogix profiles</b><small>${r.profGB.toLocaleString('en-GB')} GiB of Azure Files premium (users × ${d.prof} GB + 20%)</small></td><td class="n">${money(r.files)}</td></tr>` : ''}
          <tr><td><b>Data out</b><small>About ${Math.round(r.egressGB).toLocaleString('en-GB')} GB of screen updates to users, first 100 GB free</small></td><td class="n">${money(r.egress)}</td></tr>
          <tr class="best"><td><b>Total</b><small>${money(r.perUser)} a user</small></td><td class="n"><b>${money(r.total$)}</b></td></tr></tbody></table>
        <p class="muted">Licences are not included: Microsoft 365 E3, E5, F3 or Business Premium already cover AVD access. Add Citrix or external-user pricing on the Costs tab.</p>
        <h2 style="margin-top:18px">What you would build</h2>${designSummary(r)}
        <div class="row" style="margin-top:14px"><button class="b primary" data-a="tab" data-t="lockdown">${icon('lockdown')} Next: lock it down</button><button class="b" data-a="tab" data-t="costs">Compare options in Costs</button><button class="b" data-a="dToCon">Build it in the console lab</button><button class="b ghost" data-a="dReset">Reset the design</button></div>
      </section>
    </div></div>`;
};

// ================= COSTS =================
function costRows() {
  const C = CTRY(); const base = Object.assign({}, S.design, { pool: 'pooled' }); const lic = +S.cost.lic || 0; const cx = +S.cost.cx || 0;
  const mk = (id, name, sub, over, extra) => { const d = Object.assign({}, base, over); const r = designCalc(d, C); const res = extra && extra.res ? r.compute * PRICE_META.res1 / 100 : 0; const licT = r.users * (lic + (extra && extra.cx ? cx : 0));
    const total = r.total$ - res + licT; return { id, name, sub, r, compute: r.compute - res, store: r.disks + r.files, egress: r.egress, lic: licT, total, per: total / r.users, cx: !!(extra && extra.cx) }; };
  return [
    mk('always', 'Pooled, running 24/7', 'No scaling plan', { auto: false, svmoc: false }),
    mk('reserved', 'Pooled, 24/7 on a 1-year reservation', 'About ' + PRICE_META.res1 + '% off compute, paid whether used or not', { auto: false, svmoc: false }, { res: true }),
    mk('auto', 'Pooled with a scaling plan', 'One host stays on at quiet times', { auto: true, svmoc: false }),
    mk('svmoc', 'Pooled, scaling plan and Start VM on Connect', 'Nothing runs when nobody is connected', { auto: true, svmoc: true }),
    mk('personal', 'Personal desktops, off when idle', 'One ' + SIZE(S.design.psize).name + ' each, with Start VM on Connect', { pool: 'personal', auto: true, svmoc: true }),
    mk('citrix', 'Citrix DaaS on the same hosts', 'Scaling plan and Start VM on Connect, plus a Citrix licence for each user', { auto: true, svmoc: true }, { cx: true })];
}
VIEWS.costs = () => {
  S.done.costs = true; const d = S.design, C = CTRY(); const rows = costRows(); const best = rows.filter(x => !x.cx).reduce((a, b) => b.total < a.total ? b : a);
  const num = (k, label, min, max, step, unit, path) => `<label class="f"><span>${label}</span><div class="row" style="flex-wrap:nowrap"><input type="number" id="co-${k}" data-b="${path || 'design.' + k}" data-n value="${path ? S.cost[k] : d[k]}" min="${min}" max="${max}" step="${step}" inputmode="decimal"><small class="nw">${unit}</small></div></label>`;
  return `<div class="page">
    <div class="bhead"><div><h1>What will it cost?</h1><p class="sub">The same users priced six ways. Compute is the big line, and the scaling plan is the big saving. Inputs are shared with the Design tab.</p></div><span class="pill info">${C.label}, prices checked ${PRICE_META.checked}</span></div>
    <section class="panel"><h2>Inputs</h2>
      <div class="cin">
        ${num('users', 'Users', 1, 5000, 1, 'named')}${num('conc', 'Signed in at peak', 10, 100, 5, '%')}
        <label class="f"><span>Workload</span><select data-b="design.work" id="co-work">${Object.entries(WORK).map(([k, w]) => `<option value="${k}" ${d.work === k ? 'selected' : ''}>${w.t}</option>`).join('')}</select></label>
        <label class="f"><span>Pooled host size</span><select data-b="design.size" id="co-size">${SIZES.map(s => `<option value="${s[0]}" ${d.size === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></label>
        <label class="f"><span>Personal desktop size</span><select data-b="design.psize" id="co-psize">${SIZES.map(s => `<option value="${s[0]}" ${d.psize === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></label>
        ${num('lic', 'Extra licence per user', 0, 100, 1, 'USD a month', 'cost.lic')}${num('cx', 'Citrix licence per user', 0, 100, 1, 'USD a month', 'cost.cx')}
      </div>
      <p class="muted" style="margin-top:8px">Extra licence: leave at 0 if users have Microsoft 365 E3, E5, F3 or Business Premium. Citrix is sold through partners on quote: reports put it at about $25 to $40 a user a month, with a 100-user minimum for direct customers. Put your own quote in.</p>
    </section>
    <section class="block" style="margin-top:18px"><p class="findh">${money(best.per)} a user a month is the cheapest option here: ${esc(best.name.toLowerCase())}.</p>
      <p class="sub">${d.users} users, ${d.conc}% at peak, ${WORK[d.work].t.toLowerCase()} workload, ${PATTERNS[d.pat].t.toLowerCase()} ${hh(d.start)} to ${hh(d.end)}${d.spare ? ', with a spare host' : ''}.</p>
      <div class="scroll"><table class="ctab"><thead><tr><th>Option</th><th class="n">Compute</th><th class="n">Disks and profiles</th><th class="n">Data out</th><th class="n">Licences</th><th class="n">A month</th><th class="n">A user</th></tr></thead><tbody>
      ${rows.map(x => `<tr class="${x === best ? 'best' : ''}"><td><b>${esc(x.name)}</b><small>${esc(x.sub)}. ${x.r.total} ${x.r.pooled ? 'hosts' : 'desktops'}, ${Math.round(x.r.hostHours).toLocaleString('en-GB')} hours.</small></td><td class="n">${money(x.compute)}</td><td class="n">${money(x.store)}</td><td class="n">${money(x.egress)}</td><td class="n">${money(x.lic)}</td><td class="n"><b>${money(x.total)}</b></td><td class="n">${money(x.per)}</td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="block two" style="margin-top:18px">
      <div class="panel"><h2>How the bill is worked out</h2><ul class="notes">
        <li>Compute: host hours × the ${C.az.name} price. Windows 11 Enterprise multi-session and single-session hosts are billed at the Linux rate, because the users' licences include Windows.</li>
        <li>Windows Server hosts add about ${money(PRICES.winVcpu, 1)} per vCPU an hour unless you bring licences with Azure Hybrid Benefit, and users need RDS CALs.</li>
        <li>OS disks: ${money(C.p.p10)} a month for a P10 Premium SSD, ${money(C.p.e10)} for an E10 Standard SSD, billed even when the host is stopped.</li>
        <li>FSLogix: Azure Files premium at ${money(C.p.files, 1)} per GiB a month (provisioned v1); provisioned v2 can be cheaper for large shares.</li>
        <li>Data out: about ${PRICES.mbPerHour} MB an hour of session traffic per user; the first ${PRICE_META.egressFree} GB a month is free, then ${money(PRICES.egress, 1)} per GB.</li></ul></div>
      <div class="panel"><h2>Ways to cut the bill safely</h2><ul class="notes">
        <li>Use a scaling plan: most office pools are busy for under half the week.</li>
        <li>Start VM on Connect lets the plan stop every host at night and at weekends.</li>
        <li>Right-size from real usage: check memory and CPU in Insights after a month.</li>
        <li>Reserve only what runs all the time. Reserving hosts that autoscale would switch off wastes money.</li>
        <li>Delete hosts, disks, snapshots and old image versions you no longer use.</li>
        <li>Never save money by dropping the spare host or the security controls.</li></ul></div>
    </section>
    <section class="block"><h2>Where the prices come from</h2><div class="scroll"><table><thead><tr><th>Price or fact</th><th>Source</th></tr></thead><tbody>${SOURCES.filter(s => s[3] === 'both' || s[3] === C.key).map(s => `<tr><td>${esc(s[0])}</td><td><a href="${esc(s[2])}" target="_blank" rel="noopener">${esc(s[1])}</a></td></tr>`).join('')}</tbody></table></div></section>
  </div>`;
};

// ================= MISSIONS =================
function curMission() { return S.mission && MISSIONS.find(x => x.id === S.mission); }
function liveState() { return { d: S.design, lock: S.lock.v, plat: S.lock.plat, ch: S.ch.a }; }
function missionChecks(m) { return missionEval(m, liveState(), CTRY(), S.fx).map(x => ({ ok: x.ok, text: loc(x.text) })); }
function evalMission() {
  const m = curMission(); if (!m || S.missionsDone[m.id]) return;
  if (missionChecks(m).every(x => x.ok)) { S.missionsDone[m.id] = true; setTimeout(() => toast('Mission complete: ' + m.title), 50); }
}
function missionBar() {
  const m = curMission(); if (!m || !m.go.includes(S.tab)) return '';
  const res = missionChecks(m); const n = res.filter(x => x.ok).length;
  return `<div class="mbar"><span>${icon('missions')} <b>Mission:</b> ${esc(m.title)}</span><span class="pill ${n === res.length ? 'ok' : 'info'}">${n} of ${res.length} checks</span><button class="b sm" data-a="tab" data-t="missions">Open the brief</button></div>`;
}
const LEVELS = ['Starter', 'Intermediate', 'Advanced'];
VIEWS.missions = () => {
  const m = curMission(); const tk = S.openTicket && TICKETS.find(t => t.id === S.openTicket);
  const md = MISSIONS.filter(x => S.missionsDone[x.id]).length; const ts = TICKETS.filter(t => S.tickets[t.id] === 'solved').length;
  const res = m ? missionChecks(m) : [];
  const ml = MISSIONS.filter(x => (S.mLevel === 'all' || x.level === S.mLevel) && !(S.mHide && S.missionsDone[x.id]));
  const tl = TICKETS.filter(t => (S.tLevel === 'all' || t.level === S.tLevel) && (S.tProv === 'all' || t.prov === S.tProv) && !(S.tHide && S.tickets[t.id] === 'solved'));
  const tabName = { design: 'Design and size', lockdown: 'Lockdown', choose: 'AVD or Citrix?' };
  return `<div class="page">
    <div class="bhead"><div><h1>Missions and fault tickets</h1><p class="sub">Missions are client briefs: start one, then work in the tab it names, and the checklist ticks itself. Tickets are support cases to diagnose.</p></div><span class="pill ${md === MISSIONS.length ? 'ok' : 'info'}">${md} of ${MISSIONS.length} missions, ${ts} of ${TICKETS.length} tickets</span></div>
    ${m ? `<section class="block panel mbrief" id="brief"><div class="bhead"><div><span class="muted">${esc(m.level)} mission, ${esc(loc(m.client))}</span><h2 style="margin-top:4px">${esc(m.title)}</h2></div><button class="b ghost sm" data-a="endMission">Leave mission</button></div>
      <p class="lede" style="font-size:16px">${esc(loc(m.story))}</p>
      <div class="two"><div><h3>The brief</h3><ul class="notes">${m.reqs.map(x => `<li>${esc(loc(x))}</li>`).join('')}</ul>
        <div class="row" style="margin-top:12px">${m.go.map((t, i) => `<button class="b ${i ? '' : 'primary'}" data-a="tab" data-t="${t}">${icon(t)} Open ${tabName[t]}</button>`).join('')}</div>
        <div class="row" style="margin-top:8px"><button class="b sm" data-a="mHint">${S.hint[m.id] ? 'Hide the hint' : 'Show a hint'}</button><button class="b sm ghost" data-a="mSolve">Show a solution</button><button class="b sm ghost" data-a="mRestart">Start again</button></div>
        ${S.hint[m.id] ? `<p class="why" style="margin-top:8px"><b>Hint.</b> ${esc(loc(m.hint))}</p>` : ''}
        ${S.solShown[m.id] ? '<p class="muted" style="margin-top:8px">A working solution is loaded. Open the tabs to see it, then try changing it.</p>' : ''}</div>
        <div><h3>Checklist</h3><ul class="objl">${res.map(x => `<li class="${x.ok ? 'ok' : 'no'}">${esc(x.text)}</li>`).join('')}</ul>
        ${S.missionsDone[m.id] ? '<div class="status ok" style="margin-top:10px">Mission complete. Pick the next brief.</div>' : ''}</div></div>
    </section>` : ''}
    <section class="block"><div class="bhead"><h2>Client missions</h2><div class="filters"><div class="seg">${['all'].concat(LEVELS).map(l => `<button class="${S.mLevel === l ? 'on' : ''}" data-a="mFilter" data-k="mLevel" data-v="${l}">${l === 'all' ? 'All levels' : l}</button>`).join('')}</div><label class="chk"><input type="checkbox" data-b="mHide" ${S.mHide ? 'checked' : ''}> Hide done</label><button class="b sm" data-a="mRandom">Random mission</button></div></div>
      <div class="cards">${ml.map(x => `<div class="card mcard ${x.level === 'Advanced' ? 'adv' : ''}"><div class="row" style="justify-content:space-between"><small class="muted">${esc(x.level)}, ${x.go.map(t => tabName[t]).join(' + ')}</small>${S.missionsDone[x.id] ? '<span class="pill ok">Done</span>' : ''}</div><h3>${esc(x.title)}</h3><p>${esc(loc(x.client))}</p><p>${esc(loc(x.story).split('. ')[0])}.</p><div class="row"><button class="b ${S.mission === x.id ? 'primary' : ''}" data-a="startMission" data-m="${x.id}">${S.mission === x.id ? 'In progress' : 'Start mission'}</button></div></div>`).join('') || '<p class="muted">Nothing left at this level. Untick "Hide done" to see them all.</p>'}</div></section>
    ${tk ? ticketView(tk) : ''}
    <section class="block"><div class="bhead"><h2>Fault tickets</h2><div class="filters"><select data-b="tProv" aria-label="Product" style="width:auto"><option value="all">All products</option>${Object.entries(TK_PROV).map(([k, v]) => `<option value="${k}" ${S.tProv === k ? 'selected' : ''}>${v}</option>`).join('')}</select><div class="seg">${['all'].concat(LEVELS.slice(0, 2)).map(l => `<button class="${S.tLevel === l ? 'on' : ''}" data-a="mFilter" data-k="tLevel" data-v="${l}">${l === 'all' ? 'All levels' : l}</button>`).join('')}</div><label class="chk"><input type="checkbox" data-b="tHide" ${S.tHide ? 'checked' : ''}> Hide solved</label></div></div>
      <p class="sub">Each is based on a common real-world case. Read the evidence, pick the fix, then see how to do it in the portal and in PowerShell.</p>
      <div class="cards">${tl.map(t => `<div class="card"><div class="row" style="justify-content:space-between"><small class="muted">${esc(TK_PROV[t.prov])}, ${esc(t.level)}</small>${S.tickets[t.id] === 'solved' ? '<span class="pill ok">Solved</span>' : ''}</div><h3>${esc(t.title)}</h3><p>${esc(loc(t.ticket))}</p><div class="row"><button class="b" data-a="openTicket" data-t="${t.id}">Open ticket</button></div></div>`).join('') || '<p class="muted">No tickets match these filters.</p>'}</div></section>
  </div>`;
};
function ticketView(t) {
  const st = S.tickets[t.id + ':pick'];
  return `<section class="block panel mbrief" id="ticket"><div class="bhead"><div><span class="muted">${esc(TK_PROV[t.prov])} ticket</span><h2 style="margin-top:4px">${esc(t.title)}</h2></div><button class="b ghost sm" data-a="closeTicket">Close</button></div>
    <p>${esc(loc(t.ticket))}</p><h3>Evidence</h3><div class="evidence">${esc(loc(t.evidence))}</div>
    <fieldset class="quiz" style="margin-top:12px"><legend>${esc(loc(t.q))}</legend>${t.opts.map((o, i) => `<button class="qo ${st != null ? (i === t.a ? 'right' : i === st ? 'wrong' : '') : ''}" data-a="pickTicket" data-t="${t.id}" data-i="${i}" ${st != null ? 'disabled' : ''}>${esc(loc(o))}</button>`).join('')}
    ${st != null ? `<p class="why"><b>${st === t.a ? 'Correct.' : 'Not quite.'}</b> ${esc(loc(t.why))}</p><h3>In the portal</h3><p>${esc(loc(t.fix.portal))}</p><div class="codehead"><b>In PowerShell or the command line</b><button class="b sm" data-a="copy" data-c="${esc(loc(t.fix.cli))}">${icon('copy')} Copy</button></div><pre>${esc(loc(t.fix.cli))}</pre>${st !== t.a ? '<button class="b sm" data-a="retryTicket" data-t="' + t.id + '">Try again</button>' : ''}` : ''}</fieldset></section>`;
}
function applyMissionState(st) {
  S.design = Object.assign({}, DESIGN_DEFAULT, st.d); S.lock.v = Object.assign({}, st.lock); S.lock.plat = st.plat; S.ch.a = Object.assign({}, st.ch);
}

// ================= ACADEMY =================
VIEWS.academy = () => {
  const m = MODULES.find(x => x.id === S.mod) || MODULES[0];
  return `<div class="page">
    <div class="bhead"><div><h1>Academy</h1><p class="sub">Seven short modules: an analogy, the points that matter at work and in interviews, and a quick quiz.</p></div><span class="pill info">${MODULES.filter(modDone).length} of ${MODULES.length} quizzes passed</span></div>
    <div class="mods">${MODULES.map((x, i) => `<button class="mod ${x.id === m.id ? 'on' : ''} ${modDone(x) ? 'done' : ''}" data-a="mod" data-m="${x.id}"><span class="mn">${modDone(x) ? '✓' : i + 1}</span><span><b>${esc(x.title)}</b><small>${x.mins} min read</small></span></button>`).join('')}</div>
    <section class="block panel reader" style="margin-top:16px"><h2>${esc(m.title)}</h2><p class="lede" style="font-size:16.5px">${esc(m.intro)}</p>
      <p class="like"><b>Think of it like this.</b> ${esc(m.like)}</p>
      <ul class="points" style="margin-top:14px">${m.points.map(p => `<li>${esc(loc(p))}</li>`).join('')}</ul>
      <h3>Quick quiz</h3>${m.quiz.map((q, qi) => { const k = m.id + ':' + qi; const ans = S.quiz[k]; return `<fieldset class="quiz"><legend>${esc(q.q)}</legend>${q.o.map((o, i) => `<button class="qo ${ans != null ? (i === q.a ? 'right' : i === ans ? 'wrong' : '') : ''}" data-a="quiz" data-k="${k}" data-i="${i}" ${ans != null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}${ans != null ? `<p class="why"><b>${ans === q.a ? 'Right.' : 'Not quite.'}</b> ${esc(q.why)}</p>${ans !== q.a ? `<button class="b sm" data-a="quizReset" data-k="${k}">Try again</button>` : ''}` : ''}</fieldset>`; }).join('')}
    </section>
    <section class="block"><h2>Translator: AVD, Citrix and on-premises RDS</h2><p class="sub">The same idea has a different name in each product. Know one, and this maps it to the others.</p>
      <div class="scroll"><table><thead><tr><th>Idea</th><th><span class="pdot azure"></span> Azure Virtual Desktop</th><th>Citrix DaaS</th><th>Remote Desktop Services (on-premises)</th></tr></thead><tbody>${GLOSSARY.map(g => `<tr>${g.map((x, i) => `<td>${i ? esc(x) : '<b>' + esc(x) + '</b>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  </div>`;
};

// ================= INTERVIEW =================
VIEWS.interview = () => {
  const topics = ['all'].concat([...new Set(IVQ.map(q => q.topic))]);
  const list = IVQ.map((q, i) => ({ q, i })).filter(x => S.ivTopic === 'all' || x.q.topic === S.ivTopic);
  const known = IVQ.filter((q, i) => S.iv[i] === 'know').length;
  return `<div class="page">
    <div class="bhead"><div><h1>Interview prep</h1><p class="sub">Questions that come up for end-user computing, Modern Workplace and infrastructure roles. Answer out loud first, then open the model answer and mark how you did.</p></div><span class="pill ${known === IVQ.length ? 'ok' : 'info'}">${known} of ${IVQ.length} marked as known</span></div>
    <div class="filters"><div class="seg">${topics.map(t => `<button class="${S.ivTopic === t ? 'on' : ''}" data-a="ivTopic" data-v="${esc(t)}">${t === 'all' ? 'All topics' : esc(t)}</button>`).join('')}</div><button class="b sm" data-a="ivRandom">Random question</button></div>
    <div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${list.map(({ q, i }) => `<div class="card ivq ${S.iv[i] || ''}" id="iv${i}"><small class="muted">${esc(q.topic)}</small><h3>${esc(loc(q.q))}</h3>
      <details ${S.ivOpen === i ? 'open' : ''}><summary>Model answer</summary><p style="margin-top:8px">${esc(loc(q.a))}</p><p class="muted"><b>Mention:</b> ${q.k.map(esc).join(', ')}</p></details>
      <div class="row"><button class="b sm ${S.iv[i] === 'know' ? 'primary' : ''}" data-a="ivMark" data-i="${i}" data-v="know">I know this</button><button class="b sm ${S.iv[i] === 'revise' ? 'primary' : ''}" data-a="ivMark" data-i="${i}" data-v="revise">Revise</button></div></div>`).join('')}</div>
  </div>`;
};

// ================= ACTIONS =================
const ACT = {
  tab: el => go(el.dataset.t),
  country: el => {
    const c = el.dataset.c; if (!COUNTRIES[c] || c === S.country) return;
    S.country = c; S.cur = COUNTRIES[c].cur; if (!$('#modal').hidden) closeModal(); S.term.sig = null; render();
    toast(COUNTRIES[c].label + ': ' + COUNTRIES[c].az.name + ', prices in ' + (c === 'us' ? 'US dollars' : 'pounds') + '.');
  },
  closeModal: () => closeModal(),
  copy: el => copyText(el.dataset.c || ''),
  dSet: el => { const k = el.dataset.k; let v = el.dataset.v; S.design[k] = v; S.done.designed = true; render(); },
  dReset: () => { S.design = Object.assign({}, DESIGN_DEFAULT); render(); toast('Design reset to the example: 40 office users.'); },
  dJump: () => { const x = $('#dres'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  dToCon: () => { S.con.p = 'pool'; S.con.sec = 0; go('console'); toast('The console brief uses its own example. Compare it with your design.'); },
  startMission: el => {
    const m = MISSIONS.find(x => x.id === el.dataset.m); S.mission = m.id; delete S.solShown[m.id];
    applyMissionState(missionState(m, 'setup')); S.lock.preset = typeof (m.setup || {}).lock === 'string' ? m.setup.lock : 'custom';
    go('missions'); const b = $('#brief'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  endMission: () => { S.mission = null; render(); },
  mHint: () => { const m = curMission(); if (m) { S.hint[m.id] = !S.hint[m.id]; render(); } },
  mSolve: () => { const m = curMission(); if (!m) return; applyMissionState(missionState(m, 'sol')); S.lock.preset = 'custom'; S.solShown[m.id] = true; render(); toast('A working solution is loaded into the ' + m.go.map(t => t === 'choose' ? 'decision tool' : t === 'design' ? 'designer' : 'lockdown builder').join(' and ') + '.'); },
  mRestart: () => { const m = curMission(); if (!m) return; applyMissionState(missionState(m, 'setup')); delete S.solShown[m.id]; render(); toast('Back to the starting point for this mission.'); },
  mFilter: el => { S[el.dataset.k] = el.dataset.v; render(); },
  mRandom: () => { const left = MISSIONS.filter(x => !S.missionsDone[x.id]); const pool = left.length ? left : MISSIONS; ACT.startMission({ dataset: { m: pool[Math.floor(Math.random() * pool.length)].id } }); },
  openTicket: el => { S.openTicket = el.dataset.t; render(); const t = $('#ticket'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  closeTicket: () => { S.openTicket = null; render(); },
  pickTicket: el => { const t = TICKETS.find(x => x.id === el.dataset.t); const i = +el.dataset.i; S.tickets[t.id + ':pick'] = i; if (i === t.a) S.tickets[t.id] = 'solved'; render(); },
  retryTicket: el => { delete S.tickets[el.dataset.t + ':pick']; render(); },
  mod: el => { S.mod = el.dataset.m; render(); },
  quiz: el => { S.quiz[el.dataset.k] = +el.dataset.i; render(); },
  quizReset: el => { delete S.quiz[el.dataset.k]; render(); },
  ivTopic: el => { S.ivTopic = el.dataset.v; render(); },
  ivMark: el => { const i = +el.dataset.i; S.iv[i] = S.iv[i] === el.dataset.v ? null : el.dataset.v; render(); },
  ivRandom: () => { const i = Math.floor(Math.random() * IVQ.length); S.ivTopic = 'all'; S.ivOpen = i; render(); const c = $('#iv' + i); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  menu: () => { modal(`<h2>Lab settings</h2>
    <h3>Your country</h3><p class="muted">Sets the Azure region, list prices, currency, time zone and names used in every tab, the scripts and the missions.</p>
    <div class="seg" role="group" aria-label="Country" style="margin-bottom:14px">${Object.values(COUNTRIES).map(c => `<button class="${S.country === c.key ? 'on' : ''}" data-a="country" data-c="${c.key}" aria-pressed="${S.country === c.key}">${c.label}</button>`).join('')}</div>
    <h3>Background colour</h3><p class="muted">Pick a colour for the page background. The lab uses a soft shade of it and keeps following your device's light or dark setting, so text stays easy to read.</p>
    <div class="bgsw" role="group" aria-label="Background colour">${BGS.map(([k, l, c]) => `<button class="sw" data-a="bgPick" data-c="${k}" style="--sw:${c}"><i aria-hidden="true"></i>${l}</button>`).join('')}<label class="sw"><input type="color" id="bgPick" value="${HEX.test(S.bgCustom || '') ? S.bgCustom : '#0f7c8b'}" aria-label="Choose your own background colour">Your own</label></div>
    <p class="muted">Your designs, policies, builds, missions, quiz answers and colour choice are saved in this browser only.</p>
    <div class="row"><button class="b danger" data-a="resetAll">Reset all progress</button><button class="b" data-a="closeModal">Close</button></div>
    <h3>About</h3><p class="muted">8/24 Elite AVD &amp; Citrix Lab. Prices are list prices for UK South and East US, checked on ${PRICE_META.checked}. The consoles and terminal are simulations: nothing here connects to Azure, Microsoft Entra, Intune or Citrix Cloud.</p>`); applyBg(); },
  bgPick: el => { S.bg = el.dataset.c; applyBg(); save(); },
  resetAll: () => { try { localStorage.removeItem(KEY); } catch (e) { } S = freshState(); closeModal(); go('start'); }
};

function setPath(path, val) { const ks = path.split('.'); let o = S; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = val; }
function bindVal(el) { if (el.type === 'checkbox') return el.checked; if (el.hasAttribute('data-n')) { const n = parseFloat(el.value); const mn = parseFloat(el.min), mx = parseFloat(el.max); return isNaN(n) ? (isNaN(mn) ? 0 : mn) : clamp(n, isNaN(mn) ? -Infinity : mn, isNaN(mx) ? Infinity : mx); } return el.value; }
// Text boxes re-render on change, but never between a press and a release, so the click still lands.
let ptrDown = false, pendRender = false;
const ptrUp = () => { ptrDown = false; if (pendRender) { pendRender = false; setTimeout(render, 0); } };
document.addEventListener('pointerdown', () => { ptrDown = true; }, true);
document.addEventListener('pointerup', ptrUp, true);
document.addEventListener('pointercancel', ptrUp, true);
function textLike(el) { return el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'color'].includes(el.type)); }
function softRender() { if (ptrDown) pendRender = true; else setTimeout(render, 0); }

function boot(data) {
  load();
  if (data && data.S) S = Object.assign(S, data.S);
  if (!COUNTRIES[S.country]) S.country = 'uk';
  const h = (location.hash || '').slice(1); if (TABS.some(t => t[0] === h)) S.tab = h;
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el) return;
    const fn = ACT[el.dataset.a];
    if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'bgPick') { S.bg = 'custom'; S.bgCustom = el.value; applyBg(); save(); return; }
    if (el.dataset.b) { setPath(el.dataset.b, bindVal(el)); if (el.dataset.b.startsWith('design.')) S.done.designed = true; if (textLike(el)) softRender(); else render(); return; }
    if (ON_CHANGE.some(f => f(el, e))) return;
    simChange(el, e);
  });
  document.addEventListener('input', e => { if (e.target.id === 'bgPick') { S.bg = 'custom'; S.bgCustom = e.target.value; applyBg(); save(); return; } if (ON_INPUT.some(f => f(e.target, e))) return; simInput(e.target, e); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); if (ON_KEY.some(f => f(e))) return; simKey(e); });
  window.addEventListener('hashchange', () => { const t = (location.hash || '').slice(1); if (TABS.some(x => x[0] === t) && t !== S.tab) { S.tab = t; render(); } });
  render();
}
