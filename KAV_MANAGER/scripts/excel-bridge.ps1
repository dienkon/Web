$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.Encoding]::UTF8
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$inputData = [Console]::In.ReadToEnd() | ConvertFrom-Json
$excel = $null
$workbook = $null
$tempFile = $null
function File-Hash($filePath) { $stream=[IO.File]::OpenRead($filePath); $sha=[Security.Cryptography.SHA256]::Create(); try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') } finally { $stream.Dispose();$sha.Dispose() } }
function Cell-Value($sheet,$row,$col) { $key=[Runtime.CompilerServices.RuntimeHelpers]::GetHashCode($sheet); if($script:cellCache -and $script:cellCache.ContainsKey($key)){return $script:cellCache[$key].GetValue([int]$row,[int]$col)}; return $sheet.Cells.Item($row,$col).Value2 }
function Read-Text($sheet, $row, $col) { return [string](Cell-Value $sheet $row $col) }
function Read-Number($sheet, $row, $col) { $v=Cell-Value $sheet $row $col; if ($null -eq $v -or $v -eq '') { return 0 }; return [double]$v }
function Read-Day($sheet,$row,$col) { $v=Cell-Value $sheet $row $col; if ($null -eq $v -or $v -eq '') {return ''}; if($v -is [double]) {return [DateTime]::FromOADate($v).ToString('yyyy-MM-dd')}; return ([string]$v).Substring(0,[Math]::Min(10,([string]$v).Length)) }
function Put-Value($sheet,$row,$col,$value) {
  $cell=$sheet.Cells.Item($row,$col)
  if($null -eq $value -or $value -eq '') {$cell.ClearContents() | Out-Null}
  elseif($value -is [string]) {$cell.NumberFormat='@';$cell.Value2=[string]$value}
  else {$cell.Value2=[double]$value}
}
try {
  $file=[IO.Path]::GetFullPath($inputData.file)
  if([IO.Path]::GetExtension($file) -ne '.xlsx') {throw 'Chỉ nhận workbook .xlsx'}
  if(Test-Path -LiteralPath (Join-Path ([IO.Path]::GetDirectoryName($file)) ('~$'+[IO.Path]::GetFileName($file)))) {throw 'Excel đang mở. Lưu và đóng file để đồng bộ.'}
  $handle=[IO.File]::Open($file,[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
  $handle.Close()
  $hash=(File-Hash $file)
  if($inputData.action -eq 'write' -and $hash -ne $inputData.expectedHash) {throw 'File đã thay đổi. App sẽ đối soát lại ở lượt tiếp theo.'}
  $excel=New-Object -ComObject Excel.Application
  $excel.Visible=$false
  $excel.DisplayAlerts=$false
  $excel.AutomationSecurity=3
  $excel.AskToUpdateLinks=$false
  if($inputData.action -eq 'write') {
    $tempFile=Join-Path ([IO.Path]::GetDirectoryName($file)) ('.kav-sync-'+[guid]::NewGuid().ToString('N')+'.xlsx')
    [IO.File]::Copy($file,$tempFile)
    $workbook=$excel.Workbooks.Open($tempFile,0,$false)
  } else { $workbook=$excel.Workbooks.Open($file,0,$true) }
  $sheet=$workbook.Worksheets.Item('KAV')
  $priceSheet=$workbook.Worksheets.Item('GIÁ KAV')
  $lastCol=$sheet.UsedRange.Columns.Count
  $lastRow=$sheet.UsedRange.Rows.Count
  $priceLastRow=$priceSheet.UsedRange.Rows.Count
  $script:cellCache=@{}
  if($inputData.action -eq 'read'){
    $script:cellCache[[Runtime.CompilerServices.RuntimeHelpers]::GetHashCode($sheet)]=$sheet.Range($sheet.Cells.Item(1,1),$sheet.Cells.Item($lastRow,$lastCol)).Value2
    $script:cellCache[[Runtime.CompilerServices.RuntimeHelpers]::GetHashCode($priceSheet)]=$priceSheet.Range('A1:F'+$priceLastRow).Value2
  }
  $idCol=0;$customerCol=0
  for($c=1;$c -le $lastCol;$c++) {
    $label=Read-Text $sheet 10 $c
    if($label -eq 'AppOrderId') {$idCol=$c}
    if($label -eq 'AppCustomerId') {$customerCol=$c}
  }
  $teamRate=Read-Number $workbook.Worksheets.Item('CHI TRẢ KAV') 8 2
  if($inputData.action -eq 'read') {
    $rows=@();$codes=@{}
    for($r=11;$r -le $lastRow;$r++) {
      $services=Read-Text $sheet $r 7
      if([string]::IsNullOrWhiteSpace($services)){continue}
      $code=Read-Text $sheet $r 3
      if(!$code -or $codes.ContainsKey($code)){throw "Mã đơn trống hoặc trùng ở dòng $r"};$codes[$code]=$true
      $rowId='';$customerId='';if($idCol){$rowId=Read-Text $sheet $r $idCol};if($customerCol){$customerId=Read-Text $sheet $r $customerCol}
      $team=Read-Text $sheet $r 29
      if((Read-Text $sheet $r 22) -eq '✓' -and !$team){$team='Team (chưa ghi tên)'}
      $rows+=@{id=$rowId;customerId=$customerId;customerCode=(Read-Text $sheet $r 2);code=$code;name=(Read-Text $sheet $r 5);contact=(Read-Text $sheet $r 6);received=(Read-Day $sheet $r 4);serviceCodes=(($services -replace '\s*;\s*',';').Trim(';'));minutes=(Read-Number $sheet $r 8);total=(Read-Number $sheet $r 11);paid=(Read-Number $sheet $r 12);referrer=(Read-Text $sheet $r 15);referralRate=((Read-Number $sheet $r 16)*100);team=$team;teamRate=($teamRate*100);teamPaid=(Read-Number $sheet $r 31);referralPaid=(Read-Number $sheet $r 34);completed=(Read-Day $sheet $r 19);note=(Read-Text $sheet $r 21)}
    }
    $services=@()
    for($r=4;$r -le $priceLastRow;$r++){
      $code=Read-Text $priceSheet $r 1;if(!$code){continue}
      foreach($alias in ($code.Split('/'))){
        $normalized=$alias
        if($alias -match '^\d+$') {if($code.StartsWith('FVD')){$normalized='FVD'+$alias}else{$normalized='F'+$alias}}
        $services+=@{id=$normalized;price=(Read-Number $priceSheet $r 2)}
      }
    }
    $result=@{hash=$hash;rows=@($rows);services=@($services)}
  } else {
    if(!$idCol){$idCol=[Math]::Max(44,$lastCol+1);Put-Value $sheet 10 $idCol 'AppOrderId'}
    if(!$customerCol){$customerCol=$idCol+1;Put-Value $sheet 10 $customerCol 'AppCustomerId'}
    $table=$sheet.ListObjects.Item('KAVOrders')
    $maxRow=[Math]::Max(210,10+$inputData.rows.Count)
    for($c=23;$c -le $customerCol;$c++){if(!(Read-Text $sheet 10 $c)){Put-Value $sheet 10 $c ('Nội bộ '+$c)}}
    $headers=@{}
    for($c=1;$c -le $customerCol;$c++){$headers[$c]=Read-Text $sheet 10 $c}
    $table.Resize($sheet.Range($sheet.Cells.Item(10,1),$sheet.Cells.Item($maxRow,$customerCol)))
    for($c=1;$c -le $customerCol;$c++){if($headers[$c]){$table.ListColumns.Item($c).Name=$headers[$c]}}
    $table.ListColumns.Item($idCol).Name='AppOrderId'
    $table.ListColumns.Item($customerCol).Name='AppCustomerId'
    $sheet.Columns.Item($idCol).Hidden=$true;$sheet.Columns.Item($customerCol).Hidden=$true
    $r=11
    foreach($row in $inputData.rows){
      Put-Value $sheet $r 1 ($r-10);Put-Value $sheet $r 2 $row.customerCode;Put-Value $sheet $r 3 $row.code
      Put-Value $sheet $r 4 $row.received;Put-Value $sheet $r 5 $row.name;Put-Value $sheet $r 6 $row.contact;Put-Value $sheet $r 7 $row.serviceCodes;Put-Value $sheet $r 8 $row.minutes
      Put-Value $sheet $r 10 $row.total;Put-Value $sheet $r 12 $row.paid
      Put-Value $sheet $r 14 $(if($row.paid -gt 0){'TT-'+$row.code}else{''})
      Put-Value $sheet $r 15 $row.referrer;Put-Value $sheet $r 16 ($row.referralRate/100)
      Put-Value $sheet $r 18 '';Put-Value $sheet $r 19 $row.completed;Put-Value $sheet $r 21 $row.note
      Put-Value $sheet $r 22 $(if($row.team){'✓'}else{''});Put-Value $sheet $r 29 $row.team;Put-Value $sheet $r 31 $row.teamPaid;Put-Value $sheet $r 33 $row.referralPaid
      Put-Value $sheet $r $idCol $row.id;Put-Value $sheet $r $customerCol $row.customerId
      $sheet.Cells.Item($r,11).Formula='=IF(G'+$r+'="","",J'+$r+')'
      $sheet.Cells.Item($r,13).Formula='=MAX(0,K'+$r+'-N(L'+$r+'))'
      $sheet.Cells.Item($r,17).Formula='=IF(O'+$r+'="",0,K'+$r+'*P'+$r+')'
      $sheet.Cells.Item($r,20).Formula='=IF(G'+$r+'="","",IF(S'+$r+'<>"","Hoàn thành","Đang làm"))'
      $sheet.Cells.Item($r,30).Formula='=K'+$r+'*'+[string]($row.teamRate/100)+'*IF(V'+$r+'="✓",1,0)'
      $sheet.Cells.Item($r,32).Formula='=AD'+$r+'-N(AE'+$r+')'
      $sheet.Cells.Item($r,34).Formula='=N(AG'+$r+')'
      $sheet.Cells.Item($r,35).Formula='=Q'+$r+'-AH'+$r
      $sheet.Cells.Item($r,36).Formula='=K'+$r+'-AD'+$r+'-Q'+$r
      $r++
    }
    $priceSheet.Range('A4:F'+[Math]::Max(100,$priceSheet.UsedRange.Rows.Count)).ClearContents() | Out-Null
    $priceSheet.Cells.Item(3,5).Value2='Loại';$priceSheet.Cells.Item(3,6).Value2='Phút / đơn vị'
    $p=4;foreach($s in $inputData.services){Put-Value $priceSheet $p 1 $s.id;Put-Value $priceSheet $p 2 $s.price;Put-Value $priceSheet $p 3 $(if($s.type -eq 'time'){$s.minutes}else{'gói'});Put-Value $priceSheet $p 4 $s.name;Put-Value $priceSheet $p 5 $s.type;Put-Value $priceSheet $p 6 $s.minutes;$p++}
    $lastPrice=$p-1
    for($n=11;$n -lt $r;$n++){
      $sheet.Cells.Item($n,9).Formula='=SUMPRODUCT(--ISNUMBER(SEARCH(";"&''GIÁ KAV''!$A$4:$A$'+$lastPrice+'&";",";"&G'+$n+'&";")),''GIÁ KAV''!$B$4:$B$'+$lastPrice+',IF(''GIÁ KAV''!$E$4:$E$'+$lastPrice+'="time",H'+$n+'/IF(''GIÁ KAV''!$F$4:$F$'+$lastPrice+'=0,1,''GIÁ KAV''!$F$4:$F$'+$lastPrice+'),1))'
    }
    $excel.CalculateFull()
    $workbook.Save();$workbook.Close($false);$workbook=$null
    $excel.Quit();[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel);$excel=$null
    if((File-Hash $file) -ne $inputData.expectedHash){throw 'Excel hoặc OneDrive vừa thay đổi file. Chưa ghi đè.'}
    if(Test-Path -LiteralPath (Join-Path ([IO.Path]::GetDirectoryName($file)) ('~$'+[IO.Path]::GetFileName($file)))){throw 'File vừa được mở. Chưa ghi đè.'}
    [IO.Directory]::CreateDirectory($inputData.backupDir) | Out-Null
    $backup=Join-Path $inputData.backupDir ((Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.xlsx')
    [IO.File]::Replace($tempFile,$file,$backup);$tempFile=$null
    Get-ChildItem -LiteralPath $inputData.backupDir -Filter '*.xlsx' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 10 | ForEach-Object {Remove-Item -LiteralPath $_.FullName}
    $result=@{ok=$true;backup=$backup;hash=(File-Hash $file)}
  }
  $result | ConvertTo-Json -Depth 12 -Compress
} catch {
  [Console]::Error.WriteLine($_.Exception.Message)
  exit 1
} finally {
  if($workbook){$workbook.Close($false);[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($workbook)}
  if($excel){$excel.Quit();[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)}
  if($tempFile -and (Test-Path -LiteralPath $tempFile)){Remove-Item -LiteralPath $tempFile}
  [GC]::Collect();[GC]::WaitForPendingFinalizers()
}
