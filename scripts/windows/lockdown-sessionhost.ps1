<#
.SYNOPSIS
  Locks down a session host golden image: device redirection, clipboard direction, screen capture
  protection, watermarking, session time limits and screen lock, plus FSLogix profile settings.
.DESCRIPTION
  Writes the same registry values that Group Policy and Intune write, so every host built from the
  image starts locked down. Run it as an administrator on the image VM, then generalise and capture.
  Presets match the lab's Lockdown tab:
    Office        Drives and USB off, idle 1 hour, disconnected 4 hours, lock after 10 minutes.
    Finance       Office, plus text into the session only, no printers, screen capture protection, watermark.
    Contractor    Finance, with idle 15 minutes and disconnected 1 hour.
    CardPayments  Contractor, with the clipboard off both ways and capture blocked in the session too.
  User settings (hide C:, block the command prompt) are not set here: apply them with Intune user
  scope, or Group Policy with loopback processing on the session host OU.
.PARAMETER Preset
  Office, Finance, Contractor or CardPayments.
.PARAMETER ProfileShare
  UNC path of the FSLogix share, for example \\stavdprofilesuks.file.core.windows.net\profiles.
  Leave empty to skip FSLogix.
.PARAMETER AdminAccount
  Local account to keep out of FSLogix (members of FSLogix Profile Exclude List get local profiles).
.PARAMETER DryRun
  Print what would be set without changing anything.
.EXAMPLE
  .\lockdown-sessionhost.ps1 -Preset Finance -ProfileShare \\stavdprofilesuks.file.core.windows.net\profiles -DryRun
.NOTES
  From the 8/24 Elite AVD & Citrix Lab. Test on one host before you roll it out.
#>
[CmdletBinding()]
param(
  [ValidateSet('Office', 'Finance', 'Contractor', 'CardPayments')][string]$Preset = 'Finance',
  [string]$ProfileShare = '',
  [string]$AdminAccount = 'avdadmin',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
if (-not $DryRun) {
  $me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
  if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Run this as an administrator, or add -DryRun to preview.' }
}
$ts = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services'
$sys = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System'
$fx = 'HKLM:\SOFTWARE\FSLogix\Profiles'

# Each entry: path, name, value, type, what it does.
$settings = [System.Collections.Generic.List[object]]::new()
function Add-Setting([string]$Path, [string]$Name, $Value, [string]$Type, [string]$Why) { $settings.Add([pscustomobject]@{ Path = $Path; Name = $Name; Value = $Value; Type = $Type; Why = $Why }) }

Add-Setting $ts 'fDisableCdm' 1 'DWord' 'Do not allow drive redirection'
Add-Setting $ts 'fDisablePNPRedir' 1 'DWord' 'Do not allow Plug and Play and USB device redirection'
$idle = 3600000; $disc = 14400000
if ($Preset -ne 'Office') {
  Add-Setting $ts 'fDisableCpm' 1 'DWord' 'Do not allow client printer redirection'
  Add-Setting $ts 'fEnableWatermarking' 1 'DWord' 'Watermark with a QR code that traces photos of the screen'
}
switch ($Preset) {
  'Finance' {
    Add-Setting $ts 'SCClipLevel' 0 'DWord' 'Clipboard, session to device: disabled'
    Add-Setting $ts 'CSClipLevel' 1 'DWord' 'Clipboard, device to session: plain text only'
    Add-Setting $ts 'fEnableScreenCaptureProtect' 1 'DWord' 'Screen capture protection on the user''s device'
  }
  'Contractor' {
    Add-Setting $ts 'SCClipLevel' 0 'DWord' 'Clipboard, session to device: disabled'
    Add-Setting $ts 'CSClipLevel' 1 'DWord' 'Clipboard, device to session: plain text only'
    Add-Setting $ts 'fEnableScreenCaptureProtect' 1 'DWord' 'Screen capture protection on the user''s device'
    $idle = 900000; $disc = 3600000
  }
  'CardPayments' {
    Add-Setting $ts 'fDisableClip' 1 'DWord' 'Do not allow clipboard redirection'
    Add-Setting $ts 'fEnableScreenCaptureProtect' 2 'DWord' 'Screen capture protection on the device and in the session'
    $idle = 900000; $disc = 3600000
  }
}
Add-Setting $ts 'MaxIdleTime' $idle 'DWord' "Disconnect idle sessions after $($idle / 60000) minutes"
Add-Setting $ts 'MaxDisconnectionTime' $disc 'DWord' "Sign out disconnected sessions after $($disc / 60000) minutes"
Add-Setting $sys 'InactivityTimeoutSecs' 600 'DWord' 'Lock the screen after 10 minutes'

if ($ProfileShare) {
  Add-Setting $fx 'Enabled' 1 'DWord' 'FSLogix profile containers on'
  Add-Setting $fx 'VHDLocations' @($ProfileShare) 'MultiString' 'Where profile disks live'
  Add-Setting $fx 'VolumeType' 'VHDX' 'String' 'VHDX disks'
  Add-Setting $fx 'IsDynamic' 1 'DWord' 'Disks grow as they fill'
  Add-Setting $fx 'SizeInMBs' 30000 'DWord' 'Up to 30 GB each'
  Add-Setting $fx 'DeleteLocalProfileWhenVHDShouldApply' 1 'DWord' 'Use the FSLogix profile, not an old local one'
  Add-Setting $fx 'FlipFlopProfileDirectoryName' 1 'DWord' 'Folders named username_SID'
}

Write-Host "Preset: $Preset$(if ($DryRun) { ' (dry run: nothing is changed)' })"
foreach ($path in ($settings.Path | Select-Object -Unique)) {
  if (-not (Test-Path $path)) {
    if ($path -eq $fx -and -not (Test-Path 'HKLM:\SOFTWARE\FSLogix')) { Write-Warning 'FSLogix is not installed on this image: install it before the FSLogix settings will work.' }
    Write-Host "+ New-Item $path"
    if (-not $DryRun) { New-Item -Path $path -Force | Out-Null }
  }
}
foreach ($s in $settings) {
  Write-Host ("+ {0,-36} = {1,-12} {2}" -f $s.Name, ($s.Value -join ','), $s.Why)
  if (-not $DryRun) { New-ItemProperty -Path $s.Path -Name $s.Name -Value $s.Value -PropertyType $s.Type -Force | Out-Null }
}

if ($ProfileShare) {
  # Members of this local group get a normal local profile. Local groups cannot contain other local groups.
  Write-Host "+ Add $AdminAccount to the FSLogix Profile Exclude List group"
  if (-not $DryRun) {
    $grp = Get-LocalGroup -Name 'FSLogix Profile Exclude List' -ErrorAction SilentlyContinue
    if ($grp -and -not (Get-LocalGroupMember -Group $grp -Member $AdminAccount -ErrorAction SilentlyContinue)) { Add-LocalGroupMember -Group $grp -Member $AdminAccount }
  }
  # Scanning an open profile disk slows logons. These are the disk files; see Microsoft's FSLogix antivirus guidance for the full list.
  $paths = @("$env:TEMP\*.vhd", "$env:TEMP\*.vhdx", "$env:windir\TEMP\*.vhd", "$env:windir\TEMP\*.vhdx", "$ProfileShare\*\*.vhd", "$ProfileShare\*\*.vhdx")
  Write-Host '+ Add-MpPreference -ExclusionPath (profile disk files)'
  if (-not $DryRun) { Add-MpPreference -ExclusionPath $paths }
}

if (-not $DryRun) {
  Write-Host ''
  Write-Host 'Check:'
  Get-ItemProperty -Path $ts | Select-Object fDisable*, *ClipLevel, fEnable*, MaxIdleTime, MaxDisconnectionTime | Format-List
}
Write-Host 'Next: install updates and apps, then generalise: C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown /mode:vm'
