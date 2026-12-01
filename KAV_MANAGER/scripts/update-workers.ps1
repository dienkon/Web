param([Parameter(Mandatory=$true)][string]$RequestFile)
$ErrorActionPreference='Stop'
$inputData=Get-Content -LiteralPath $RequestFile -Raw -Encoding UTF8 | ConvertFrom-Json
$result=@{workers=@();error=$null;updatedUsers=@()}
try {
  if($inputData.version -notmatch '^\d+\.\d+\.\d+$'){throw 'Phiên bản không hợp lệ'}
  $source=[IO.Path]::GetFullPath($inputData.runtimeSource)
  if(!(Test-Path -LiteralPath (Join-Path $source 'KAV Manager.exe'))){throw 'Không có bộ chạy đóng gói mới'}
  $runtime=Join-Path $env:ProgramData ('KAV Manager\runtime\'+$inputData.version)
  New-Item -ItemType Directory -Path $runtime -Force | Out-Null
  & robocopy.exe $source $runtime /E /R:1 /W:1 /NFL /NDL /NJH /NJS | Out-Null
  if($LASTEXITCODE -gt 7){throw 'Không sao chép được worker mới'}
  $acl=Get-Acl -LiteralPath $runtime;$acl.SetAccessRuleProtection($true,$false)
  foreach($sid in @('S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
  $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-5-32-545'),'ReadAndExecute','ContainerInherit,ObjectInherit','None','Allow'))
  Set-Acl -LiteralPath $runtime -AclObject $acl
  foreach($name in $inputData.users){
    if($name -notmatch '^KAV[1-9]\d?$'){throw 'Tên worker không hợp lệ'}
    $user=Get-LocalUser -Name $name
    if($user.Description -ne 'KAV Manager managed RDP worker'){throw 'Tài khoản không thuộc KAV Manager'}
    $taskName='KAV Manager Worker '+$name
    $task=Get-ScheduledTask -TaskName $taskName
    if($task.Principal.UserId -notin @($name,$user.SID.Value,($env:COMPUTERNAME+'\'+$name))){throw 'Tài khoản tác vụ không khớp'}
    $action=New-ScheduledTaskAction -Execute (Join-Path $runtime 'KAV Manager.exe') -Argument $task.Actions[0].Arguments -WorkingDirectory $runtime
    Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    Set-ScheduledTask -TaskName $taskName -Action $action | Out-Null
    # An interactive task can start only if that user's Windows session exists.
    Start-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    $result.updatedUsers+=$name
  }
} catch {$result.error=$_.Exception.Message}
$result | ConvertTo-Json -Depth 5 -Compress | Set-Content -LiteralPath $inputData.resultFile -Encoding UTF8
