// ---- xtrb.js ----
// The troubleshooting lab's estate: an Azure Virtual Desktop estate and a Citrix DaaS estate. What the toolkit is
// called, which logs exist, the routine lines every log has, and the rules, access and command output a case shows
// when it does not change them. Log lines are "time|flags|text": e is an error, w a warning, ! marks a line that
// explains the fault.
const AVD_TRB_ENV = {
  avd: { res: 'Azure portal', host: 'portal.azure.com', dot: 'azure', shell: 'PowerShell', prompt: 'PS /home/lab>', net: 'Network', acc: 'Access', scope: 'Host pool hp-finance-{rg}, {azName}', who: 'Signed in as the lab admin, with Owner on the AVD subscription for this ticket.' },
  citrix: { res: 'Web Studio', host: 'citrix.cloud.com', dot: 'citrix', shell: 'Remote PowerShell SDK', prompt: 'PS C:\\Lab>', net: 'Connectors', acc: 'Delivery', scope: 'Citrix DaaS, resource location {where}-Azure', who: 'Signed in to Citrix Cloud as a full administrator for this ticket.' }
};
const AVD_TRB_LOGS = {
  avd: [['insights', 'Azure Virtual Desktop Insights', 'Connections, errors and host health, from the Log Analytics workspace'], ['activity', 'Activity log', 'Changes to host pools, hosts, scaling plans and roles'], ['host', 'Session host event log', 'Application and RD agent events on the host in the ticket'], ['fslogix', 'FSLogix profile log', 'C:\\ProgramData\\FSLogix\\Logs\\Profile on the host in the ticket']],
  citrix: [['config', 'Configuration log', 'Every change made in Web Studio, and who made it'], ['monitor', 'Monitor', 'Sessions, logons and machine registration'], ['vda', 'VDA event log', 'Citrix Desktop Service events on the machine in the ticket'], ['connector', 'Cloud Connector log', 'Connector health and service events']]
};
const AVD_TRB_FILL = {
  avd: { insights: `08:41:12||Connection completed: sam.green@{dom} to avd-fin-0. Transport UDP (RDP Shortpath). Logon 18 s.
08:52:40||Connection completed: tom.reid@{dom} to avd-fin-1. Transport UDP (RDP Shortpath). Logon 21 s.
09:05:03||Host health: avd-fin-0, avd-fin-1, avd-fin-2: Available. All health checks passed.`,
    activity: `07:00:02||Scaling plan sp-finance-{rg}: ramp-up started. Caller: Azure Virtual Desktop.
07:02:15||Start Virtual Machine: Succeeded. avd-fin-1. Caller: Azure Virtual Desktop.
08:30:44||Create or Update Tag: Succeeded. owner=finance on hp-finance-{rg}. Caller: sam.green@{dom}.`,
    host: `08:40:58||RDAgentBootLoader: The agent is running. Version 1.0.10159.
08:41:10||Microsoft-Windows-TerminalServices-LocalSessionManager: Session logon succeeded. User: CONTOSO\\sam.green.
09:00:00||RDAgent: Heartbeat sent to the Azure Virtual Desktop service.`,
    fslogix: `08:41:11||[INFO] Profile container attached: \\\\stavdprofiles{rg}.file.core.windows.net\\profiles\\sam.green_S-1-12-1-...\\Profile_sam.green.VHDX
08:52:39||[INFO] Profile container attached: \\\\stavdprofiles{rg}.file.core.windows.net\\profiles\\tom.reid_S-1-12-1-...\\Profile_tom.reid.VHDX` },
  citrix: { config: `Mon 10:02:11||Edit delivery group: DG-Agents, description updated. Administrator: sam.green@{dom}.
Tue 14:30:40||Update machine catalog: MC-Agents, image version 14 rolled out. Administrator: sam.green@{dom}.`,
    monitor: `08:31:05||Session launched: CONTOSO\\amy.lee on cx-vda-03. Protocol UDP (EDT). Logon 24 s.
08:40:22||Session launched: CONTOSO\\ben.ali on cx-vda-07. Protocol UDP (EDT). Logon 22 s.
09:00:00||Machines: 40 registered, 0 unregistered, 0 in maintenance mode.`,
    vda: `07:58:02||Citrix Desktop Service: The Citrix Desktop Service successfully registered with the delivery controller cc-01.{dom}.
08:31:04||Citrix Desktop Service: Session started for CONTOSO\\amy.lee.`,
    connector: `07:00:00||cc-01: Connectivity check to Citrix Cloud: passed.
07:00:00||cc-02: Connectivity check to Citrix Cloud: passed.` }
};
const AVD_NSG_COLS = ['Priority', 'Name', 'Port', 'Source', 'Destination', 'Action'];
const AVD_TRB_DEF = {
  avd: { net: [{ t: 'nsg-avd-hosts (on snet-hosts, 10.20.1.0/24)', cols: AVD_NSG_COLS, rows: [['100', 'AVD-Service (outbound)', '443', 'VirtualNetwork', 'WindowsVirtualDesktop', 'Allow'], ['110', 'Azure-Monitor (outbound)', '443', 'VirtualNetwork', 'AzureMonitor', 'Allow'], ['65000', 'AllowVnetInBound', 'Any', 'VirtualNetwork', 'VirtualNetwork', 'Allow'], ['65500', 'DenyAllInBound', 'Any', 'Any', 'Any', 'Deny']] }],
    acc: [{ t: 'Role assignments for the finance desktops', cols: ['Who', 'Role', 'Scope'], rows: [['Finance-Team (group)', 'Desktop Virtualization User', 'Application group dag-finance-{rg}'], ['Finance-Team (group)', 'Virtual Machine User Login', 'Resource group rg-avd-{rg}'], ['AVD-Admins (group)', 'Desktop Virtualization Contributor', 'Resource group rg-avd-{rg}'], ['Azure Virtual Desktop (service)', 'Desktop Virtualization Power On Off Contributor', 'Subscription']] }],
    shell: [{ cmd: 'Get-AzWvdSessionHost -ResourceGroupName rg-avd-{rg} -HostPoolName hp-finance-{rg} | Select-Object Name, Status, Session, AllowNewSession', out: `Name                          Status     Session AllowNewSession
----                          ------     ------- ---------------
hp-finance-{rg}/avd-fin-0     Available       12            True
hp-finance-{rg}/avd-fin-1     Available       11            True
hp-finance-{rg}/avd-fin-2     Available        9            True` }] },
  citrix: { net: [{ t: 'Cloud Connectors: resource location {where}-Azure', cols: ['Connector', 'Status', 'Last contact'], rows: [['cc-01.{dom}', 'Connected', '1 minute ago'], ['cc-02.{dom}', 'Connected', '1 minute ago']] }],
    acc: [{ t: 'Delivery groups', cols: ['Delivery group', 'Users', 'Machines', 'State'], rows: [['DG-Agents', 'Contact-Centre (group)', 'MC-Agents: 40 machines', 'Enabled'], ['DG-IT-Admins', 'IT-Admins (group)', 'MC-Admin: 4 machines', 'Enabled']] }],
    shell: [{ cmd: 'Get-BrokerMachine | Group-Object RegistrationState | Select-Object Name, Count', out: `Name         Count
----         -----
Registered      44` }] }
};
const AVD_TRB_WHERE = {
  avd: [['Can the user see the desktop?', 'Application group assignments, then the workspace'], ['Why did a connection fail?', 'Azure Virtual Desktop Insights: connection errors'], ['Is the host healthy?', 'Session hosts: status and health checks'], ['Why is the profile wrong?', 'The FSLogix profile log on the host'], ['Who changed what?', 'Activity log'], ['Is the session using UDP?', 'Connection information in Windows App']],
  citrix: [['Who changed what?', 'Configuration log in Web Studio'], ['Why will a machine not take sessions?', 'Registration state, then the VDA event log'], ['Is the link to Citrix Cloud up?', 'Cloud Connector status in Citrix Cloud'], ['Why did a launch fail?', 'Monitor: the session and its failure reason'], ['Which policy applies?', 'Policies, their assignments and their priority'], ['Why is the session slow?', 'Monitor: protocol and ICA round-trip time']]
};
