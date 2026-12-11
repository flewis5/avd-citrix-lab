<#
.SYNOPSIS
  Citrix DaaS jobs with the Remote PowerShell SDK: status, App Protection, maintenance on one
  machine, and a health check for unregistered VDAs.
.DESCRIPTION
  Actions:
    Status         Delivery groups and machines, with registration and maintenance state.
    AppProtection  Turn on anti-keylogging and anti-screen-capture for a delivery group.
    Maintenance    Put one machine into maintenance mode, warn its users, sign them out after a wait,
                   restart it and take it out of maintenance mode.
    Health         List machines that are not registered, with the reason.
.PARAMETER CustomerId
  Your Citrix Cloud customer ID.
.PARAMETER SecureClientFile
  The secure client CSV from Citrix Cloud > Identity and Access Management > API Access.
  Keep it out of source control.
.PARAMETER DeliveryGroup
  Delivery group name, for AppProtection.
.PARAMETER Machine
  Machine name, for Maintenance, for example CONTOSO\CLM-W11-01.
.PARAMETER WaitMinutes
  Minutes between the warning and signing users out.
.PARAMETER KeepInMaintenance
  Leave the machine in maintenance mode after the restart, so you can patch or check it first.
.PARAMETER DryRun
  Print what would run without changing anything.
.EXAMPLE
  .\citrix-daas-operations.ps1 -Action Maintenance -CustomerId contoso -SecureClientFile C:\Secure\secureclient.csv -Machine 'CONTOSO\CLM-W11-01'
.NOTES
  Run in Windows PowerShell 5.1 on an admin workstation with the Citrix DaaS Remote PowerShell SDK.
  From the 8/24 Elite AVD & Citrix Lab.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateSet('Status', 'AppProtection', 'Maintenance', 'Health')][string]$Action,
  [Parameter(Mandatory = $true)][string]$CustomerId,
  [Parameter(Mandatory = $true)][string]$SecureClientFile,
  [string]$DeliveryGroup = '',
  [string]$Machine = '',
  [ValidateRange(0, 120)][int]$WaitMinutes = 15,
  [switch]$KeepInMaintenance,
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
function Invoke-Step {
  param([string]$Text, [scriptblock]$Do)
  Write-Host "+ $Text"
  if (-not $DryRun) { & $Do }
}

if (-not $DryRun) {
  if (-not (Get-Command Get-BrokerMachine -ErrorAction SilentlyContinue)) { Add-PSSnapin Citrix* -ErrorAction SilentlyContinue }
  if (-not (Get-Command Set-XDCredentials -ErrorAction SilentlyContinue)) { throw 'Install the Citrix DaaS Remote PowerShell SDK first.' }
  if (-not (Test-Path $SecureClientFile)) { throw "Secure client file not found: $SecureClientFile" }
  Set-XDCredentials -CustomerId $CustomerId -SecureClientFile $SecureClientFile -ProfileType CloudApi -StoreAs 'default'
  Get-XDAuthentication -ProfileName 'default'
}

switch ($Action) {
  'Status' {
    Invoke-Step 'Get-BrokerDesktopGroup' { Get-BrokerDesktopGroup | Select-Object Name, SessionSupport, TotalDesktops, InMaintenanceMode, Enabled | Format-Table -AutoSize }
    Invoke-Step 'Get-BrokerMachine' { Get-BrokerMachine | Select-Object MachineName, DesktopGroupName, RegistrationState, SessionCount, InMaintenanceMode | Format-Table -AutoSize }
  }
  'AppProtection' {
    if (-not $DeliveryGroup) { throw 'Give the delivery group with -DeliveryGroup.' }
    # Needs a supported Citrix Workspace app on Windows or macOS; other clients are refused once it is required.
    Invoke-Step "Set-BrokerDesktopGroup -Name '$DeliveryGroup' -AppProtectionKeyLoggingRequired `$true -AppProtectionScreenCaptureRequired `$true" {
      Set-BrokerDesktopGroup -Name $DeliveryGroup -AppProtectionKeyLoggingRequired $true -AppProtectionScreenCaptureRequired $true }
  }
  'Maintenance' {
    if (-not $Machine) { throw 'Give the machine with -Machine.' }
    Invoke-Step "Set-BrokerMachine -MachineName '$Machine' -InMaintenanceMode `$true" { Set-BrokerMachine -MachineName $Machine -InMaintenanceMode $true }
    Invoke-Step "Send-BrokerSessionMessage to every session on $Machine" {
      $s = @(Get-BrokerSession -MachineName $Machine)
      if ($s.Count) { $s | Send-BrokerSessionMessage -MessageStyle Information -Title 'Maintenance' -Text "Please save your work. This desktop restarts in $WaitMinutes minutes." }
      Write-Host "  $($s.Count) session(s) warned" }
    if ($WaitMinutes -gt 0) { Invoke-Step "Wait $WaitMinutes minutes" { Start-Sleep -Seconds ($WaitMinutes * 60) } }
    Invoke-Step "Stop-BrokerSession: sign out the sessions on $Machine" { Get-BrokerSession -MachineName $Machine | Stop-BrokerSession }
    Invoke-Step "New-BrokerHostingPowerAction -MachineName '$Machine' -Action Restart" { New-BrokerHostingPowerAction -MachineName $Machine -Action Restart | Out-Null }
    if ($KeepInMaintenance) { Write-Warning "$Machine stays in maintenance mode. When you have finished: Set-BrokerMachine -MachineName '$Machine' -InMaintenanceMode `$false" }
    else { Invoke-Step "Set-BrokerMachine -MachineName '$Machine' -InMaintenanceMode `$false" { Set-BrokerMachine -MachineName $Machine -InMaintenanceMode $false } }
  }
  'Health' {
    Invoke-Step 'Get-BrokerMachine -RegistrationState Unregistered' {
      $u = @(Get-BrokerMachine -RegistrationState Unregistered)
      if ($u.Count) { $u | Select-Object MachineName, DesktopGroupName, PowerState, LastDeregistrationReason | Format-Table -AutoSize }
      else { Write-Host '  Every machine is registered.' } }
  }
}
