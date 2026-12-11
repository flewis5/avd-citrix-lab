<#
.SYNOPSIS
  Day-to-day Azure Virtual Desktop jobs with Az PowerShell: autoscale set-up, maintenance on one
  session host, and a status report.
.DESCRIPTION
  Actions:
    Autoscale  Give the AVD service principal its power role, create a scaling plan with a weekday
               schedule and turn on Start VM on Connect.
    Drain      Stop new sessions on one host (drain mode) and list who is still on it.
    Notify     Send a message to every session on that host.
    SignOut    Sign out the disconnected sessions on that host (frees their FSLogix profile disks).
    Undrain    Allow new sessions on the host again.
    Status     Show every host, its sessions and drain state.
.PARAMETER Country
  uk (UK South, GMT Standard Time) or us (East US, Eastern Standard Time).
.PARAMETER SessionHost
  The session host name for Drain, Notify, SignOut and Undrain, for example avd-fin-1.
.PARAMETER WorkStart
  Hour the working day starts (peak). Ramp-up starts an hour earlier.
.PARAMETER WorkEnd
  Hour the working day ends (ramp-down). Off-peak starts two hours later.
.PARAMETER DryRun
  Print what would run without changing anything.
.EXAMPLE
  ./avd-operations.ps1 -Action Autoscale -Country uk -WorkStart 8 -WorkEnd 18 -DryRun
.EXAMPLE
  ./avd-operations.ps1 -Action Drain -SessionHost avd-fin-1
.NOTES
  Needs: Install-Module Az -Scope CurrentUser, then Connect-AzAccount, with rights to assign roles
  on the subscription for the Autoscale action. From the 8/24 Elite AVD & Citrix Lab.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateSet('Autoscale', 'Drain', 'Notify', 'SignOut', 'Undrain', 'Status')][string]$Action,
  [ValidateSet('uk', 'us')][string]$Country = 'uk',
  [string]$HostPoolName = '',
  [string]$SessionHost = '',
  [ValidateRange(1, 20)][int]$WorkStart = 8,
  [ValidateRange(3, 21)][int]$WorkEnd = 18,
  [string]$Message = 'Please save your work and sign out by 19:00 for maintenance.',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$suffix = if ($Country -eq 'uk') { 'uks' } else { 'eus' }
$location = if ($Country -eq 'uk') { 'uksouth' } else { 'eastus' }
$timeZone = if ($Country -eq 'uk') { 'GMT Standard Time' } else { 'Eastern Standard Time' }
$rg = "rg-avd-$suffix"
if (-not $HostPoolName) { $HostPoolName = "hp-finance-$suffix" }
$planName = "sp-finance-$suffix"
$avdAppId = '9cdead84-a844-4324-93f2-b2e6bb768d07'   # the Azure Virtual Desktop service principal

function Invoke-Step {
  param([string]$Text, [scriptblock]$Do)
  Write-Host "+ $Text"
  if (-not $DryRun) { & $Do }
}
function Assert-Host { if (-not $SessionHost) { throw 'Give the host with -SessionHost, for example avd-fin-1.' } }
if (-not $DryRun -and -not (Get-AzContext)) { throw 'Sign in first: Connect-AzAccount' }
if ($WorkEnd -le $WorkStart + 1) { throw 'WorkEnd must be at least two hours after WorkStart.' }

switch ($Action) {
  'Autoscale' {
    # Microsoft: assign the role with the subscription as the scope; lower scopes stop autoscale working properly.
    Invoke-Step 'New-AzRoleAssignment: Desktop Virtualization Power On Off Contributor for Azure Virtual Desktop (subscription scope)' {
      $sub = (Get-AzContext).Subscription.Id
      $sp = Get-AzADServicePrincipal -ApplicationId $avdAppId
      $have = Get-AzRoleAssignment -ObjectId $sp.Id -Scope "/subscriptions/$sub" -RoleDefinitionName 'Desktop Virtualization Power On Off Contributor' -ErrorAction SilentlyContinue
      if (-not $have) { New-AzRoleAssignment -ObjectId $sp.Id -RoleDefinitionName 'Desktop Virtualization Power On Off Contributor' -Scope "/subscriptions/$sub" | Out-Null } }
    Invoke-Step "New-AzWvdScalingPlan -Name $planName -TimeZone '$timeZone'" {
      $hp = Get-AzWvdHostPool -ResourceGroupName $rg -Name $HostPoolName
      New-AzWvdScalingPlan -ResourceGroupName $rg -Name $planName -Location $location -TimeZone $timeZone -HostPoolType Pooled `
        -HostPoolReference @(@{ hostPoolArmPath = $hp.Id; scalingPlanEnabled = $true }) | Out-Null }
    $rampUp = $WorkStart - 1; $offPeak = [Math]::Min(23, $WorkEnd + 2)
    # No forced logoff, and hosts stop only when they have no sessions at all: nobody loses unsaved work.
    Invoke-Step "New-AzWvdScalingPlanPooledSchedule: ramp-up $($rampUp):00, peak $($WorkStart):00, ramp-down $($WorkEnd):00, off-peak $($offPeak):00" {
      New-AzWvdScalingPlanPooledSchedule -ResourceGroupName $rg -ScalingPlanName $planName -ScalingPlanScheduleName 'weekdays' `
        -DaysOfWeek Monday, Tuesday, Wednesday, Thursday, Friday `
        -RampUpStartTimeHour $rampUp -RampUpStartTimeMinute 0 -RampUpLoadBalancingAlgorithm BreadthFirst -RampUpMinimumHostsPct 20 -RampUpCapacityThresholdPct 60 `
        -PeakStartTimeHour $WorkStart -PeakStartTimeMinute 0 -PeakLoadBalancingAlgorithm BreadthFirst `
        -RampDownStartTimeHour $WorkEnd -RampDownStartTimeMinute 0 -RampDownLoadBalancingAlgorithm DepthFirst -RampDownMinimumHostsPct 10 -RampDownCapacityThresholdPct 90 `
        -RampDownForceLogoffUser:$false -RampDownStopHostsWhen ZeroSessions -RampDownWaitTimeMinute 30 -RampDownNotificationMessage 'Please save your work.' `
        -OffPeakStartTimeHour $offPeak -OffPeakStartTimeMinute 0 -OffPeakLoadBalancingAlgorithm DepthFirst | Out-Null }
    # Lets autoscale stop every host at quiet times: the first person to connect starts one.
    Invoke-Step "Update-AzWvdHostPool -Name $HostPoolName -StartVMOnConnect:`$true" {
      Update-AzWvdHostPool -ResourceGroupName $rg -Name $HostPoolName -StartVMOnConnect:$true | Out-Null }
    Write-Host 'Weekends: no schedule covers them, so add one if hosts must follow a pattern at weekends.'
  }
  'Drain' {
    Assert-Host
    Invoke-Step "Update-AzWvdSessionHost -Name $SessionHost -AllowNewSession:`$false" {
      Update-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $HostPoolName -Name $SessionHost -AllowNewSession:$false | Out-Null
      Get-AzWvdUserSession -ResourceGroupName $rg -HostPoolName $HostPoolName -SessionHostName $SessionHost |
        Select-Object @{ n = 'Id'; e = { $_.Name.Split('/')[-1] } }, UserPrincipalName, SessionState | Format-Table -AutoSize }
  }
  'Notify' {
    Assert-Host
    Invoke-Step "Send-AzWvdUserSessionMessage to every session on $SessionHost" {
      Get-AzWvdUserSession -ResourceGroupName $rg -HostPoolName $HostPoolName -SessionHostName $SessionHost | ForEach-Object {
        Send-AzWvdUserSessionMessage -ResourceGroupName $rg -HostPoolName $HostPoolName -SessionHostName $SessionHost `
          -UserSessionId $_.Name.Split('/')[-1] -MessageTitle 'Maintenance' -MessageBody $Message } }
  }
  'SignOut' {
    Assert-Host
    Invoke-Step "Remove-AzWvdUserSession: disconnected sessions on $SessionHost" {
      Get-AzWvdUserSession -ResourceGroupName $rg -HostPoolName $HostPoolName -SessionHostName $SessionHost |
        Where-Object SessionState -eq 'Disconnected' | ForEach-Object {
          Write-Host "  signing out $($_.UserPrincipalName)"
          Remove-AzWvdUserSession -ResourceGroupName $rg -HostPoolName $HostPoolName -SessionHostName $SessionHost -Id $_.Name.Split('/')[-1] } }
  }
  'Undrain' {
    Assert-Host
    Invoke-Step "Update-AzWvdSessionHost -Name $SessionHost -AllowNewSession:`$true" {
      Update-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $HostPoolName -Name $SessionHost -AllowNewSession:$true | Out-Null }
  }
  'Status' {
    Invoke-Step "Get-AzWvdSessionHost -HostPoolName $HostPoolName" {
      Get-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $HostPoolName |
        Select-Object @{ n = 'Host'; e = { $_.Name.Split('/')[-1] } }, Status, AllowNewSession, Session, LastHeartBeat | Format-Table -AutoSize
      $drained = Get-AzWvdSessionHost -ResourceGroupName $rg -HostPoolName $HostPoolName | Where-Object { -not $_.AllowNewSession }
      if ($drained) { Write-Warning "In drain mode: $(($drained | ForEach-Object { $_.Name.Split('/')[-1] }) -join ', '). Undrain them after maintenance." } }
  }
}
