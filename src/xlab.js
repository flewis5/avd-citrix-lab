// ---- xlab.js ----
// How the AVD & Citrix Lab plugs into the shared add-ons (xvideos.js, xhandbook.js, xtrouble.js and xcon.js):
// XV lists the videos, XH the handbooks and XT the troubleshooting lab, each for Azure Virtual Desktop and Citrix.
const AVD_AREAS = { basics: 'VDI basics', build: 'Building it', size: 'Sizing and scaling', profiles: 'Profiles (FSLogix)', access: 'Sign-in and access', lockdown: 'Lockdown', network: 'Network and connection', citrix: 'Citrix DaaS', cost: 'Costs and licensing' };
const AVD_TK_AREA = { 't-feed': 'access', 't-vmlogin': 'access', 't-urls': 'network', 't-fsxperm': 'profiles', 't-fsxlock': 'profiles', 't-scale': 'size', 't-drain': 'size', 't-late': 'size', 't-teams': 'network', 't-paste': 'lockdown', 't-black': 'lockdown', 't-token': 'build', 't-storm': 'profiles', 't-tcp': 'network', 't-lockout': 'access', 't-client': 'basics', 't-dropbox': 'lockdown', 't-vda': 'citrix', 't-edt': 'citrix', 't-maxs': 'size' };
const AVD_SCOPES = [['avd', 'Azure Virtual Desktop'], ['citrix', 'Citrix DaaS']];
const avdScopeName = c => (AVD_SCOPES.find(x => x[0] === c) || ['', c])[1];
const avdTkScope = t => t.prov === 'cx' ? 'citrix' : 'avd';
const avdPick = (k, def) => { const s = S.xs || (S.xs = {}); return s[k] || def; };
const avdSet = (k, v) => { (S.xs || (S.xs = {}))[k] = v; };
const AVD_WALK = {
  pool: { title: 'Create a host pool', area: 'build', level: 'Intermediate', url: 'portal.azure.com', short: 'Azure portal' },
  scale: { title: 'Create a scaling plan', area: 'size', level: 'Intermediate', url: 'portal.azure.com', short: 'Azure portal' },
  files: { title: 'Set up FSLogix profile storage', area: 'profiles', level: 'Intermediate', url: 'portal.azure.com', short: 'Azure portal' },
  ca: { title: 'Make a Conditional Access policy', area: 'access', level: 'Advanced', url: 'entra.microsoft.com', short: 'Entra admin center' },
  intune: { title: 'Build the Intune lockdown', area: 'lockdown', level: 'Intermediate', url: 'intune.microsoft.com', short: 'Intune admin center' },
  citrix: { title: 'Set up Citrix DaaS', area: 'citrix', level: 'Advanced', url: 'citrix.cloud.com', short: 'Web Studio', scope: 'citrix' }
};

// ---------- videos ----------
const XV = {
  areas: AVD_AREAS,
  scopes: [['all', 'Everything']].concat(AVD_SCOPES),
  scopeLabel: 'Product',
  scope: () => avdPick('vid', 'all'),
  setScope: k => avdSet('vid', k),
  explainers: () => AVD_EXPLAINERS,
  walks: () => CON_ORDER.filter(p => AVD_WALK[p]).map(p => xConWalk(p, Object.assign({ scope: 'avd', endCap: 'Now do it yourself in the console lab. It starts from the same defaults, and Check my settings tells you how you are doing.' }, AVD_WALK[p]))),
  tickets: () => TICKETS.map(t => Object.assign({}, t, { area: AVD_TK_AREA[t.id] || 'basics', scope: avdTkScope(t), provName: TK_PROV[t.prov] || '' })),
  tryWalk: p => { if (CON[p]) { S.con.p = p; S.con.sec = 0; S.con.phase[p] = 'form'; } go('console'); },
  openTicket: id => { S.openTicket = id; go('missions'); setTimeout(() => { const t = document.getElementById('ticket'); if (t) t.scrollIntoView({ block: 'start' }); }, 80); },
  openModule: m => { if (m && MODULES.some(x => x.id === m)) S.mod = m; go(m ? 'academy' : 'missions'); }
};

// ---------- handbook ----------
const XH = {
  checked: '22 December 2026',
  scopes: AVD_SCOPES, scopeLabel: 'Product',
  scope: () => avdPick('hb', 'avd'),
  setScope: k => avdSet('hb', k),
  secs: c => AVD_HB[c] || AVD_HB.avd,
  title: c => avdScopeName(c) + ' handbook',
  sub: c => c === 'citrix' ? 'The reference to keep open while you run Citrix DaaS: consoles, PowerShell, building blocks, ports, lockdown policies, error messages and playbooks.' : 'The reference to keep open while you build and run Azure Virtual Desktop: consoles, PowerShell, sizing, network, FSLogix, error messages, limits and playbooks.',
  docTitle: c => '8/24 Elite AVD & Citrix Lab: the ' + avdScopeName(c) + ' handbook',
  file: c => c === 'citrix' ? 'citrix-daas-handbook.md' : 'azure-virtual-desktop-handbook.md',
  placeholder: 'Search: an error, a cmdlet, a port, a setting, a term...',
  related: q => {
    const c = XH.scope(); const parts = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean); const hit = txt => { const t = String(loc(txt)).toLowerCase(); return parts.every(p => t.includes(p)); };
    return [
      { h: 'Fault tickets', items: TICKETS.filter(t => avdTkScope(t) === c && hit([t.title, t.ticket, t.evidence, t.why, t.fix.portal, t.fix.cli].join(' '))).map(t => ({ small: (TK_PROV[t.prov] || '') + ', ' + t.level, title: t.title, text: t.ticket, a: 'vTicket', data: { t: t.id }, btn: 'Open the ticket' })) },
      { h: 'Troubleshooting cases', items: AVD_CASES.filter(x => x.track === c && hit([x.title, x.ticket, x.brief, x.why, x.learn].join(' '))).map(x => ({ small: avdScopeName(x.track) + ', ' + x.level, title: x.title, text: x.ticket, a: 'trOpen', data: { c: x.id }, btn: 'Open the case' })) }
    ];
  }
};

// ---------- troubleshooting lab ----------
const XT = {
  scopes: AVD_SCOPES, scopeLabel: 'Product',
  scope: () => avdPick('trb', 'avd'),
  setScope: k => avdSet('trb', k),
  name: c => avdScopeName(c),
  areaName: k => AVD_AREAS[k] || k,
  levels: ['Starter', 'Intermediate', 'Advanced'],
  intro: c => 'Work real ' + avdScopeName(c) + ' faults the way you would on shift: read the logs, the console\'s settings, the network, who has access and the command output, find the evidence, name the cause and fix it. Nothing connects to a real service.',
  env: AVD_TRB_ENV, logs: AVD_TRB_LOGS, fill: AVD_TRB_FILL, def: AVD_TRB_DEF, where: AVD_TRB_WHERE,
  cases: AVD_CASES,
  module: id => { const m = MODULES.find(x => x.id === id); return m ? { id: m.id, title: m.title } : null; },
  openModule: m => XV.openModule(m),
  vidArea: x => x.prov,
  cliTitle: 'In PowerShell, or where to click'
};
