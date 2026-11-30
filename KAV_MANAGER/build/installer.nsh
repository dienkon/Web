!macro customInstall
  CreateShortCut "$DESKTOP\KAV Worker.lnk" "$INSTDIR\KAV Manager.exe" "--worker" "$INSTDIR\KAV Manager.exe" 0
!macroend
!macro customUnInstall
  Delete "$DESKTOP\KAV Worker.lnk"
!macroend
