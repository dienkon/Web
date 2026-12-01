function Initialize-KavRdpSecurity {
  if('KavRdpSecurity' -as [type]){return}
  Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Principal;
public static class KavRdpSecurity {
 [StructLayout(LayoutKind.Sequential)] struct ObjectAttributes {public uint Length;public IntPtr RootDirectory,ObjectName;public uint Attributes;public IntPtr SecurityDescriptor,SecurityQualityOfService;}
 [StructLayout(LayoutKind.Sequential)] struct UnicodeString {public ushort Length,MaximumLength;public IntPtr Buffer;}
 [StructLayout(LayoutKind.Sequential)] struct Luid {public uint Low;public int High;}
 [StructLayout(LayoutKind.Sequential)] struct TokenPrivileges {public uint Count;public Luid Luid;public uint Attributes;}
 [DllImport("advapi32.dll")] static extern uint LsaOpenPolicy(IntPtr server,ref ObjectAttributes attributes,uint access,out IntPtr handle);
 [DllImport("advapi32.dll")] static extern uint LsaEnumerateAccountRights(IntPtr handle,byte[] sid,out IntPtr rights,out uint count);
 [DllImport("advapi32.dll")] static extern uint LsaAddAccountRights(IntPtr handle,byte[] sid,UnicodeString[] rights,uint count);
 [DllImport("advapi32.dll")] static extern uint LsaFreeMemory(IntPtr buffer);
 [DllImport("advapi32.dll")] static extern uint LsaClose(IntPtr handle);
 [DllImport("advapi32.dll")] static extern uint LsaNtStatusToWinError(uint status);
 [DllImport("advapi32.dll",SetLastError=true)] static extern bool OpenProcessToken(IntPtr process,uint access,out IntPtr token);
 [DllImport("advapi32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool LookupPrivilegeValue(string system,string name,out Luid luid);
 [DllImport("advapi32.dll",SetLastError=true)] static extern bool AdjustTokenPrivileges(IntPtr token,bool disable,ref TokenPrivileges privileges,uint length,IntPtr previous,IntPtr needed);
 [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
 [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
 [DllImport("wtsapi32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool WTSGetListenerSecurityW(IntPtr server,IntPtr reserved,uint reserved2,string name,uint information,byte[] descriptor,uint length,out uint needed);
 [DllImport("wtsapi32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool WTSSetListenerSecurityW(IntPtr server,IntPtr reserved,uint reserved2,string name,uint information,byte[] descriptor);
 static byte[] SidBytes(string text){var sid=new SecurityIdentifier(text);var bytes=new byte[sid.BinaryLength];sid.GetBinaryForm(bytes,0);return bytes;}
 static IntPtr Policy(uint access){var attributes=new ObjectAttributes();attributes.Length=(uint)Marshal.SizeOf(attributes);IntPtr handle;uint status=LsaOpenPolicy(IntPtr.Zero,ref attributes,access,out handle);if(status!=0)throw new Win32Exception((int)LsaNtStatusToWinError(status));return handle;}
 public static string[] Rights(string text){var handle=Policy(0x800);IntPtr pointer=IntPtr.Zero;uint count=0;try{uint status=LsaEnumerateAccountRights(handle,SidBytes(text),out pointer,out count);if(status==0xc0000034)return new string[0];if(status!=0)throw new Win32Exception((int)LsaNtStatusToWinError(status));var result=new List<string>();int size=Marshal.SizeOf(typeof(UnicodeString));for(uint i=0;i<count;i++){var item=(UnicodeString)Marshal.PtrToStructure(IntPtr.Add(pointer,(int)i*size),typeof(UnicodeString));result.Add(Marshal.PtrToStringUni(item.Buffer,item.Length/2));}return result.ToArray();}finally{if(pointer!=IntPtr.Zero)LsaFreeMemory(pointer);LsaClose(handle);}}
 public static void AllowRemoteLogon(string text){var handle=Policy(0x810);var name="SeRemoteInteractiveLogonRight";var pointer=Marshal.StringToHGlobalUni(name);try{var value=new UnicodeString{Length=(ushort)(name.Length*2),MaximumLength=(ushort)((name.Length+1)*2),Buffer=pointer};uint status=LsaAddAccountRights(handle,SidBytes(text),new[]{value},1);if(status!=0)throw new Win32Exception((int)LsaNtStatusToWinError(status));}finally{Marshal.FreeHGlobal(pointer);LsaClose(handle);}}
 static void EnableSecurityPrivilege(){IntPtr token;if(!OpenProcessToken(GetCurrentProcess(),0x28,out token))throw new Win32Exception();try{Luid luid;if(!LookupPrivilegeValue(null,"SeSecurityPrivilege",out luid))throw new Win32Exception();var value=new TokenPrivileges{Count=1,Luid=luid,Attributes=2};if(!AdjustTokenPrivileges(token,false,ref value,0,IntPtr.Zero,IntPtr.Zero))throw new Win32Exception();int error=Marshal.GetLastWin32Error();if(error!=0)throw new Win32Exception(error);}finally{CloseHandle(token);}}
 public static byte[] Listener(){EnableSecurityPrivilege();uint needed;WTSGetListenerSecurityW(IntPtr.Zero,IntPtr.Zero,0,"RDP-Tcp",12,null,0,out needed);if(needed==0)throw new Win32Exception(Marshal.GetLastWin32Error());var bytes=new byte[needed];if(!WTSGetListenerSecurityW(IntPtr.Zero,IntPtr.Zero,0,"RDP-Tcp",12,bytes,needed,out needed))throw new Win32Exception();return bytes;}
 public static string Sddl(byte[] bytes){return new CommonSecurityDescriptor(false,false,bytes,0).GetSddlForm(AccessControlSections.All);}
 public static bool HasListenerLogon(byte[] bytes,string sid){var descriptor=new CommonSecurityDescriptor(false,false,bytes,0);if(descriptor.DiscretionaryAcl==null)return true;foreach(GenericAce entry in descriptor.DiscretionaryAcl){var ace=entry as CommonAce;if(ace!=null&&ace.SecurityIdentifier.Value==sid&&ace.AceQualifier==AceQualifier.AccessAllowed&&(ace.AccessMask&32)==32)return true;}return false;}
 public static void GrantListenerLogon(byte[] original,string sid){var descriptor=new CommonSecurityDescriptor(false,false,original,0);if(descriptor.DiscretionaryAcl==null)throw new InvalidOperationException("Listener has no DACL; refusing to replace it");descriptor.DiscretionaryAcl.AddAccess(AccessControlType.Allow,new SecurityIdentifier(sid),32,InheritanceFlags.None,PropagationFlags.None);var bytes=new byte[descriptor.BinaryLength];descriptor.GetBinaryForm(bytes,0);if(!WTSSetListenerSecurityW(IntPtr.Zero,IntPtr.Zero,0,"RDP-Tcp",12,bytes))throw new Win32Exception();}
}
'@
}
function Ensure-KavRdpListenerAccess {
  param([Parameter(Mandatory=$true)]$Group,[string[]]$Users=@())
  Initialize-KavRdpSecurity
  $sid=$Group.SID.Value
  $before=[KavRdpSecurity]::Listener()
  $rightsBefore=@([KavRdpSecurity]::Rights($sid))
  $audit=@{at=[DateTime]::UtcNow.ToString('o');group=$Group.Name;sid=$sid;rightsBefore=$rightsBefore;listenerBefore=[KavRdpSecurity]::Sddl($before);listenerHadLogon=[KavRdpSecurity]::HasListenerLogon($before,$sid);users=$Users}
  $backupDir=Join-Path $env:ProgramData 'KAV Manager\security-backups'
  New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
  $backup=Join-Path $backupDir ((Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.json')
  $audit | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $backup -Encoding UTF8
  if($rightsBefore -notcontains 'SeRemoteInteractiveLogonRight'){[KavRdpSecurity]::AllowRemoteLogon($sid)}
  if(!$audit.listenerHadLogon){[KavRdpSecurity]::GrantListenerLogon($before,$sid)}
  $after=[KavRdpSecurity]::Listener()
  $audit.rightsAfter=@([KavRdpSecurity]::Rights($sid));$audit.listenerAfter=[KavRdpSecurity]::Sddl($after)
  $audit.listenerHasLogon=[KavRdpSecurity]::HasListenerLogon($after,$sid)
  $audit.backupFile=$backup
  if(!$audit.listenerHasLogon -or $audit.rightsAfter -notcontains 'SeRemoteInteractiveLogonRight'){throw 'Không xác nhận được quyền đăng nhập RDP sau khi sửa'}
  $audit | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $backup -Encoding UTF8
  return $audit
}
