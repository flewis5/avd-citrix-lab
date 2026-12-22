// ---- xcases2.js ----
// The troubleshooting lab's Citrix DaaS cases (the format is described at the top of xcases.js).
const CX_DG_COLS = ['Delivery group', 'Users', 'Machines', 'State'];
AVD_CASES.push(
  { id: 'vcx1', track: 'citrix', level: 'Starter', prov: 'citrix', title: 'The contact centre cannot launch any desktops', codes: ['Maintenance mode'],
    who: 'Amy Lee', dept: 'Contact centre', first: 'monitor',
    ticket: '"Nobody on the morning shift can start their desktop. Citrix Workspace shows it, but clicking it says the desktop is not available. The night shift was fine."',
    brief: 'Last night Sam patched the contact centre machines between 22:00 and 02:00, following the change plan for CHG-6110.',
    hint: 'Machines can be registered and powered on and still refuse sessions. What did the patching plan do first, and was it undone?',
    logs: { monitor: `07:58:10|e|Session launch failed: CONTOSO\\amy.lee, desktop Agents. Reason: the delivery group is in maintenance mode.
08:01:42|e|Session launch failed: CONTOSO\\ben.ali, desktop Agents. Reason: the delivery group is in maintenance mode.
08:05:00||Machines: 40 registered, 40 powered on, 0 sessions.`,
      config: `21:58:40|!|Set maintenance mode: On. Delivery group DG-Agents. Administrator: sam.green@{dom}. Change CHG-6110.
01:52:11||Update machine catalog: MC-Agents, image version 15 rolled out. Administrator: sam.green@{dom}.` },
    res: { t: 'DG-Agents', ty: 'Delivery group', path: 'Web Studio > Delivery groups > DG-Agents', rows: [
      ['Details', 'Maintenance mode', 'On, since 21:58 last night', '!'],
      ['Details', 'Machines', '40 of 40 registered, all powered on'],
      ['Details', 'Users', 'Contact-Centre (group)'],
      ['Details', 'Image', 'MC-Agents, version 15']] },
    shell: [{ cmd: 'Get-BrokerDesktopGroup -Name DG-Agents | Select-Object Name, InMaintenanceMode, DesktopsAvailable, DesktopsInUse', out: `Name       InMaintenanceMode  DesktopsAvailable  DesktopsInUse
----       -----------------  -----------------  -------------
!DG-Agents  True               40                 0` }],
    q: 'Why can nobody launch a desktop when every machine is registered and on?',
    o: ['The delivery group was put into maintenance mode for the patching and never taken out, so it accepts no new sessions', 'The new image broke the VDA', 'The Contact-Centre group was taken off the delivery group', 'The Cloud Connectors are down'], a: 0,
    why: 'Maintenance mode stops new sessions on a machine or a whole delivery group, which is exactly right while you patch. The plan turned it on for DG-Agents at 21:58, and the last step, turning it off, never happened. Every machine is registered and powered on, so the VDAs and the connectors are fine.',
    fix: [['Turn maintenance mode off for DG-Agents', 'need', 'Launches work at once.', 'Web Studio', 'Still refused: DG-Agents is still in maintenance mode.'],
      ['Make "turn maintenance mode off, then test a launch" the last step of the patching plan', 'ok', 'Optional, and wise: the next patching night ends with a proven launch.', 'Change'],
      ['Roll the catalog back to image version 14', 'no', 'The image is not the problem, and a rollback takes the patches away.', 'Machine catalog'],
      ['Restart all 40 machines', 'no', 'They are healthy. A restart changes nothing while the group is in maintenance mode.', 'Machines']],
    done: { logs: { monitor: '08:20:12||Session launched: CONTOSO\\amy.lee on cx-vda-05. Protocol UDP (EDT).', config: '08:18:40||Set maintenance mode: Off. Delivery group DG-Agents. Administrator: lab@{dom}.' },
      res: { 0: 'Off' },
      shell: { 0: `Name       InMaintenanceMode  DesktopsAvailable  DesktopsInUse
----       -----------------  -----------------  -------------
DG-Agents  False              31                 9` } },
    learn: 'Maintenance mode is the right way to patch, and the most common reason for a morning with no desktops. Make "maintenance mode off, then test a launch" the last step of every patching plan.',
    sol: ['Monitor shows every launch refused because DG-Agents is in maintenance mode.', 'The configuration log shows it went on at 21:58 for the patching, and never came off.', 'Turn maintenance mode off.', 'A test launch works; add the step to the change plan.'],
    cli: 'Set-BrokerDesktopGroup -Name DG-Agents -InMaintenanceMode $false',
    mods: ['m6'] },

  { id: 'vcx2', track: 'citrix', level: 'Starter', prov: 'citrix', title: 'Staff can see the IT admin desktop',
    who: 'Priya Shah', dept: 'Security', first: 'config',
    ticket: '"One of the contact centre agents rang to ask what the IT Admin Desktop in her Citrix Workspace is for. She should not see it at all. Can you check who has access?"',
    brief: 'DG-IT-Admins delivers four admin desktops, with the remote admin tools, to the IT team. On Tuesday the service desk added the new IT apprentice to it.',
    hint: 'Look at who the delivery group is assigned to now, and at Tuesday\'s change.',
    logs: { config: `Tue 11:42:05|!|Edit delivery group: DG-IT-Admins. Users added: All-Staff (group). Administrator: helpdesk-jo@{dom}. Note: "add the new apprentice".
Tue 11:42:05||Edit delivery group: DG-IT-Admins. Desktop assignment rule Admin Desktop now includes All-Staff.`,
      monitor: `Wed 09:12:40|w|Session launched: CONTOSO\\amy.lee on cx-adm-02. Desktop: IT Admin Desktop.
Wed 09:13:02||Session ended: CONTOSO\\amy.lee on cx-adm-02, after 22 seconds.` },
    res: { t: 'DG-IT-Admins', ty: 'Delivery group', path: 'Web Studio > Delivery groups > DG-IT-Admins > Users', rows: [
      ['Users', 'Assigned', 'IT-Admins (group), All-Staff (group)', '!'],
      ['Users', 'All-Staff (group)', '300 members'],
      ['Desktops', 'IT Admin Desktop', 'Remote admin tools, PowerShell and the Azure portal'],
      ['Machines', 'MC-Admin', '4 machines']] },
    acc: [{ t: 'Delivery groups', cols: CX_DG_COLS, rows: [['DG-Agents', 'Contact-Centre (group)', 'MC-Agents: 40 machines', 'Enabled'], ['DG-IT-Admins', 'IT-Admins (group), All-Staff (group)', 'MC-Admin: 4 machines', 'Enabled', '!']] }],
    shell: [{ cmd: 'Get-BrokerAccessPolicyRule -DesktopGroupName DG-IT-Admins | Select-Object Name, IncludedUsers', out: `Name                 IncludedUsers
----                 -------------
!DG-IT-Admins_Direct  {CONTOSO\\IT-Admins, CONTOSO\\All-Staff}` }],
    q: 'Why can contact centre agents see the IT Admin Desktop?',
    o: ['On Tuesday the service desk added All-Staff to DG-IT-Admins instead of adding the apprentice to IT-Admins, so all 300 staff got the admin desktop', 'Citrix Workspace shows every desktop to everyone', 'The agent was added to the IT-Admins group', 'A Citrix policy shows hidden desktops'], a: 0,
    why: 'A delivery group gives its desktops to whoever it is assigned to. To add one apprentice, the service desk added the All-Staff group, so everyone in the company can now see and launch the IT Admin Desktop, and Monitor shows an agent did, for 22 seconds. The fix is to take All-Staff off and add the apprentice to IT-Admins.',
    fix: [['Remove All-Staff from DG-IT-Admins', 'need', 'The admin desktop disappears from 300 people\'s Workspace.', 'Web Studio', 'Still visible to everyone: All-Staff is still assigned.'],
      ['Add the apprentice to the IT-Admins group', 'need', 'The apprentice gets the desktop the right way, through the group meant to have it.', 'Active Directory', 'All-Staff is gone, but now the apprentice cannot reach the admin desktop. Add them to IT-Admins.'],
      ['Check what the agent did in the 22-second session', 'ok', 'Optional, and sensible: the session was short, but the security team will want to know.', 'Monitor'],
      ['Delete DG-IT-Admins and build it again', 'no', 'Far too much: one assignment is wrong.', 'Web Studio']],
    done: { logs: { config: '10:05:20||Edit delivery group: DG-IT-Admins. Users removed: All-Staff (group). Administrator: lab@{dom}.' },
      res: { 0: 'IT-Admins (group)', 1: 'Not assigned' },
      acc: [{ t: 'Delivery groups', cols: CX_DG_COLS, rows: [['DG-Agents', 'Contact-Centre (group)', 'MC-Agents: 40 machines', 'Enabled'], ['DG-IT-Admins', 'IT-Admins (group)', 'MC-Admin: 4 machines', 'Enabled']] }],
      shell: { 0: `Name                 IncludedUsers
----                 -------------
DG-IT-Admins_Direct  {CONTOSO\\IT-Admins}` } },
    learn: 'Give desktops to the group that should have them, and add people to that group. Never widen a delivery group to fit one person, and read the configuration log after the service desk changes access.',
    sol: ['Monitor shows an agent launched the IT Admin Desktop.', 'The configuration log shows All-Staff was added to DG-IT-Admins on Tuesday.', 'Take All-Staff off the delivery group.', 'Add the apprentice to IT-Admins.'],
    cli: 'Set-BrokerAccessPolicyRule -Name DG-IT-Admins_Direct -RemoveIncludedUsers "CONTOSO\\All-Staff"',
    mods: ['m6'] },

  { id: 'vcx3', track: 'citrix', level: 'Intermediate', prov: 'citrix', title: 'The early shift waits ten minutes for a desktop',
    who: 'Ben Ali', dept: 'Contact centre', first: 'monitor',
    ticket: '"The 07:00 shift sits waiting for desktops every morning: Citrix says it is starting one, and it takes up to ten minutes. By nine it is fine. Calls are queuing."',
    brief: 'DG-Agents uses Autoscale to save money. Last month the contact centre moved its first shift from 09:00 to 07:00. On the same day, someone tidied the Autoscale schedule to "match office hours".',
    hint: 'Autoscale starts machines to a schedule. Compare the schedule with when the shift starts.',
    logs: { monitor: `07:00:40|w|Session launch waiting: CONTOSO\\ben.ali, desktop Agents. No machine with free capacity; Autoscale is starting cx-vda-09.
07:04:12|w|Session launch waiting: 18 users. Machines powering on: 6.
07:09:55||Session launched: CONTOSO\\ben.ali on cx-vda-09. Logon 9 min 15 s, most of it waiting for the machine.
09:00:00||Autoscale: peak time started. Machines powered on: 40.`,
      config: 'Nov 18 14:12:30|!|Edit delivery group: DG-Agents. Autoscale peak time changed from 06:30 to 09:00 on weekdays. Administrator: sam.green@{dom}. Note: "match office hours".' },
    res: { t: 'DG-Agents', ty: 'Delivery group', path: 'Web Studio > Delivery groups > DG-Agents > Autoscale', rows: [
      ['Autoscale', 'State', 'On'],
      ['Autoscale', 'Peak time (weekdays)', '09:00 to 17:30', '!'],
      ['Autoscale', 'Machines on at peak', 'All 40'],
      ['Autoscale', 'Machines on off-peak', '4'],
      ['Autoscale', 'Capacity buffer, off-peak', '10%'],
      ['Contact centre rota', 'First shift', '07:00 to 15:30, about 30 agents']] },
    shell: [{ cmd: 'Get-BrokerMachine -DesktopGroupName DG-Agents | Group-Object PowerState | Select-Object Name, Count    (at 07:00)', out: `Name  Count
----  -----
!On    4
!Off   36` }],
    q: 'Why does the 07:00 shift wait so long for desktops?',
    o: ['Autoscale\'s peak time was moved to 09:00, so at 07:00 only 4 machines are on and the rest start one by one as people arrive', 'The new image makes logons slow', 'The Cloud Connectors are overloaded at 07:00', 'The agents\' laptops are too old'], a: 0,
    why: 'Autoscale keeps only the off-peak number of machines on until peak time starts. Since November the peak starts at 09:00, two hours after the first shift, so at 07:00 thirty agents share four machines and Autoscale has to start the rest on demand, which takes minutes each. The logon itself is quick once a machine is up.',
    fix: [['Set the weekday peak time to start at 06:30, before the first shift', 'need', 'All the machines the shift needs are up and registered before 07:00.', 'Autoscale', 'Still waiting: peak time still starts at 09:00.'],
      ['Write the shift times into the delivery group\'s description, so the next tidy-up sees them', 'ok', 'Optional, and wise: the schedule was changed by someone who did not know the rota.', 'Web Studio'],
      ['Turn Autoscale off, so all 40 machines run all the time', 'no', 'It works, but every machine bills all night and all weekend.', 'Autoscale'],
      ['Ask the agents to log on at 06:50', 'no', 'Ten minutes of unpaid waiting is not a fix, and it still queues the calls.', 'Users']],
    done: { logs: { monitor: `06:30:02||Autoscale: peak time started. Powering on 36 machines.
06:58:40||Session launched: CONTOSO\\ben.ali on cx-vda-09. Logon 24 s.`, config: '10:12:44||Edit delivery group: DG-Agents. Autoscale peak time changed to 06:30 on weekdays. Administrator: lab@{dom}.' },
      res: { 1: '06:30 to 17:30' },
      shell: { 0: `Name  Count
----  -----
On    40` } },
    learn: 'Autoscale follows its schedule, not the rota. When the business changes its hours, change the schedule, and write the reason somewhere the next person will see it.',
    sol: ['Monitor shows launches at 07:00 waiting for Autoscale to start machines.', 'The peak time starts at 09:00, since a change in November, and only 4 machines run before then.', 'Start the weekday peak at 06:30.', 'The next morning the shift logs on in under half a minute.'],
    cli: '# Web Studio: Delivery groups > DG-Agents > Manage Autoscale > Peak time: weekdays 06:30 to 17:30',
    mods: ['m6', 'm7'] },

  { id: 'vcx4', track: 'citrix', level: 'Intermediate', prov: 'lockdown', title: 'Agents can paste customer data onto their own PCs',
    who: 'Priya Shah', dept: 'Security', first: 'monitor',
    ticket: '"An audit found an agent pasting customer details from the Citrix desktop into Notepad on her home PC. Our policy blocks the clipboard for agents. How did it work?"',
    brief: 'In October the contact centre moved to a new delivery group, DG-Agents, and the old one, DG-Agents-Old, was emptied but kept. The policy Agents-Lockdown prohibits client clipboard and drive redirection for agents.',
    hint: 'A policy only applies where its assignment points. Where does Agents-Lockdown point?',
    logs: { monitor: `10:14:22|w|Session details: CONTOSO\\amy.lee on cx-vda-03. Policies applied: Unfiltered, Agents-Baseline. Agents-Lockdown: not applied.
10:14:22||Session details: CONTOSO\\amy.lee. Client clipboard redirection: Allowed (from the Unfiltered policy's default).`,
      config: `Oct 03 09:20:11||Create delivery group: DG-Agents. Administrator: sam.green@{dom}.
Oct 03 16:40:52|!|Remove machines from delivery group: DG-Agents-Old (40 machines). The group is kept, empty. Policy assignments not changed.` },
    res: { t: 'Agents-Lockdown', ty: 'Policy', path: 'Web Studio > Policies > Agents-Lockdown', rows: [
      ['Settings', 'Client clipboard redirection', 'Prohibited'],
      ['Settings', 'Client drive redirection', 'Prohibited'],
      ['Assigned to', 'Delivery group', 'DG-Agents-Old (0 machines)', '!'],
      ['Priority', 'Order', '1, above Agents-Baseline and Unfiltered'],
      ['Policy Agents-Baseline', 'Assigned to', 'DG-Agents']] },
    acc: [{ t: 'Delivery groups', cols: CX_DG_COLS, rows: [['DG-Agents', 'Contact-Centre (group)', 'MC-Agents: 40 machines', 'Enabled'], ['DG-Agents-Old', 'Contact-Centre (group)', 'None', 'Enabled, empty'], ['DG-IT-Admins', 'IT-Admins (group)', 'MC-Admin: 4 machines', 'Enabled']] }],
    shell: [{ cmd: 'Get-BrokerSession -UserName "CONTOSO\\amy.lee" | Select-Object UserName, DesktopGroupName, MachineName', out: `UserName          DesktopGroupName  MachineName
--------          ----------------  -----------
CONTOSO\\amy.lee  DG-Agents         CONTOSO\\cx-vda-03` }],
    q: 'Why does the clipboard work for agents, when Agents-Lockdown prohibits it?',
    o: ['Agents-Lockdown is still assigned to the old, empty delivery group, so it applies to nobody, and the clipboard falls back to the default, Allowed', 'Clipboard settings only apply after a restart', 'The agent used a personal Citrix account', 'Agents-Baseline overrides Agents-Lockdown'], a: 0,
    why: 'Citrix policies apply only to the objects they are assigned to. When the agents moved to DG-Agents in October, Agents-Lockdown kept pointing at DG-Agents-Old, which has no machines, so it applies to no session. With nothing else setting it, client clipboard redirection is Allowed by default. Monitor confirms Agents-Lockdown is not applied to the agent\'s session.',
    fix: [['Assign Agents-Lockdown to DG-Agents', 'need', 'New sessions get clipboard and drive redirection prohibited. Ask agents to log off and on so it applies.', 'Policies', 'Still allowed: Agents-Lockdown is still assigned to the empty group.'],
      ['Delete the empty DG-Agents-Old so nothing can point at it again', 'ok', 'Optional, and tidy: empty groups invite exactly this mistake.', 'Web Studio'],
      ['Prohibit the clipboard in the Unfiltered policy', 'no', 'It would apply to every session, including IT staff who need it. Assign the right policy instead.', 'Policies'],
      ['Tell agents not to paste customer data', 'no', 'A rule people can break is not a control. The policy should stop it.', 'Users']],
    done: { logs: { monitor: '11:02:15||Session details: CONTOSO\\amy.lee on cx-vda-03. Policies applied: Agents-Lockdown, Agents-Baseline, Unfiltered. Client clipboard redirection: Prohibited.', config: '10:40:03||Edit policy: Agents-Lockdown assigned to delivery group DG-Agents. Administrator: lab@{dom}.' },
      res: { 2: 'DG-Agents (40 machines)' } },
    learn: 'A policy does nothing until it is assigned where the users are. When you move users to a new delivery group, move every policy assignment with them, and check a real session in Monitor to see which policies apply.',
    sol: ['Monitor shows Agents-Lockdown is not applied to agents\' sessions.', 'The policy is still assigned to DG-Agents-Old, which has been empty since October.', 'Assign Agents-Lockdown to DG-Agents.', 'A new session shows the clipboard prohibited; delete the empty group.'],
    cli: '# Web Studio: Policies > Agents-Lockdown > Edit > Assign to: Delivery group DG-Agents',
    mods: ['m5', 'm6'] },

  { id: 'vcx5', track: 'citrix', level: 'Advanced', prov: 'citrix', title: 'Machines will not power on, and nothing can be created', codes: ['AADSTS7000222'],
    who: 'Sam Green', dept: 'IT', first: 'config',
    logMeta: { hosting: ['hosting', 'Hosting connection events', 'Power actions and MCS jobs through the connection Azure-{where}'] },
    ticket: '"Autoscale did not start the machines this morning, so most agents cannot log on, and the catalog update I started is stuck. Nothing has changed on our side."',
    brief: 'Citrix DaaS controls the Azure machines through the hosting connection Azure-{where}, which signs in to Azure as the app registration citrix-daas-hosting with a client secret. The secret was made two years ago.',
    hint: 'Every action that touches Azure fails, and nothing that stays inside Citrix does. How does Citrix sign in to Azure?',
    logs: { hosting: `06:30:02|e!|Power action failed: Start cx-vda-12. Hosting connection Azure-{where}: AADSTS7000222: The provided client secret keys for app citrix-daas-hosting are expired.
06:30:03|e|Power action failed: Start cx-vda-13. Hosting connection Azure-{where}: authentication failed.
08:10:44|e|MCS job failed: update MC-Agents to image version 16. Hosting connection Azure-{where}: authentication failed.`,
      config: '08:09:30||Update machine catalog: MC-Agents to image version 16. Administrator: sam.green@{dom}.',
      monitor: '07:02:10|e|Session launch failed: CONTOSO\\ben.ali, desktop Agents. Reason: no machine available; the machines could not be powered on.' },
    res: { t: 'Azure-{where}', ty: 'Hosting connection', path: 'Web Studio > Hosting > Azure-{where}', rows: [
      ['Connection', 'State', 'Error: authentication failed'],
      ['Connection', 'Signs in as', 'App registration citrix-daas-hosting (client secret)'],
      ['Entra ID: citrix-daas-hosting', 'Certificates and secrets', 'Secret "studio": expired yesterday at 23:59', '!'],
      ['Entra ID: citrix-daas-hosting', 'Azure role', 'Custom role Citrix-Machine-Management on rg-cx-{rg}']] },
    shell: [{ cmd: 'Get-BrokerHypervisorConnection | Select-Object Name, State, FaultState', out: `Name           State  FaultState
----           -----  ----------
!Azure-{where}  Off    AuthenticationFailed` }],
    q: 'Why do power actions and MCS jobs fail?',
    o: ['The client secret that the hosting connection uses to sign in to Azure expired last night, so Citrix can no longer act on the machines', 'Azure is out of capacity for the machine size', 'The Cloud Connectors cannot reach Citrix Cloud', 'Someone removed the agents from the delivery group'], a: 0,
    why: 'Citrix starts, stops and builds machines in Azure by signing in as an app registration with a client secret. The secret ran out at 23:59 last night, and every call since fails with AADSTS7000222, so Autoscale could not start the machines at 06:30 and the catalog update failed too. Sessions on machines that were already running carry on, which is why it looked like nothing had changed.',
    fix: [['Make a new client secret for citrix-daas-hosting', 'need', 'There is a valid secret again. Copy its value at once: it is only shown once.', 'Microsoft Entra ID', 'There is still no valid secret for the app registration.'],
      ['Edit the hosting connection Azure-{where} with the new secret', 'need', 'The connection signs in again: the machines power on, and the catalog update can be run again.', 'Web Studio', 'The new secret exists, but the hosting connection still uses the old one. Update it in Web Studio.'],
      ['Set a reminder or an alert well before the new secret expires', 'ok', 'Optional, and wise: this outage was on a calendar two years ago.', 'Monitoring'],
      ['Give the app registration Owner on the subscription', 'no', 'Permissions were never the problem, and Owner is far more than Citrix needs.', 'Access control (IAM)'],
      ['Make a secret that lasts as long as possible and forget about it', 'no', 'A long-lived secret is a long-lived risk. Renew on a schedule instead.', 'Microsoft Entra ID']],
    done: { logs: { hosting: `09:20:15||Hosting connection Azure-{where}: credentials updated. State: On.
09:21:02||Power action succeeded: Start cx-vda-12.
09:40:11||MCS job succeeded: update MC-Agents to image version 16.` },
      res: { 0: 'On', 2: 'Secret "studio-2027": expires in 12 months' },
      shell: { 0: `Name           State  FaultState
----           -----  ----------
Azure-{where}  On     None` } },
    learn: 'A hosting connection is only as good as its credentials. When every power action and MCS job fails at once, check the connection\'s state and its secret first, and keep the expiry date where someone will see it in time.',
    sol: ['Power actions and the MCS job fail with AADSTS7000222: the client secret has expired.', 'The app registration\'s secret expired last night at 23:59.', 'Make a new secret, then update the hosting connection with it.', 'Machines power on; run the catalog update again, and set a reminder for the new expiry date.'],
    cli: `# Microsoft Entra admin center: App registrations > citrix-daas-hosting > Certificates and secrets > New client secret
# Web Studio: Hosting > Azure-{where} > Edit connection > update the application secret`,
    mods: ['m6'] },

  { id: 'vcx6', track: 'citrix', level: 'Advanced', prov: 'citrix', title: 'Machines in the new site never register', codes: ['Unregistered'],
    who: 'Sam Green', dept: 'IT', first: 'vda',
    ticket: '"We built a second resource location in {city2} for disaster recovery: two Cloud Connectors and ten machines. The connectors show Connected, but all ten machines stay Unregistered."',
    brief: 'The new network vnet-cx-dr has its DNS servers set to 10.30.0.4 and 10.30.0.5, copied from an old design document. The build script set each Cloud Connector\'s network card to use the current domain controllers, 10.10.2.4 and 10.10.2.5.',
    hint: 'The connectors work and the machines do not, in the same network. What is different about how they find the domain and each other?',
    logs: { vda: `08:15:02|e|Citrix Desktop Service: Cannot resolve the address of the controller cc-05.{dom}. DNS name does not exist or the DNS server did not respond.
08:15:02|e|Citrix Desktop Service: The Citrix Desktop Service failed to register with any controllers in the last 5 minutes.
08:15:03|e!|Microsoft-Windows-DNS-Client: Name resolution for cc-05.{dom} timed out after none of the configured DNS servers (10.30.0.4, 10.30.0.5) responded.`,
      connector: '08:00:00||cc-05 and cc-06: Connectivity check to Citrix Cloud: passed. DNS servers on the network card: 10.10.2.4, 10.10.2.5.' },
    res: { t: 'vnet-cx-dr', ty: 'Virtual network', path: 'Azure portal > Virtual networks > vnet-cx-dr > DNS servers', rows: [
      ['DNS servers', 'Setting', 'Custom: 10.30.0.4, 10.30.0.5', '!'],
      ['Old design document', '10.30.0.4 and 10.30.0.5', 'Domain controllers dc-03 and dc-04, switched off in September'],
      ['Network cards of cc-05 and cc-06', 'DNS servers', '10.10.2.4, 10.10.2.5 (set by the build script)'],
      ['Network cards of the ten machines', 'DNS servers', 'Inherit from the virtual network']] },
    net: [{ t: 'Cloud Connectors: resource location {city2}-Azure', cols: ['Connector', 'Status', 'Last contact'], rows: [['cc-05.{dom}', 'Connected', '1 minute ago'], ['cc-06.{dom}', 'Connected', '1 minute ago']] }],
    shell: [{ cmd: 'Resolve-DnsName cc-05.{dom}    (on cx-dr-01)', out: '!Resolve-DnsName : cc-05.{dom} : This operation returned because the timeout period expired' }, { cmd: 'Get-BrokerMachine -CatalogName MC-DR | Group-Object RegistrationState | Select-Object Name, Count', out: `Name          Count
----          -----
Unregistered  10` }],
    q: 'Why do the ten machines never register?',
    o: ['The network\'s DNS servers are two domain controllers that were switched off, so the machines cannot resolve the connectors or reach the domain; only the connectors\' own DNS setting is right', 'The connectors need a restart', 'DR machines cannot register until the main site fails', 'The VDA version is too old'], a: 0,
    why: 'Registration needs the machine to find the connectors by name and to use Kerberos with the domain, and both need working DNS. The virtual network hands out 10.30.0.4 and 10.30.0.5, the old domain controllers switched off in September, so every lookup times out. The connectors work only because the build script set their DNS servers directly on their network cards.',
    fix: [['Set vnet-cx-dr\'s DNS servers to 10.10.2.4 and 10.10.2.5, then restart the ten machines so they pick them up', 'need', 'The machines resolve the connectors, register within minutes and show Registered.', 'Virtual network', 'Still Unregistered: the network still hands out the old DNS servers, or the machines have not restarted to pick up the new ones.'],
      ['Fix the old design document', 'ok', 'Optional, and wise: the next build copies the same addresses otherwise.', 'Documentation'],
      ['Put the connectors\' IP addresses into ListOfDDCs on each machine', 'no', 'Registration still needs Kerberos and the domain, which need DNS. Fix DNS.', 'Machines'],
      ['Add the connectors to each machine\'s hosts file', 'no', 'It hides the fault: the machines still cannot reach the domain.', 'Machines']],
    done: { logs: { vda: '10:05:44||Citrix Desktop Service: The Citrix Desktop Service successfully registered with the delivery controller cc-05.{dom}.' },
      res: { 0: 'Custom: 10.10.2.4, 10.10.2.5' },
      shell: { 0: `Name            Type  Section  IPAddress
----            ----  -------  ---------
cc-05.{dom}     A     Answer   10.31.1.5`, 1: `Name        Count
----        -----
Registered  10` } },
    learn: 'Unregistered machines with healthy connectors usually mean DNS, Kerberos or the connector list on the machines. Check what DNS servers the machines really use: a setting on one network card can hide a wrong setting on the network.',
    sol: ['The VDA log shows DNS lookups for the connectors timing out against 10.30.0.4 and 10.30.0.5.', 'Those are the network\'s DNS servers: old domain controllers, switched off in September.', 'Set the network\'s DNS servers to the current domain controllers.', 'Restart the machines: all ten register.'],
    cli: `$vnet = Get-AzVirtualNetwork -Name vnet-cx-dr -ResourceGroupName rg-cx-dr-{rg}
$vnet.DhcpOptions.DnsServers = @('10.10.2.4', '10.10.2.5')
$vnet | Set-AzVirtualNetwork`,
    mods: ['m6'] }
);
