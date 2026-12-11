// ---- choose.js: AVD, Citrix or Windows 365? ----
const CH_LABEL = { avd: 'Azure Virtual Desktop', cx: 'Citrix DaaS (on Azure or hybrid)', w365: 'Windows 365' };
const CH_SHORT = { avd: 'AVD', cx: 'Citrix', w365: 'Windows 365' };
function chResult(e) {
  if (!e.n) return `<div class="chres"><h2>The recommendation</h2><p class="muted">Answer the questions, or try one of the example clients. The scores update as you go.</p></div>`;
  const mx = Math.max(1, ...Object.values(e.sc)); const top = e.top; const users = +S.design.users || 0;
  return `<div class="chres"><h2>The recommendation</h2>
    <div class="chv ${top}"><small>${e.close ? 'Close call, leaning to' : 'Recommended'}</small><b>${esc(CH_LABEL[top])}</b></div>
    <div class="chbars">${['avd', 'cx', 'w365'].map(k => `<div class="chbar ${k === top ? 'top' : ''}"><span>${CH_SHORT[k]}</span><div><i style="width:${Math.round(100 * e.sc[k] / mx)}%"></i></div><b>${e.sc[k]}</b></div>`).join('')}</div>
    <p class="muted">${e.n} of ${CH_Q.length} questions answered.</p>
    ${e.why[top].length ? `<h3>Why</h3><ul class="notes">${e.why[top].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${e.second && e.why[e.second].length ? `<h3>What points the other way</h3><ul class="notes">${e.why[e.second].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${top === 'cx' ? `<p class="why" style="margin-top:10px"><b>Budget for it.</b> At the reported $25 to $40 a user a month, Citrix for ${users} users adds about ${roundMoney(users * 25)} to ${roundMoney(users * 40)} a month on top of Azure${users < 100 ? ', and a 100-user minimum would apply' : ''}.</p>` : ''}
    <p class="muted" style="margin-top:10px">A tool to structure the conversation, not a final answer. Run a pilot with real users before you commit.</p></div>`;
}
VIEWS.choose = () => {
  const a = S.ch.a; const e = chooseEval(a); if (e.n >= 6) S.done.chose = true;
  const mode = S.ch.fig || 'avd';
  return `<div class="page">
    ${missionBar()}
    <div class="bhead"><div><h1>AVD or Citrix?</h1><p class="sub">Most small and mid-sized Microsoft 365 organisations are best on Azure Virtual Desktop. Citrix earns its cost in specific situations. Answer for your client and see which way it points, and why.</p></div><button class="b sm ghost" data-a="chReset">Clear answers</button></div>
    <div class="chscen"><span class="muted">Try an example client:</span>${CH_SCEN.map(s => `<button class="b sm ${S.ch.scen === s[0] ? 'primary' : ''}" data-a="chScen" data-s="${s[0]}">${esc(s[1])}</button>`).join('')}</div>
    <div class="chgrid">
      <section class="chqs">${CH_Q.map((q, qi) => `<div class="chq"><b>${qi + 1}. ${esc(q.q)}</b><div class="chopts" role="group" aria-label="${esc(q.q)}">${q.o.map((o, i) => `<button class="cho ${a[q.k] === i ? 'on' : ''}" data-a="chAns" data-k="${q.k}" data-i="${i}" aria-pressed="${a[q.k] === i}">${esc(o[0])}</button>`).join('')}</div></div>`).join('')}</section>
      <aside class="chside">${chResult(e)}</aside>
    </div>
    <section class="block"><h2>When Citrix will be better than AVD</h2><p class="sub">Each of these is a real reason to pay for Citrix on top of Azure. If none applies, AVD is usually the better buy.</p>
      <div class="cards">${WHEN_CX.map((x, i) => `<div class="card whencx"><span class="wn">${i + 1}</span><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p><p class="muted"><b>For example:</b> ${esc(x[2])}</p></div>`).join('')}</div></section>
    <section class="block"><h2>When AVD is the better choice</h2>
      <div class="cards">${WHEN_AVD.map(x => `<div class="card"><h3>${icon('check')} ${esc(x[0])}</h3><p>${esc(x[1])}</p></div>`).join('')}</div></section>
    <section class="block"><div class="bhead"><div><h2>The same estate, two ways</h2><p class="sub">Citrix DaaS can run the same Windows 11 multi-session hosts in Azure. It replaces the AVD service with Citrix Cloud and adds Cloud Connectors in your network.</p></div><div class="seg">${[['avd', 'Azure Virtual Desktop'], ['cx', 'Citrix DaaS']].map(([k, l]) => `<button class="${mode === k ? 'on' : ''}" data-a="chFig" data-v="${k}">${l}</button>`).join('')}</div></div>
      ${archFigure('chFig', { mode, hi: [], hosts: 3, sess: 12, users: 24 })}</section>
    <section class="block"><h2>Side by side</h2><div class="scroll"><table><thead><tr><th></th><th><span class="pdot azure"></span> Azure Virtual Desktop</th><th>Citrix DaaS</th></tr></thead><tbody>${CH_COMPARE.map(r => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted" style="margin-top:8px">Windows 365 is the third option: a personal Cloud PC per user at a fixed monthly price, managed in Intune, with no host pools or scaling to run. Good for small teams that each want their own PC; AVD is usually cheaper when people can share.</p></section>
  </div>`;
};
Object.assign(ACT, {
  chAns: el => { const k = el.dataset.k, i = +el.dataset.i; if (S.ch.a[k] === i) delete S.ch.a[k]; else S.ch.a[k] = i; S.ch.scen = null; render(); },
  chScen: el => { const s = CH_SCEN.find(x => x[0] === el.dataset.s); if (!s) return; S.ch.a = Object.assign({}, s[2]); S.ch.scen = s[0]; S.done.chose = true; render(); const r = $('.chside'); if (r && window.innerWidth < 900) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  chReset: () => { S.ch.a = {}; S.ch.scen = null; render(); },
  chFig: el => { S.ch.fig = el.dataset.v; render(); }
});
