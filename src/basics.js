// ---- basics.js: VDI basics explorer for beginners ----
const FLOW = [
  ['Sign in', 'The user opens Windows App and signs in with Entra ID. MFA and Conditional Access are checked here.', ['dev', 'id'], ['feed'], -1],
  ['Get the feed', 'Windows App downloads the feed: the desktops and apps from every application group the user is assigned to.', ['dev', 'cp'], ['feed'], 0],
  ['Connect to the gateway', 'Clicking the desktop opens a connection to the AVD gateway over HTTPS 443.', ['dev', 'cp'], ['feed'], 1],
  ['The broker picks a host', 'The broker chooses a session host using the load balancing method and the max session limit.', ['cp', 'hosts'], [], 2],
  ['Reverse connect', 'The host\'s agent already has an outbound connection to the service, so the session is joined through the gateway. Nothing connects in to the host.', ['hosts', 'cp'], ['rc'], 1],
  ['Profile and a faster path', 'FSLogix attaches the user\'s profile disk from Azure Files. If UDP is allowed, RDP Shortpath moves the session to a direct or relayed UDP path.', ['hosts', 'files', 'dev'], ['smb', 'short'], -1]
];
const BX = [
  { k: 'The idea', t: 'What a virtual desktop is', fig: () => archFigure('bxFig', { mode: 'avd', hi: ['hosts', 'dev'], hosts: 3, sess: 12, users: 24, short: false }),
    text: 'A virtual desktop is Windows running in a data centre. The user\'s device only shows the screen and sends the keyboard and mouse, so the data and the apps never leave the data centre.',
    like: 'Watching a film on a streaming service instead of buying the disc. The film stays on their servers; your TV only shows the picture.',
    points: ['Any device works: a cheap laptop, a thin client, a Mac or a tablet.', 'Data stays in the data centre, which is why lockdown policies matter so much.', 'Replace a lost laptop and the user carries on where they left off.', 'Azure Virtual Desktop (AVD) is Microsoft\'s service for this; Citrix and Omnissa Horizon are the other big names.'] },
  { k: 'The big idea', t: 'Multi-session Windows', widget: 'multi',
    text: 'Windows 11 Enterprise multi-session lets many people use one Windows VM at the same time, each with their own desktop. It only runs in Azure, as AVD session hosts (or on Azure Local).',
    like: 'A coach instead of a car each. Twenty people get to the same place for a fraction of the cost, and there is one vehicle to service instead of twenty.',
    points: ['Far fewer VMs to run, patch and pay for than one VM each.', 'Users still get a normal Windows 11 desktop with Office, Edge and Teams.', 'Licences: Microsoft 365 E3, E5, F3 or Business Premium (and some others) include the right to use it.', 'The hosts are billed at Linux compute rates, because the users\' licences cover Windows.'] },
  { k: 'Who does what', t: 'What Microsoft runs, and what you run', fig: () => archFigure('bxFig', { mode: 'avd', hi: ['cp'], hosts: 3, sess: 12, users: 24, short: false }),
    text: 'AVD is split in two. Microsoft runs the control plane: web access and the feed, the gateway, the broker and diagnostics. You run everything in your subscription.',
    like: 'A serviced office. The landlord runs reception, the lifts and security. You choose the furniture, hand out the keys and set the house rules.',
    points: ['Microsoft: the feed, gateway, broker, diagnostics and agent updates. Included in the service.', 'You: session host VMs, images, the network, FSLogix storage, identity, policies and monitoring.', 'Host pool: your group of identical session hosts.', 'Application group: the desktop or RemoteApps users get, and who is assigned. Workspace: what shows up in Windows App.'] },
  { k: 'Under the bonnet', t: 'How a connection works', widget: 'flow',
    text: 'Six steps happen between a user clicking a desktop and seeing it. Step through them: notice that nothing ever connects in to the session hosts.',
    like: 'A hotel switchboard. You call reception (the gateway), they find a free room (the broker), and the guest in that room has already left their line open to reception (reverse connect), so reception just connects you.',
    points: ['No public IPs and no inbound ports on the hosts: the agent connects out on 443.', 'Load balancing and the max session limit decide which host you land on.', 'RDP Shortpath uses UDP for lower latency when the network allows it, and falls back to TCP.', 'Windows App is the client. The old Remote Desktop client (MSI) reached end of support on 27 March 2026.'] },
  { k: 'A key choice', t: 'Pooled or personal', widget: 'pool',
    text: 'Pooled host pools share hosts between many users, with the profile following them. Personal host pools give each user their own VM, kept for them.',
    like: 'Hot-desking or your own office. Hot-desking is cheaper and easier to tidy; your own office keeps your things exactly where you left them.',
    points: ['Pooled: cheapest, easiest to patch, needs FSLogix, no admin rights for users.', 'Personal: admin rights, apps that cannot share, but one VM to pay for each person.', 'Personal desktops should switch off when idle: autoscale for personal desktops plus Start VM on Connect.', 'Many estates use both: pooled for most staff, personal for developers.'] },
  { k: 'Sharing hosts', t: 'Load balancing and session limits', widget: 'lb',
    text: 'When people sign in, the broker spreads them across hosts. Breadth-first gives each person more room; depth-first fills one host first so the others can be switched off.',
    like: 'Seating people in a restaurant. Breadth-first spreads them out so everyone has space. Depth-first fills one section first so the other sections need no staff yet.',
    points: ['Max session limit is the most users a host will accept: set it to what the host can carry, not higher.', 'Breadth-first: best experience, all hosts must be on.', 'Depth-first: fewer hosts running, which saves money at quiet times.', 'Scaling plans switch between them by time of day.'] },
  { k: 'Profiles', t: 'FSLogix: the profile follows you', widget: 'fsx',
    text: 'In a pooled host pool people land on a different host each time. FSLogix keeps each profile in a VHDX file on Azure Files and attaches it at sign-in, so Windows sees a normal local profile.',
    like: 'A gym locker you carry with you. Whichever changing room you use, your own locker with your kit appears there.',
    points: ['Outlook cache, Teams data, desktop and settings all follow the user.', 'Use Azure Files premium (SSD) so the 9am logon rush does not slow down.', 'Users need share permissions (Storage File Data SMB Share Contributor) and NTFS permissions.', 'A profile disk opens in one session at a time: limit disconnected sessions so ghosts do not lock it.'] },
  { k: 'Identity', t: 'Joining hosts and signing in', widget: 'join',
    text: 'Session hosts must join a directory: Microsoft Entra ID (cloud only), or Active Directory Domain Services (with hybrid identity). The choice changes how profiles and sign-in work.',
    like: 'Which company hands out the building passes. Either way staff get in, but the pass office, the forms and the rules are different.',
    points: ['Entra joined: no domain controllers needed; users need the Virtual Machine User Login role; files use Microsoft Entra Kerberos.', 'AD DS joined: needs domain controllers reachable from Azure; files use AD DS authentication.', 'Single sign-on with Entra ID removes the second password prompt and applies Conditional Access to the desktop itself.', 'Enrol hosts in Intune to manage them like any other Windows device.'] },
  { k: 'Running it', t: 'Golden images and updates', widget: 'img',
    text: 'Pooled hosts should be identical and disposable. Build a golden image, store versions in Azure Compute Gallery, and replace hosts with the new version instead of patching them by hand.',
    like: 'A restaurant chain. To change the menu, send out a new recipe card to every branch, rather than visiting each kitchen to tweak the dishes.',
    points: ['Drain mode stops new sessions on a host while current users finish.', 'Session host update replaces hosts from a new image in batches.', 'Keep the last image: a bad update rolls back to the previous version.', 'Always turn drain mode off again after maintenance.'] },
  { k: 'Saving money', t: 'Autoscale and Start VM on Connect', widget: 'scale',
    text: 'A scaling plan starts hosts before people arrive and stops them as they leave. Start VM on Connect starts a host for the first person to connect, so nothing needs to run at night.',
    like: 'Office lights on motion sensors. They come on as people walk in, and go off when the floor is empty.',
    points: ['Four phases: ramp-up, peak, ramp-down and off-peak.', 'Capacity threshold: when running hosts are this full, start another.', 'The Azure Virtual Desktop service principal needs Desktop Virtualization Power On Off Contributor on the subscription.', 'Compute usually falls by half or more for an office-hours pool.'] },
  { k: 'The alternative', t: 'Where Citrix fits', fig: () => archFigure('bxFig', { mode: 'cx', hi: ['cp', 'cc', 'hosts'], hosts: 3, sess: 12, users: 24 }),
    text: 'Citrix DaaS can manage the same kind of Windows multi-session hosts in Azure, adding its own control plane, the HDX protocol, image tools and policies. It can also run across other clouds and your own data centre.',
    like: 'A specialist travel agent versus booking direct. Booking direct is cheaper and fine for most trips; the agent earns their fee on complicated journeys.',
    points: ['Pieces: Citrix Cloud, two or more Cloud Connectors per location, a VDA on every machine, and Citrix Workspace app.', 'It wins on hybrid and multi-cloud estates, poor networks, specialist devices, Linux desktops and anti-keylogging.', 'It costs a Citrix subscription per user on top of the Azure bill and the Microsoft licences.', 'The AVD or Citrix? tab helps you decide, client by client.'] },
  { k: 'Keeping data in', t: 'Locking it down, in layers', widget: 'layers',
    text: 'The data stays in the data centre only if you close the ways out. Lockdown works in layers, from who can sign in to what can cross to the user\'s device.',
    like: 'A secure reading room. Bags stay in lockers, there is no photocopier, staff watch the room and a camera covers the door. Each layer catches what the others miss.',
    points: ['Every control has a cost in usability: plan for the help desk calls.', 'Redirection settings live in the host pool RDP properties and session host policies.', 'The browser is a way out too: block uploads to personal cloud storage.', 'The Lockdown tab lets you build a policy set and test it against leaks and attacks.'] }
];
const BX_WORDS = [['Host pool', 'A group of identical session host VMs.'], ['Session host', 'A VM that users sign in to: multi-session or personal.'], ['Application group', 'The desktop or RemoteApps users get from a host pool, and who is assigned.'], ['Workspace', 'Groups application groups into the feed users see.'], ['RemoteApp', 'One app streamed on its own, without the full desktop.'], ['FSLogix', 'Keeps each profile in a VHDX on a file share and attaches it at sign-in.'], ['Drain mode', 'Stops new sessions on a host while current users finish.'], ['Scaling plan', 'Autoscale schedule: ramp-up, peak, ramp-down and off-peak.'], ['Reverse connect', 'Hosts connect out to the service, so no inbound ports are needed.'], ['RDP Shortpath', 'A UDP path for the session, for lower latency.'], ['Windows App', 'Microsoft\'s client for AVD, Windows 365 and Dev Box.'], ['HDX and EDT', 'Citrix\'s display protocol, and its UDP transport.'], ['VDA', 'Citrix Virtual Delivery Agent, installed on every Citrix machine.'], ['Cloud Connector', 'Citrix servers in your network that link it to Citrix Cloud.'], ['Machine catalog and delivery group', 'Citrix\'s group of machines, and who gets them.']];

function bxWidget(w) {
  const B = S.bx; const C = CTRY();
  if (w === 'multi') {
    const m = B.multi || 'multi'; const n = 24; const single = m === 'single';
    const vms = single ? n : 2; const cost = single ? n * C.p.Standard_D2s_v5 * PRICE_META.hours : 3 * C.p.Standard_D8s_v5 * PRICE_META.hours;
    return `<div class="bx-wid"><div class="row"><span class="muted">24 office staff on</span><div class="seg">${[['single', 'One VM each'], ['multi', 'Shared multi-session hosts']].map(([k, l]) => `<button class="${m === k ? 'on' : ''}" data-a="bxSet" data-k="multi" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="vmgrid ${single ? 'one' : 'many'}">${single ? Array.from({ length: n }, (x, i) => `<div class="mvm">${icon('user')}<small>vm-${i + 1}</small></div>`).join('') : [0, 1].map(h => `<div class="mvm big"><b>avd-${h}</b><div class="seats">${Array.from({ length: 12 }, () => `<i class="on"></i>`).join('')}</div><small>12 people</small></div>`).join('') + '<div class="mvm big spare"><b>avd-2</b><div class="seats">' + Array.from({ length: 12 }, () => '<i></i>').join('') + '</div><small>spare</small></div>'}</div>
      <div class="meter" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><dt>VMs to patch</dt><dd>${single ? n : 3}</dd></div><div><dt>Windows logins to manage</dt><dd>${vms === n ? n : '3 hosts'}</dd></div><div><dt>Compute if run 24/7</dt><dd>${roundMoney(cost)}</dd></div></div>
      <p class="muted">${single ? '24 × D2s v5, one per person.' : 'Two D8s v5 hosts carry the 24, plus a spare.'} Prices for ${esc(C.az.name)} before autoscale, which cuts both a lot.</p></div>`;
  }
  if (w === 'flow') {
    const i = clamp(B.flow || 0, 0, FLOW.length - 1); const f = FLOW[i];
    const links = {}; links[1] = f[3];
    return `<div class="bx-wid"><div class="flowbar">${FLOW.map((x, j) => `<button class="bx-n ${j === i ? 'on' : j < i ? 'past' : ''}" data-a="bxSet" data-k="flow" data-v="${j}" aria-label="Step ${j + 1}: ${esc(x[0])}">${j + 1}</button>`).join('')}</div>
      <div class="flowtxt"><b>${i + 1}. ${esc(f[0])}</b><p>${esc(f[1])}</p></div>
      ${archFigure('bxFig', { mode: 'avd', hi: f[2], hosts: 3, sess: 12, users: 24, step: 1, stepLinks: links, chipHi: f[4] })}
      <div class="row"><button class="b sm" data-a="bxSet" data-k="flow" data-v="${Math.max(0, i - 1)}" ${i === 0 ? 'disabled' : ''}>Back</button><button class="b sm primary" data-a="bxSet" data-k="flow" data-v="${Math.min(FLOW.length - 1, i + 1)}" ${i === FLOW.length - 1 ? 'disabled' : ''}>Next step</button></div></div>`;
  }
  if (w === 'pool') {
    const p = B.pool || 'pooled';
    return `<div class="bx-wid"><div class="row"><span class="muted">Host pool type</span><div class="seg">${[['pooled', 'Pooled'], ['personal', 'Personal']].map(([k, l]) => `<button class="${p === k ? 'on' : ''}" data-a="bxSet" data-k="pool" data-v="${k}">${l}</button>`).join('')}</div></div>
      ${archFigure('bxFig', { mode: 'avd', hi: ['hosts', p === 'pooled' ? 'files' : 'hosts'], hosts: 4, sess: p === 'pooled' ? 12 : 1, users: p === 'pooled' ? 30 : 4, pool: p, short: false })}
      <div class="scroll"><table class="bx-st"><thead><tr><th></th><th>Pooled</th><th>Personal</th></tr></thead><tbody>
        <tr><td>Users per VM</td><td>Many</td><td>One</td></tr><tr><td>Profiles</td><td>FSLogix on Azure Files</td><td>On the VM\'s own disk</td></tr><tr><td>Admin rights</td><td>No</td><td>Possible</td></tr><tr><td>Cost</td><td>Lowest</td><td>Highest: one VM each</td></tr><tr><td>Patching</td><td>Replace hosts from an image</td><td>Patch each VM, like a PC</td></tr></tbody></table></div></div>`;
  }
  if (w === 'lb') {
    const alg = B.alg || 'breadth'; const users = clamp(B.lbu == null ? 10 : B.lbu, 0, 36); const max = 12; const hosts = [0, 0, 0];
    for (let u = 0; u < users; u++) { let k; if (alg === 'breadth') { k = hosts.indexOf(Math.min(...hosts)); } else { k = hosts.findIndex(x => x < max); } if (k < 0 || hosts[k] >= max) break; hosts[k]++; }
    const off = alg === 'depth' ? hosts.filter(x => x === 0).length : 0;
    return `<div class="bx-wid"><div class="row"><span class="muted">Load balancing</span><div class="seg">${[['breadth', 'Breadth-first'], ['depth', 'Depth-first']].map(([k, l]) => `<button class="${alg === k ? 'on' : ''}" data-a="bxSet" data-k="alg" data-v="${k}">${l}</button>`).join('')}</div></div>
      <label class="row" style="margin-top:8px"><span class="muted">People signed in: <b id="bxLbuV">${users}</b></span><input type="range" min="0" max="36" step="1" value="${users}" id="bxLbu" aria-label="People signed in" style="flex:1;min-width:140px"></label>
      <div class="lbhosts">${hosts.map((n, i) => `<div class="lbh ${alg === 'depth' && n === 0 ? 'off' : ''}"><b>avd-${i}</b><div class="seats">${Array.from({ length: max }, (x, j) => `<i class="${j < n ? 'on' : ''}"></i>`).join('')}</div><small>${n} of ${max}${alg === 'depth' && n === 0 ? ': can be off' : ''}</small></div>`).join('')}</div>
      <p class="muted">${alg === 'breadth' ? 'Each new person goes to the emptiest host: the most room each, but every host must be running.' : 'Each new person goes to the first host with space: ' + (off ? off + ' host' + (off > 1 ? 's' : '') + ' can stay switched off.' : 'all hosts are needed now.')} Max session limit: ${max}.${users > 3 * max ? ' Everyone over ' + 3 * max + ' would get "no available resources".' : ''}</p></div>`;
  }
  if (w === 'fsx') {
    const on = B.fsx !== 'off'; const day = B.fday || 'mon';
    const host = day === 'mon' ? 'avd-0' : 'avd-2';
    return `<div class="bx-wid"><div class="row"><span class="muted">FSLogix</span><div class="seg">${[['on', 'On'], ['off', 'Off']].map(([k, l]) => `<button class="${(on ? 'on' : 'off') === k ? 'on' : ''}" data-a="bxSet" data-k="fsx" data-v="${k}">${l}</button>`).join('')}</div><span class="muted">Sign in on</span><div class="seg">${[['mon', 'Monday: avd-0'], ['tue', 'Tuesday: avd-2']].map(([k, l]) => `<button class="${day === k ? 'on' : ''}" data-a="bxSet" data-k="fday" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="fsx"><div class="fsxbox">${icon('server')}<b>${host}</b><small>Session host</small></div><div class="fsxarrow ${on ? '' : 'dead'}"><span>${on ? 'priya.vhdx attached over SMB' : 'no profile disk'}</span></div><div class="fsxbox ${on ? '' : 'dim'}">${icon('folder')}<b>Azure Files</b><small>\\\\profiles\\priya</small></div></div>
      <div class="status ${on || day === 'mon' ? 'ok' : 'bad'}">${on ? `Priya gets her own desktop, files, Outlook cache and Teams settings on ${host}, wherever she lands.` : day === 'mon' ? 'Monday is fine: a new local profile is created on avd-0.' : 'Tuesday on avd-2: a blank profile. Outlook rebuilds its cache, Teams asks her to sign in again, and Monday\'s desktop files are stuck on avd-0.'}</div></div>`;
  }
  if (w === 'join') {
    return `<div class="bx-wid"><div class="scroll"><table class="bx-st"><thead><tr><th></th><th>Microsoft Entra joined</th><th>AD DS joined (hybrid)</th></tr></thead><tbody>
      <tr><td>Domain controllers</td><td>Not needed</td><td>Needed, reachable from Azure</td></tr>
      <tr><td>FSLogix share sign-in</td><td>Microsoft Entra Kerberos</td><td>AD DS authentication</td></tr>
      <tr><td>Extra role for users</td><td>Virtual Machine User Login</td><td>None</td></tr>
      <tr><td>Group Policy</td><td>No: use Intune</td><td>Yes, plus Intune if enrolled</td></tr>
      <tr><td>Best for</td><td>Cloud-first organisations</td><td>Apps or file servers that need the domain</td></tr></tbody></table></div>
      <p class="muted">Either way, users sign in to Windows App with Entra ID, so Conditional Access and MFA apply to everyone.</p></div>`;
  }
  if (w === 'img') {
    const st = B.img || 0; const v = i => st === 0 ? 1 : st === 1 ? (i < 2 ? 2 : 1) : 2; const dr = i => st === 1 && i >= 2;
    return `<div class="bx-wid"><div class="row"><span class="muted">Roll out image v2</span><div class="seg">${['Before', 'Batch 1', 'Batch 2'].map((l, i) => `<button class="${st === i ? 'on' : ''}" data-a="bxSet" data-k="img" data-v="${i}">${l}</button>`).join('')}</div></div>
      <div class="imgrow"><div class="imgsrc">${icon('disk')}<b>Compute Gallery</b><small>v1 (last month), v2 (this month)</small></div>${[0, 1, 2, 3].map(i => `<div class="imgh v${v(i)} ${dr(i) ? 'drain' : ''}"><b>avd-${i}</b><small>image v${v(i)}${dr(i) ? ', draining' : ''}</small></div>`).join('')}</div>
      <p class="muted">${st === 0 ? 'Every host runs last month\'s image.' : st === 1 ? 'Two hosts replaced with v2. The other two are in drain mode: no new sessions, users finish and get a message.' : 'All hosts run v2. Keep v1 for a while in case you need to roll back, and check drain mode is off.'}</p></div>`;
  }
  if (w === 'scale') {
    const auto = B.auto !== false, sv = !!B.sv; const d = Object.assign({}, DESIGN_DEFAULT, { auto, svmoc: sv }); const r = designCalc(d, C); const r0 = designCalc(Object.assign({}, d, { auto: false }), C);
    return `<div class="bx-wid"><div class="togs" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><label class="tog"><input type="checkbox" id="bxAuto" ${auto ? 'checked' : ''}><span><b>Scaling plan</b><small>40 office users, 08:00 to 18:00</small></span><span></span></label><label class="tog"><input type="checkbox" id="bxSv" ${sv ? 'checked' : ''}><span><b>Start VM on Connect</b><small>Nothing runs at night</small></span><span></span></label></div>
      ${dayChart(r, d)}
      <div class="meter" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><dt>Host hours a month</dt><dd>${Math.round(r.hostHours).toLocaleString('en-GB')}</dd></div><div><dt>Compute a month</dt><dd>${roundMoney(r.compute)}</dd></div><div><dt>Saved against 24/7</dt><dd>${Math.max(0, Math.round(100 - 100 * r.compute / r0.compute))}%</dd></div></div></div>`;
  }
  // layers
  return `<div class="bx-wid"><ol class="layerl">${LOCK_LAYERS.map((l, i) => `<li><span class="ln">${i + 1}</span><div><b>${esc(l[1])}</b><small>${esc(l[2])} ${LOCK.filter(x => x.layer === l[0]).length} settings in the Lockdown tab.</small></div></li>`).join('')}</ol>
    <div class="row" style="margin-top:10px"><button class="b primary" data-a="tab" data-t="lockdown">${icon('lockdown')} Open the Lockdown tab</button></div></div>`;
}
VIEWS.basics = () => {
  const i = clamp(S.bx.i || 0, 0, BX.length - 1); const s = BX[i]; if (i === BX.length - 1) S.done.basics = true; const anim = S.bx.shown !== i; S.bx.shown = i;
  const fig = s.widget ? bxWidget(s.widget) : s.fig();
  return `<div class="page">
    <div class="bhead"><div><h1>VDI basics</h1><p class="sub">Twelve short steps for anyone moving into end-user computing: what a virtual desktop is, how Azure Virtual Desktop works, where Citrix fits, and how to keep data in. About 12 minutes.</p></div><span class="pill ${S.done.basics ? 'ok' : 'info'}">${S.done.basics ? 'Read' : 'Step ' + (i + 1) + ' of ' + BX.length}</span></div>
    <div class="bx-bar"><div class="bx-steps" role="tablist" aria-label="Steps">${BX.map((x, j) => `<button class="bx-n ${j === i ? 'on' : j < i ? 'past' : ''}" data-a="bxGo" data-i="${j}" aria-label="Step ${j + 1}: ${esc(x.t)}" aria-current="${j === i}">${j + 1}</button>`).join('')}</div></div>
    <div class="bx-grid">
      <section class="bx-text ${anim ? 'anim' : ''}" aria-live="polite"><p class="bx-k">${esc(s.k)}</p><h3>${i + 1}. ${esc(s.t)}</h3><p>${esc(s.text)}</p>
        <p class="like"><b>Think of it like this.</b> ${esc(s.like)}</p>
        <ul class="points" style="margin-top:12px">${s.points.map(p => `<li>${esc(loc(p))}</li>`).join('')}</ul>
        <div class="row" style="margin-top:14px"><button class="b" data-a="bxGo" data-i="${i - 1}" ${i === 0 ? 'disabled' : ''}>Previous</button>${i < BX.length - 1 ? `<button class="b primary" data-a="bxGo" data-i="${i + 1}">Next: ${esc(BX[i + 1].t)}</button>` : `<button class="b primary" data-a="tab" data-t="design">${icon('design')} Design a host pool</button>`}</div>
        ${i === BX.length - 1 ? `<h3>Words you will hear</h3><dl class="bxwords">${BX_WORDS.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
      </section>
      <div class="bx-fig">${fig}</div>
    </div></div>`;
};
Object.assign(ACT, {
  bxGo: el => { S.bx.i = clamp(+el.dataset.i, 0, BX.length - 1); render(); const t = $('.bx-bar'); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ behavior: 'smooth' }); },
  bxSet: el => { const k = el.dataset.k; S.bx[k] = ['flow', 'img'].includes(k) ? +el.dataset.v : el.dataset.v; render(); }
});
