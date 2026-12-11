// ---- term.js: script lab with guided steps and a simulated PowerShell terminal ----
const TRACK_ORDER = ['build', 'scale', 'lock', 'citrix'];
const TRACKS = {
  build: { label: 'Build AVD', dot: 'azure', shells: ['ps'], tool: { ps: 'Az PowerShell in Azure Cloud Shell' }, file: 'deploy-avd.ps1' },
  scale: { label: 'Autoscale and day-to-day jobs', dot: 'azure', shells: ['ps'], tool: { ps: 'Az PowerShell in Azure Cloud Shell' }, file: 'avd-operations.ps1' },
  lock: { label: 'Lock down the golden image', dot: '', shells: ['ps'], tool: { ps: 'Windows PowerShell on the image VM, run as administrator' }, file: 'lockdown-sessionhost.ps1' },
  citrix: { label: 'Citrix DaaS SDK', dot: 'citrix', shells: ['ps'], tool: { ps: 'Citrix DaaS Remote PowerShell SDK' }, file: 'citrix-daas-operations.ps1' }
};
const OBJ = '\u0001obj';
const J = o => JSON.stringify(o, null, 2);
const ok = out => ({ out, done: true });
const notDone = out => ({ out, done: false });
const fv = (fl, names) => { for (const a of names.split('|')) { const v = fl[a.toLowerCase()]; if (v !== undefined) return v; } return undefined; };
const lc = v => String(v == null ? '' : v).toLowerCase();
function table(rows) { const w = rows[0].map((h, i) => Math.max(...rows.map(r => String(r[i] == null ? '' : r[i]).length))); const line = r => r.map((c, i) => String(c == null ? '' : c).padEnd(w[i])).join(' ').trimEnd(); return [line(rows[0]), w.map(x => '-'.repeat(x)).join(' ')].concat(rows.slice(1).map(line)).join('\n'); }
const SUB = '1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d';
const TOKEN = 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjYwRjQ4QjVBIiwidHlwIjoiSldUIn0.eyJSZWdpc3RyYXRpb25JZCI6Ijg2ZjEifQ.simulated';

// ================= STEPS =================
function trackSteps(track) {
  const C = CTRY(); const RG = 'rg-avd-' + C.rg, HP = 'hp-finance-' + C.rg, WS = 'ws-finance-' + C.rg, SP = 'sp-finance-' + C.rg, L = C.az.region;
  const hpId = `/subscriptions/${SUB}/resourcegroups/${RG}/providers/Microsoft.DesktopVirtualization/hostpools/${HP}`;
  const chkRg = fl => { const g = fv(fl, 'resourcegroupname'); return g !== RG ? { err: `Resource group '${g}' could not be found.` } : null; };
  const chkHp = (fl, k) => { const n = fv(fl, k || 'hostpoolname'); return n !== HP ? { err: `The Resource 'Microsoft.DesktopVirtualization/hostpools/${n}' under resource group '${RG}' was not found.` } : null; };
  if (track === 'build') return [
    { id: 'login', t: 'Sign in to Azure', why: 'Opens a browser to sign in. In Cloud Shell you are already signed in.', cmd: 'Connect-AzAccount', m: /^Connect-AzAccount\b/i, run: () => ok([['m', 'Please select the account you want to login with. (simulated)'], ['', table([['Account', 'SubscriptionName', 'TenantId', 'Environment'], ['you@' + C.dom, 'Contoso Production', '72f988bf-0000-4a1b-9c2d-3e4f5a6b7c8d', 'AzureCloud']])]]) },
    { id: 'vars', t: 'Set variables', why: 'Names used by every later command. Change them to fit your naming standard.', cmd: `$rg = "${RG}"\n$loc = "${L}"\n$hpName = "${HP}"`, keys: ['var:rg', 'var:loc', 'var:hpname'] },
    { id: 'rg', t: 'Create a resource group', why: 'One resource group for the AVD objects keeps permissions and clean-up simple.', cmd: 'New-AzResourceGroup -Name $rg -Location $loc', m: /^New-AzResourceGroup\b/i, need: ['name', 'location'], run: fl => ok([['', `ResourceGroupName : ${fv(fl, 'name')}\nLocation          : ${fv(fl, 'location')}\nProvisioningState : Succeeded\nResourceId        : /subscriptions/${SUB}/resourceGroups/${fv(fl, 'name')}`]]) },
    { id: 'hp', t: 'Create the host pool', why: 'Pooled, breadth-first, with a max session limit that a D8s v5 can really carry for medium users (about 18). The variable keeps the result for the next steps.', cmd: '$hp = New-AzWvdHostPool -ResourceGroupName $rg -Name $hpName -Location $loc -HostPoolType Pooled -LoadBalancerType BreadthFirst -PreferredAppGroupType Desktop -MaxSessionLimit 18', keys: ['var:hp'], m: /^New-AzWvdHostPool\b/i, need: ['resourcegroupname', 'name', 'location', 'hostpooltype', 'loadbalancertype', 'preferredappgrouptype'], pre: ['rg'],
      run: fl => { const e = chkRg(fl); if (e) return e; const t = fv(fl, 'hostpooltype'), lb = fv(fl, 'loadbalancertype'), pa = fv(fl, 'preferredappgrouptype'), mx = fv(fl, 'maxsessionlimit');
        if (!['pooled', 'personal', 'byodesktop'].includes(lc(t))) return { err: `Cannot bind parameter 'HostPoolType'. Cannot convert value "${t}" to type "HostPoolType". Valid values: Personal, Pooled, BYODesktop.` };
        if (!['breadthfirst', 'depthfirst', 'persistent'].includes(lc(lb))) return { err: `Cannot convert value "${lb}" to type "LoadBalancerType". Valid values: BreadthFirst, DepthFirst, Persistent.` };
        if (lc(t) === 'pooled' && lc(lb) === 'persistent') return { err: 'Persistent load balancing is only for personal host pools.' };
        if (!['desktop', 'railapplications', 'none'].includes(lc(pa))) return { err: `Cannot convert value "${pa}" to type "PreferredAppGroupType". Valid values: Desktop, RailApplications, None.` };
        if (fv(fl, 'name') !== HP) return notDone([['w', 'The guided steps use the name ' + HP + '. Set $hpName and try again.']]);
        const out = [['', table([['Name', 'Location', 'HostPoolType', 'LoadBalancerType', 'MaxSessionLimit'], [HP, fv(fl, 'location'), t, lb, mx || 999999]])]];
        if (mx === undefined) return notDone(out.concat([['w', 'No -MaxSessionLimit: the pool would accept far more users per host than a D8s v5 can carry. Add -MaxSessionLimit 18.']]));
        if (+mx > 18) out.push(['w', 'Above about 18, medium users on a D8s v5 run short of memory at peak. See the Design tab.']);
        return ok(out); }, cap: () => OBJ },
    { id: 'dag', t: 'Create the desktop application group', why: 'The application group is what users are assigned to. HostPoolArmPath links it to the host pool.', cmd: '$dag = New-AzWvdApplicationGroup -ResourceGroupName $rg -Name "$hpName-DAG" -Location $loc -HostPoolArmPath $hp.Id -ApplicationGroupType Desktop', keys: ['var:dag'], m: /^New-AzWvdApplicationGroup\b/i, need: ['resourcegroupname', 'name', 'location', 'hostpoolarmpath', 'applicationgrouptype'], pre: ['hp'],
      run: fl => { const e = chkRg(fl); if (e) return e; const t = fv(fl, 'applicationgrouptype'); if (!['desktop', 'remoteapp'].includes(lc(t))) return { err: `Cannot convert value "${t}" to type "ApplicationGroupType". Valid values: RemoteApp, Desktop.` }; return ok([['', table([['Name', 'Location', 'ApplicationGroupType', 'HostPoolArmPath'], [fv(fl, 'name'), fv(fl, 'location'), t, hpId]])]]); }, cap: () => OBJ },
    { id: 'ws', t: 'Create a workspace and register the app group', why: 'Users only see application groups registered to a workspace. Forget this and Windows App shows nothing.', cmd: `New-AzWvdWorkspace -ResourceGroupName $rg -Name "${WS}" -Location $loc -ApplicationGroupReference $dag.Id`, m: /^New-AzWvdWorkspace\b/i, need: ['resourcegroupname', 'name', 'location'], pre: ['dag'],
      run: fl => { const e = chkRg(fl); if (e) return e; const out = [['', table([['Name', 'Location', 'ApplicationGroupReference'], [fv(fl, 'name'), fv(fl, 'location'), fv(fl, 'applicationgroupreference') ? '{' + HP + '-DAG}' : '{}']])]]; return fv(fl, 'applicationgroupreference') ? ok(out) : notDone(out.concat([['w', 'Created, but no application group is registered: users would see an empty workspace. Add -ApplicationGroupReference $dag.Id.']])); } },
    { id: 'grp', t: 'Find the Finance-Team group', why: 'Assign groups, not individual people: joiners and leavers are then handled in one place.', cmd: '$grp = Get-AzADGroup -DisplayName "Finance-Team"', keys: ['var:grp'], m: /^Get-AzADGroup\b/i, need: ['displayname'], run: fl => fv(fl, 'displayname') !== 'Finance-Team' ? ok([['', '']]) : ok([['', table([['DisplayName', 'Id', 'Description'], ['Finance-Team', '5b1c2d3e-4f50-6a7b-8c9d-0e1f2a3b4c5d', 'Finance staff']])]]), cap: () => OBJ },
    { id: 'dvu', t: 'Give the group the desktop', why: 'Desktop Virtualization User on the application group lets the group see and launch the desktop.', cmd: 'New-AzRoleAssignment -ObjectId $grp.Id -RoleDefinitionName "Desktop Virtualization User" -ResourceName $dag.Name -ResourceGroupName $rg -ResourceType "Microsoft.DesktopVirtualization/applicationGroups"', m: /^New-AzRoleAssignment\b(?=.*Desktop Virtualization User)/i, need: ['objectid', 'roledefinitionname', 'resourcegroupname'], pre: ['grp', 'dag'],
      run: fl => { const e = chkRg(fl); if (e) return e; if (!fv(fl, 'resourcetype')) return { err: 'With -ResourceName, also give -ResourceType "Microsoft.DesktopVirtualization/applicationGroups".' }; return ok([['', `RoleAssignmentName : ${'8f1a2b3c-4d5e-6f70-8192-a3b4c5d6e7f8'}\nScope              : /subscriptions/${SUB}/resourcegroups/${RG}/providers/Microsoft.DesktopVirtualization/applicationGroups/${HP}-DAG\nDisplayName        : Finance-Team\nRoleDefinitionName : Desktop Virtualization User\nObjectType         : Group`]]); } },
    { id: 'vml', t: 'Let them sign in to Entra joined hosts', why: 'Entra joined hosts also check the user may sign in to the VM itself. Without this role, connections fail at the Windows sign-in.', cmd: 'New-AzRoleAssignment -ObjectId $grp.Id -RoleDefinitionName "Virtual Machine User Login" -ResourceGroupName $rg', m: /^New-AzRoleAssignment\b(?=.*Virtual Machine User Login)/i, need: ['objectid', 'roledefinitionname', 'resourcegroupname'], pre: ['grp'],
      run: fl => { const e = chkRg(fl); if (e) return e; return ok([['', `Scope              : /subscriptions/${SUB}/resourceGroups/${RG}\nDisplayName        : Finance-Team\nRoleDefinitionName : Virtual Machine User Login`]]); } },
    { id: 'token', t: 'Create a registration key', why: 'New hosts use this key to join the pool. Keep the expiry short: from 1 hour up to 27 days.', cmd: '$token = (New-AzWvdRegistrationInfo -ResourceGroupName $rg -HostPoolName $hpName -ExpirationTime (Get-Date).AddHours(4)).Token', keys: ['var:token'], m: /^New-AzWvdRegistrationInfo\b/i, need: ['resourcegroupname', 'hostpoolname', 'expirationtime'], pre: ['hp'],
      run: fl => { const e = chkRg(fl) || chkHp(fl); if (e) return e; const x = String(fv(fl, 'expirationtime')); const dm = x.match(/AddDays\((\d+)\)/i); if (dm && +dm[1] > 27) return { err: 'ExpirationTime must be within 27 days.' }; return ok([['', table([['ExpirationTime', 'RegistrationTokenOperation'], [new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 19) + 'Z', 'Update']])]]); }, cap: () => TOKEN },
    { id: 'reg', t: 'Register the first session host', why: 'avd-fin-0 was built from your golden image. Run Command installs the AVD agent and boot loader on it with the key. Repeat for each host (the repo script loops over all three).', cmd: 'Invoke-AzVMRunCommand -ResourceGroupName $rg -VMName "avd-fin-0" -CommandId RunPowerShellScript -ScriptPath ./register-host.ps1 -Parameter @{ RegistrationToken = $token }', m: /^Invoke-AzVMRunCommand\b/i, need: ['resourcegroupname', 'vmname', 'commandid', 'scriptpath'], pre: ['token'],
      run: (fl, n) => { const e = chkRg(fl); if (e) return e; if (lc(fv(fl, 'commandid')) !== 'runpowershellscript') return { err: 'CommandId must be RunPowerShellScript for a Windows VM.' }; if (!/RegistrationToken\s*=\s*\S+/i.test(n)) return { err: 'Pass the key: -Parameter @{ RegistrationToken = $token }' }; if (!/^avd-fin-[0-2]$/.test(fv(fl, 'vmname'))) return { err: `The Resource 'Microsoft.Compute/virtualMachines/${fv(fl, 'vmname')}' under resource group '${RG}' was not found.` };
        return ok([['', `Value[0]        :\n  Code          : ComponentStatus/StdOut/succeeded\n  Message       : Installing the Azure Virtual Desktop Agent... done\n                  Installing the Azure Virtual Desktop Agent Boot Loader... done\nValue[1]        :\n  Code          : ComponentStatus/StdErr/succeeded\n  Message       :\nStatus          : Succeeded`]]); } },
    { id: 'check', t: 'Check the session host', why: 'Available means the agent is talking to the service and the host can take sessions.', cmd: 'Get-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $hpName | Select-Object Name, Status, AllowNewSession, Session', m: /^Get-AzWvdSessionHost\b/i, need: ['resourcegroupname', 'hostpoolname'], pre: ['reg'], run: fl => { const e = chkRg(fl) || chkHp(fl); if (e) return e; return ok([['', table([['Name', 'Status', 'AllowNewSession', 'Session'], [HP + '/avd-fin-0', 'Available', 'True', '0']])]]); } },
    { id: 'rdp', t: 'Set the RDP properties', why: 'Single sign-on on; drives and USB off; no home printers. CustomRdpProperty replaces the whole string, so include everything you need.', cmd: 'Update-AzWvdHostPool -ResourceGroupName $rg -Name $hpName -CustomRdpProperty "enablerdsaadauth:i:1;redirectclipboard:i:1;drivestoredirect:s:;usbdevicestoredirect:s:;redirectprinters:i:0"', m: /^Update-AzWvdHostPool\b(?=.*-CustomRdpProperty)/i, need: ['resourcegroupname', 'name', 'customrdpproperty'], pre: ['hp'],
      run: fl => { const e = chkRg(fl) || chkHp(fl, 'name'); if (e) return e; const p = String(fv(fl, 'customrdpproperty')); const bad = p.split(';').map(x => x.trim()).filter(x => x && !/^[a-z ]+:[is]:.*$/i.test(x)); if (bad.length) return { err: 'Invalid RDP property: ' + bad[0] + '. Use name:type:value, for example drivestoredirect:s:' };
        const out = [['', table([['Name', 'CustomRdpProperty'], [HP, p]])]]; if (/drivestoredirect:s:\*/i.test(p)) return notDone(out.concat([['w', 'drivestoredirect:s:* redirects every local drive. The brief wants them off: drivestoredirect:s:']])); if (!/enablerdsaadauth:i:1/i.test(p)) out.push(['w', 'Single sign-on is off: users will be asked for their password twice.']); return ok(out); } }
  ];
  if (track === 'scale') return [
    { id: 'login', t: 'Sign in to Azure', why: 'In Cloud Shell you are already signed in.', cmd: 'Connect-AzAccount', m: /^Connect-AzAccount\b/i, run: () => ok([['m', 'Signed in. (simulated)']]) },
    { id: 'vars', t: 'Set variables', why: 'The host pool from the Build track.', cmd: `$rg = "${RG}"\n$loc = "${L}"\n$hpName = "${HP}"`, keys: ['var:rg', 'var:loc', 'var:hpname'] },
    { id: 'sub', t: 'Get the subscription ID', why: 'The autoscale role must be assigned at subscription scope.', cmd: '$subId = (Get-AzContext).Subscription.Id', keys: ['var:subid'], m: /^Get-AzContext\b/i, run: () => ok([['', '']]), cap: () => SUB },
    { id: 'sp', t: 'Find the Azure Virtual Desktop service principal', why: 'Autoscale and Start VM on Connect act through this Microsoft app (app ID 9cdead84-a844-4324-93f2-b2e6bb768d07).', cmd: '$avdSp = Get-AzADServicePrincipal -ApplicationId "9cdead84-a844-4324-93f2-b2e6bb768d07"', keys: ['var:avdsp'], m: /^Get-AzADServicePrincipal\b/i, need: ['applicationid'], run: fl => fv(fl, 'applicationid') !== '9cdead84-a844-4324-93f2-b2e6bb768d07' ? { err: 'Get-AzADServicePrincipal: no service principal with that application ID. Check the ID.' } : ok([['', table([['DisplayName', 'AppId'], ['Azure Virtual Desktop', '9cdead84-a844-4324-93f2-b2e6bb768d07']])]]), cap: () => OBJ },
    { id: 'role', t: 'Let autoscale start and stop VMs', why: 'Microsoft says to assign Desktop Virtualization Power On Off Contributor with the subscription as the scope. Lower scopes stop autoscale working properly.', cmd: 'New-AzRoleAssignment -ObjectId $avdSp.Id -RoleDefinitionName "Desktop Virtualization Power On Off Contributor" -Scope "/subscriptions/$subId"', m: /^New-AzRoleAssignment\b(?=.*Power On Off)/i, need: ['objectid', 'roledefinitionname', 'scope'], pre: ['sp', 'sub'],
      run: fl => { const sc = String(fv(fl, 'scope')); if (!/^\/subscriptions\/[0-9a-f-]{36}$/i.test(sc)) return notDone([['', 'Scope              : ' + sc], ['w', 'Assigned below subscription scope. Microsoft says autoscale needs it on the subscription: -Scope "/subscriptions/$subId"']]); return ok([['', `Scope              : ${sc}\nDisplayName        : Azure Virtual Desktop\nRoleDefinitionName : Desktop Virtualization Power On Off Contributor`]]); } },
    { id: 'hpget', t: 'Get the host pool', why: 'The scaling plan needs the host pool\'s resource ID.', cmd: '$hp = Get-AzWvdHostPool -ResourceGroupName $rg -Name $hpName', keys: ['var:hp'], m: /^Get-AzWvdHostPool\b/i, need: ['resourcegroupname', 'name'], run: fl => chkRg(fl) || chkHp(fl, 'name') || ok([['', table([['Name', 'HostPoolType', 'MaxSessionLimit'], [HP, 'Pooled', '18']])]]), cap: () => OBJ },
    { id: 'plan', t: 'Create the scaling plan', why: 'The time zone matters: every schedule time is read in it, with daylight saving.', cmd: `New-AzWvdScalingPlan -ResourceGroupName $rg -Name "${SP}" -Location $loc -TimeZone "${C.azTz}" -HostPoolType Pooled -HostPoolReference @(@{ hostPoolArmPath = $hp.Id; scalingPlanEnabled = $true })`, m: /^New-AzWvdScalingPlan\b(?!PooledSchedule)/i, need: ['resourcegroupname', 'name', 'location', 'timezone', 'hostpooltype'], pre: ['hpget'],
      run: (fl, n) => { const e = chkRg(fl); if (e) return e; const tz = fv(fl, 'timezone'); if (!/hostPoolArmPath/i.test(n)) return notDone([['w', 'Created, but not assigned to a host pool: add -HostPoolReference.']]); const out = [['', table([['Name', 'Location', 'TimeZone', 'HostPoolType'], [fv(fl, 'name'), fv(fl, 'location'), tz, 'Pooled']])]]; if (tz !== C.azTz) return notDone(out.concat([['w', 'Time zone ' + tz + ': staff work on ' + C.tzShort + '. Use -TimeZone "' + C.azTz + '".']])); return ok(out); } },
    { id: 'sched', t: 'Add the weekday schedule', why: 'Ramp-up before people arrive, breadth-first at peak, depth-first as people leave, and no forced logoff, so nobody loses unsaved work.', cmd: `New-AzWvdScalingPlanPooledSchedule -ResourceGroupName $rg -ScalingPlanName "${SP}" -ScalingPlanScheduleName "weekdays" \`\n  -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday \`\n  -RampUpStartTimeHour 7 -RampUpStartTimeMinute 0 -RampUpLoadBalancingAlgorithm BreadthFirst -RampUpMinimumHostsPct 20 -RampUpCapacityThresholdPct 60 \`\n  -PeakStartTimeHour 8 -PeakStartTimeMinute 0 -PeakLoadBalancingAlgorithm BreadthFirst \`\n  -RampDownStartTimeHour 18 -RampDownStartTimeMinute 0 -RampDownLoadBalancingAlgorithm DepthFirst -RampDownMinimumHostsPct 10 -RampDownCapacityThresholdPct 90 \`\n  -RampDownForceLogoffUser:$false -RampDownStopHostsWhen ZeroSessions -RampDownWaitTimeMinute 30 -RampDownNotificationMessage "Please save your work" \`\n  -OffPeakStartTimeHour 20 -OffPeakStartTimeMinute 0 -OffPeakLoadBalancingAlgorithm DepthFirst`, m: /^New-AzWvdScalingPlanPooledSchedule\b/i, need: ['resourcegroupname', 'scalingplanname', 'scalingplanschedulename', 'daysofweek', 'rampupstarttimehour', 'peakstarttimehour', 'rampdownstarttimehour', 'offpeakstarttimehour'], pre: ['plan'],
      run: fl => { const e = chkRg(fl); if (e) return e; const h = k => +fv(fl, k); const up = h('rampupstarttimehour'), pk = h('peakstarttimehour'), dn = h('rampdownstarttimehour'), off = h('offpeakstarttimehour');
        if (!(up < pk && pk < dn && dn < off)) return { err: 'The phases must run in order: ramp-up, peak, ramp-down, off-peak.' };
        const W = []; if (up >= 8) W.push('Ramp-up starts after people arrive at 08:00.'); if (dn < 18) W.push('Ramp-down starts before people leave at 18:00.'); const force = fl['rampdownforcelogoffuser']; if (force === true || lc(force) === '$true') W.push('Forced logoff signs people out and loses unsaved work. Use -RampDownForceLogoffUser:$false.'); if (lc(fv(fl, 'rampdownstophostswhen')) === 'zeroactivesessions') W.push('ZeroActiveSessions stops hosts with disconnected sessions: use ZeroSessions.');
        const out = [['', table([['Name', 'DaysOfWeek', 'RampUp', 'Peak', 'RampDown', 'OffPeak'], ['weekdays', 'Mon-Fri', hh(up), hh(pk), hh(dn), hh(off)]])]];
        return W.length ? notDone(out.concat(W.map(w => ['w', w]))) : ok(out); } },
    { id: 'svmoc', t: 'Turn on Start VM on Connect', why: 'Lets the plan stop every host at quiet times: the first person to connect starts one.', cmd: 'Update-AzWvdHostPool -ResourceGroupName $rg -Name $hpName -StartVMOnConnect:$true', m: /^Update-AzWvdHostPool\b(?=.*-StartVMOnConnect)/i, need: ['resourcegroupname', 'name'], pre: ['role'], run: fl => chkRg(fl) || chkHp(fl, 'name') || ok([['', table([['Name', 'StartVMOnConnect'], [HP, 'True']])]]) },
    { id: 'drain', t: 'Drain a host for maintenance', why: 'Drain mode stops new sessions on avd-fin-1. People already on it carry on.', cmd: 'Update-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $hpName -Name "avd-fin-1" -AllowNewSession:$false', m: /^Update-AzWvdSessionHost\b(?=.*AllowNewSession:\$false)/i, need: ['resourcegroupname', 'hostpoolname', 'name'], run: fl => chkRg(fl) || chkHp(fl) || ok([['', table([['Name', 'Status', 'AllowNewSession', 'Session'], [HP + '/avd-fin-1', 'Available', 'False', '6']])]]) },
    { id: 'who', t: 'See who is still on it', why: 'Each session has an ID you need for messages and sign-outs.', cmd: 'Get-AzWvdUserSession -ResourceGroupName $rg -HostPoolName $hpName -SessionHostName "avd-fin-1" | Select-Object Name, UserPrincipalName, SessionState', m: /^Get-AzWvdUserSession\b/i, need: ['resourcegroupname', 'hostpoolname', 'sessionhostname'], run: fl => chkRg(fl) || chkHp(fl) || ok([['', table([['Name', 'UserPrincipalName', 'SessionState'], [HP + '/avd-fin-1/2', 'priya@' + C.dom, 'Active'], [HP + '/avd-fin-1/5', 'ahmed@' + C.dom, 'Disconnected']])]]) },
    { id: 'msg', t: 'Warn the users', why: 'A message pops up in their session. Give them time to save before you sign anyone out.', cmd: 'Send-AzWvdUserSessionMessage -ResourceGroupName $rg -HostPoolName $hpName -SessionHostName "avd-fin-1" -UserSessionId 2 -MessageTitle "Maintenance tonight" -MessageBody "Please save your work and sign out by 19:00."', m: /^Send-AzWvdUserSessionMessage\b/i, need: ['resourcegroupname', 'hostpoolname', 'sessionhostname', 'usersessionid', 'messagebody'], pre: ['who'], run: fl => chkRg(fl) || (String(fv(fl, 'usersessionid')) !== '2' && String(fv(fl, 'usersessionid')) !== '5' ? { err: 'User session ' + fv(fl, 'usersessionid') + ' was not found on avd-fin-1.' } : ok([['m', '(message shown in the user\'s session)']])) },
    { id: 'off', t: 'Sign out the disconnected session', why: 'Ahmed disconnected yesterday. Signing him out frees his FSLogix profile disk for his next logon.', cmd: 'Remove-AzWvdUserSession -ResourceGroupName $rg -HostPoolName $hpName -SessionHostName "avd-fin-1" -Id 5', m: /^Remove-AzWvdUserSession\b/i, need: ['resourcegroupname', 'hostpoolname', 'sessionhostname', 'id'], pre: ['who'], run: fl => chkRg(fl) || (String(fv(fl, 'id')) === '2' ? notDone([['w', 'Session 2 is Priya, who is still working. Sign out the disconnected one (Id 5).']]) : String(fv(fl, 'id')) !== '5' ? { err: 'User session ' + fv(fl, 'id') + ' was not found.' } : ok([['m', '(session 5 signed out)']])) },
    { id: 'undrain', t: 'Take the host out of drain mode', why: 'After maintenance. Forgetting this is a classic cause of "no available resources" the next morning.', cmd: 'Update-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $hpName -Name "avd-fin-1" -AllowNewSession:$true', m: /^Update-AzWvdSessionHost\b(?=.*AllowNewSession:\$true)/i, need: ['resourcegroupname', 'hostpoolname', 'name'], pre: ['drain'], run: fl => chkRg(fl) || ok([['', table([['Name', 'Status', 'AllowNewSession', 'Session'], [HP + '/avd-fin-1', 'Available', 'True', '1']])]]) }
  ];
  if (track === 'lock') {
    const TSP = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Terminal Services'; const FXP = 'HKLM:\\SOFTWARE\\FSLogix\\Profiles'; const SYSP = 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System';
    const vhd = '\\\\stavdprofiles' + C.rg + '.file.core.windows.net\\profiles';
    const prop = (id, t, why, name, val, path, pre, type) => ({ id, t, why, cmd: `New-ItemProperty -Path ${path === TSP ? '$ts' : path === FXP ? '$fx' : '"' + path + '"'} -Name ${name} -Value ${typeof val === 'string' ? '"' + val + '"' : val} -PropertyType ${type || 'DWord'} -Force`, m: new RegExp('^New-ItemProperty\\b(?=.*-Name\\s+' + name + '\\b)', 'i'), need: ['path', 'name', 'value'], pre: pre || ['mk'],
      run: fl => { const p = String(fv(fl, 'path')); if (p.replace(/^'|'$/g, '').toLowerCase() !== path.toLowerCase()) return { err: `New-ItemProperty: Cannot find path '${p}' because it does not exist.` }; const v = fv(fl, 'value'); if (String(v).replace(/^"|"$/g, '') !== String(val)) return notDone([['', name + ' : ' + v], ['w', 'The brief needs ' + name + ' = ' + val + '.']]); if (!fv(fl, 'propertytype')) return { err: 'Give -PropertyType ' + (type || 'DWord') + '.' }; return ok([['', `${name}${' '.repeat(Math.max(1, 14 - name.length))}: ${val}\nPSPath${' '.repeat(8)}: Microsoft.PowerShell.Core\\Registry::${path.replace(/^HKLM:\\/, 'HKEY_LOCAL_MACHINE\\')}`]]); } });
    return [
      { id: 'ts', t: 'Point at the Remote Desktop policy key', why: 'Group Policy and Intune write these settings here. Setting them in the image means every host starts locked down.', cmd: `$ts = "${TSP}"`, keys: ['var:ts'] },
      { id: 'mk', t: 'Create the key', why: 'It may not exist yet on a fresh image. -Force does nothing harm if it does.', cmd: 'New-Item -Path $ts -Force', m: /^New-Item\b/i, need: ['path'], pre: ['ts'], run: fl => String(fv(fl, 'path')).replace(/^'|'$/g, '').toLowerCase() !== TSP.toLowerCase() ? { err: 'New-Item: the path does not match the Terminal Services policy key.' } : ok([['', `    Hive: HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\Windows NT\n\nName                           Property\n----                           --------\nTerminal Services`]]) },
      prop('scclip', 'Stop copying out of the session', 'Clipboard server to client: 0 disables it, so nothing leaves.', 'SCClipLevel', 0, TSP),
      prop('csclip', 'Allow plain text into the session', 'Clipboard client to server: 1 allows plain text only, so people can paste a reference in.', 'CSClipLevel', 1, TSP),
      prop('cdm', 'Block drive redirection', 'Same as the policy "Do not allow drive redirection".', 'fDisableCdm', 1, TSP),
      prop('pnp', 'Block Plug and Play and USB redirection', 'Same as "Do not allow supported Plug and Play device redirection".', 'fDisablePNPRedir', 1, TSP),
      prop('cpm', 'Block printer redirection', 'Same as "Do not allow client printer redirection". Use Universal Print for office printers.', 'fDisableCpm', 1, TSP),
      prop('scp', 'Turn on screen capture protection', '1 blocks screen capture on the user\'s device; 2 also blocks it in the session.', 'fEnableScreenCaptureProtect', 1, TSP),
      prop('wm', 'Turn on watermarking', 'A faint QR code that traces photos of the screen to the session.', 'fEnableWatermarking', 1, TSP),
      prop('idle', 'Disconnect idle sessions after 15 minutes', 'In milliseconds: 15 × 60 × 1000.', 'MaxIdleTime', 900000, TSP),
      prop('disc', 'Sign out disconnected sessions after 4 hours', '4 × 60 × 60 × 1000. Frees memory and the user\'s profile disk.', 'MaxDisconnectionTime', 14400000, TSP),
      prop('inact', 'Lock the screen after 10 minutes', 'The machine inactivity limit, in seconds.', 'InactivityTimeoutSecs', 600, SYSP, ['ts']),
      { id: 'fx', t: 'Point at the FSLogix key', why: 'FSLogix reads its settings from here once the FSLogix agent is installed.', cmd: `$fx = "${FXP}"`, keys: ['var:fx'] },
      prop('fxon', 'Turn FSLogix profiles on', 'Enabled = 1.', 'Enabled', 1, FXP, ['fx']),
      prop('fxvhd', 'Point FSLogix at the profile share', 'VHDLocations is a multi-string: the UNC path of your premium file share.', 'VHDLocations', vhd, FXP, ['fx'], 'MultiString'),
      prop('fxdel', 'Use the FSLogix profile, not an old local one', 'DeleteLocalProfileWhenVHDShouldApply = 1.', 'DeleteLocalProfileWhenVHDShouldApply', 1, FXP, ['fx']),
      { id: 'excl', t: 'Keep the admin account out of FSLogix', why: 'Members of this local group get a local profile. Local groups cannot contain other local groups, so add the account itself.', cmd: 'Add-LocalGroupMember -Group "FSLogix Profile Exclude List" -Member "avdadmin"', m: /^Add-LocalGroupMember\b/i, need: ['group', 'member'], run: fl => fv(fl, 'group') !== 'FSLogix Profile Exclude List' ? { err: `Add-LocalGroupMember: Group ${fv(fl, 'group')} was not found.` } : ok([['m', '(avdadmin added to FSLogix Profile Exclude List)']]) },
      { id: 'av', t: 'Exclude profile disks from scanning', why: 'Scanning an open VHDX slows logons. Microsoft lists the FSLogix exclusions; these are the disk files.', cmd: `Add-MpPreference -ExclusionPath "$env:TEMP\\*.vhdx","$env:windir\\TEMP\\*.vhdx","${vhd}\\*\\*.vhdx"`, m: /^Add-MpPreference\b/i, need: ['exclusionpath'], run: () => ok([['m', '(Defender exclusions added)']]) },
      { id: 'verify', t: 'Check what you set', why: 'Read the key back before you capture the image.', cmd: 'Get-ItemProperty -Path $ts', m: /^Get-ItemProperty\b/i, need: ['path'], pre: ['mk'], run: () => { const T = S.term.ran; const rows = [['SCClipLevel', 'scclip', 0], ['CSClipLevel', 'csclip', 1], ['fDisableCdm', 'cdm', 1], ['fDisablePNPRedir', 'pnp', 1], ['fDisableCpm', 'cpm', 1], ['fEnableScreenCaptureProtect', 'scp', 1], ['fEnableWatermarking', 'wm', 1], ['MaxIdleTime', 'idle', 900000], ['MaxDisconnectionTime', 'disc', 14400000]].filter(r => T[r[1]]); return ok([['', rows.length ? rows.map(r => r[0].padEnd(28) + ': ' + r[2]).join('\n') : '(no values yet)']]); } },
      { id: 'sysprep', t: 'Generalise and shut down for capture', why: 'Sysprep removes machine-specific details, then you capture the VM into Azure Compute Gallery as a new image version. Do this last: the VM cannot be used afterwards.', cmd: 'C:\\Windows\\System32\\Sysprep\\sysprep.exe /generalize /oobe /shutdown /mode:vm', m: /sysprep(\.exe)?\s/i, pre: ['verify'], run: n => ok([['m', 'Sysprep is working... (simulated) The VM shuts down when it finishes. Capture it to Azure Compute Gallery, then update the host pool with session host update.']]) }
    ];
  }
  // citrix
  const DG = 'Claims desktops', M = 'CONTOSO\\CLM-W11-01';
  return [
    { id: 'auth', t: 'Save your Citrix Cloud API credentials', why: 'A secure client from Citrix Cloud > Identity and Access Management > API access. Never paste the secret into a shared script.', cmd: 'Set-XDCredentials -CustomerId "contoso" -SecureClientFile "C:\\Secure\\secureclient.csv" -ProfileType CloudApi -StoreAs "default"', m: /^Set-XDCredentials\b/i, need: ['customerid', 'secureclientfile', 'profiletype'], run: fl => lc(fv(fl, 'profiletype')) !== 'cloudapi' ? { err: 'Use -ProfileType CloudApi for Citrix DaaS.' } : ok([['m', '(credentials stored in profile "default")']]) },
    { id: 'auth2', t: 'Sign in with the stored profile', why: 'Each new PowerShell session loads the profile like this.', cmd: 'Get-XDAuthentication -ProfileName "default"', m: /^Get-XDAuthentication\b/i, pre: ['auth'], run: () => ok([['m', '(authenticated to Citrix Cloud customer contoso)']]) },
    { id: 'dgs', t: 'List the delivery groups', why: 'A delivery group gives machines from a catalog to users.', cmd: 'Get-BrokerDesktopGroup | Select-Object Name, SessionSupport, TotalDesktops, Enabled', m: /^Get-BrokerDesktopGroup\b/i, pre: ['auth2'], run: () => ok([['', table([['Name', 'SessionSupport', 'TotalDesktops', 'Enabled'], [DG, 'MultiSession', '6', 'True'], ['Finance desktops', 'MultiSession', '3', 'True']])]]) },
    { id: 'appprot', t: 'Turn on App Protection', why: 'Anti-keylogging and anti-screen-capture for everyone in the delivery group: the control AVD does not have.', cmd: `Set-BrokerDesktopGroup -Name "${DG}" -AppProtectionKeyLoggingRequired $true -AppProtectionScreenCaptureRequired $true`, m: /^Set-BrokerDesktopGroup\b(?=.*AppProtection)/i, need: ['name'], pre: ['auth2'], run: (fl, n) => fv(fl, 'name') !== DG ? { err: `No items match the supplied criteria: desktop group "${fv(fl, 'name')}".` } : (!/KeyLoggingRequired\s+\$true/i.test(n) || !/ScreenCaptureRequired\s+\$true/i.test(n)) ? notDone([['w', 'Set both -AppProtectionKeyLoggingRequired $true and -AppProtectionScreenCaptureRequired $true.']]) : ok([['m', '(App Protection on for ' + DG + ')']]) },
    { id: 'machines', t: 'Check the machines', why: 'Registered means the VDA is talking to Citrix Cloud through the Cloud Connectors.', cmd: `Get-BrokerMachine -DesktopGroupName "${DG}" | Select-Object MachineName, RegistrationState, SessionCount, InMaintenanceMode`, m: /^Get-BrokerMachine\b(?=.*-DesktopGroupName)/i, need: ['desktopgroupname'], pre: ['auth2'], run: () => ok([['', table([['MachineName', 'RegistrationState', 'SessionCount', 'InMaintenanceMode']].concat([1, 2, 3, 4, 5, 6].map(i => ['CONTOSO\\CLM-W11-0' + i, 'Registered', i === 1 ? '22' : String(14 + i), 'False'])))]]) },
    { id: 'maint', t: 'Put a machine into maintenance mode', why: 'Citrix\'s drain mode: no new sessions, current users carry on.', cmd: `Set-BrokerMachine -MachineName "${M}" -InMaintenanceMode $true`, m: /^Set-BrokerMachine\b(?=.*InMaintenanceMode\s+\$true)/i, need: ['machinename'], pre: ['auth2'], run: fl => fv(fl, 'machinename') !== M ? { err: `No items match the supplied criteria: machine "${fv(fl, 'machinename')}".` } : ok([['m', '(' + M + ' is in maintenance mode)']]) },
    { id: 'sess', t: 'Get its sessions', why: 'Keep them in a variable for the next two steps.', cmd: `$s = Get-BrokerSession -MachineName "${M}"`, keys: ['var:s'], m: /^Get-BrokerSession\b/i, need: ['machinename'], pre: ['maint'], run: () => ok([['', '']]), cap: () => OBJ },
    { id: 'msg', t: 'Warn the agents', why: 'A message box appears in each session.', cmd: '$s | Send-BrokerSessionMessage -MessageStyle Information -Title "Maintenance" -Text "Please finish your call and sign out by 19:00."', m: /^\$s\s*\|\s*Send-BrokerSessionMessage\b|^Send-BrokerSessionMessage\b/i, need: ['messagestyle', 'title', 'text'], pre: ['sess'], run: fl => !['critical', 'question', 'exclamation', 'information'].includes(lc(fv(fl, 'messagestyle'))) ? { err: 'MessageStyle must be Critical, Question, Exclamation or Information.' } : ok([['m', '(message sent to 22 sessions)']]) },
    { id: 'logoff', t: 'Sign the sessions out', why: 'After the warning time. Stop-BrokerSession logs the users off.', cmd: '$s | Stop-BrokerSession', m: /^\$s\s*\|\s*Stop-BrokerSession\b|^Stop-BrokerSession\b/i, pre: ['msg'], run: () => ok([['m', '(22 sessions logged off)']]) },
    { id: 'restart', t: 'Restart the machine', why: 'Power actions go through the hosting connection to Azure.', cmd: `New-BrokerHostingPowerAction -MachineName "${M}" -Action Restart`, m: /^New-BrokerHostingPowerAction\b/i, need: ['machinename', 'action'], pre: ['logoff'], run: fl => !['restart', 'shutdown', 'turnon', 'turnoff', 'reset', 'suspend', 'resume'].includes(lc(fv(fl, 'action'))) ? { err: 'Unknown action. Use Restart, Shutdown, TurnOn or TurnOff.' } : ok([['', table([['MachineName', 'Action', 'State'], [M, fv(fl, 'action'), 'Pending']])]]) },
    { id: 'unmaint', t: 'Take it out of maintenance mode', why: 'Forget this and the machine never takes new sessions again.', cmd: `Set-BrokerMachine -MachineName "${M}" -InMaintenanceMode $false`, m: /^Set-BrokerMachine\b(?=.*InMaintenanceMode\s+\$false)/i, need: ['machinename'], pre: ['restart'], run: () => ok([['m', '(' + M + ' accepts new sessions)']]) },
    { id: 'health', t: 'Look for unregistered machines', why: 'A daily health check: unregistered VDAs cannot take sessions.', cmd: 'Get-BrokerMachine -RegistrationState Unregistered | Select-Object MachineName, LastDeregistrationReason', m: /^Get-BrokerMachine\b(?=.*-RegistrationState)/i, need: ['registrationstate'], pre: ['auth2'], run: () => ok([['m', '(none: every machine is registered)']]) }
  ];
}
const FILES = {
  'register-host.ps1': () => ['param([Parameter(Mandatory)][string]$RegistrationToken)', '# Installs the Azure Virtual Desktop agent and boot loader, then registers this VM with the host pool.', '$ErrorActionPreference = "Stop"', '$dir = "C:\\Temp\\AVD"; New-Item -Path $dir -ItemType Directory -Force | Out-Null', 'Invoke-WebRequest "https://query.prod.cms.rt.microsoft.com/cms/api/am/binary/RWrmXv" -OutFile "$dir\\agent.msi"', 'Invoke-WebRequest "https://query.prod.cms.rt.microsoft.com/cms/api/am/binary/RWrxrH" -OutFile "$dir\\bootloader.msi"', 'Start-Process msiexec.exe -Wait -ArgumentList "/i `"$dir\\agent.msi`" /quiet REGISTRATIONTOKEN=$RegistrationToken"', 'Start-Process msiexec.exe -Wait -ArgumentList "/i `"$dir\\bootloader.msi`" /quiet"'].join('\n')
};

// ================= ENGINE =================
const PROMPT = () => S.term.track === 'lock' ? 'PS C:\\Windows\\system32> ' : S.term.track === 'citrix' ? 'PS C:\\> ' : 'PS /home/you> ';
function termLoad(reset) {
  const T = S.term; if (!TRACKS[T.track]) T.track = 'build'; T.shell = 'ps';
  const sig = T.track + ':' + S.country;
  if (reset || T.sig !== sig || !T.steps) {
    T.sig = sig; T.steps = trackSteps(T.track).map(s => s.id); T.ran = {}; T.env = {}; T.lines = [];
    tout('m', `Simulated PowerShell: ${TRACKS[T.track].tool.ps}. Nothing here reaches Azure, Entra ID or Citrix Cloud.\nType a command, or press "Type it" on a step and then Enter. Type help to list the commands.`);
  }
}
const liveSteps = () => trackSteps(S.term.track);
function tout(cls, text) { S.term.lines.push({ c: cls, t: String(text) }); if (S.term.lines.length > 400) S.term.lines.splice(0, S.term.lines.length - 400); }
function stepDone(s) { return (s.keys || [s.id]).every(k => S.term.ran[k]); }
function joinCont(raw) { return raw.replace(/`\s*\n\s*/g, ' '); }
function tokenize(s) {
  const out = []; let cur = '', q = null, has = false;
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (q) { if (ch === q) q = null; else cur += ch; continue; }
    if (ch === '"' || ch === "'") { q = ch; has = true; continue; }
    if (/\s/.test(ch)) { if (cur || has) { out.push(cur); cur = ''; has = false; } continue; }
    cur += ch; }
  if (cur || has) out.push(cur);
  return out;
}
function flags(t, from) {
  const f = {}; let k = null;
  for (let i = from; i < t.length; i++) { const x = t[i];
    if (/^-[A-Za-z]/.test(x)) { let name = x.replace(/^-+/, ''); let val; const eq = name.search(/[=:]/); if (eq > 0) { val = name.slice(eq + 1); name = name.slice(0, eq); } k = name.toLowerCase(); f[k] = val !== undefined ? val : true; if (val !== undefined) k = null; }
    else if (x === '|') k = null;
    else if (k) { f[k] = f[k] === true ? x : [].concat(f[k], x).join(' '); k = null; } }
  return f;
}
// Expand $name and $env:NAME. Values with spaces are quoted, as PowerShell keeps them as one argument.
function expand(s) {
  const env = S.term.env; let out = '', q = null;
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (ch === "'" && q !== '"') { q = q === "'" ? null : "'"; out += ch; continue; }
    if (ch === '"' && q !== "'") { q = q === '"' ? null : '"'; out += ch; continue; }
    if (ch === '$' && q !== "'") {
      const m = s.slice(i).match(/^\$(env:)?([A-Za-z_][A-Za-z0-9_]*)/i);
      if (m) { const key = ((m[1] ? 'env:' : '') + m[2]).toLowerCase(); const val = env[key];
        if (val === OBJ || val === undefined) { out += m[0]; i += m[0].length - 1; continue; }
        out += !q && /\s/.test(val) ? '"' + val + '"' : val; i += m[0].length - 1; continue; }
    }
    out += ch; }
  return out;
}
function execCmd(raw, capture) {
  const T = S.term;
  const n = expand(raw).replace(/\s+/g, ' ').trim(); const toks = tokenize(n);
  const refs = [...raw.matchAll(/\$(?!env:)([A-Za-z_][A-Za-z0-9_]*)/gi)].map(m => m[1].toLowerCase()).filter(v => !['true', 'false', 'null', '_'].includes(v)); const miss = refs.find(v => !(v in T.env));
  if (miss) { tout('e', `The variable '$${miss}' cannot be retrieved because it has not been set. Run the step that sets it first.`); return null; }
  const steps = liveSteps(); const cur = steps.findIndex(s => !stepDone(s));
  const order = cur >= 0 ? [cur].concat(steps.map((s, i) => i).filter(i => i !== cur)) : steps.map((s, i) => i);
  const hit = order.map(i => steps[i]).find(s => s.m && s.m.test(n));
  if (!hit) { if (!capture && builtin(n, toks)) return ''; unknown(toks[0] || ''); return null; }
  const fl = flags(toks, 1);
  for (const r of (hit.need || [])) { const v = fv(fl, r); if (v === undefined) { tout('e', 'Cannot process command because of one or more missing mandatory parameters: ' + r.split('|')[0].replace(/^./, c => c.toUpperCase()) + '.'); return null; } if (v === true) { tout('e', `Missing an argument for parameter '${r.split('|')[0]}'. Specify a parameter of type 'System.String' and try again.`); return null; } }
  for (const pid of (hit.pre || [])) { const p2 = steps.find(s => s.id === pid); if (p2 && !stepDone(p2)) { tout('e', hit.preErr ? hit.preErr() : 'Not yet: do the step "' + p2.t + '" first.'); return null; } }
  const res = hit.run ? hit.run(fl, n) : ok([]);
  if (res.err) { tout('e', res.err); return null; }
  const markDone = () => { if (res.done !== false && !(hit.keys || []).some(k => k.startsWith('var:'))) T.ran[hit.id] = true; };
  if (capture) { (res.out || []).filter(l => l[0] !== '' && l[0] !== 'm').forEach(([c, t]) => tout(c, t)); if (res.done === false) return null; markDone(); return hit.cap ? hit.cap(fl) : ''; }
  (res.out || []).forEach(([c, t]) => tout(c, t)); markDone();
  return '';
}
function builtin(n, t) {
  const T = S.term; const w = (t[0] || '').toLowerCase();
  if (w === 'help' || w === 'get-help') { tout('m', 'Commands in this lab (the guided steps, in order):\n' + liveSteps().map((s, i) => '  ' + (i + 1) + '. ' + s.cmd.split('\n')[0]).join('\n') + '\nAlso: clear, dir, Get-Content <file>, Write-Host <text>, $name to show a variable.'); return true; }
  if (['clear', 'cls', 'clear-host'].includes(w)) { T.lines = []; return true; }
  if (w === 'pwd' || w === 'get-location') { tout('', PROMPT().slice(3, -2)); return true; }
  if (['ls', 'dir', 'get-childitem'].includes(w)) { tout('', T.track === 'build' ? 'register-host.ps1' : ''); return true; }
  if (['cat', 'type', 'get-content', 'gc'].includes(w)) { const f = FILES[(t[1] || '').replace(/^\.[\\/]/, '')]; if (f && T.track === 'build') tout('', f()); else tout('e', `Get-Content: Cannot find path '${t[1] || ''}' because it does not exist.`); return true; }
  if (w === 'echo' || w === 'write-output' || w === 'write-host') { tout('', t.slice(1).join(' ')); return true; }
  if (/^\$[a-z_]/i.test(n) && !/=/.test(n)) { const k = n.slice(1).split('.')[0].toLowerCase(); const v = T.env[k]; if (v === undefined) tout('e', 'The variable \'$' + k + '\' has not been set.'); else tout('', v === OBJ ? '(an object returned by an earlier step)' : v); return true; }
  return false;
}
function unknown(w) {
  if (/^[a-z]+-[a-z]/i.test(w) || /^\$/.test(w)) tout('w', 'This simulator only knows the commands in the steps (check the spelling, the parameter names and the order). Type help to list them.');
  else tout('e', `${w}: The term '${w}' is not recognized as a name of a cmdlet, function, script file, or executable program.`);
}
function termRun(raw) {
  const T = S.term;
  if (!raw.trim()) { tout('p', PROMPT()); return; }
  T.hist.push(raw); T.hi = -1;
  raw.split('\n').forEach((l, i) => tout('p', (i ? '>> ' : PROMPT()) + l));
  const lines = joinCont(raw).split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#'));
  for (const l of lines) { if (runOne(l) === false) break; }
  if (liveSteps().every(stepDone)) { if (!S.done['term:' + T.track]) { S.done['term:' + T.track] = true; toast('Track complete: every step done.'); } }
}
function runOne(cmd) {
  const T = S.term; let m;
  if ((m = cmd.match(/^\$(env:)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/is))) {
    const k = ((m[1] ? 'env:' : '') + m[2]).toLowerCase(); let v = m[3].trim();
    const sub = v.match(/^\(\s*([A-Za-z]+-[A-Za-z][\s\S]*?)\)((?:\.[A-Za-z]+)+)$/);
    if (sub || /^[A-Za-z]+-[A-Za-z]/.test(v)) { const r = execCmd(sub ? sub[1] : v, true); if (r === null) return false; T.env[k] = r === OBJ ? OBJ : r; T.ran['var:' + k] = true; tout('m', '(stored in $' + m[2] + ')'); return true; }
    v = expand(v).replace(/^"(.*)"$/s, '$1').replace(/^'(.*)'$/s, '$1');
    T.env[k] = v; T.ran['var:' + k] = true; return true;
  }
  return execCmd(cmd, false) !== null;
}
function scriptText() {
  const T = S.term; const steps = liveSteps(); const tr = TRACKS[T.track];
  const head = ['# 8/24 Elite AVD & Citrix Lab: ' + tr.label + ' (' + tr.tool.ps + ')', T.track === 'build' || T.track === 'scale' ? '#Requires -Modules Az.Accounts, Az.Resources, Az.DesktopVirtualization' : T.track === 'lock' ? '#Requires -RunAsAdministrator' : '# Install the Citrix DaaS Remote PowerShell SDK first.', '$ErrorActionPreference = "Stop"', ''];
  return head.concat(steps.map((s, i) => '# ' + (i + 1) + '. ' + s.t + '\n' + s.cmd + '\n')).join('\n');
}
VIEWS.script = () => {
  termLoad(false);
  const T = S.term; const steps = liveSteps(); const cur = steps.findIndex(s => !stepDone(s)); const nDone = steps.filter(stepDone).length; const C = CTRY();
  return `<div class="page">
    <div class="bhead"><div><h1>Script lab</h1><p class="sub">Build and run it from PowerShell. A simulated terminal checks your parameters, order and values, then you can copy the whole script for real use.</p></div>
      <div class="row"><label class="nw muted" for="tTrack">Track</label><select id="tTrack" style="width:auto">${TRACK_ORDER.map(t => `<option value="${t}" ${T.track === t ? 'selected' : ''}>${TRACKS[t].label}${S.done['term:' + t] ? ' ✓' : ''}</option>`).join('')}</select></div></div>
    <div class="status info">${esc(TRACKS[T.track].tool.ps)}${T.track === 'build' || T.track === 'scale' ? ', ' + esc(C.az.name) : ''}. ${nDone} of ${steps.length} steps done.${T.track === 'citrix' ? ' Citrix DaaS customers use the Remote PowerShell SDK with an API client.' : T.track === 'lock' ? ' Run it on the image VM before you capture it.' : ''}</div>
    <div class="tlab">
      <section><h2 style="margin-bottom:8px">Steps</h2><ol class="tsteps">${steps.map((s, i) => `<li class="${stepDone(s) ? 'done' : i === cur ? 'on' : ''}"><span class="n">${stepDone(s) ? '✓' : i + 1}</span><div><b>${esc(s.t)}</b>${s.why ? `<p>${esc(s.why)}</p>` : ''}<code>${esc(s.cmd)}</code><div class="row" style="margin-top:6px"><button class="b sm" data-a="tType" data-i="${i}">Type it</button><button class="b sm ghost" data-a="copy" data-c="${esc(s.cmd)}">${icon('copy')} Copy</button></div></div></li>`).join('')}</ol></section>
      <section>
        <div class="term"><div class="termbar"><span class="dots"><i></i><i></i><i></i></span><span>PowerShell: ${esc(TRACKS[T.track].label)} (simulated)</span><span style="margin-left:auto"></span><button class="b sm" data-a="tClear">Clear</button><button class="b sm" data-a="tReset">Reset</button></div>
          <div class="tout" id="tOut" aria-live="polite">${T.lines.map(l => `<span class="${l.c}">${esc(l.t)}</span>\n`).join('')}</div>
          ${cur >= 0 ? `<div class="tnext"><span>Next step:</span><b>${cur + 1}. ${esc(steps[cur].t)}</b><button class="b sm" data-a="tType" data-i="${cur}">Type it</button></div>` : `<div class="tnext"><b>All steps done.</b><span>Copy the full script below, or try another track.</span></div>`}
          <div class="tin"><span id="tPrompt">${esc(PROMPT())}</span><textarea id="tIn" rows="1" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Command"></textarea><button class="b sm primary" data-a="tRun">Run</button></div></div>
        <p class="muted" style="margin-top:6px">Enter runs, Shift+Enter adds a line, Up and Down recall history. Try leaving out a parameter, or running a step early, to see the errors you would get for real.</p>
      </section></div>
    <section class="block" style="margin-top:20px"><div class="codehead"><h2>Your full script</h2><div class="row"><button class="b sm" data-a="tCopyAll">${icon('copy')} Copy script</button>${canSave(TRACKS[S.term.track].file) ? '<button class="b sm" data-a="tDownload">Download</button>' : ''}</div></div>
      <p class="muted">${T.track === 'lock' ? 'Run it as administrator on the image VM, then capture the image.' : T.track === 'citrix' ? 'Run it on an admin workstation with the Citrix SDK installed.' : 'Run it in Azure Cloud Shell or on your PC.'} The repo has fuller versions with checks, a dry-run mode and comments.</p>
      <pre>${esc(scriptText())}</pre></section></div>`;
};
function renderTerm() { render(); const o2 = $('#tOut'); if (o2) o2.scrollTop = o2.scrollHeight; const i = $('#tIn'); if (i) i.focus({ preventScroll: true }); }
Object.assign(ACT, {
  tType: el => { const s = liveSteps()[+el.dataset.i]; const i = $('#tIn'); if (!s || !i) return; i.value = s.cmd; i.style.height = 'auto'; i.style.height = Math.min(260, i.scrollHeight) + 'px'; i.focus(); },
  tRun: () => { const i = $('#tIn'); if (!i) return; const v = i.value; i.value = ''; termRun(v); renderTerm(); },
  tClear: () => { S.term.lines = []; renderTerm(); },
  tReset: () => { termLoad(true); renderTerm(); },
  tCopyAll: () => copyText(scriptText()),
  tDownload: () => download(TRACKS[S.term.track].file, scriptText())
});

// ================= SHARED INPUT HANDLERS =================
function simChange(el) {
  if (el.dataset.cf) { const p = S.con.p; const f = cForm(p); f[el.dataset.cf] = el.type === 'checkbox' ? el.checked : el.hasAttribute('data-num') ? (parseFloat(el.value) || 0) : el.value; if (textLike(el)) softRender(); else render(); return; }
  if (el.dataset.cfm) { const f = cForm(S.con.p); const arr = f[el.dataset.cfm]; const i = arr.indexOf(el.value); if (el.checked && i < 0) arr.push(el.value); if (!el.checked && i >= 0) arr.splice(i, 1); render(); return; }
  if (el.id === 'tTrack') { S.term.track = el.value; termLoad(true); render(); return; }
  if (el.id === 'bxAuto') { S.bx.auto = el.checked; render(); return; }
  if (el.id === 'bxSv') { S.bx.sv = el.checked; render(); return; }
  if (el.id === 'bxLbu') { S.bx.lbu = +el.value; render(); }
}
function simInput(el) {
  if (el.dataset.cf && textLike(el)) { const f = cForm(S.con.p); f[el.dataset.cf] = el.hasAttribute('data-num') ? (parseFloat(el.value) || 0) : el.value; }
  if (el.id === 'tIn') { el.style.height = 'auto'; el.style.height = Math.min(260, el.scrollHeight) + 'px'; }
  if (el.id === 'bxLbu') { const v = $('#bxLbuV'); if (v) v.textContent = el.value; }
}
function simKey(e) {
  const el = e.target; if (!el || el.id !== 'tIn') return; const T = S.term;
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ACT.tRun(); return; }
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !el.value.includes('\n')) {
    if (!T.hist.length) return; e.preventDefault();
    if (e.key === 'ArrowUp') T.hi = T.hi < 0 ? T.hist.length - 1 : Math.max(0, T.hi - 1); else T.hi = T.hi < 0 ? -1 : T.hi + 1;
    if (T.hi >= T.hist.length) T.hi = -1; el.value = T.hi < 0 ? '' : T.hist[T.hi];
  }
}
