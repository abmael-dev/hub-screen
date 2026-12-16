ManifestDPIAware true
!define MUI_HEADERIMAGE_BITMAP_NOSTRETCH
!define MUI_HEADERIMAGE_UNBITMAP_NOSTRETCH
!define removeDefaultUninstallWelcomePage

!macro customFinishPage
  Var FinishDialog
  Var FinishLabel
  Var FinishRunCheckbox
  Var FinishRunState

  Page custom FinishPageCreate FinishPageLeave

  Function FinishPageCreate
    !insertmacro MUI_HEADER_TEXT "Instalação concluída" "O Hub Screen foi instalado no seu computador."

    nsDialogs::Create 1018
    Pop $FinishDialog
    ${If} $FinishDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 12u 100% 24u "O Hub Screen foi instalado com sucesso. Clique em Concluir para fechar o instalador."
    Pop $FinishLabel

    ${NSD_CreateCheckbox} 0 46u 100% 14u "Executar o Hub Screen"
    Pop $FinishRunCheckbox
    ${NSD_Check} $FinishRunCheckbox

    GetDlgItem $0 $HWNDPARENT 3
    EnableWindow $0 0
    GetDlgItem $0 $HWNDPARENT 2
    EnableWindow $0 0
    GetDlgItem $0 $HWNDPARENT 1
    SendMessage $0 ${WM_SETTEXT} 0 "STR:Concluir"

    nsDialogs::Show
  FunctionEnd

  Function FinishPageLeave
    ${NSD_GetState} $FinishRunCheckbox $FinishRunState
    ${If} $FinishRunState == ${BST_CHECKED}
      ${if} ${isUpdated}
        StrCpy $1 "--updated"
      ${else}
        StrCpy $1 ""
      ${endif}
      ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
    ${EndIf}
  FunctionEnd
!macroend

!macro customUninstallPage
  Var UnFinishDialog
  Var UnFinishLabel

  UninstPage custom un.FinishPageCreate

  Function un.FinishPageCreate
    !insertmacro MUI_HEADER_TEXT "Desinstalação concluída" "O Hub Screen foi removido do seu computador."

    nsDialogs::Create 1018
    Pop $UnFinishDialog
    ${If} $UnFinishDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 12u 100% 24u "O Hub Screen foi desinstalado do seu computador. Clique em Concluir para fechar."
    Pop $UnFinishLabel

    GetDlgItem $0 $HWNDPARENT 3
    EnableWindow $0 0
    GetDlgItem $0 $HWNDPARENT 2
    EnableWindow $0 0
    GetDlgItem $0 $HWNDPARENT 1
    SendMessage $0 ${WM_SETTEXT} 0 "STR:Concluir"

    nsDialogs::Show
  FunctionEnd

  Function un.SkipDefaultFinish
    Abort
  FunctionEnd

  !define MUI_PAGE_CUSTOMFUNCTION_PRE un.SkipDefaultFinish
!macroend
