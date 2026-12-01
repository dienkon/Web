param([Parameter(Mandatory=$true)][string]$RequestFile)
$ErrorActionPreference='Stop'
$request=Get-Content -LiteralPath $RequestFile -Raw -Encoding UTF8 | ConvertFrom-Json
$result=@{workers=@();repairedUsers=@();administratorUsers=@();error=$null}
try {
  if(!([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Windows cần quyền quản trị để sửa quyền RDP'}
  . (Join-Path $PSScriptRoot 'rdp-security.ps1')
  $group=Get-LocalGroup -SID 'S-1-5-32-555' -ErrorAction SilentlyContinue
  if(!$group){$group=Get-LocalGroup -Name 'KAV RDP Users' -ErrorAction Stop}
  foreach($name in $request.users){
    if($name -notmatch '^KAV[1-9]\d?$'){throw 'Chỉ sửa các tài khoản KAV do app tạo'}
    $user=Get-LocalUser -Name $name -ErrorAction Stop
    if($user.Description -ne 'KAV Manager managed RDP worker'){throw "Tài khoản $name không thuộc KAV Manager"}
    $admins=@(Get-LocalGroupMember -SID 'S-1-5-32-544')
    $isAdministrator=$admins.SID.Value -contains $user.SID.Value
    if($request.administrator -eq $true -and !$isAdministrator){Add-LocalGroupMember -SID 'S-1-5-32-544' -Member $user;$isAdministrator=$true}
    if(!(Get-LocalGroup -SID 'S-1-5-32-555' -ErrorAction SilentlyContinue) -and !$isAdministrator){throw "Windows Home thiếu nhóm RDP chuẩn. Cần chọn cấp Administrator rõ ràng cho $name hoặc dùng Chrome Windows."}
    if($isAdministrator){$result.administratorUsers+=@($name)}
    $members=@(Get-LocalGroupMember -Group $group)
    if($members.SID.Value -notcontains $user.SID.Value){Add-LocalGroupMember -Group $group -Member $user}
    $result.repairedUsers+=@($name)
  }
  $result.audit=Ensure-KavRdpListenerAccess -Group $group -Users $result.repairedUsers
} catch {$result.error=$_.Exception.Message}
$result | ConvertTo-Json -Depth 10 -Compress | Set-Content -LiteralPath $request.resultFile -Encoding UTF8
