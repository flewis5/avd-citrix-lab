// ---- xcon.js ----
// Walkthrough videos for labs whose console screens follow the CON contract: each screen has a label, title, crumb,
// brief, secs, ruleTitle, fields() (k, sec, label, type, opts, def, rec, why, show, chk), rule(f), created(f), acts,
// and one function per act that returns { lvl, title, lines }. xConWalk(p) turns a screen into the adapter that
// xvideos.js draws: the real fields, from the screen's defaults to the recommended answer.
const xLower = s => String(s).replace(/^./, c => c.toLowerCase());
function xConDesc(d, v) {
  if (d.type === 'chk') return { type: 'chk', on: !!v, l: loc(d.l || d.label) };
  if (d.type === 'radio') return { type: 'radio', opts: d.opts.map(o => [loc(o[1]), String(v) === String(o[0])]) };
  if (d.type === 'multi') return { type: 'multi', opts: d.opts.map(o => [loc(o[1]), (v || []).includes(o[0])]) };
  if (d.type === 'sel') { const o = d.opts.find(x => String(x[0]) === String(v)); return { type: 'sel', text: o ? loc(o[1]) : '' }; }
  return { type: 'text', text: v == null ? '' : String(v) };
}
function xConSet(d, v) {
  const D = xConDesc(d, v);
  if (D.type === 'chk') return (D.on ? 'Tick ' : 'Untick ') + D.l + '.';
  if (D.type === 'radio') { const o = D.opts.find(x => x[1]); return 'Choose ' + (o ? o[0] : 'the right option') + '.'; }
  if (D.type === 'multi') { const on = D.opts.filter(x => x[1]).map(x => x[0]); return on.length ? 'Tick ' + vList(on) + '.' : 'Untick every option.'; }
  if (D.type === 'sel') return 'Choose ' + D.text + '.';
  return D.text !== '' ? 'Type ' + D.text + '.' : 'Leave it empty.';
}
function xConIssues(p, f) { const out = {}; CON[p].fields().forEach(d => { if (d.show && !d.show(f)) return; const r = d.chk && d.chk(f); if (r) out[d.k] = { lvl: r[0], msg: loc(r[1]) }; }); return out; }
function xConWalk(p, o) {
  const P = CON[p]; o = o || {};
  const clone = x => JSON.parse(JSON.stringify(x));
  const def = conDefaults(p), rec = conRec(p);
  return {
    id: p, scope: o.scope, area: o.area || 'build', level: o.level || 'Intermediate', dot: o.dot || P.dot,
    title: o.title || P.label, desc: o.desc || 'Every page of the set-up screen, from its defaults to the safe answer for the brief.', brief: P.brief,
    portal: { name: P.title, url: o.url || '', short: o.short || P.title }, verb: o.verb || 'Create', done: o.done || 'Deployment complete',
    ruleTitle: P.ruleTitle, crumb: P.crumb, secs: P.secs, def, rec, endCap: o.endCap,
    fields: (sec, f) => { const iss = xConIssues(p, f); return P.fields().filter(d => d.sec === sec && (!d.show || d.show(f))).map(d => Object.assign(xConDesc(d, f[d.k]), { k: d.k, label: loc(d.label), issue: iss[d.k] || null })); },
    steps: () => {
      const out = []; const f = clone(def);
      P.secs.filter(s => s[0] !== 'review').forEach(([sec]) => P.fields().filter(d => d.sec === sec).forEach(d => {
        if (d.show && !d.show(rec)) return;
        if (JSON.stringify(f[d.k]) === JSON.stringify(rec[d.k])) return;
        const vis = !d.show || d.show(f); const iss = vis ? xConIssues(p, f)[d.k] : null; const set = xConSet(d, rec[d.k]);
        out.push({ k: d.k, sec, label: loc(d.label), keys: [d.k], set: iss ? set : loc(d.label) + ': ' + xLower(set), why: loc(d.why || ''), issue: iss ? iss.msg : '' });
        f[d.k] = clone(rec[d.k]);
      }));
      return out;
    },
    review: f => P.rule(f).map(r => [loc(r[0]), r[1] === 'ok' || r[1] === true]),
    created: f => P.created(f),
    tests: f => P.acts.slice(0, 2).map(a => { const r = P[a[0]](f); return { label: loc(a[1]), res: { lvl: r.lvl, title: loc(r.title), lines: r.lines.map(loc) } }; })
  };
}
