# Lockdown baseline for Azure Virtual Desktop and Citrix DaaS

A virtual desktop keeps data in the data centre only if you close the ways out. This baseline works in seven layers, from who can sign in to what can cross to the user's own device. Every setting lists where it lives: the host pool RDP properties, Intune or Group Policy, the registry value to bake into a golden image, and the Citrix DaaS equivalent.

It is the same content as the **Lockdown** tab in the lab, where you can build a policy set and test it against fifteen leak and attack scenarios and the help desk calls it will cause.

> Every control costs some usability. Pilot with real users, keep two break-glass accounts out of every Conditional Access policy, and write the help desk answers before go-live.

## Presets

| Setting | Out of the box | Office staff | Contractors | Card payments | Finance and legal | Developers | Clinical staff |
|---|---|---|---|---|---|---|---|
| Multifactor authentication | · | Require MFA | Phishing-resistant MFA | Require MFA | Phishing-resistant MFA | Phishing-resistant MFA | Require MFA |
| Which devices can connect | · | Compliant or hybrid joined only | · | Compliant or hybrid joined only | Compliant or hybrid joined only | Compliant or hybrid joined only | Compliant or hybrid joined only |
| Sign-in frequency | · | · | Every 8 hours | Every 8 hours | Every 8 hours | · | Every 8 hours |
| Country block | · | · | Block sign-ins from outside your country | Block sign-ins from outside your country | Block sign-ins from outside your country | · | Block sign-ins from outside your country |
| Single sign-on | · | Microsoft Entra single sign-on | Microsoft Entra single sign-on | Microsoft Entra single sign-on | Microsoft Entra single sign-on | Microsoft Entra single sign-on | Microsoft Entra single sign-on |
| Clipboard | · | · | Text into the session only | Off | Text into the session only | · | Text into the session only |
| Local drives | · | Off | Off | Off | Off | Off | Off |
| Printers | · | · | Off | Off | Off, with Universal Print | · | Off, with Universal Print |
| USB devices | · | Off | Off | Off | Off | Off | · |
| Webcam and microphone | · | · | · | · | · | · | · |
| Screen capture protection | · | · | Block on the user's device | Block on the device and in the session | Block on the user's device | · | Block on the user's device |
| Watermark | · | · | QR code watermark | QR code watermark | QR code watermark | · | · |
| Anti-keylogging | · | · | Citrix App Protection | Citrix App Protection | · | · | · |
| Uploads to personal cloud | · | · | Blocked | Blocked | Blocked | · | Blocked |
| Idle sessions | · | Disconnect after 1 hour | Disconnect after 15 minutes | Disconnect after 15 minutes | Disconnect after 1 hour | · | Disconnect after 15 minutes |
| Disconnected sessions | · | Log off after 4 hours | Log off after 1 hour | Log off after 1 hour | Log off after 4 hours | Log off after 4 hours | Log off after 1 hour |
| Screen lock | · | Lock after 10 minutes | Lock after 10 minutes | Lock after 10 minutes | Lock after 10 minutes | Lock after 10 minutes | Lock after 10 minutes |
| Desktop restrictions | · | · | Hide C:, Run and Control Panel | Hide C:, Run and Control Panel | Hide C:, Run and Control Panel | · | Hide C:, Run and Control Panel |
| Command prompt and Registry Editor | · | · | Blocked for users | Blocked for users | Blocked for users | · | Blocked for users |
| Application control | · | · | Allow-list (App Control for Business) | Allow-list (App Control for Business) | · | · | Allow-list (App Control for Business) |
| Inbound access to hosts | · | · | · | · | · | · | · |
| Defender for Endpoint | · | Onboarded, with FSLogix exclusions | Onboarded, with FSLogix exclusions | Onboarded, with FSLogix exclusions | Onboarded, with FSLogix exclusions | Onboarded, with FSLogix exclusions | Onboarded, with FSLogix exclusions |
| Updates | · | Monthly image, hosts replaced | Monthly image, hosts replaced | Monthly image, hosts replaced | Monthly image, hosts replaced | Monthly image, hosts replaced | Monthly image, hosts replaced |
| Private Link | · | · | · | · | · | · | · |
| Logs and Insights | · | AVD Insights and sign-in logs | AVD Insights and sign-in logs | AVD Insights and sign-in logs | AVD Insights and sign-in logs | AVD Insights and sign-in logs | AVD Insights and sign-in logs |
| Session recording | · | · | · | Recorded | · | · | · |

A dot means the out-of-the-box value. Anti-keylogging is Citrix only: on Azure Virtual Desktop those presets leave it off, which is the main gap the lab's leak tests show.

Who each preset is for:

- **Out of the box**: A new host pool with nothing locked down.
- **Office staff**: Company laptops, everyday work.
- **Contractors**: Third parties on their own laptops.
- **Card payments**: A contact centre taking card details.
- **Finance and legal**: Sensitive data, company laptops.
- **Developers**: Power users who need their tools.
- **Clinical staff**: Shared ward PCs, dictation and scanners.

## Settings, layer by layer

### 1. Sign-in and access

Who can connect, from which device, and how they prove it.

#### Multifactor authentication

Stops a stolen password being enough. Target the Azure Virtual Desktop, Microsoft Remote Desktop and Windows Cloud Login apps in Conditional Access, and exclude two break-glass accounts so you cannot lock yourself out.

Choices: Not required (default); Require MFA; Phishing-resistant MFA.

**Require MFA**

- Where: Entra admin center > Conditional Access > New policy. Target resources: Azure Virtual Desktop, Microsoft Remote Desktop, Windows Cloud Login. Grant: Require multifactor authentication.
- Citrix DaaS: Citrix Workspace signing in with Entra ID, so the same Conditional Access applies; or Adaptive Authentication with MFA.

**Phishing-resistant MFA**

- Where: Conditional Access, same targets. Grant: Require authentication strength: Phishing-resistant MFA (passkeys, Windows Hello for Business, FIDO2 keys).
- Citrix DaaS: Citrix Workspace with Entra ID sign-in and the same authentication strength.

#### Which devices can connect

Only devices that Intune marks as healthy (encrypted, patched, antivirus on) can connect. Contractors on their own laptops are then blocked, so give them a separate policy with every redirection off.

Choices: Any device (default); Compliant or hybrid joined only.

**Compliant or hybrid joined only**

- Where: Conditional Access, same targets. Grant: Require device to be marked as compliant, or Require Microsoft Entra hybrid joined device.
- Citrix DaaS: Citrix Device Posture checks the device before it connects, or Entra Conditional Access through Entra sign-in.

#### Sign-in frequency

How often users must sign in again in Windows App. Shorter is safer on shared or personal devices, but means more prompts.

Choices: Default (stays signed in); Every 8 hours; Every time.

**Every 8 hours**

- Where: Conditional Access > Session > Sign-in frequency: 8 hours.
- Citrix DaaS: Citrix Workspace session timeout, or the same Conditional Access setting.

**Every time**

- Where: Conditional Access > Session > Sign-in frequency: Every time.
- Citrix DaaS: Citrix Workspace session timeout, or the same Conditional Access setting.

#### Country block

Blocks sign-ins from countries where you have no staff. Plan an exception group for people who travel.

Choices: Anywhere (default); Block sign-ins from outside your country.

**Block sign-ins from outside your country**

- Where: Conditional Access > Conditions > Locations: include Any location, exclude your country (a named location). Grant: Block access.
- Citrix DaaS: Adaptive Access location rules, or the same Conditional Access.

#### Single sign-on

Users sign in once with Entra ID, so passkeys and Conditional Access apply to the desktop itself, and they are not asked for a password twice.

Choices: Off (two prompts) (default); Microsoft Entra single sign-on.

**Microsoft Entra single sign-on**

- RDP property: `enablerdsaadauth:i:1`
- Where: Host pool > RDP properties > Connection information: Microsoft Entra single sign-on.
- Citrix DaaS: Citrix Federated Authentication Service (FAS) for single sign-on to the VDA.

### 2. Device redirection

What can cross between the user's own device and the session.

#### Clipboard

The clipboard is the easiest way to move data out. Text into the session only lets people paste a phone number in, but nothing comes back out.

Choices: Both ways (default); Text into the session only; Off.

**Text into the session only**

- RDP property: `redirectclipboard:i:1`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection > Restrict clipboard transfer from server to client: Disable clipboard transfers; Restrict clipboard transfer from client to server: Allow plain text.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` SCClipLevel = 0 (DWORD)
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` CSClipLevel = 1 (DWORD)
- Citrix DaaS: Client clipboard redirection: Allowed. Restrict client clipboard write: Enabled. Restrict session clipboard write: Enabled, with Session clipboard write allowed formats CF_TEXT and CF_UNICODETEXT.

**Off**

- RDP property: `redirectclipboard:i:0`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection > Do not allow Clipboard redirection: Enabled.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fDisableClip = 1 (DWORD)
- Citrix DaaS: Client clipboard redirection: Prohibited.

#### Local drives

Drive redirection shows the user's own C: drive and any memory stick inside the session, so files can be dragged straight out.

Choices: All local drives (default); Off.

**Off**

- RDP property: `drivestoredirect:s:`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection > Do not allow drive redirection: Enabled.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fDisableCdm = 1 (DWORD)
- Citrix DaaS: Client drive redirection: Prohibited.

#### Printers

A printout at home is a copy of your data that you cannot track or delete. Universal Print keeps office printers working without redirecting home ones.

Choices: Local printers (default); Off; Off, with Universal Print.

**Off**

- RDP property: `redirectprinters:i:0`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Printer Redirection > Do not allow client printer redirection: Enabled.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fDisableCpm = 1 (DWORD)
- Citrix DaaS: Client printer redirection: Prohibited.

**Off, with Universal Print**

- RDP property: `redirectprinters:i:0`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Printer Redirection > Do not allow client printer redirection: Enabled, plus Universal Print printers deployed with Intune.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fDisableCpm = 1 (DWORD)
- Citrix DaaS: Client printer redirection: Prohibited, plus Citrix Universal Print Server or Microsoft Universal Print.

#### USB devices

USB redirection passes whole devices into the session: memory sticks, phones, scanners. If a team needs one device, allow that device by class or ID instead.

Choices: All USB devices (default); Off.

**Off**

- RDP property: `usbdevicestoredirect:s:`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection > Do not allow supported Plug and Play device redirection: Enabled.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fDisablePNPRedir = 1 (DWORD)
- Citrix DaaS: Client USB device redirection: Prohibited (allow named devices with Client USB device redirection rules).

#### Webcam and microphone

Redirection of the user's webcam and microphone to apps in the session. Optimised Teams calls use the user's own devices directly, so they keep working when this is off; browser meetings and dictation software do not.

Choices: Allowed (default); Off.

**Off**

- RDP property: `camerastoredirect:s:;audiocapturemode:i:0`
- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Device and Resource Redirection > Allow audio recording redirection: Disabled.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fDisableAudioCapture = 1 (DWORD)
- Citrix DaaS: Client microphone redirection: Prohibited. Multimedia conferencing: Prohibited.

### 3. Data protection

Screenshots, photos and uploads: the other ways data leaves.

#### Screen capture protection

The desktop shows as black in screenshots, screen recordings and screen sharing on the user's device. It cannot stop a phone camera.

Choices: Off (default); Block on the user's device; Block on the device and in the session.

**Block on the user's device**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Azure Virtual Desktop > Enable screen capture protection: Block screen capture on client.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fEnableScreenCaptureProtect = 1 (DWORD)
- Citrix DaaS: App Protection anti-screen-capture on the delivery group.

**Block on the device and in the session**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Azure Virtual Desktop > Enable screen capture protection: Block screen capture on client and server.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fEnableScreenCaptureProtect = 2 (DWORD)
- Citrix DaaS: App Protection anti-screen-capture on the delivery group.

#### Watermark

A faint QR code over the desktop holds the connection ID, so a photo of the screen can be traced to the user and the time. It deters rather than blocks.

Choices: Off (default); QR code watermark.

**QR code watermark**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Azure Virtual Desktop > Enable watermarking: Enabled.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` fEnableWatermarking = 1 (DWORD)
- Citrix DaaS: Enable session watermark: Enabled, showing the logon user name, client IP address and connection time.

#### Anti-keylogging (Citrix only)

Citrix App Protection scrambles keystrokes and blanks screen captures on the user's device while the session is in use, even when that device has malware on it. Azure Virtual Desktop has no built-in equivalent.

Choices: Off (default); Citrix App Protection.

**Citrix App Protection**

- Where: Not available in Azure Virtual Desktop.
- Citrix DaaS: Delivery group: App Protection on. Set-BrokerDesktopGroup -AppProtectionKeyLoggingRequired $true -AppProtectionScreenCaptureRequired $true

#### Uploads to personal cloud

People who cannot copy files out often try the browser: personal Dropbox, Gmail or WeTransfer. Web filtering and Defender for Cloud Apps block the upload.

Choices: Allowed (default); Blocked.

**Blocked**

- Where: Defender for Endpoint web content filtering, plus Defender for Cloud Apps to block uploads to unsanctioned apps, or Azure Firewall rules for the session host subnet.
- Citrix DaaS: Citrix Enterprise Browser with Secure Private Access policies, or the same Microsoft tools.

### 4. Session limits

Idle, disconnected and unattended sessions.

#### Idle sessions

An idle session disconnects but stays open, so the user can reconnect to their work. Pair it with a limit for disconnected sessions.

Choices: No limit (default); Disconnect after 1 hour; Disconnect after 15 minutes.

**Disconnect after 15 minutes**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Session Time Limits > Set time limit for active but idle Remote Desktop Services sessions: 15 minutes.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` MaxIdleTime = 900000 (DWORD)
- Citrix DaaS: Session idle timer: Enabled. Session idle timer interval: 15 minutes.

**Disconnect after 1 hour**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Session Time Limits > Set time limit for active but idle Remote Desktop Services sessions: 1 hour.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` MaxIdleTime = 3600000 (DWORD)
- Citrix DaaS: Session idle timer: Enabled. Session idle timer interval: 60 minutes.

#### Disconnected sessions

Disconnected sessions keep using memory and keep the user's FSLogix profile disk locked. Logging them off frees both, but unsaved work in them is lost.

Choices: Never log off (default); Log off after 4 hours; Log off after 1 hour.

**Log off after 1 hour**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Session Time Limits > Set time limit for disconnected sessions: 1 hour.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` MaxDisconnectionTime = 3600000 (DWORD)
- Citrix DaaS: Disconnected session timer: Enabled. Disconnected session timer interval: 60 minutes.

**Log off after 4 hours**

- Where: Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Session Time Limits > Set time limit for disconnected sessions: 4 hours.
- Registry: `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` MaxDisconnectionTime = 14400000 (DWORD)
- Citrix DaaS: Disconnected session timer: Enabled. Disconnected session timer interval: 240 minutes.

#### Screen lock

Locks the desktop when nobody touches it, like a physical PC, so nobody can use a laptop left connected in a café.

Choices: Never (default); Lock after 10 minutes.

**Lock after 10 minutes**

- Where: Settings catalog: Local Policies Security Options > Interactive Logon Machine Inactivity Limit: 600 (Group Policy: Security Options > Interactive logon: Machine inactivity limit).
- Registry: `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System` InactivityTimeoutSecs = 600 (DWORD)
- Citrix DaaS: The same Windows setting on the VDAs.

### 5. Desktop hardening

What users can run and change inside the session.

#### Desktop restrictions

User policies that hide the parts of Windows people do not need. They are user settings: apply them with Intune user scope, or Group Policy with loopback processing on the session host OU.

Choices: Full desktop (default); Hide C:, Run and Control Panel.

**Hide C:, Run and Control Panel**

- Where: User policies: File Explorer > Hide these specified drives in My Computer, and Prevent access to drives from My Computer (C: only); Start Menu and Taskbar > Remove Run menu from Start Menu; Control Panel > Prohibit access to Control Panel and PC settings. (user setting)
- Citrix DaaS: Workspace Environment Management (WEM) environmental settings, or the same Windows policies.

#### Command prompt and Registry Editor

Stops most users opening the command prompt and Registry Editor. On its own it is easy to get round, so pair it with application control.

Choices: Allowed (default); Blocked for users.

**Blocked for users**

- Where: User policies: System > Prevent access to the command prompt; System > Prevent access to registry editing tools. (user setting)
- Citrix DaaS: WEM Application Security, or the same Windows policies.

#### Application control

Only signed, approved apps run. This is what stops downloaded tools and most malware. It needs an owner: every new app must be added to the list.

Choices: Any app can run (default); Allow-list (App Control for Business).

**Allow-list (App Control for Business)**

- Where: Intune > Endpoint security > App Control for Business, or AppLocker: allow Windows and Program Files for everyone, deny PowerShell and scripts for standard users.
- Citrix DaaS: WEM Application Security (AppLocker rules), or the same Microsoft tools.

### 6. Hosts and network

The session hosts themselves and the paths in and out.

#### Inbound access to hosts

Azure Virtual Desktop never needs inbound ports: the agent on each host connects out to Microsoft (reverse connect). A public IP with port 3389 open is one of the most attacked things on the internet.

Choices: Public IP with RDP open; No public IP, no inbound ports (default).

**Public IP with RDP open**

- Where: A public IP on the VM and an inbound NSG rule for 3389. Remove both.
- Citrix DaaS: Same risk on any VDA.

**No public IP, no inbound ports**

- Where: Session hosts with no public IP; the subnet NSG denies inbound from the internet.
- Citrix DaaS: Same: VDAs register outbound through Cloud Connectors, and users come in through the Citrix Gateway service.

#### Defender for Endpoint

Onboard hosts with the non-persistent VDI script so each host appears once, and exclude FSLogix VHDX files from scanning or logons slow down.

Choices: Not onboarded (default); Onboarded, with FSLogix exclusions.

**Onboarded, with FSLogix exclusions**

- Where: Intune > Endpoint security > Endpoint detection and response, with the VDI onboarding script in the golden image; antivirus exclusions for *.vhd and *.vhdx and the profile share.
- Citrix DaaS: The same on the VDAs.

#### Updates

Build a fresh image each month and replace hosts, instead of patching live hosts one by one. Every host ends up identical, and a bad update is easy to roll back.

Choices: Patched by hand (default); Monthly image, hosts replaced.

**Monthly image, hosts replaced**

- Where: Azure Compute Gallery image versions, with session host configuration and session host update on the host pool.
- Citrix DaaS: Update the machine catalog image with MCS, or a new PVS vDisk version.

#### Private Link

Private Link sends the feed and session traffic over private addresses. With public access turned off, users must be on your network or VPN to connect.

Choices: Public endpoints (default); Private Link, public access off.

**Private Link, public access off**

- Where: Private endpoints for the workspace (feed and global) and the host pool (connection); public network access disabled for client connections.
- Citrix DaaS: NetScaler in your own network, or the Citrix Gateway service with Secure Private Access.

### 7. Monitoring

Knowing what happened, and proving it.

#### Logs and Insights

Diagnostic settings send connections, errors and host health to Log Analytics, so you can answer who connected, from where, to which host and when.

Choices: Off (default); AVD Insights and sign-in logs.

**AVD Insights and sign-in logs**

- Where: Host pool and workspace > Diagnostic settings > Send to Log Analytics workspace; then Azure Virtual Desktop > Insights.
- Citrix DaaS: Citrix Monitor (Director) and Citrix Observability.

#### Session recording

Records what happens on screen, for audits and investigations. Tell users it is on, and check what your data protection rules allow.

Choices: Off (default); Recorded.

**Recorded**

- Where: A third-party session recording product on the session hosts: Azure Virtual Desktop has none built in.
- Citrix DaaS: Citrix Session Recording, with policies for which users and apps are recorded.

## Test it

Run these against any policy set. In the lab they run live as you change settings.

| Test | What happens | What stops it |
|---|---|---|
| Copy a client list out | A user copies 500 customer records from the CRM and pastes them into personal Gmail on their laptop. | Clipboard |
| Drag files to the laptop | A user drags the payroll folder onto the C: drive of their own laptop in File Explorer. | Local drives |
| Copy to a memory stick | A user plugs a memory stick into their laptop at home and copies files to it. | USB devices |
| Print at home | A user prints a list of client bank details on their home printer. | Printers |
| Screenshot or screen share | A user takes screenshots of client records and shares the desktop in a Teams call on their laptop. | Screen capture protection |
| Photograph the screen | A user photographs client records on screen with their phone. | Watermark |
| Stolen password | An attacker phishes a user's password and signs in from another country. | Multifactor authentication |
| Infected home laptop | A contractor's own laptop has a keylogger and screen-grabbing malware on it. | Which devices can connect |
| Unattended laptop | A user leaves their laptop open and connected in a café for 20 minutes. | Screen lock |
| Forgotten sessions | Twenty users close the Windows App window instead of signing out, every day for a week. | Disconnected sessions |
| Hacking tools | A user downloads a network scanner and runs PowerShell scripts from the internet. | Application control |
| Internet RDP scan | Bots scan the internet for open RDP on port 3389 and try thousands of passwords. | Inbound access to hosts |
| Upload to personal cloud | A user who is leaving uploads the client folder to their personal Dropbox in Edge. | Uploads to personal cloud |
| Unpatched hole | Malware uses a Windows flaw that was patched last month. | Updates |
| Who saw what? | An auditor asks who opened a customer's record last Tuesday at 14:00, and what they did. | Session recording |

Two of them show where Citrix earns its cost: **Infected home laptop** is only fully stopped by a compliant-device rule or Citrix App Protection, and **Who saw what?** needs session recording, which Citrix has built in and AVD needs a third-party product for.

## Help desk calls to expect

| Caused by | What users say | What to do |
|---|---|---|
| Clipboard | "I can't paste a phone number from my email into the CRM." | Set the clipboard to text into the session only: nothing leaves, but people can paste in. |
| Clipboard | "I can't copy a table out of the desktop into my own notes." | Working as designed. Explain why, and keep notes inside the desktop. |
| Local drives | "How do I upload the invoice PDF from my laptop?" | Save it to OneDrive or SharePoint on the laptop, then open it in the desktop. |
| Printers | "I can't print to the printer in the office." | Use Universal Print: office printers work, home printers do not. |
| Printers | "I can't print on my printer at home." | Working as designed. |
| USB devices | "My dictation microphone and signature pad don't work." | Allow those devices by class or ID. Citrix USB redirection rules are more precise if many teams need different devices. |
| Webcam and microphone | "My webcam doesn't work in browser meetings." | Optimised Teams calls still work. Allow webcam and microphone redirection if teams use other meeting tools. |
| Screen capture protection | "When I share my screen in Teams on my laptop, the desktop shows as black." | Working as designed: share from Teams inside the desktop instead. |
| Screen capture protection | "I can't take a screenshot inside the desktop for a support ticket." | Working as designed: the help desk uses its remote assistance tool instead. |
| Watermark | "There are faint QR codes all over my screen." | Explain what they are for. The opacity can be turned down. |
| Idle sessions | "My desktop disconnected while I was reading a long document." | Reconnect: the session and the work are still there. |
| Disconnected sessions | "I came back from a long lunch and lost an unsaved spreadsheet." | Use 4 hours unless the brief needs less, and turn on AutoSave in Office. |
| Sign-in frequency | "I have to sign in every single time I reconnect." | Use every 8 hours on company devices, and keep single sign-on on. |
| Single sign-on | "I have to type my password twice to get in." | Turn on Microsoft Entra single sign-on. |
| Which devices can connect | "Contractors can't connect from their own laptops." | Give contractors a separate policy: any device, but every redirection off and a short sign-in frequency. |
| Country block | "I can't connect while I'm on holiday abroad." | Use a travel exception group with an end date. |
| Desktop restrictions | "I can't see the C: drive to find my downloads." | Send Downloads and Documents to OneDrive with Known Folder Move. |
| Command prompt and Registry Editor | "I need PowerShell for my job." | Exclude an IT or developers group, or give them their own host pool. |
| Application control | "The new finance app won't open." | Agree how apps get added to the allow-list before go-live. |
| Uploads to personal cloud | "I can't send a big file to a client with WeTransfer." | Offer an approved route: OneDrive sharing links that expire. |
| Private Link | "I can't connect from home unless the VPN is on." | Working as designed with public access off. Only use it if staff are always on the network or VPN. |
| Session recording | "Are you recording everything I do?" | Tell users, publish the policy, and record only what the audit needs. |
| Anti-keylogging | "Citrix says my device isn't supported." | App Protection needs the Citrix Workspace app on Windows or macOS, not a web browser. |

## Rolling it out safely

- Build and test on a validation host pool, or one host taken out of the pool, before production.
- Put new Conditional Access policies in report-only for a week, then switch them on.
- Keep two cloud-only break-glass accounts excluded from every Conditional Access policy.
- Bake device settings into the golden image or deploy them with Intune to a device group of session hosts; apply user settings with Intune user scope or Group Policy loopback.
- Pilot with a few users from each team, and publish the help desk answers above first.
- Record every exception (who, why, until when) and review them each quarter.
- Scripts: `scripts/windows/lockdown-sessionhost.ps1` writes the registry values; `scripts/azure/deploy-avd.ps1` sets the RDP properties.
