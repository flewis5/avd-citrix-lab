// ---- xcases.js ----
// The troubleshooting lab's cases: six faults on the Azure Virtual Desktop estate (here) and six on the Citrix DaaS
// estate (xcases2.js). A case has the user's ticket, the evidence (logs, the console's settings, rules and tables,
// access, command output), the cause, and the fixes to choose from. Log lines are "time|flags|text": e is an error,
// w a warning, ! marks a line that explains the fault. Settings and table rows end with '!' for the same; in
// documents and command output a line that starts with ! does. Fixes are [what, need | ok | no, what happens, where,
// the message when a needed fix is missing]. Wording is simplified from the real products, so the cases teach the
// method and the words to search for.
const AVD_CASES = [
  { id: 'vavd1', track: 'avd', level: 'Starter', prov: 'size', title: 'Finance were thrown off their desktops at five',
    who: 'Ana Costa', dept: 'Finance', first: 'insights',
    ticket: '"At five o\'clock yesterday every one of us was logged off in the middle of month-end, and we lost unsaved work in Excel. It happened again today. Please stop it before tomorrow."',
    brief: 'During month-end, finance work until about half past six. On Monday Sam changed the scaling plan sp-finance-{rg} to "save more money".',
    hint: 'Logged off at exactly the same time two days running sounds like a schedule. Read what the scaling plan does at ramp-down, and when.',
    logs: { insights: `17:00:04|e|Session ended: 23 sessions on avd-fin-1 and avd-fin-2. Reason: logged off by the scaling plan.
17:00:05|e|Connection ended: ana.costa@{dom} on avd-fin-1. Reason: forced logoff.
17:01:30||Host avd-fin-1: shut down by the scaling plan.`,
      activity: `Mon 11:20:40|!|Create or Update Scaling Plan: Succeeded. sp-finance-{rg}: ramp-down now starts at 17:00 (was 19:00), force logoff Yes, delay 0 minutes. Caller: sam.green@{dom}.
17:00:02||Scaling plan sp-finance-{rg}: ramp-down started. Caller: Azure Virtual Desktop.`,
      host: '17:00:03|w|avd-fin-1 RDAgent: Logoff requested by the scaling plan for 12 sessions. Delay before logoff: 0 minutes.' },
    res: { t: 'sp-finance-{rg}', ty: 'Scaling plan', path: 'Azure Virtual Desktop > Scaling plans > sp-finance-{rg} > Schedules > Weekdays', rows: [
      ['Ramp-up', 'Start time', '07:00, at least 25% of hosts, breadth-first'],
      ['Peak hours', 'Start time', '08:30, breadth-first'],
      ['Ramp-down', 'Start time', '17:00', '!'],
      ['Ramp-down', 'Force logoff users', 'Yes, after a delay of 0 minutes', '!'],
      ['Ramp-down', 'Load balancing', 'Depth-first, at least 10% of hosts'],
      ['Off-peak hours', 'Start time', '20:00']] },
    shell: [{ cmd: 'Get-AzWvdScalingPlan -ResourceGroupName rg-avd-{rg} -Name sp-finance-{rg} | Select-Object -ExpandProperty Schedule | Select-Object RampDownStartTime, RampDownForceLogoffUser, RampDownWaitTimeMinute', out: `RampDownStartTime  RampDownForceLogoffUser  RampDownWaitTimeMinute
!17:00              True                     0` }],
    q: 'Why were finance logged off at five?',
    o: ['Monday\'s change moved ramp-down to 17:00 and told it to force people off with no delay, while finance work until half past six', 'The hosts ran out of memory at 17:00', 'Microsoft restarted the hosts for maintenance', 'Their Microsoft Entra sign-in expired after eight hours'], a: 0,
    why: 'At ramp-down, a scaling plan that is allowed to force logoff signs people out after the delay, so it can shut hosts down. Monday\'s change moved ramp-down from 19:00 to 17:00 and set the delay to 0 minutes, so at 17:00 everyone on the hosts it wanted to stop was logged off at once. Insights shows the logoffs came from the scaling plan, not from a failure.',
    fix: [['Move ramp-down back to 19:00, after the team\'s working day', 'need', 'Hosts stay up while finance are working.', 'Scaling plan', 'Still logged off at five: ramp-down still starts at 17:00.'],
      ['Turn off force logoff, or give people at least 30 minutes\' warning with a clear message', 'need', 'Nobody loses unsaved work: hosts shut down once they are empty, or people get time to save.', 'Scaling plan', 'Ramp-down is later, but a late night would still throw people off with no warning. Turn off force logoff, or add a delay.'],
      ['Remove the scaling plan so every host runs all the time', 'no', 'It works, but every host would bill all night and all weekend.', 'Scaling plan'],
      ['Ask finance to save their work more often', 'no', 'It blames the users for a setting that is wrong.', 'Users'],
      ['Tell finance what changed, and when the desktops stay up', 'ok', 'Optional, and good manners after two lost afternoons.', 'Users']],
    done: { logs: { activity: '10:05:12||Create or Update Scaling Plan: Succeeded. sp-finance-{rg}: ramp-down starts at 19:00, force logoff No. Caller: lab@{dom}.', insights: '19:00:03||Ramp-down: hosts with no sessions shut down; hosts with sessions stay up until they are empty.' },
      res: { 2: '19:00', 3: 'No: hosts shut down only once they are empty' },
      shell: { 0: `RampDownStartTime  RampDownForceLogoffUser  RampDownWaitTimeMinute
19:00              False                    30` } },
    learn: 'A scaling plan follows its schedule, not what people are doing. Start ramp-down after the working day, and only force logoff with a generous delay and a clear message. Check the schedule against how the team really works.',
    sol: ['Insights shows the sessions were logged off by the scaling plan at 17:00.', 'The activity log shows Monday\'s change: ramp-down at 17:00, force logoff with no delay.', 'Move ramp-down back to 19:00.', 'Turn off force logoff, or set a 30-minute delay with a message.'],
    cli: 'Update-AzWvdScalingPlanPooledSchedule -ResourceGroupName rg-avd-{rg} -ScalingPlanName sp-finance-{rg} -ScalingPlanScheduleName Weekdays -RampDownStartTimeHour 19 -RampDownStartTimeMinute 0 -RampDownForceLogoffUser:$false',
    mods: ['m2'] },

  { id: 'vavd2', track: 'avd', level: 'Intermediate', prov: 'profiles', title: 'Empty desktops for anyone on the new host',
    who: 'Tom Reid', dept: 'Finance', first: 'insights',
    ticket: '"This morning my desktop looked brand new: no Outlook settings, no signatures, an empty desktop. Yesterday was fine. A colleague says hers was empty too, but only once."',
    brief: 'On Monday Raj added a fourth host, avd-fin-3, built from a new image (version 15) to try the latest updates. The other hosts run version 14. The FSLogix settings were typed into image version 14 by hand, and nobody wrote them down.',
    hint: 'Do the people with empty desktops have anything in common? Compare the host they used with the others.',
    logs: { insights: `Yesterday 08:47:12||Connection completed: tom.reid@{dom} to avd-fin-1. Logon 20 s.
08:44:10|w|Connection completed: tom.reid@{dom} to avd-fin-3. Logon 9 s.
09:02:31||Connection completed: emma.jones@{dom} to avd-fin-0. Logon 19 s.
09:15:44|w|Connection completed: priya.shah@{dom} to avd-fin-3. Logon 8 s.`,
      host: `08:44:09|w|avd-fin-3 User Profile Service: Created a new local profile for CONTOSO\\tom.reid at C:\\Users\\tom.reid.
09:15:43|w|avd-fin-3 User Profile Service: Created a new local profile for CONTOSO\\priya.shah at C:\\Users\\priya.shah.`,
      fslogix: `08:41:11||avd-fin-0: [INFO] Profile container attached for sam.green.
08:44:09|!|avd-fin-3: no FSLogix log entries since the host was built on Monday. Every other host logs an attach for each sign-in.`,
      activity: 'Mon 15:10:22||Create or Update Session Host: Succeeded. avd-fin-3 added to hp-finance-{rg}, from image img-finance version 15. Caller: raj.patel@{dom}.' },
    res: { t: 'avd-fin-3', ty: 'Session host', path: 'Host pools > hp-finance-{rg} > Session hosts > avd-fin-3', rows: [
      ['Overview', 'Status', 'Available. All health checks passed.'],
      ['Overview', 'Image', 'img-finance version 15, new on Monday. The other hosts: version 14.'],
      ['Registry on avd-fin-3', 'HKLM\\SOFTWARE\\FSLogix\\Profiles', 'Not there: Enabled and VHDLocations are not set.', '!'],
      ['Registry on avd-fin-0, to compare', 'HKLM\\SOFTWARE\\FSLogix\\Profiles', 'Enabled = 1, VHDLocations = \\\\stavdprofiles{rg}.file.core.windows.net\\profiles'],
      ['Sessions', 'People on avd-fin-3 today', 'tom.reid, priya.shah']] },
    shell: [{ cmd: 'Invoke-AzVMRunCommand -ResourceGroupName rg-avd-{rg} -VMName avd-fin-3 -CommandId RunPowerShellScript -ScriptString "Get-ItemProperty HKLM:\\SOFTWARE\\FSLogix\\Profiles"', out: '!Get-ItemProperty : Cannot find path \'HKLM:\\SOFTWARE\\FSLogix\\Profiles\' because it does not exist.' }],
    q: 'Why do people get an empty desktop on avd-fin-3?',
    o: ['Image version 15 has FSLogix installed but not configured, so avd-fin-3 gives everyone a new local profile instead of attaching their profile disk', 'Their profile disks were deleted from the share', 'avd-fin-3 cannot reach the storage account', 'Their Microsoft 365 licences expired on Monday'], a: 0,
    why: 'Only sign-ins on avd-fin-3 are affected. Its FSLogix registry key does not exist, so FSLogix does nothing and Windows creates a fresh local profile, which looks like lost files. Nothing is lost: the profile disks on the share are untouched, and a sign-in on any other host attaches them as normal.',
    fix: [['Drain avd-fin-3 so nobody new lands on it, and warn the people on it before logging them off', 'need', 'Nobody else gets an empty desktop while you fix it.', 'Session hosts', 'People are still landing on avd-fin-3 and getting empty desktops. Drain it first.'],
      ['Apply the FSLogix settings to every session host with an Intune policy, not by hand in the image', 'need', 'Every host gets Enabled, VHDLocations and the rest, whatever its image, and the settings are written down in one place.', 'Intune', 'avd-fin-3 still has no FSLogix settings.'],
      ['Delete the users\' profile disks so FSLogix makes new ones', 'no', 'That really would lose their files. Their disks are fine.', 'Azure Files'],
      ['Copy the files from the local profiles on avd-fin-3 into the profile disks', 'no', 'There is nothing of value there: the real profiles are already on the share.', 'Session host'],
      ['Delete the local profiles on avd-fin-3 once FSLogix is configured', 'ok', 'Optional and tidy: DeleteLocalProfileWhenVHDShouldApply does this at the next sign-in.', 'Session host']],
    done: { logs: { insights: '11:20:40||Connection completed: tom.reid@{dom} to avd-fin-3. Logon 18 s. Profile container attached.', fslogix: '11:20:39||avd-fin-3: [INFO] Profile container attached for tom.reid.' },
      res: { 0: 'Available, and taking sessions again after the fix.', 2: 'Enabled = 1, VHDLocations = \\\\stavdprofiles{rg}.file.core.windows.net\\profiles, from the Intune policy AVD-FSLogix' },
      shell: { 0: `Enabled      : 1
VHDLocations : \\\\stavdprofiles{rg}.file.core.windows.net\\profiles
VolumeType   : VHDX` } },
    learn: 'An empty desktop on one host means that host is not attaching profiles, not that files are lost. Keep FSLogix settings in a policy every host gets, not only inside an image, and try a new image on a drained host before people land on it.',
    sol: ['Only sign-ins on avd-fin-3 get empty desktops.', 'avd-fin-3, on the new image, has no FSLogix settings, so Windows creates local profiles.', 'Drain avd-fin-3, and apply the FSLogix settings to all hosts through Intune.', 'Sign in on avd-fin-3 again: the profile container attaches.'],
    cli: `Update-AzWvdSessionHost -ResourceGroupName rg-avd-{rg} -HostPoolName hp-finance-{rg} -Name avd-fin-3 -AllowNewSession:$false
# Intune: Devices > Configuration > Create > Settings catalog > FSLogix > Profile Containers: Enabled and VHD Locations, assigned to the session hosts' device group`,
    mods: ['m3', 'm4'] },

  { id: 'vavd3', track: 'avd', level: 'Intermediate', prov: 'size', title: 'Personal desktops will not start in the morning', codes: ['ConnectionFailedNoHealthyRdshAvailable'],
    who: 'Raj Patel', dept: 'Engineering', first: 'insights',
    ticket: '"The developers\' desktops are off every morning, and Windows App just says no resources are available. Someone in IT has to start them by hand. It worked last month."',
    brief: 'hp-dev-{rg} is a personal host pool for 12 developers. To save money the VMs stop at 20:00, and Start VM on Connect starts each one when its owner connects. Last week a governance clean-up tidied role assignments across the subscription.',
    hint: 'Start VM on Connect starts the VM as the Azure Virtual Desktop service, not as the user. What is that service allowed to do?',
    logs: { insights: `08:15:22|e|Connection failed: raj.patel@{dom} to avd-dev-04. Error ConnectionFailedNoHealthyRdshAvailable.
08:15:22|e!|Start VM on Connect: could not start avd-dev-04. AuthorizationFailed: Azure Virtual Desktop does not have authorization to perform action Microsoft.Compute/virtualMachines/start/action.`,
      activity: `Tue 16:02:40|!|Delete role assignment: Succeeded. Azure Virtual Desktop, Desktop Virtualization Power On Contributor, on the subscription. Caller: governance-cleanup (service principal).
20:00:03||Deallocate Virtual Machine: Succeeded. avd-dev-01 to avd-dev-12. Caller: automation-stop-dev.` },
    res: { t: 'hp-dev-{rg}', ty: 'Host pool', path: 'Azure Virtual Desktop > Host pools > hp-dev-{rg} > Properties', rows: [
      ['Properties', 'Host pool type', 'Personal, automatic assignment'],
      ['Properties', 'Start VM on Connect', 'Yes'],
      ['Session hosts', 'avd-dev-01 to avd-dev-12', 'Stopped (deallocated)'],
      ['Session hosts', 'Assigned user of avd-dev-04', 'raj.patel@{dom}']] },
    acc: [{ t: 'Role assignments that matter for hp-dev-{rg}', cols: ['Who', 'Role', 'Scope'], rows: [['Azure Virtual Desktop (service principal)', 'None', 'Subscription', '!'], ['Developers (group)', 'Desktop Virtualization User', 'Application group dag-dev-{rg}'], ['Developers (group)', 'Virtual Machine User Login', 'Resource group rg-avd-dev-{rg}']] }],
    shell: [{ cmd: 'Get-AzRoleAssignment -ServicePrincipalName 9cdead84-a844-4324-93f2-b2e6bb768d07 | Select-Object RoleDefinitionName, Scope', out: '!(no output: the Azure Virtual Desktop service has no role assignments)' }],
    q: 'Why do the personal desktops not start when developers connect?',
    o: ['The clean-up removed the Azure Virtual Desktop service\'s Power On Contributor role, so Start VM on Connect is not allowed to start the VMs', 'Start VM on Connect only works for pooled host pools', 'The developers lost their Desktop Virtualization User role', 'The VMs were deleted, not stopped'], a: 0,
    why: 'Start VM on Connect starts a stopped VM as the Azure Virtual Desktop service, which needs a role such as Desktop Virtualization Power On Contributor on the subscription or the VMs\' resource group. Last Tuesday\'s clean-up deleted that assignment, so every start fails with AuthorizationFailed and the connection finds no healthy host. The developers\' own access has not changed.',
    fix: [['Assign Desktop Virtualization Power On Contributor to the Azure Virtual Desktop service principal, on the subscription', 'need', 'The next connection starts the developer\'s VM, and they are in within a couple of minutes.', 'Access control (IAM)', 'Still no start: the service still has no role that can start VMs.'],
      ['Add the assignment to the clean-up\'s list of protected assignments', 'ok', 'Optional, and wise: otherwise the next clean-up removes it again.', 'Governance'],
      ['Give the developers Virtual Machine Contributor so they can start their own VMs', 'no', 'Far more than they need: they could resize, redeploy or delete VMs.', 'Access control (IAM)'],
      ['Stop deallocating the VMs at night', 'no', 'It hides the fault, and pays for twelve VMs all night, every night.', 'Automation']],
    done: { logs: { insights: `10:31:02||Start VM on Connect: started avd-dev-04 for raj.patel@{dom}.
10:32:40||Connection completed: raj.patel@{dom} to avd-dev-04.`, activity: '10:25:11||Create role assignment: Succeeded. Azure Virtual Desktop, Desktop Virtualization Power On Contributor, on the subscription. Caller: lab@{dom}.' },
      res: { 2: 'avd-dev-04 running; the others start when their owners connect' },
      acc: [{ t: 'Role assignments that matter for hp-dev-{rg}', cols: ['Who', 'Role', 'Scope'], rows: [['Azure Virtual Desktop (service principal)', 'Desktop Virtualization Power On Contributor', 'Subscription'], ['Developers (group)', 'Desktop Virtualization User', 'Application group dag-dev-{rg}'], ['Developers (group)', 'Virtual Machine User Login', 'Resource group rg-avd-dev-{rg}']] }],
      shell: { 0: `RoleDefinitionName                           Scope
------------------                           -----
Desktop Virtualization Power On Contributor  /subscriptions/<subscription-id>` } },
    learn: 'Start VM on Connect and scaling plans act as the Azure Virtual Desktop service, so that service needs its power role. When someone tidies role assignments, protect the ones services depend on.',
    sol: ['Insights shows Start VM on Connect failing with AuthorizationFailed.', 'The activity log shows the clean-up deleted the service\'s Power On Contributor role last Tuesday.', 'Assign the role to the Azure Virtual Desktop service principal again.', 'Developers connect, and their VMs start by themselves.'],
    cli: 'New-AzRoleAssignment -ApplicationId 9cdead84-a844-4324-93f2-b2e6bb768d07 -RoleDefinitionName "Desktop Virtualization Power On Contributor" -Scope /subscriptions/<subscription-id>',
    mods: ['m2'] },

  { id: 'vavd4', track: 'avd', level: 'Advanced', prov: 'profiles', title: 'Profiles broke when the storage was made private', codes: ['The network path was not found'],
    who: 'Priya Shah', dept: 'Finance', first: 'fslogix',
    ticket: '"Since lunchtime everyone who signs in gets a temporary profile and a warning that their profile could not be loaded. People who signed in this morning are fine until they sign out."',
    brief: 'At 12:30 the security team finished CHG-5230: public network access on stavdprofiles{rg} turned off, and a private endpoint added in the hub network, with the private DNS zone privatelink.file.core.windows.net. The session hosts sit in vnet-avd-{rg}, a spoke that uses Azure-provided DNS.',
    hint: 'From a host, what address does the share\'s name resolve to now? Which networks can use the private DNS zone?',
    logs: { fslogix: `12:41:20|e|[ERROR] Failed to open \\\\stavdprofiles{rg}.file.core.windows.net\\profiles\\priya.shah_S-1-12-1-...\\Profile_priya.shah.VHDX (The network path was not found. (53))
12:41:20|e|[ERROR] The profile container could not be attached. A temporary profile is used.`,
      activity: `12:28:44||Update storage account: Succeeded. stavdprofiles{rg}: public network access Disabled. Caller: security@{dom}. Change CHG-5230.
12:29:10||Create private endpoint: Succeeded. pe-stavdprofiles (10.10.5.4), in vnet-hub-{rg}. Caller: security@{dom}.
12:29:58|!|Create virtual network link: Succeeded. privatelink.file.core.windows.net linked to vnet-hub-{rg} only. Caller: security@{dom}.` },
    res: { t: 'stavdprofiles{rg}', ty: 'Storage account', path: 'Storage accounts > stavdprofiles{rg} > Networking', rows: [
      ['Firewalls and virtual networks', 'Public network access', 'Disabled'],
      ['Private endpoint connections', 'pe-stavdprofiles', 'Approved. Private IP 10.10.5.4, in vnet-hub-{rg}.'],
      ['Private DNS zone privatelink.file.core.windows.net', 'Virtual network links', 'vnet-hub-{rg} only', '!'],
      ['Virtual network vnet-avd-{rg}', 'DNS servers', 'Default (Azure-provided)'],
      ['Virtual network vnet-avd-{rg}', 'Peering', 'Peered with vnet-hub-{rg}']] },
    shell: [{ cmd: 'Invoke-AzVMRunCommand -ResourceGroupName rg-avd-{rg} -VMName avd-fin-0 -CommandId RunPowerShellScript -ScriptString "Resolve-DnsName stavdprofiles{rg}.file.core.windows.net"', out: `Name                                              Type   Section  NameHost or IPAddress
----                                              ----   -------  ---------------------
stavdprofiles{rg}.file.core.windows.net           CNAME  Answer   stavdprofiles{rg}.privatelink.file.core.windows.net
!stavdprofiles{rg}.privatelink.file.core.windows.net A      Answer   20.150.37.4 (a public address)` }],
    q: 'Why can the hosts no longer attach profiles?',
    o: ['The private DNS zone is linked only to the hub, so the hosts still resolve the share to its public address, which is now closed', 'The private endpoint is in the wrong subnet', 'The users lost their share role', 'FSLogix needs public network access to work'], a: 0,
    why: 'A private endpoint only helps if clients resolve the share\'s name to its private address. The hosts use Azure-provided DNS in vnet-avd-{rg}, and the privatelink zone is linked only to the hub, so they still get the public address, and public access was turned off at 12:28. People who signed in before then keep their attached disks until they sign out.',
    fix: [['Link the private DNS zone privatelink.file.core.windows.net to vnet-avd-{rg}', 'need', 'The hosts resolve the share to 10.10.5.4, over the peering, and profiles attach again.', 'Private DNS zone', 'Still failing: the hosts still resolve the share to its public address.'],
      ['Turn public network access back on', 'no', 'It undoes the security change instead of finishing it.', 'Storage account'],
      ['Add the private address to each host\'s hosts file', 'no', 'It works until the address changes or someone builds a new host. DNS is the right place.', 'Session hosts'],
      ['Ask people with a temporary profile to sign out and back in once DNS is fixed', 'ok', 'Optional, and needed for them: their next sign-in attaches the real profile.', 'Users']],
    done: { logs: { fslogix: '13:52:10||[INFO] Profile container attached: \\\\stavdprofiles{rg}.file.core.windows.net\\profiles\\priya.shah_S-1-12-1-...\\Profile_priya.shah.VHDX', activity: '13:48:30||Create virtual network link: Succeeded. privatelink.file.core.windows.net linked to vnet-avd-{rg}. Caller: lab@{dom}.' },
      res: { 2: 'vnet-hub-{rg} and vnet-avd-{rg}' },
      shell: { 0: `Name                                              Type   Section  NameHost or IPAddress
----                                              ----   -------  ---------------------
stavdprofiles{rg}.file.core.windows.net           CNAME  Answer   stavdprofiles{rg}.privatelink.file.core.windows.net
stavdprofiles{rg}.privatelink.file.core.windows.net A      Answer   10.10.5.4` } },
    learn: 'A private endpoint is only half the job: clients must resolve the name to its private address. Link the privatelink zone to every network whose machines use Azure-provided DNS, or forward to it from your own DNS servers, before you turn public access off.',
    sol: ['The FSLogix log shows "The network path was not found" since 12:41.', 'Public access went off at 12:28, and the private DNS zone is linked to the hub only.', 'From a host, the share resolves to a public address.', 'Link the zone to vnet-avd-{rg}: the share resolves to 10.10.5.4, and profiles attach.'],
    cli: 'New-AzPrivateDnsVirtualNetworkLink -ResourceGroupName rg-network-{rg} -ZoneName privatelink.file.core.windows.net -Name link-vnet-avd -VirtualNetworkId (Get-AzVirtualNetwork -Name vnet-avd-{rg} -ResourceGroupName rg-network-{rg}).Id',
    mods: ['m3', 'm4'] },

  { id: 'vavd5', track: 'avd', level: 'Starter', prov: 'access', title: 'Every desktop asks people to sign in twice',
    who: 'Emma Jones', dept: 'Operations', first: 'insights',
    ticket: '"Since we moved to the new host pool, everyone has to type their password again when the desktop opens, and the passkeys we were promised do not work inside it. Can it remember us like the old one did?"',
    brief: 'hp-ops-{rg} is a new pooled host pool of Entra joined hosts, built by a contractor last week. The old pool used Microsoft Entra single sign-on, and the security standard asks for phishing-resistant sign-in.',
    hint: 'Single sign-on for Entra joined hosts is not on by itself: it is an RDP property of the host pool.',
    logs: { insights: `08:52:10|w|Connection completed: emma.jones@{dom} to avd-ops-1. Authentication: password typed into the session (no single sign-on).
08:55:31|w|Connection completed: sam.green@{dom} to avd-ops-0. Authentication: password typed into the session (no single sign-on).`,
      activity: 'Wed 15:02:11|!|Create or Update Host Pool: Succeeded. hp-ops-{rg}, custom RDP properties set to "drivestoredirect:s:;audiomode:i:0". Caller: contractor-dk@{dom}.' },
    res: { t: 'hp-ops-{rg}', ty: 'Host pool', path: 'Azure Virtual Desktop > Host pools > hp-ops-{rg} > RDP Properties > Connection information', rows: [
      ['Connection information', 'Microsoft Entra single sign-on', 'Not set: connections will not use Microsoft Entra authentication to sign in', '!'],
      ['Device redirection', 'Drives', 'None'],
      ['Compare: the old pool hp-office-{rg}', 'Microsoft Entra single sign-on', 'Connections will use Microsoft Entra authentication (enablerdsaadauth:i:1)'],
      ['Session hosts', 'Join type', 'Microsoft Entra joined, enrolled in Intune']] },
    shell: [{ cmd: '(Get-AzWvdHostPool -ResourceGroupName rg-avd-{rg} -Name hp-ops-{rg}).CustomRdpProperty', out: '!drivestoredirect:s:;audiomode:i:0' }],
    q: 'Why are people asked to sign in again inside the desktop?',
    o: ['The new host pool does not have Microsoft Entra single sign-on turned on (the enablerdsaadauth RDP property), so the host asks for a password', 'Conditional Access asks for MFA twice', 'The hosts are not Entra joined', 'Windows App on their laptops is out of date'], a: 0,
    why: 'With Microsoft Entra single sign-on, the user\'s Entra sign-in in Windows App carries on into the Entra joined host, so they sign in once, with a passkey if they like. It is the RDP property enablerdsaadauth:i:1, and the contractor\'s custom properties left it out. Without it the host shows its own sign-in box, which only takes a password.',
    fix: [['Turn on Microsoft Entra single sign-on in the host pool\'s RDP properties', 'need', 'People sign in once in Windows App, with a passkey, and land on the desktop.', 'Host pool', 'Still asked twice: enablerdsaadauth is still not set.'],
      ['Mark the session hosts\' device group as trusted for remote desktop, so the consent prompt does not appear each time', 'ok', 'Optional: Microsoft Entra ID lets you trust a group of hosts, which hides the extra prompt.', 'Microsoft Entra ID'],
      ['Drop the requirement for phishing-resistant sign-in', 'no', 'It weakens security to hide a setting that is simply missing.', 'Conditional Access'],
      ['Save people\'s passwords in the RDP file', 'no', 'Never: a saved password is a gift to anyone who copies the file.', 'Host pool']],
    done: { logs: { insights: '10:15:40||Connection completed: emma.jones@{dom} to avd-ops-1. Authentication: Microsoft Entra single sign-on (passkey).', activity: '10:12:02||Create or Update Host Pool: Succeeded. hp-ops-{rg}, custom RDP properties set to "drivestoredirect:s:;audiomode:i:0;enablerdsaadauth:i:1". Caller: lab@{dom}.' },
      res: { 0: 'Connections will use Microsoft Entra authentication (enablerdsaadauth:i:1)' },
      shell: { 0: 'drivestoredirect:s:;audiomode:i:0;enablerdsaadauth:i:1' } },
    learn: 'Microsoft Entra single sign-on is one RDP property, enablerdsaadauth:i:1. Setting a host pool\'s custom RDP properties replaces the whole list, so include every property you need, and compare a new pool with the one it replaces.',
    sol: ['Insights shows every connection typing a password into the session.', 'The host pool\'s RDP properties have no enablerdsaadauth:i:1; the old pool had it.', 'Turn on Microsoft Entra single sign-on.', 'If you like, trust the session hosts\' group to hide the consent prompt.'],
    cli: 'Update-AzWvdHostPool -ResourceGroupName rg-avd-{rg} -Name hp-ops-{rg} -CustomRdpProperty "drivestoredirect:s:;audiomode:i:0;enablerdsaadauth:i:1"',
    mods: ['m3', 'm5'] },

  { id: 'vavd6', track: 'avd', level: 'Advanced', prov: 'network', title: 'Every host went Unavailable behind the firewall', codes: ['URLsAccessibleCheck'],
    who: 'Sam Green', dept: 'IT', first: 'host',
    logMeta: { firewall: ['firewall', 'Azure Firewall logs', 'Application and network rule hits, from azfw-hub-{rg}'] },
    ticket: '"Since the network team sent all traffic through Azure Firewall last night, every finance host shows Unavailable and nobody can connect. The NSG has not changed."',
    brief: 'Last night CHG-5302 added a route table to snet-hosts that sends 0.0.0.0/0 to the hub\'s Azure Firewall at 10.10.0.4. The firewall policy afwp-hub allows Microsoft 365 and Windows Update, and denies everything else.',
    hint: 'The NSG still allows the traffic. Follow the route: where does the agents\' traffic go now, and what happens to it there?',
    logs: { host: `02:10:44|e|avd-fin-0 RDAgent: Unable to connect to the broker at rdbroker.wvd.microsoft.com on TCP 443: timed out.
02:10:45|e|avd-fin-0 RDAgentBootLoader: Heartbeat failed. Retrying in 30 seconds.`,
      firewall: `02:10:44|e!|Deny. TCP 10.20.1.4 to rdbroker.wvd.microsoft.com:443. No application rule matched: default deny. Policy afwp-hub.
02:10:51|e|Deny. TCP 10.20.1.5 to rdbroker.wvd.microsoft.com:443. No application rule matched: default deny.
02:11:02||Allow. TCP 10.20.1.4 to officecdn.microsoft.com:443. Rule collection M365-Allow.`,
      activity: '01:58:12|!|Create or Update Route Table: Succeeded. rt-snet-hosts: 0.0.0.0/0 to virtual appliance 10.10.0.4, associated with snet-hosts. Caller: net-automation. Change CHG-5302.' },
    res: { t: 'avd-fin-0', ty: 'Session host', path: 'Host pools > hp-finance-{rg} > Session hosts > avd-fin-0', rows: [
      ['Overview', 'Status', 'Unavailable since 02:11'],
      ['Health checks', 'URLsAccessibleCheck', 'Failed'],
      ['Health checks', 'Other checks', 'Passed'],
      ['Effective routes (network card)', '0.0.0.0/0', 'Virtual appliance 10.10.0.4 (user-defined route, since 01:58)', '!']] },
    net: [{ t: 'nsg-avd-hosts (on snet-hosts, 10.20.1.0/24)', cols: AVD_NSG_COLS, rows: [['100', 'AVD-Service (outbound)', '443', 'VirtualNetwork', 'WindowsVirtualDesktop', 'Allow'], ['110', 'Azure-Monitor (outbound)', '443', 'VirtualNetwork', 'AzureMonitor', 'Allow'], ['65000', 'AllowVnetInBound', 'Any', 'VirtualNetwork', 'VirtualNetwork', 'Allow'], ['65500', 'DenyAllInBound', 'Any', 'Any', 'Any', 'Deny']] },
      { t: 'Firewall policy afwp-hub: application rule collections', cols: ['Priority', 'Collection', 'Allows', 'Source'], rows: [['200', 'M365-Allow', 'Microsoft 365 addresses', '10.20.0.0/16'], ['210', 'WindowsUpdate-Allow', 'FQDN tag WindowsUpdate', '10.20.0.0/16'], ['Last', 'Default', 'Deny everything else', 'Any', '!']] }],
    shell: [{ cmd: 'Invoke-AzVMRunCommand -ResourceGroupName rg-avd-{rg} -VMName avd-fin-0 -CommandId RunPowerShellScript -ScriptString "Test-NetConnection rdbroker.wvd.microsoft.com -Port 443"', out: `ComputerName     : rdbroker.wvd.microsoft.com
RemotePort       : 443
!TcpTestSucceeded : False` }],
    q: 'Why did every host go Unavailable after the route change?',
    o: ['The new route sends the agents\' traffic through Azure Firewall, whose policy has no rule for Azure Virtual Desktop, so the connection to the service is denied', 'The NSG blocks outbound 443', 'The hosts lost their join to Microsoft Entra ID', 'Microsoft took the broker down for maintenance'], a: 0,
    why: 'The NSG still allows TCP 443 to the WindowsVirtualDesktop service tag, but the new route sends all traffic to the firewall, and the firewall denies whatever no rule allows. Its log shows the agents\' connections to rdbroker.wvd.microsoft.com hitting the default deny, so no host can report in. Azure Firewall has an FQDN tag, WindowsVirtualDesktop, made for exactly this.',
    fix: [['Add a firewall rule that allows the WindowsVirtualDesktop FQDN tag from snet-hosts, plus the rest of the required URLs', 'need', 'The agents reach the service through the firewall, and the hosts report Available within minutes.', 'Firewall policy', 'Still Unavailable: the firewall still denies the agents\' traffic.'],
      ['Run WVDAgentUrlTool.exe on a host once the rule is in', 'ok', 'Optional, and good practice: it lists any required URL that is still blocked.', 'Session host'],
      ['Remove the route table from snet-hosts', 'no', 'It undoes the network team\'s change without telling them. Add the rule their design is missing instead.', 'Route table'],
      ['Allow all outbound traffic from snet-hosts on the firewall', 'no', 'It throws away the reason for sending traffic through the firewall.', 'Firewall policy'],
      ['Turn on TLS inspection for the Azure Virtual Desktop traffic', 'no', 'Breaking and inspecting the traffic to the required endpoints is not supported, and it breaks the connection.', 'Firewall policy']],
    done: { logs: { firewall: '08:40:12||Allow. TCP 10.20.1.4 to rdbroker.wvd.microsoft.com:443. Rule collection AVD-Allow (FQDN tag WindowsVirtualDesktop).', host: '08:40:13||avd-fin-0 RDAgent: Connected to the broker. Heartbeat sent.' },
      res: { 0: 'Available since 08:41', 1: 'Passed' },
      net: [{ t: 'Firewall policy afwp-hub: application rule collections', cols: ['Priority', 'Collection', 'Allows', 'Source'], rows: [['200', 'M365-Allow', 'Microsoft 365 addresses', '10.20.0.0/16'], ['205', 'AVD-Allow', 'FQDN tag WindowsVirtualDesktop, and the required URLs', '10.20.1.0/24'], ['210', 'WindowsUpdate-Allow', 'FQDN tag WindowsUpdate', '10.20.0.0/16'], ['Last', 'Default', 'Deny everything else', 'Any']] }],
      shell: { 0: `ComputerName     : rdbroker.wvd.microsoft.com
RemotePort       : 443
TcpTestSucceeded : True` } },
    learn: 'When traffic is forced through a firewall, Azure Virtual Desktop needs its own rules there: the WindowsVirtualDesktop FQDN tag and the rest of the required URLs. An NSG that allows something means nothing if a route sends the traffic somewhere that denies it.',
    sol: ['Every host is Unavailable, and URLsAccessibleCheck fails.', 'The effective route now sends 0.0.0.0/0 to the firewall, and its log shows the agents hitting the default deny.', 'Add a firewall rule for the WindowsVirtualDesktop FQDN tag and the other required URLs, from snet-hosts.', 'The hosts turn Available. Run WVDAgentUrlTool.exe to check nothing else is blocked.'],
    cli: `$policy = Get-AzFirewallPolicy -Name afwp-hub -ResourceGroupName rg-network-{rg}
$rule = New-AzFirewallPolicyApplicationRule -Name AVD-Service -SourceAddress 10.20.1.0/24 -FqdnTag WindowsVirtualDesktop -Protocol "https:443"
$coll = New-AzFirewallPolicyFilterRuleCollection -Name AVD-Allow -Priority 205 -Rule $rule -ActionType Allow
$rcg = Get-AzFirewallPolicyRuleCollectionGroup -Name DefaultApplicationRuleCollectionGroup -AzureFirewallPolicyName afwp-hub -ResourceGroupName rg-network-{rg}
$rcg.Properties.RuleCollection.Add($coll)
Set-AzFirewallPolicyRuleCollectionGroup -Name DefaultApplicationRuleCollectionGroup -Priority $rcg.Properties.Priority -RuleCollection $rcg.Properties.RuleCollection -FirewallPolicyObject $policy`,
    mods: ['m4'] }
];
