<#
.SYNOPSIS
  Builds an Azure Virtual Desktop pooled host pool with Az PowerShell: resource group, host pool,
  desktop application group, workspace, role assignments and RDP properties. Registers session hosts
  you have already built from your golden image, and shows their status.
.DESCRIPTION
  Actions:
    Deploy    Create the AVD objects and give the user group access.
    Register  Register existing VMs as session hosts (installs the AVD agent with a registration key).
    Status    List the session hosts and their state.
    Cleanup   Remove the application group, workspace and host pool (not the VMs).
.PARAMETER Action
  Deploy, Register, Status or Cleanup.
.PARAMETER Country
  uk (UK South) or us (East US). Sets the region and the default names.
.PARAMETER UserGroup
  Entra ID group to give the desktop to.
.PARAMETER MaxSessionLimit
  Most users a host accepts. About 18 for medium users on a D8s v5: size it in the lab's Design tab.
.PARAMETER EntraJoined
  The session hosts are Microsoft Entra joined: also give the group Virtual Machine User Login.
.PARAMETER VmNames
  For Register: the VM names to register, for example avd-fin-0,avd-fin-1,avd-fin-2.
.PARAMETER VmResourceGroup
  For Register: the VMs' resource group (default: the AVD resource group).
.PARAMETER LogAnalyticsWorkspaceId
  Optional: resource ID of a Log Analytics workspace for host pool diagnostics (AVD Insights).
.PARAMETER DryRun
  Print what would run without changing anything.
.EXAMPLE
  ./deploy-avd.ps1 -Action Deploy -Country uk -UserGroup "Finance-Team" -EntraJoined -DryRun
.EXAMPLE
  ./deploy-avd.ps1 -Action Register -Country uk -VmNames avd-fin-0,avd-fin-1,avd-fin-2
.NOTES
  Needs: Install-Module Az -Scope CurrentUser, then Connect-AzAccount.
  VMs you build yourself must use LicenseType Windows_Client (this script sets it during Register),
  so Windows 11 Enterprise hosts are billed at the Linux rate under your users' licences.
  From the 8/24 Elite AVD & Citrix Lab. Creates billable resources: remove what you do not need.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateSet('Deploy', 'Register', 'Status', 'Cleanup')][string]$Action,
  [ValidateSet('uk', 'us')][string]$Country = 'uk',
  [string]$UserGroup = 'Finance-Team',
  [ValidateRange(1, 999)][int]$MaxSessionLimit = 18,
  [switch]$EntraJoined,
  [string[]]$VmNames = @(),
  [string]$VmResourceGroup = '',
  [string]$LogAnalyticsWorkspaceId = '',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$suffix = if ($Country -eq 'uk') { 'uks' } else { 'eus' }
$location = if ($Country -eq 'uk') { 'uksouth' } else { 'eastus' }
$rg = "rg-avd-$suffix"
$hpName = "hp-finance-$suffix"
$dagName = "$hpName-DAG"
$wsName = "ws-finance-$suffix"
if (-not $VmResourceGroup) { $VmResourceGroup = $rg }
# Lockdown defaults from the lab: single sign-on on; clipboard on (restrict direction with session host policy);
# no local drives, USB devices or printer redirection; webcam and microphone allowed.
$rdpProperties = 'enablerdsaadauth:i:1;redirectclipboard:i:1;drivestoredirect:s:;usbdevicestoredirect:s:;redirectprinters:i:0;camerastoredirect:s:*;audiocapturemode:i:1;redirectwebauthn:i:1'

function Invoke-Step {
  param([string]$Text, [scriptblock]$Do)
  Write-Host "+ $Text"
  if (-not $DryRun) { & $Do }
}
if (-not $DryRun -and -not (Get-AzContext)) { throw 'Sign in first: Connect-AzAccount' }

switch ($Action) {
  'Deploy' {
    Invoke-Step "New-AzResourceGroup -Name $rg -Location $location" { New-AzResourceGroup -Name $rg -Location $location -Force | Out-Null }
    Invoke-Step "New-AzWvdHostPool -Name $hpName -HostPoolType Pooled -LoadBalancerType BreadthFirst -MaxSessionLimit $MaxSessionLimit" {
      New-AzWvdHostPool -ResourceGroupName $rg -Name $hpName -Location $location -HostPoolType Pooled -LoadBalancerType BreadthFirst `
        -PreferredAppGroupType Desktop -MaxSessionLimit $MaxSessionLimit -CustomRdpProperty $rdpProperties | Out-Null }
    Invoke-Step "New-AzWvdApplicationGroup -Name $dagName -ApplicationGroupType Desktop" {
      $hp = Get-AzWvdHostPool -ResourceGroupName $rg -Name $hpName
      New-AzWvdApplicationGroup -ResourceGroupName $rg -Name $dagName -Location $location -HostPoolArmPath $hp.Id -ApplicationGroupType Desktop | Out-Null }
    # Users only see application groups that are registered in a workspace.
    Invoke-Step "New-AzWvdWorkspace -Name $wsName -ApplicationGroupReference $dagName" {
      $dag = Get-AzWvdApplicationGroup -ResourceGroupName $rg -Name $dagName
      New-AzWvdWorkspace -ResourceGroupName $rg -Name $wsName -Location $location -ApplicationGroupReference $dag.Id | Out-Null }
    Invoke-Step "Give $UserGroup Desktop Virtualization User on $dagName" {
      $grp = Get-AzADGroup -DisplayName $UserGroup
      if (-not $grp) { throw "Group $UserGroup was not found in Entra ID." }
      New-AzRoleAssignment -ObjectId $grp.Id -RoleDefinitionName 'Desktop Virtualization User' -ResourceName $dagName -ResourceGroupName $rg `
        -ResourceType 'Microsoft.DesktopVirtualization/applicationGroups' | Out-Null }
    if ($EntraJoined) {
      # Entra joined hosts also check that the user may sign in to the VM itself.
      Invoke-Step "Give $UserGroup Virtual Machine User Login on $VmResourceGroup" {
        $grp = Get-AzADGroup -DisplayName $UserGroup
        New-AzRoleAssignment -ObjectId $grp.Id -RoleDefinitionName 'Virtual Machine User Login' -ResourceGroupName $VmResourceGroup | Out-Null }
    }
    if ($LogAnalyticsWorkspaceId) {
      Invoke-Step 'New-AzDiagnosticSetting for the host pool (AVD Insights)' {
        $hp = Get-AzWvdHostPool -ResourceGroupName $rg -Name $hpName
        $log = New-AzDiagnosticSettingLogSettingsObject -Enabled $true -CategoryGroup 'allLogs'
        New-AzDiagnosticSetting -Name 'avd-insights' -ResourceId $hp.Id -WorkspaceId $LogAnalyticsWorkspaceId -Log $log | Out-Null }
    }
    Write-Host "Done. Next: build VMs from your golden image, then run -Action Register -VmNames <names>."
  }
  'Register' {
    if (-not $VmNames.Count) { throw 'Give the VMs to register with -VmNames.' }
    $regScript = Join-Path $PSScriptRoot 'register-host.ps1'
    if (-not (Test-Path $regScript)) { throw "register-host.ps1 must sit next to this script." }
    # A short-lived key: keys last from 1 hour up to 27 days.
    $script:token = 'DRYRUN-TOKEN'
    Invoke-Step "New-AzWvdRegistrationInfo -HostPoolName $hpName -ExpirationTime (4 hours)" {
      $script:token = (New-AzWvdRegistrationInfo -ResourceGroupName $rg -HostPoolName $hpName -ExpirationTime (Get-Date).AddHours(4)).Token }
    foreach ($name in $VmNames) {
      Invoke-Step "Set LicenseType Windows_Client on $name" {
        $vm = Get-AzVM -ResourceGroupName $VmResourceGroup -Name $name
        if ($vm.LicenseType -ne 'Windows_Client') { $vm.LicenseType = 'Windows_Client'; Update-AzVM -ResourceGroupName $VmResourceGroup -VM $vm | Out-Null } }
      Invoke-Step "Invoke-AzVMRunCommand on ${name}: install the AVD agent and boot loader" {
        $r = Invoke-AzVMRunCommand -ResourceGroupName $VmResourceGroup -VMName $name -CommandId 'RunPowerShellScript' -ScriptPath $regScript -Parameter @{ RegistrationToken = $script:token }
        $r.Value | ForEach-Object { if ($_.Message) { Write-Host "  $($_.Message)" } } }
    }
    Write-Host 'Hosts show as Available after a few minutes: run -Action Status.'
  }
  'Status' {
    Invoke-Step "Get-AzWvdSessionHost -HostPoolName $hpName" {
      Get-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $hpName |
        Select-Object @{ n = 'Host'; e = { $_.Name.Split('/')[-1] } }, Status, AllowNewSession, Session, UpdateState |
        Format-Table -AutoSize }
  }
  'Cleanup' {
    Write-Host 'Removes the AVD objects only. Delete the session host VMs and their disks separately.'
    Invoke-Step "Remove-AzWvdWorkspace -Name $wsName" { Remove-AzWvdWorkspace -ResourceGroupName $rg -Name $wsName }
    Invoke-Step "Remove-AzWvdApplicationGroup -Name $dagName" { Remove-AzWvdApplicationGroup -ResourceGroupName $rg -Name $dagName }
    Invoke-Step "Remove-AzWvdHostPool -Name $hpName -Force" { Remove-AzWvdHostPool -ResourceGroupName $rg -Name $hpName -Force }
  }
}
