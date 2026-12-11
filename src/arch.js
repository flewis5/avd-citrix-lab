// ---- arch.js: the architecture figure and the 24-hour autoscale chart ----
// Two layouts: wide for laptops, tall for phones. Boxes are [x, y, w, h].
const ARCH = {
  wide: { w: 720, h: 430,
    dev: [12, 164, 132, 116], cp: [178, 16, 340, 108], id: [536, 16, 172, 108], sub: [162, 146, 546, 274], vnet: [174, 174, 340, 234],
    hosts: [186, 204, 316, 150], cc: [186, 364, 316, 34], files: [528, 174, 168, 70], gallery: [528, 256, 168, 64], logs: [528, 332, 168, 64],
    links: { feed: 'M144 200 C168 200 160 70 178 70', rc: 'M470 204 L470 124', short: 'M144 250 C164 250 164 300 186 300', smb: 'M502 228 L528 210', ccl: 'M330 364 L330 354', img: 'M502 300 L528 288', log: 'M502 340 L528 360' },
    tags: { feed: [160, 150], rc: [470, 160], short: [162, 300], smb: [515, 205] } },
  tall: { w: 360, h: 760,
    dev: [12, 10, 166, 96], id: [186, 10, 162, 96], cp: [12, 128, 336, 108], sub: [6, 258, 348, 494], vnet: [16, 286, 328, 250],
    hosts: [28, 316, 304, 156], cc: [28, 482, 304, 34], files: [16, 550, 162, 72], gallery: [186, 550, 158, 72], logs: [16, 634, 328, 60],
    links: { feed: 'M95 106 L95 128', rc: 'M300 316 L300 236', short: 'M12 70 C-2 70 -2 360 28 360', smb: 'M96 472 L96 550', ccl: 'M180 482 L180 472', img: 'M260 472 L264 550', log: 'M180 536 L180 634' },
    tags: { feed: [95, 117], rc: [300, 276], short: [6, 220], smb: [96, 511] } }
};
function svgIcon(k, x, y, s) { const sc = (s || 22) / 24; return `<g class="aic" transform="translate(${x},${y}) scale(${sc})"><path d="${ICONS[k] || ''}"/></g>`; }
function archBox(L, key, title, lines, ico, o) {
  const b = L[key]; if (!b) return '';
  const on = o.hi && o.hi.includes(key); const dim = o.hi && o.hi.length && !on;
  return `<g class="ab ${on ? 'hi' : ''} ${dim ? 'dim' : ''}"><rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="11"/>${ico ? svgIcon(ico, b[0] + 10, b[1] + 10, 20) : ''}<text x="${b[0] + (ico ? 36 : 12)}" y="${b[1] + 25}" class="abt">${esc(title)}</text>${lines.map((l, i) => `<text x="${b[0] + 12}" y="${b[1] + 45 + i * 17}" class="abs">${esc(l)}</text>`).join('')}</g>`;
}
function archChips(L, key, chips, title, o) {
  const b = L[key]; const on = o.hi && o.hi.includes(key); const dim = o.hi && o.hi.length && !on;
  const cw = (b[2] - 30) / 2;
  return `<g class="ab cpbox ${on ? 'hi' : ''} ${dim ? 'dim' : ''}"><rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="12"/><text x="${b[0] + 12}" y="${b[1] + 22}" class="abt">${esc(title)}</text>
    ${chips.map((c, i) => { const x = b[0] + 10 + (i % 2) * (cw + 10), y = b[1] + 34 + Math.floor(i / 2) * 36; return `<rect class="chip ${o.chipHi === i ? 'on' : ''}" x="${x}" y="${y}" width="${cw}" height="28" rx="7"/><text x="${x + cw / 2}" y="${y + 18.5}" text-anchor="middle" class="abc">${esc(c)}</text>`; }).join('')}</g>`;
}
function archHosts(L, o) {
  const b = L.hosts; const n = clamp(o.hosts || 3, 1, 4); const cx = o.mode === 'cx';
  const on = o.hi && o.hi.includes('hosts'); const dim = o.hi && o.hi.length && !on;
  const personal = o.pool === 'personal'; const seats = personal ? 1 : clamp(o.sess || 12, 1, 16);
  const used = personal ? 1 : Math.min(seats, Math.ceil((o.users || seats * n * 0.7) / n));
  const gap = 8, hw = (b[2] - 20 - gap * (n - 1)) / n, hy = b[1] + 34, hhh = b[3] - 44;
  const cols = seats > 9 ? 4 : seats > 4 ? 3 : seats > 1 ? 2 : 1; const rows = Math.ceil(seats / cols);
  let s = `<g class="ab hostpool ${on ? 'hi' : ''} ${dim ? 'dim' : ''}"><rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="11"/><text x="${b[0] + 12}" y="${b[1] + 22}" class="abt">${esc(cx ? 'Delivery group: VDA machines' : personal ? 'Personal host pool' : 'Host pool: session hosts')}</text>`;
  for (let i = 0; i < n; i++) {
    const x = b[0] + 10 + i * (hw + gap); const off = o.off && i >= n - o.off;
    s += `<g class="vm ${off ? 'off' : ''}"><rect x="${x}" y="${hy}" width="${hw}" height="${hhh}" rx="8"/><text x="${x + hw / 2}" y="${hy + 16}" text-anchor="middle" class="abc">${esc(cx ? 'VDA ' + (i + 1) : (personal ? 'pc-' : 'avd-') + i)}</text>`;
    const sz = Math.min(10, (hw - 14) / cols - 3), sx = x + (hw - cols * (sz + 3)) / 2;
    for (let j = 0; j < seats; j++) { const r = Math.floor(j / cols), c = j % cols; s += `<rect class="seat ${!off && j < used ? 'on' : ''}" x="${sx + c * (sz + 3)}" y="${hy + 26 + r * (sz + 3)}" width="${sz}" height="${sz}" rx="2"/>`; }
    if (off) s += `<text x="${x + hw / 2}" y="${hy + hhh - 8}" text-anchor="middle" class="abs">stopped</text>`;
    s += '</g>'; if (rows < 0) break;
  }
  return s + '</g>';
}
function archSvg(layout, o) {
  const L = ARCH[layout]; const C = CTRY(); const cx = o.mode === 'cx';
  const link = (k, cls) => `<path class="al ${cls || ''}" d="${L.links[k]}"/>`;
  const tag = (k, n) => `<g class="atag"><circle cx="${L.tags[k][0]}" cy="${L.tags[k][1]}" r="10"/><text x="${L.tags[k][0]}" y="${L.tags[k][1] + 4}" text-anchor="middle">${n}</text></g>`;
  const step = o.step || 0; const sl = k => (step && o.stepLinks && o.stepLinks[step] && o.stepLinks[step].includes(k)) ? 'go' : '';
  let s = `<svg viewBox="0 0 ${L.w} ${L.h}" class="arch ${layout === 'tall' ? 'arch-tall' : 'arch-wide'}" role="img" aria-label="${esc(archAlt(o))}">`;
  s += `<rect class="asub" x="${L.sub[0]}" y="${L.sub[1]}" width="${L.sub[2]}" height="${L.sub[3]}" rx="14"/><text x="${L.sub[0] + 12}" y="${L.sub[1] + 18}" class="abl">Your Azure subscription: ${esc(C.az.name)}</text>`;
  s += `<rect class="avnet" x="${L.vnet[0]}" y="${L.vnet[1]}" width="${L.vnet[2]}" height="${L.vnet[3]}" rx="12"/><text x="${L.vnet[0] + 12}" y="${L.vnet[1] + 18}" class="abl">Virtual network: no public IPs</text>`;
  s += link('feed', sl('feed')) + link('rc', 'out ' + sl('rc')) + (o.short !== false ? link('short', 'udp ' + sl('short')) : '') + link('smb', sl('smb')) + link('img', 'thin') + link('log', 'thin') + (cx ? link('ccl', 'thin') : '');
  s += archBox(L, 'dev', 'Users', [cx ? 'Citrix Workspace app' : 'Windows App', 'Laptop, thin client,', 'phone or browser'], 'users', o);
  s += archBox(L, 'id', 'Microsoft Entra ID', ['Sign-in, MFA, Conditional', 'Access; Intune policies'], 'key', o);
  s += cx ? archChips(L, 'cp', ['Workspace', 'Gateway service', 'Delivery Controller', 'Web Studio'], 'Citrix Cloud (run by Citrix)', o) : archChips(L, 'cp', ['Feed and web', 'Gateway', 'Broker', 'Diagnostics'], 'AVD service (run by Microsoft)', o);
  s += archHosts(L, o);
  if (cx) s += archBox(L, 'cc', 'Cloud Connectors (two or more)', [], 'refresh', o);
  s += archBox(L, 'files', 'Azure Files', ['Premium: FSLogix profiles'], 'folder', o);
  s += archBox(L, 'gallery', 'Compute Gallery', ['Golden image versions'], 'disk', o);
  s += archBox(L, 'logs', 'Log Analytics', ['Insights and alerts'], 'eye', o);
  s += tag('feed', 1) + tag('rc', 2) + (o.short !== false ? tag('short', 3) : '') + tag('smb', 4);
  return s + '</svg>';
}
function archAlt(o) {
  const cx = o.mode === 'cx';
  return cx ? 'Citrix DaaS: users connect through Citrix Cloud; VDA machines in your Azure virtual network register through Cloud Connectors; profiles on Azure Files.'
    : 'Azure Virtual Desktop: users connect to the Microsoft service over HTTPS; session hosts in your virtual network connect out to it; profiles on Azure Files.';
}
function archFigure(id, o) {
  const cx = o.mode === 'cx';
  const legend = [['1', cx ? 'Users sign in to Citrix Workspace and launch over HDX' : 'Users sign in and connect over HTTPS 443'], ['2', cx ? 'VDAs register through the Cloud Connectors, which connect out to Citrix Cloud' : 'Hosts connect out on 443 (reverse connect): no inbound ports'], ['3', cx ? 'EDT: HDX over UDP when the network allows' : 'RDP Shortpath: a faster UDP path when the network allows'], ['4', 'Profiles attach from Azure Files over SMB']];
  return `<figure class="arch-fig" id="${id}">${archSvg('wide', o)}${archSvg('tall', o)}<figcaption>${o.caption ? `<span class="cap">${esc(o.caption)}</span>` : ''}${legend.filter(x => o.short !== false || x[0] !== '3').map(x => `<span><i>${x[0]}</i>${esc(x[1])}</span>`).join('')}</figcaption></figure>`;
}

// ================= 24-HOUR CHART =================
function dayChartSvg(r, d, narrow) {
  const W = narrow ? 360 : 720, H = narrow ? 260 : 250, L = narrow ? 30 : 40, R = 10, T = narrow ? 30 : 34, B = 30;
  const pw = W - L - R, ph = H - T - B; const bw = pw / 24;
  const day = r.day; const total = r.total; const per = r.pooled ? r.sess : 1;
  const need = day.map(x => x.s / per); const yMax = Math.max(1, total, ...need) * 1.1;
  const Y = v => T + ph - (v / yMax) * ph;
  const ph2 = { up: 'Ramp-up', peak: 'Peak', down: 'Ramp-down', off: 'Off-peak' };
  let s = `<svg viewBox="0 0 ${W} ${H}" class="dchart ${narrow ? 'dc-n' : 'dc-w'}" role="img" aria-label="${esc(dayAlt(r, d))}">`;
  if (d.auto && r.pooled) {
    let i = 0; while (i < 24) { const p = day[i].ph; let j = i; while (j < 24 && day[j].ph === p) j++; s += `<rect class="pb ${p}" x="${L + i * bw}" y="${T - (narrow ? 20 : 22)}" width="${(j - i) * bw - 1}" height="${narrow ? 14 : 16}" rx="3"/>`; if (!narrow && (j - i) * bw > 58) s += `<text x="${L + (i + j) / 2 * bw}" y="${T - 10}" text-anchor="middle" class="pbt">${ph2[p]}</text>`; i = j; }
  }
  [0, Math.ceil(total / 2), total].filter((v, k, a) => a.indexOf(v) === k).forEach(v => { s += `<line class="dgrid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="dax">${v}</text>`; });
  day.forEach((x, h) => { const v = x.on; s += `<rect class="dbar" x="${L + h * bw + 1.5}" y="${Y(v)}" width="${bw - 3}" height="${Math.max(0, T + ph - Y(v))}" rx="2"><title>${hh(h)}: ${v} running, about ${Math.round(x.s)} signed in</title></rect>`; });
  s += `<polyline class="dneed" points="${need.map((v, h) => `${L + h * bw + bw / 2},${Y(v)}`).join(' ')}"/>`;
  s += `<line class="dtot" x1="${L}" x2="${W - R}" y1="${Y(total)}" y2="${Y(total)}"/>`;
  for (let h = 0; h < 24; h += narrow ? 6 : 3) s += `<text x="${L + h * bw + bw / 2}" y="${H - 10}" text-anchor="middle" class="dax">${hh(h).slice(0, 2)}</text>`;
  return s + '</svg>';
}
function dayAlt(r, d) {
  const on = r.day.map(x => x.on); const mx = Math.max(...on), mn = Math.min(...on);
  return 'Hosts running each hour of a weekday: from ' + mn + ' to ' + mx + ' of ' + r.total + (d.auto ? ', following the scaling plan.' : ', all day.');
}
function dayChart(r, d) {
  const lab = r.pooled ? 'Hosts running' : 'Desktops running';
  return `<figure class="dfig">${dayChartSvg(r, d, false)}${dayChartSvg(r, d, true)}<figcaption><span><i class="lg dbarl"></i>${lab}</span><span><i class="lg dneedl"></i>${r.pooled ? 'Hosts needed for the people signed in' : 'Desktops in use'}</span><span><i class="lg dtotl"></i>${r.pooled ? 'Hosts in the pool' : 'Desktops in the pool'}</span>${d.auto && r.pooled ? '<span><i class="lg pbl"></i>Scaling plan phase</span>' : ''}</figcaption></figure>`;
}
