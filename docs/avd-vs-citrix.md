# AVD or Citrix?

Most small and mid-sized organisations on Microsoft 365 are best served by Azure Virtual Desktop: their licences already include it, and there is less to run. Citrix DaaS earns its extra cost in specific situations. This guide lists them, compares the two side by side, and gives the questions to ask a client. The lab's **AVD or Citrix?** tab turns the questions into a scored recommendation.

## When Citrix will be better than AVD

1. **Desktops in more than one place.** Citrix runs Azure, AWS, Google Cloud and your own hypervisors from one console with one set of policies. *Example: A manufacturer keeps CAD workstations next to the data in its own data centre, and office desktops in Azure.*
2. **Poor or distant networks.** HDX with adaptive transport (EDT over UDP) and adaptive display holds up better on high latency and packet loss. *Example: Engineers on ships and remote sites connecting over satellite links.*
3. **Untrusted devices, strict rules.** App Protection stops keyloggers and screen capture on unmanaged PCs, and Session Recording and device posture checks are built in. *Example: A bank's outsourced contact centre with staff on their own PCs and card-payment (PCI DSS) rules.*
4. **Specialist peripherals.** Optimised channels and per-device USB rules for dictation microphones, scanners, signature pads and card readers. *Example: A hospital with dictation devices and document scanners on every ward.*
5. **Linux and macOS desktops.** Citrix has Linux and macOS VDAs. AVD session hosts are Windows only. *Example: A software house whose developers need Linux desktops next to Windows ones.*
6. **Images at large scale.** MCS, PVS and App Layering build many images from shared layers, and PVS streams one image to hundreds of machines. *Example: A university with 40 lab images built from one Windows layer and many app layers.*
7. **Outages must not stop work.** Service Continuity and Local Host Cache keep users connecting when Citrix Cloud cannot be reached. *Example: A 24/7 emergency control room.*
8. **An estate you already run.** Licences already paid for, NetScaler, trained staff and tested processes can make staying cheaper than moving. *Example: A council with 3,000 Citrix users and a team that has run it for ten years.*

## When AVD is the better choice

- **Microsoft 365 is already paid for.** E3, E5, F3 and Business Premium include the right to use AVD: the only bill is Azure.
- **Under a few hundred users.** No 100-user minimum, no Cloud Connectors to run, and a working pool in an afternoon.
- **Azure is your only cloud.** Host pools, scaling, images and monitoring all sit in the Azure portal, next to everything else.
- **A small team or an MSP runs it.** Fewer moving parts, managed with skills you already use: Azure, Entra ID and Intune.
- **Office, browser and Teams work.** RDP with Shortpath and Teams optimisation is more than good enough for most office work.
- **You want to keep costs low.** Autoscale and Start VM on Connect are built in and free: pay for hosts only while people use them.

## Side by side

| | Azure Virtual Desktop | Citrix DaaS |
|---|---|---|
| Who runs the control plane | Microsoft, included in the service | Citrix Cloud, part of the Citrix subscription |
| Where hosts can run | Azure, or on-premises with Azure Local | Azure, AWS, Google Cloud, and on-premises hypervisors (vSphere, Nutanix, Hyper-V, Azure Local) |
| Remote display protocol | RDP, with RDP Shortpath over UDP | HDX (ICA), with adaptive transport (EDT over UDP) |
| Pieces in your network | None: the agent connects out (reverse connect) | Two or more Cloud Connectors per resource location |
| Images | Golden image in Azure Compute Gallery, session host update | MCS, PVS and App Layering |
| Profiles | FSLogix | Citrix Profile Management or FSLogix |
| Policies | RDP properties, Intune and Group Policy | Citrix policies with filters (user, group, device, location, SmartAccess), plus WEM |
| Extra security | Watermarks, screen capture protection, Conditional Access | Also App Protection (anti-keylogging), Session Recording, device posture |
| Linux or macOS desktops | No | Yes (Linux VDA, VDA for macOS) |
| If the vendor cloud is down | Relies on the Microsoft service | Service Continuity and Local Host Cache keep users connecting |
| Client app | Windows App (Windows, macOS, iOS, Android, browser) | Citrix Workspace app (and a browser) |
| External users | Need accounts in your directory (no B2B guests). Per-user access pricing for selling apps to customers | Need directory accounts too. Per-user access pricing does not cover Citrix DaaS |
| Licences | Included with Microsoft 365 E3, E5, F3, Business Premium and others | Citrix subscription per user on top, plus the same Microsoft licences for Windows multi-session |
| Skills | Azure, Entra ID and Intune | Citrix plus Azure, Entra ID and Intune |

## Costs

- **AVD:** Microsoft 365 E3, E5, F3, A3, A5 and Business Premium, Windows Enterprise E3 and E5, and Windows VDA per user include the right to use it. You pay for Azure: compute (Windows 11 multi-session hosts at the Linux rate), disks, FSLogix storage and data out.
- **Citrix DaaS:** a Citrix subscription per user on top of the same Azure bill and Microsoft licences. Citrix sells through partners on quote; Nerdio, citing Vendr data, reports roughly $25 to $40 a user a month, a 100-user minimum for direct customers and a one-year commitment. File-based licensing ended on 15 April 2026 (License Activation Service).
- **Windows 365:** a fixed monthly price per Cloud PC, with no host pools or scaling to run. Usually dearer than shared AVD hosts, simpler for small teams that each want their own PC.

## Questions to ask the client

1. How many users? (Under 100 / 100 to 1,000 / Over 1,000, across several sites)
2. Where must the desktops run? (Azure only / Azure and our own data centre / Azure, AWS and Google Cloud / Our own data centre only)
3. How good are the users' connections? (Good: office and home broadband / Mixed: hotels, trains and mobile data / Poor: high latency, satellite or distant sites)
4. What do they run? (Office, a browser and Teams / Video, design and multimedia / 3D and CAD on GPUs)
5. What security is required? (MFA, and no copying, drives or printing / Plus watermarks and screen capture protection / Plus anti-keylogging, session recording or rules by device posture)
6. Which operating systems? (Windows only / Linux or macOS desktops as well)
7. Any specialist devices? (Standard: headset, webcam, keyboard / Scanners, dictation, signature pads or card readers)
8. What do you already have? (Microsoft 365 E3, E5, F3 or Business Premium / Citrix licences and people who know it / Neither yet)
9. Who will run it? (A small IT team or an MSP / A dedicated end-user computing team)
10. Do users need their own desktop? (No: shared desktops or apps are fine / A few of them do / Everyone wants their own PC at a fixed monthly price)
11. If the vendor's cloud service has an outage? (Users can wait / Desktops must keep connecting regardless)
12. What matters most? (The lowest running cost / The best experience and control, even at a higher cost / A simple fixed price per user)

## Example clients

| Client | Recommendation | AVD | Citrix | Windows 365 |
|---|---|---|---|---|
| Law firm, 30 staff, Microsoft 365 Business Premium | Azure Virtual Desktop | 17 | 1 | 6 |
| Retailer, 300 store staff on thin clients, all in Azure | Azure Virtual Desktop | 14 | 3 | 5 |
| Engineering firm, 400 CAD users in three countries | Citrix DaaS | 4 | 12 | 0 |
| Bank contact centre, contractors on their own PCs | Citrix DaaS | 6 | 18 | 2 |
| Hospital with dictation, Linux lab systems and an on-site records system | Citrix DaaS | 4 | 19 | 1 |
| Start-up, 15 developers who each want their own PC | Windows 365 (close call) | 13 | 0 | 14 |

Scores come from the lab's decision tool: a way to structure the conversation, not a final answer. Pilot with real users before you commit.
