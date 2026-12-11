<#
.SYNOPSIS
  Runs on a session host VM: installs the Azure Virtual Desktop agent and boot loader, and registers
  the VM with a host pool using a registration key.
.DESCRIPTION
  deploy-avd.ps1 -Action Register runs this on each VM through Invoke-AzVMRunCommand.
  You can also run it yourself on the VM, as an administrator.
  Download links are the ones Microsoft publishes on Microsoft Learn (Register session hosts to a
  host pool). Check they are current before you rely on them.
.PARAMETER RegistrationToken
  The host pool's registration key (New-AzWvdRegistrationInfo, or Host pool > Registration key).
.NOTES
  Windows Server hosts also need the Remote Desktop Session Host role, then a restart:
  Install-WindowsFeature RDS-RD-Server -Restart
#>
param(
  [Parameter(Mandatory = $true)][string]$RegistrationToken
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$dir = 'C:\Temp\AVD'
New-Item -Path $dir -ItemType Directory -Force | Out-Null

$os = Get-CimInstance Win32_OperatingSystem
if ($os.ProductType -ne 1 -and -not (Get-WindowsFeature RDS-RD-Server).Installed) {
  throw 'Windows Server: install the RDS-RD-Server feature and restart first.'
}

Write-Output 'Downloading the Azure Virtual Desktop Agent and Boot Loader...'
Invoke-WebRequest -Uri 'https://query.prod.cms.rt.microsoft.com/cms/api/am/binary/RWrmXv' -OutFile "$dir\RDAgent.msi" -UseBasicParsing
Invoke-WebRequest -Uri 'https://query.prod.cms.rt.microsoft.com/cms/api/am/binary/RWrxrH' -OutFile "$dir\RDAgentBootLoader.msi" -UseBasicParsing
Unblock-File -Path "$dir\RDAgent.msi", "$dir\RDAgentBootLoader.msi"

Write-Output 'Installing the agent with the registration key...'
$p = Start-Process -FilePath msiexec.exe -Wait -PassThru -ArgumentList "/i `"$dir\RDAgent.msi`" /quiet /norestart REGISTRATIONTOKEN=$RegistrationToken"
if ($p.ExitCode -ne 0) { throw "Agent install failed with exit code $($p.ExitCode)." }

Write-Output 'Installing the boot loader...'
$p = Start-Process -FilePath msiexec.exe -Wait -PassThru -ArgumentList "/i `"$dir\RDAgentBootLoader.msi`" /quiet /norestart"
if ($p.ExitCode -ne 0) { throw "Boot loader install failed with exit code $($p.ExitCode)." }

Write-Output 'Done. The host appears in the host pool within a few minutes.'
