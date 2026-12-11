// ---- lock.js: build a lockdown policy set, test it against leaks and attacks, and export it ----
const LV = { ok: ['ok', 'Stopped'], part: ['warn', 'Reduced'], bad: ['bad', 'Not stopped'] };
const optLabel = (x, v) => { const o = x.o.find(y => y[0] === v); return o ? loc(o[1]) : v; };
function lockSets(c) { return LOCK.map(x => ({ x, v: c[x.k], st: (x.set || {})[c[x.k]] })).filter(y => y.st); }
function packRdp(c) { return lockSets(c).filter(y => y.st.rdp).map(y => y.st.rdp).join(';'); }
function packReg(c) { const out = []; lockSets(c).forEach(y => (y.st.reg || []).forEach(r => out.push(r))); return out; }
function packPs(c, plat) {
  const C = CTRY(); const rdp = packRdp(c); const reg = packReg(c);
  const L = ['# 8/24 Elite AVD & Citrix Lab: lockdown policy pack', '# Generated ' + new Date().toISOString().slice(0, 10) + '. Review before use, and test on one host first.', ''];
  if (plat !== 'cx') L.push('# 1. Host pool RDP properties (CustomRdpProperty replaces the whole string)', `Update-AzWvdHostPool -ResourceGroupName "rg-avd-${C.rg}" -Name "hp-office-${C.rg}" -CustomRdpProperty "${rdp}"`, '');
  if (reg.length) {
    L.push('# ' + (plat !== 'cx' ? '2' : '1') + '. Session host policy values: run in the golden image as an administrator,', '#    or set the same policies with Intune (settings catalog) or Group Policy.');
    const keys = [...new Set(reg.map(r => r[0]))];
    keys.forEach(k => { const p = k.replace(/^HKLM\\/, 'HKLM:\\'); L.push(`New-Item -Path '${p}' -Force | Out-Null`); reg.filter(r => r[0] === k).forEach(r => L.push(`New-ItemProperty -Path '${p}' -Name ${r[1]} -Value ${r[2]} -PropertyType DWord -Force | Out-Null`)); });
    L.push('');
  }
  const user = lockSets(c).filter(y => y.st.user);
  if (user.length) L.push('# User policies (apply with Intune user scope, or Group Policy with loopback processing):'), user.forEach(y => L.push('#   ' + y.x.t + ': ' + y.st.path)), L.push('');
  return L.join('\n');
}
function packMd(c, plat) {
  const e = lockEval(c, plat); const sets = lockSets(c).filter(y => y.v !== y.x.def);
  const L = ['# Lockdown policy pack', '', 'Platform: ' + PROD[plat] + '. Security score ' + e.sec + '%, usability ' + e.use + '%, ' + e.blocked + ' of ' + e.tests.length + ' leak and attack tests stopped, ' + kinds(e.calls.length) + '.', '', '## Settings', '', '| Setting | Choice | Where to set it | Citrix equivalent |', '|---|---|---|---|'];
  sets.forEach(y => L.push('| ' + y.x.t + ' | ' + optLabel(y.x, y.v) + ' | ' + (y.st.path || '').replace(/\|/g, '/') + (y.st.rdp ? ' RDP: `' + y.st.rdp + '`' : '') + ' | ' + (y.st.cx || '').replace(/\|/g, '/') + ' |'));
  L.push('', '## Leak and attack tests', '');
  e.tests.forEach(t => L.push('- **' + t.t.t + '**: ' + LV[t.lvl][1] + '. ' + t.text));
  L.push('', '## Expected help desk calls', '');
  e.calls.forEach(x => L.push('- "' + x.t + '" ' + x.fix));
  L.push('', '## Host pool RDP properties', '', '```', packRdp(c), '```', '', '## PowerShell', '', '```powershell', packPs(c, plat), '```');
  return L.join('\n');
}
function lockControl(x, c, plat, e) {
  const v = c[x.k]; const na = x.only && x.only !== plat; const open = S.lock.why[x.k]; const st = (x.set || {})[v];
  const changed = v !== x.def;
  return `<div class="lc ${changed ? 'set' : ''} ${na ? 'na' : ''}" id="lc-${x.k}"><div class="lch"><b>${esc(x.t)}</b><button class="qbtn" data-a="lkWhy" data-k="${x.k}" aria-label="Why ${esc(x.t)} matters" aria-expanded="${!!open}">?</button></div>
    <div class="seg lseg" role="group" aria-label="${esc(x.t)}">${x.o.map(o => `<button class="${v === o[0] ? 'on' : ''}" data-a="lkSet" data-k="${x.k}" data-v="${o[0]}" ${na ? 'disabled' : ''} aria-pressed="${v === o[0]}">${esc(loc(o[1]))}</button>`).join('')}</div>
    ${open ? `<p class="twhy">${esc(x.why)}</p>` : ''}
    ${na ? '<small class="muted">Citrix only: switch the platform to Citrix DaaS to use it. Azure Virtual Desktop has no built-in equivalent.</small>' : ''}
    ${!na && x.k === 'record' && v === 'on' && plat === 'avd' ? '<small class="muted">Needs a third-party product on Azure Virtual Desktop. Citrix has Session Recording built in.</small>' : ''}
    ${!na && st && st.path && changed ? `<small class="lwhere">${esc(plat === 'cx' && st.cx ? 'Citrix: ' + st.cx : st.path)}${plat !== 'cx' && st.rdp ? ' RDP property: ' + st.rdp : ''}</small>` : ''}</div>`;
}
function lockOut(c, plat) {
  const tab = S.lock.out; const C = CTRY();
  const tabs = [['rdp', 'RDP properties'], ['reg', 'Golden image script'], ['gpo', 'Intune and Group Policy'], ['cx', 'Citrix policies'], ['md', 'Export']];
  let body = '';
  if (tab === 'rdp') { const s = packRdp(c); body = `<p class="muted">Paste into the host pool: Azure portal > host pool > RDP properties > Advanced, or run the PowerShell line. It replaces the whole string, so keep any other properties you rely on.</p><div class="codehead"><b>CustomRdpProperty</b><button class="b sm" data-a="copy" data-c="${esc(s)}">${icon('copy')} Copy</button></div><pre>${esc(s || '(no redirection properties set)')}</pre><pre>${esc(`Update-AzWvdHostPool -ResourceGroupName "rg-avd-${C.rg}" -Name "hp-office-${C.rg}" -CustomRdpProperty "${s}"`)}</pre>`; }
  else if (tab === 'reg') { const s = packPs(c, plat); body = `<p class="muted">Bake these into the golden image, or deploy the same settings with Intune. Registry values under Policies are what Group Policy and Intune write.</p><div class="codehead"><b>PowerShell, run as administrator</b><div class="row"><button class="b sm" data-a="copy" data-c="${esc(s)}">${icon('copy')} Copy</button>${canSave('lockdown-sessionhost.ps1') ? '<button class="b sm" data-a="lkDownload" data-f="ps1">Download</button>' : ''}</div></div><pre>${esc(s)}</pre>`; }
  else if (tab === 'gpo') { const sets = lockSets(c).filter(y => y.v !== y.x.def && y.st.path); body = sets.length ? `<div class="scroll"><table><thead><tr><th>Setting</th><th>Where to set it</th></tr></thead><tbody>${sets.map(y => `<tr><td><b>${esc(y.x.t)}</b><small>${esc(optLabel(y.x, y.v))}${y.st.user ? ', user setting' : ''}</small></td><td>${esc(y.st.path)}</td></tr>`).join('')}</tbody></table></div><p class="muted" style="margin-top:8px">Intune: Devices > Configuration > Create > Windows 10 and later > Settings catalog. Assign device settings to a group of session hosts, and user settings to a group of users. In Group Policy the same settings are under Computer Configuration > Policies.</p>` : '<p class="muted">Nothing set yet. Pick a preset or change a setting.</p>'; }
  else if (tab === 'cx') { const sets = lockSets(c).filter(y => y.v !== y.x.def && y.st.cx); body = sets.length ? `<div class="scroll"><table><thead><tr><th>Setting</th><th>Citrix DaaS equivalent</th></tr></thead><tbody>${sets.map(y => `<tr><td><b>${esc(y.x.t)}</b><small>${esc(optLabel(y.x, y.v))}</small></td><td>${esc(y.st.cx)}</td></tr>`).join('')}</tbody></table></div><p class="muted" style="margin-top:8px">Web Studio > Policies > Create policy, then assign it with filters (delivery group, user or group, client IP or SmartAccess).</p>` : '<p class="muted">Nothing set yet.</p>'; }
  else { const s = packMd(c, plat); body = `<p class="muted">The whole pack as Markdown: settings, where to set them, test results and expected help desk calls. Paste it into a change request or your documentation.</p><div class="codehead"><b>lockdown-pack.md</b><div class="row"><button class="b sm" data-a="copy" data-c="${esc(s)}">${icon('copy')} Copy</button>${canSave('lockdown-pack.md') ? '<button class="b sm" data-a="lkDownload" data-f="md">Download</button>' : ''}</div></div><pre class="tall">${esc(s)}</pre>`; }
  return `<div class="seg" role="tablist" aria-label="Policy pack">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-a="lkOut" data-v="${k}">${l}</button>`).join('')}</div><div style="margin-top:10px">${body}</div>`;
}
VIEWS.lockdown = () => {
  const plat = S.lock.plat === 'cx' ? 'cx' : 'avd'; const e = lockEval(S.lock.v, plat); const c = e.c;
  const pv = S.lock.preset; const view = S.lock.tv || 'tests';
  const bar = (l, v, cls, sub) => `<div class="sbar ${cls}"><div><span>${l}</span><b>${v}%</b></div><i style="width:${v}%"></i><small>${sub}</small></div>`;
  return `<div class="page">
    ${missionBar()}
    <div class="bhead"><div><h1>Lock it down</h1><p class="sub">Build a policy set in layers, then test it: fifteen leak and attack scenarios on one side, the help desk calls it will cause on the other. Every setting shows where it lives in the host pool, Intune, Group Policy and Citrix.</p></div>
      <div class="seg" role="group" aria-label="Platform">${[['avd', 'Azure Virtual Desktop'], ['cx', 'Citrix DaaS']].map(([k, l]) => `<button class="${plat === k ? 'on' : ''}" data-a="lkPlat" data-v="${k}" aria-pressed="${plat === k}">${l}</button>`).join('')}</div></div>
    <div class="presets"><span class="muted">Start from:</span>${Object.entries(LOCK_PRESETS).map(([k, p]) => `<button class="pre ${pv === k ? 'on' : ''}" data-a="lkPreset" data-v="${k}"><b>${esc(p.t)}</b><small>${esc(p.s)}</small></button>`).join('')}</div>
    <div class="sbars">${bar('Security', e.sec, e.sec >= 60 ? 'ok' : e.sec >= 35 ? 'warn' : 'bad', e.blocked + ' of ' + e.tests.length + ' tests stopped')}${bar('Usability', e.use, e.use >= 70 ? 'ok' : e.use >= 40 ? 'warn' : 'bad', kinds(e.calls.length))}</div>
    <div class="lmini"><span>Security <b>${e.sec}%</b></span><span>Usability <b>${e.use}%</b></span><span><b>${e.blocked}/${e.tests.length}</b> stopped</span><button class="b sm" data-a="lkJump">Tests</button></div>
    ${plat === 'avd' && e.sec >= 90 ? '<p class="muted">Azure Virtual Desktop tops out below 100%: anti-keylogging needs Citrix App Protection.</p>' : ''}
    <div class="lgrid">
      <section class="lctrls">${LOCK_LAYERS.map((l, i) => { const xs = LOCK.filter(x => x.layer === l[0]); const n = xs.filter(x => c[x.k] !== x.def).length; return `<div class="layerbox"><div class="lhead"><span class="ln">${i + 1}</span><div><b>${esc(l[1])}</b><small>${esc(l[2])}</small></div><span class="pill ${n ? 'ok' : 'info'}">${n} of ${xs.length} set</span></div>${xs.map(x => lockControl(x, c, plat, e)).join('')}</div>`; }).join('')}</section>
      <aside class="lside">
        <div class="seg" role="tablist" aria-label="Results">${[['tests', 'Leak and attack tests'], ['calls', 'Help desk calls (' + e.calls.length + ')']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-a="lkView" data-v="${k}">${l}</button>`).join('')}</div>
        ${view === 'tests' ? `<ul class="ltests">${e.tests.map(t => `<li class="${LV[t.lvl][0]}"><div class="lth"><b>${esc(t.t.t)}</b><span class="pill ${LV[t.lvl][0]}">${LV[t.lvl][1]}</span></div><small>${esc(t.t.s)}</small><p>${esc(t.text)}</p>${t.lvl !== 'ok' ? `<button class="linkb" data-a="lkFix" data-k="${t.t.fix}">Go to the setting</button>` : ''}</li>`).join('')}</ul>`
    : e.calls.length ? `<ul class="ltests">${e.calls.map(x => `<li class="${x.sev > 1 ? 'warn' : 'info'}"><div class="lth"><b>"${esc(x.t)}"</b><span class="pill ${x.sev > 1 ? 'warn' : 'info'}">${x.sev > 1 ? 'Frequent' : 'Occasional'}</span></div><p>${esc(x.fix)}</p><button class="linkb" data-a="lkFix" data-k="${x.k}">Go to the setting</button></li>`).join('')}</ul>` : '<p class="muted" style="margin-top:10px">No help desk calls expected. Check the leak tests: an open desktop is easy to use because nothing is protected.</p>'}
      </aside>
    </div>
    <section class="block panel" style="margin-top:20px"><h2>Your policy pack</h2><p class="sub">Generated from the settings above, ready to apply or to paste into a change request.</p>${lockOut(c, plat)}</section>
  </div>`;
};
Object.assign(ACT, {
  lkSet: el => { const k = el.dataset.k; S.lock.v[k] = el.dataset.v; S.lock.preset = 'custom'; S.done.locked = true; render(); },
  lkPreset: el => { const p = el.dataset.v; S.lock.v = presetVals(p); S.lock.preset = p; S.done.locked = true; render(); toast((LOCK_PRESETS[p] || {}).t + ' preset loaded. Run your eye down the leak tests.'); },
  lkPlat: el => { S.lock.plat = el.dataset.v; render(); },
  lkWhy: el => { const k = el.dataset.k; S.lock.why[k] = !S.lock.why[k]; render(); },
  lkJump: () => { const x = $('.lside'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  lkView: el => { S.lock.tv = el.dataset.v; render(); },
  lkOut: el => { S.lock.out = el.dataset.v; render(); },
  lkFix: el => { const k = el.dataset.k; const x = $('#lc-' + k); if (x) { x.scrollIntoView({ behavior: 'smooth', block: 'center' }); x.classList.add('flash'); setTimeout(() => x.classList.remove('flash'), 1600); } },
  lkDownload: el => { const plat = S.lock.plat; const c = lockFill(S.lock.v, plat); if (el.dataset.f === 'md') download('lockdown-pack.md', packMd(c, plat)); else download('lockdown-sessionhost.ps1', packPs(c, plat)); }
});
