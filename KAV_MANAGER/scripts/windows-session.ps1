$ErrorActionPreference='Stop'
[Console]::InputEncoding=[Text.Encoding]::UTF8
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$request=[Console]::In.ReadToEnd() | ConvertFrom-Json
try {
  if($request.action -eq 'identity') {
    @{sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;username=[Environment]::UserName;sessionId=(Get-Process -Id $PID).SessionId} | ConvertTo-Json -Compress
  } elseif($request.action -eq 'credential') {
    if($request.target -notmatch '^TERMSRV/127\.0\.0\.\d{1,3}$' -or $request.username -notmatch '\\KAV[1-9]\d?$'){throw 'Kết nối RDP không hợp lệ'}
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class KavCredential {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct Credential {
  public uint Flags; public uint Type; public string TargetName; public string Comment;
  public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten; public uint CredentialBlobSize;
  public IntPtr CredentialBlob; public uint Persist; public uint AttributeCount; public IntPtr Attributes;
  public string TargetAlias; public string UserName;
 }
 [DllImport("advapi32.dll",EntryPoint="CredWriteW",CharSet=CharSet.Unicode,SetLastError=true)]
 public static extern bool Write(ref Credential credential,uint flags);
 public static void Save(string target,string user,string password) {
  var secret=Marshal.StringToCoTaskMemUni(password);
  try { var c=new Credential{Type=1,TargetName=target,UserName=user,CredentialBlob=secret,CredentialBlobSize=(uint)(password.Length*2),Persist=2};
   if(!Write(ref c,0))throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
  }finally {Marshal.ZeroFreeCoTaskMemUnicode(secret);}
 }
}
'@
    [KavCredential]::Save($request.target,$request.username,$request.password)
    @{ok=$true} | ConvertTo-Json -Compress
  } else {throw 'Không có thao tác này'}
} catch {[Console]::Error.WriteLine($_.Exception.Message);exit 1}
