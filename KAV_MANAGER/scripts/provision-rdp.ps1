param([Parameter(Mandatory=$true)][string]$RequestFile)
$ErrorActionPreference='Stop'
$inputData=Get-Content -LiteralPath $RequestFile -Raw -Encoding UTF8 | ConvertFrom-Json
$result=@{workers=@();error=$null}
try {
  $isAdmin=([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if(!$isAdmin){throw 'Windows cần quyền quản trị để tạo tài khoản RDP'}
  if($inputData.controllerSid -notmatch '^S-1-5-21-[\d-]+$'){throw 'SID tài khoản quản lý không hợp lệ'}
  $source=[IO.Path]::GetFullPath($inputData.runtimeSource)
  if(!(Test-Path -LiteralPath (Join-Path $source 'KAV Manager.exe'))){throw 'Không tìm thấy bộ chạy đã đóng gói. Mở bản KAV Manager mới nhất.'}
  if($inputData.version -notmatch '^\d+\.\d+\.\d+$'){throw 'Phiên bản không hợp lệ'}
  $root=Join-Path $env:ProgramData 'KAV Manager'
  $runtime=Join-Path $root ('runtime\'+$inputData.version)
  New-Item -ItemType Directory -Path $runtime -Force | Out-Null
  # Copy only the packaged runtime. Existing accounts and Windows/RDP settings are untouched.
  & robocopy.exe $source $runtime /E /R:1 /W:1 /NFL /NDL /NJH /NJS | Out-Null
  if($LASTEXITCODE -gt 7){throw 'Không sao chép được bộ chạy sang ProgramData'}
  $runtimeAcl=Get-Acl -LiteralPath $runtime
  $runtimeAcl.SetAccessRuleProtection($true,$false)
  foreach($sid in @('S-1-5-18','S-1-5-32-544')){$runtimeAcl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
  $runtimeAcl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-5-32-545'),'ReadAndExecute','ContainerInherit,ObjectInherit','None','Allow'))
  Set-Acl -LiteralPath $runtime -AclObject $runtimeAcl
  $group=Get-LocalGroup -SID 'S-1-5-32-555' -ErrorAction SilentlyContinue
  if(!$group){
    $group=Get-LocalGroup -Name 'KAV RDP Users' -ErrorAction SilentlyContinue
    if(!$group){$group=New-LocalGroup -Name 'KAV RDP Users' -Description 'Remote login for KAV Manager worker accounts'}
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class KavLogonRight {
 [StructLayout(LayoutKind.Sequential)] struct ObjectAttributes {public uint Length;public IntPtr RootDirectory,ObjectName;public uint Attributes;public IntPtr SecurityDescriptor,SecurityQualityOfService;}
 [StructLayout(LayoutKind.Sequential)] struct UnicodeString {public ushort Length,MaximumLength;public IntPtr Buffer;}
 [DllImport("advapi32.dll")] static extern uint LsaOpenPolicy(IntPtr system,ref ObjectAttributes attributes,uint access,out IntPtr handle);
 [DllImport("advapi32.dll")] static extern uint LsaAddAccountRights(IntPtr handle,byte[] sid,UnicodeString[] rights,uint count);
 [DllImport("advapi32.dll")] static extern uint LsaClose(IntPtr handle);
 [DllImport("advapi32.dll")] static extern uint LsaNtStatusToWinError(uint status);
 public static void Grant(string sidText){
  var sid=new System.Security.Principal.SecurityIdentifier(sidText);var bytes=new byte[sid.BinaryLength];sid.GetBinaryForm(bytes,0);
  var a=new ObjectAttributes();a.Length=(uint)Marshal.SizeOf(a);IntPtr handle;
  uint status=LsaOpenPolicy(IntPtr.Zero,ref a,0x00000810,out handle);if(status!=0)throw new System.ComponentModel.Win32Exception((int)LsaNtStatusToWinError(status));
  var name="SeRemoteInteractiveLogonRight";var buffer=Marshal.StringToHGlobalUni(name);
  try{var right=new UnicodeString{Length=(ushort)(name.Length*2),MaximumLength=(ushort)((name.Length+1)*2),Buffer=buffer};status=LsaAddAccountRights(handle,bytes,new[]{right},1);if(status!=0)throw new System.ComponentModel.Win32Exception((int)LsaNtStatusToWinError(status));}
  finally{Marshal.FreeHGlobal(buffer);LsaClose(handle);}
 }
}
'@
    [KavLogonRight]::Grant($group.SID.Value)
  }
  $password=ConvertTo-SecureString 'kav' -AsPlainText -Force
  $count=[Math]::Max(1,[Math]::Min(4,[int]$inputData.count))
  for($i=0;$i -lt $count;$i++){
    $number=1
    while(Get-LocalUser -Name ('KAV'+$number) -ErrorAction SilentlyContinue){$number++;if($number -gt 99){throw 'Đã hết tên KAV1 đến KAV99'}}
    $name='KAV'+$number
    $user=New-LocalUser -Name $name -Password $password -Description 'KAV Manager managed RDP worker' -AccountNeverExpires -PasswordNeverExpires -UserMayNotChangePassword
    Add-LocalGroupMember -SID 'S-1-5-32-545' -Member $user -ErrorAction SilentlyContinue
    Add-LocalGroupMember -Group $group -Member $user
    $directory=Join-Path $root ('workers\'+$name)
    New-Item -ItemType Directory -Path $directory -Force | Out-Null
    $acl=Get-Acl -LiteralPath $directory;$acl.SetAccessRuleProtection($true,$false)
    foreach($sid in @('S-1-5-18','S-1-5-32-544',$inputData.controllerSid,$user.SID.Value)){
      $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
    }
    Set-Acl -LiteralPath $directory -AclObject $acl
    $port=47840+$number;$hostAddress='127.0.0.'+(10+$number)
    $bootstrap=Join-Path $directory 'bootstrap.json'
    @{id=$name;port=$port;token=$inputData.tokens[$i];directory=$directory;controllerSid=$inputData.controllerSid} | ConvertTo-Json -Compress | Set-Content -LiteralPath $bootstrap -Encoding UTF8
    $arguments='--worker --background --worker-id='+$name+' --worker-port='+$port+' --bootstrap="'+$bootstrap+'"'
    $action=New-ScheduledTaskAction -Execute (Join-Path $runtime 'KAV Manager.exe') -Argument $arguments -WorkingDirectory $runtime
    $trigger=New-ScheduledTaskTrigger -AtLogOn -User $user.SID.Value
    $principal=New-ScheduledTaskPrincipal -UserId $user.SID.Value -LogonType Interactive -RunLevel Limited
    $settings=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
    Register-ScheduledTask -TaskName ('KAV Manager Worker '+$name) -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
    $result.workers+=@{id=$name;port=$port;host=$hostAddress;directory=$directory;tokenIndex=$i}
  }
} catch {$result.error=$_.Exception.Message}
$result | ConvertTo-Json -Depth 6 -Compress | Set-Content -LiteralPath $inputData.resultFile -Encoding UTF8
