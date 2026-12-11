// ---- calc.js: sizing, autoscale and cost model, and the lockdown scoring. Pure functions, so they can be tested outside the page. ----
// Share of peak users signed in at each hour of a weekday.
function hourCurve(pat, start, end) {
  const a = [];
  for (let h = 0; h < 24; h++) {
    let v;
    if (pat === 'allday') v = h < 6 ? 0.45 : h < 8 ? 0.7 : h < 18 ? (h === 12 ? 0.9 : 1) : h < 22 ? 0.8 : 0.55;
    else {
      if (h < start - 1) v = 0;
      else if (h === start - 1) v = 0.2;
      else if (h === start) v = 0.65;
      else if (h < end) v = h === 12 ? 0.85 : 1;
      else if (h === end) v = 0.5;
      else if (h === end + 1) v = 0.25;
      else if (h === end + 2) v = 0.1;
      else v = 0;
      if (pat === 'extended' && h > start && h < end && (h < 9 || h >= 18)) v = Math.min(v, 0.7);
    }
    a.push(v);
  }
  return a;
}
// Scaling plan phase for each hour: ramp-up starts an hour before work, ramp-down at the end of the day, off-peak two hours later.
function phaseOf(h, d) {
  const up = Math.max(0, d.start - 1), peak = d.start, down = d.end, off = Math.min(24, d.end + 2);
  if (h >= up && h < peak) return 'up';
  if (h >= peak && h < down) return 'peak';
  if (h >= down && h < off) return 'down';
  return 'off';
}
// Max sessions a host can carry: Microsoft's users per vCPU less headroom, the lab's memory rule (4 GB for Windows), and GPU memory for graphics.
function hostCapacity(d) {
  const W = WORK[d.work] || WORK.medium; const Z = SIZE(d.pool === 'personal' ? d.psize : d.size);
  const cpu = Math.max(0, Math.floor(Z.vcpu * W.upv * (1 - (d.head || 0) / 100)));
  const mem = Math.max(0, Math.floor((Z.ram - 4) / W.ram));
  const gpu = W.vram ? (Z.vram ? Math.floor(Z.vram / W.vram) : 0) : Infinity;
  const rec = Math.min(cpu, mem, gpu);
  const by = rec === gpu && gpu < Infinity ? 'GPU memory' : rec === mem && mem < cpu ? 'memory' : 'CPU';
  return { W, Z, cpu, mem, gpu, rec, by };
}
function hostsOn(sessions, phase, d, total, sess) {
  if (d.pool === 'personal') return d.auto ? Math.min(total, Math.ceil(sessions - 1e-9)) : total;
  if (!d.auto) return total;
  const minPct = phase === 'up' ? d.rampMin : phase === 'down' ? d.downMin : 0;
  const thr = (phase === 'up' || phase === 'peak' ? d.rampThr : d.downThr) / 100;
  const need = sessions > 1e-9 ? Math.ceil(sessions / (sess * thr) - 1e-9) : 0;
  let min = Math.ceil(total * minPct / 100);
  if (!d.svmoc) min = Math.max(min, 1);
  return Math.max(0, Math.min(total, Math.max(need, min)));
}
// The whole design: capacity, a day of autoscale, and a monthly bill in US dollars.
function designCalc(d, C) {
  const cap = hostCapacity(d); const { W, Z } = cap; const pooled = d.pool !== 'personal';
  const users = Math.max(1, Math.round(d.users)); const price = C.p[Z.api] || 0;
  const sess = pooled ? Math.max(1, d.maxs > 0 ? Math.round(d.maxs) : cap.rec) : 1;
  const peak = Math.ceil(users * d.conc / 100 - 1e-9);
  const hostsPeak = pooled ? Math.ceil(peak / sess) : users;
  const total = pooled ? hostsPeak + (d.spare ? 1 : 0) : users;
  const curve = hourCurve(d.pat, d.start, d.end); const we = (PATTERNS[d.pat] || PATTERNS.office).we;
  const day = curve.map((f, h) => { const s = f * peak; const ph = phaseOf(h, d); return { h, s, ph, on: hostsOn(s, ph, d, total, sess) }; });
  const wend = curve.map((f, h) => { const s = f * peak * we; return { h, s, ph: 'off', on: hostsOn(s, 'off', d, total, sess) }; });
  const sum = (a, k) => a.reduce((x, r) => x + r[k], 0);
  const hostHours = d.auto ? PRICE_META.wkDays * sum(day, 'on') + PRICE_META.weDays * sum(wend, 'on') : total * PRICE_META.hours;
  const sessHours = PRICE_META.wkDays * sum(day, 's') + PRICE_META.weDays * sum(wend, 's');
  const compute = hostHours * price + (d.os === 'server' ? hostHours * Z.vcpu * PRICES.winVcpu : 0);
  const disks = total * (d.disk === 'premium' ? C.p.p10 : C.p.e10);
  const profGB = pooled ? Math.max(100, Math.ceil(users * d.prof * 1.2)) : 0;
  const files = profGB * C.p.files;
  const egressGB = sessHours * PRICES.mbPerHour / 1000;
  const egress = Math.max(0, egressGB - PRICE_META.egressFree) * PRICES.egress;
  const totalCost = compute + disks + files + egress;
  const flags = [];
  const over = pooled && d.maxs > 0 && Math.round(d.maxs) > cap.rec;
  if (W.vram && !Z.vram) flags.push(['bad', 'Graphics users need a GPU size (an NVadsA10 v5).']);
  if (over) flags.push(['bad', 'A max session limit of ' + Math.round(d.maxs) + ' is more than these hosts can carry (' + cap.rec + ', limited by ' + cap.by + '): sessions will be slow at peak.']);
  if (pooled && Z.vcpu < 4) flags.push(['warn', 'Two vCPUs is too small to share well. Multi-session hosts usually start at 4 to 8 vCPUs.']);
  if (!W.vram && Z.vram) flags.push(['warn', 'GPU hosts cost far more: only worth it for graphics users.']);
  if (pooled && sess > 25) flags.push(['warn', sess + ' users a host: when one host fails or restarts, all of them lose their session. Many designs keep it to about 20.']);
  if (pooled && !d.spare) flags.push(['warn', 'No spare host: one failure or a patch reboot leaves people without a desktop at peak.']);
  if (d.disk !== 'premium') flags.push(['warn', 'Standard SSD OS disks slow logons in the morning rush. Use Premium SSD for session hosts.']);
  if (pooled && !d.auto) flags.push(['warn', 'Every host runs 24/7. A scaling plan turns spare hosts off when nobody needs them.']);
  if (!pooled && d.auto && !d.svmoc) flags.push(['bad', 'Personal desktops that switch off need Start VM on Connect, or users find their PC turned off.']);
  if (!pooled && !d.auto) flags.push(['warn', 'Every personal desktop runs 24/7. Turn on autoscale for personal desktops with Start VM on Connect.']);
  if (pooled && d.auto && d.svmoc) flags.push(['info', 'At quiet times no hosts run: the first person to connect waits a minute or two while one starts.']);
  if (d.os === 'server') flags.push(['info', 'Windows Server hosts add a Windows licence charge (unless you use Azure Hybrid Benefit), and each user needs an RDS CAL.']);
  if (pooled && cap.by === 'memory') flags.push(['info', 'Memory, not CPU, limits each host to ' + cap.rec + ' users. Memory-optimised E-series sizes carry more users each.']);
  return { cap, W, Z, pooled, users, price, sess, peak, hostsPeak, total, curve, day, wend, hostHours, sessHours, compute, disks, files, profGB, egress, egressGB,
    total$: totalCost, perUser: totalCost / users, flags, over, fits: !flags.some(f => f[0] === 'bad') };
}
const kinds = n => n + ' kind' + (n === 1 ? '' : 's') + ' of help desk call';
// Lockdown: fill in defaults, score security, run the leak tests and count the help desk calls.
function lockFill(v, plat) { const c = {}; LOCK.forEach(x => { c[x.k] = v && v[x.k] != null ? v[x.k] : x.def; if (x.only && x.only !== plat) c[x.k] = x.def; }); return c; }
function lockEval(v, plat) {
  const c = lockFill(v, plat);
  let got = 0, max = 0; LOCK.forEach(x => { const pts = x.o.map(o => o[2]); max += Math.max(...pts); const o = x.o.find(o2 => o2[0] === c[x.k]); got += o ? o[2] : 0; });
  const tests = LEAKS.map(t => { const r = t.run(c, plat); return { t, lvl: r[0], text: r[1] }; });
  const calls = CALLS.filter(x => x.when(c, plat));
  const sev = calls.reduce((a, x) => a + x.sev, 0);
  return { c, sec: Math.round(100 * got / max), use: Math.max(0, 100 - sev * 3), tests, calls, sev, blocked: tests.filter(x => x.lvl === 'ok').length };
}
// AVD, Citrix or Windows 365: add up the points for each answer.
function chooseEval(ans) {
  const sc = { avd: 0, cx: 0, w365: 0 }; const why = { avd: [], cx: [], w365: [] }; let n = 0;
  CH_Q.forEach(q => { const i = ans[q.k]; if (i == null || !q.o[i]) return; n++; const o = q.o[i]; Object.entries(o[1]).forEach(([k, v]) => { sc[k] += v; }); if (o[2] && CH_WHY[o[2]]) Object.entries(CH_WHY[o[2]]).forEach(([k, t]) => why[k].push(t)); });
  const order = Object.keys(sc).sort((a, b) => sc[b] - sc[a]);
  return { sc, why, n, top: n ? order[0] : null, second: order[1], close: n && sc[order[0]] - sc[order[1]] <= 2 };
}
// Missions: the state to check is { d: design, lock: values, plat, ch: answers }.
function presetVals(p) { return typeof p === 'string' ? Object.assign({}, (LOCK_PRESETS[p] || LOCK_PRESETS.open).v) : Object.assign({}, p || {}); }
function missionState(m, which) {
  const st = m.setup || {}; const so = which === 'sol' ? (m.sol || {}) : {};
  const d = Object.assign({}, DESIGN_DEFAULT, st.d || {}, so.d || {});
  const lock = so.lock != null ? presetVals(so.lock) : presetVals(st.lock || 'open');
  const ch = so.ch != null ? (typeof so.ch === 'string' ? Object.assign({}, (CH_SCEN.find(x => x[0] === so.ch) || [0, 0, {}])[2]) : Object.assign({}, so.ch)) : Object.assign({}, st.ch || {});
  return { d, lock, plat: so.plat || st.plat || 'avd', ch };
}
function missionEval(m, st, C, fx) {
  const d = st.d; const r = designCalc(d, C); const L = lockEval(st.lock, st.plat); const ch = chooseEval(st.ch || {});
  const local = usd => C.cur === 'GBP' ? usd * fx : usd;
  return m.checks.map(k => {
    let ok = false;
    switch (k[0]) {
      case 'pool': ok = d.pool === k[1]; break;
      case 'spare': ok = d.pool !== 'personal' && !!d.spare; break;
      case 'auto': ok = !!d.auto; break;
      case 'svmoc': ok = !!d.svmoc; break;
      case 'fits': ok = r.fits; break;
      case 'gpu': ok = r.Z.vram > 0; break;
      case 'work': ok = d.work === k[1]; break;
      case 'pat': ok = d.pat === k[1]; break;
      case 'start': ok = +d.start === k[1]; break;
      case 'end': ok = +d.end === k[1]; break;
      case 'disk': ok = d.disk === k[1]; break;
      case 'perUser': ok = local(r.perUser) <= k[1][C.key === 'uk' ? 0 : 1] + 1e-9; break;
      case 'sessMax': ok = r.pooled && r.sess <= k[1]; break;
      case 'psizeMin': ok = r.Z.vcpu >= k[1]; break;
      case 'lock': ok = k[2].split('|').includes(L.c[k[1]]); break;
      case 'test': { const x = L.tests.find(y => y.t.id === k[1]); ok = !!x && x.lvl === 'ok'; break; }
      case 'callsMax': ok = L.calls.length <= k[1]; break;
      case 'secMin': ok = L.sec >= k[1]; break;
      case 'ans': ok = (st.ch || {})[k[1]] === k[2]; break;
      case 'verdict': ok = ch.top === k[1]; break;
      case 'os': ok = d.os === k[1]; break;
      case 'dEq': ok = String(d[k[1]]) === String(k[2]); break;
      case 'dMin': ok = +d[k[1]] >= k[2]; break;
      case 'dMax': ok = +d[k[1]] <= k[2]; break;
      case 'maxsSet': ok = r.pooled && +d.maxs > 0 && Math.round(d.maxs) <= r.cap.rec; break;
      case 'sessMin': ok = r.pooled && r.sess >= k[1]; break;
      case 'hostsMax': ok = r.total <= k[1]; break;
      case 'plat': ok = st.plat === k[1]; break;
      case 'useMin': ok = L.use >= k[1]; break;
      case 'notBad': { const x = L.tests.find(y => y.t.id === k[1]); ok = !!x && x.lvl !== 'bad'; break; }
    }
    return { ok, text: k[k.length - 1], k };
  });
}
