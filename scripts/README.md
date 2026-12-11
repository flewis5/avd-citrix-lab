# Scripts

Real PowerShell versions of the lab's Script tab. Each script has a `-DryRun` switch that prints what it would do without changing anything: run that first.

| Script | Runs on | What it does |
|---|---|---|
| `azure/deploy-avd.ps1` | Azure Cloud Shell or your PC (Az PowerShell) | Builds the host pool, desktop application group and workspace, gives a group access, sets the RDP properties, registers session hosts and shows their status. |
| `azure/register-host.ps1` | Each session host VM (deploy-avd.ps1 runs it for you) | Installs the Azure Virtual Desktop agent and boot loader with a registration key. |
| `azure/avd-operations.ps1` | Azure Cloud Shell or your PC (Az PowerShell) | Autoscale set-up (role, scaling plan, weekday schedule, Start VM on Connect), and maintenance on one host: drain, warn, sign out disconnected sessions, undrain. |
| `windows/lockdown-sessionhost.ps1` | The golden image VM, as administrator | Writes the lockdown policy values (redirection, clipboard direction, screen capture protection, watermark, session limits, screen lock) and the FSLogix settings, for one of four presets. |
| `citrix/citrix-daas-operations.ps1` | An admin workstation with the Citrix DaaS Remote PowerShell SDK (Windows PowerShell 5.1) | Status, App Protection on a delivery group, maintenance on one machine, and a health check for unregistered VDAs. |

## Before you start

```powershell
Install-Module Az -Scope CurrentUser
Connect-AzAccount
```

- Give the scripts the country you work in: `-Country uk` (UK South) or `-Country us` (East US). Names default to the lab's (`rg-avd-uks`, `hp-finance-uks` and so on).
- `deploy-avd.ps1 -Action Register` sets `LicenseType` to `Windows_Client` on each VM, so Windows 11 Enterprise hosts are billed at the Linux rate under your users' licences.
- The autoscale role needs rights to assign roles on the subscription (Owner or User Access Administrator).
- Keep the Citrix secure client CSV out of source control: `.gitignore` already excludes `secureclient*.csv`.

## A typical build

```powershell
./azure/deploy-avd.ps1 -Action Deploy -Country uk -UserGroup "Finance-Team" -EntraJoined -DryRun
./azure/deploy-avd.ps1 -Action Deploy -Country uk -UserGroup "Finance-Team" -EntraJoined
# Build avd-fin-0 to avd-fin-2 from your golden image (locked down with windows/lockdown-sessionhost.ps1), then:
./azure/deploy-avd.ps1 -Action Register -Country uk -VmNames avd-fin-0,avd-fin-1,avd-fin-2
./azure/avd-operations.ps1 -Action Autoscale -Country uk -WorkStart 8 -WorkEnd 18
./azure/deploy-avd.ps1 -Action Status -Country uk
```

These scripts create billable resources and change security settings. Test in a lab subscription first, and remove what you do not need.
