; Inno Setup script: per-user install (no admin rights needed), Start-menu shortcut,
; optional desktop shortcut and start-with-Windows. Built by packaging\build.ps1.
#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif
[Setup]
AppName=gazectl
AppVersion={#AppVersion}
AppPublisher=gazectl
DefaultDirName={localappdata}\Programs\gazectl
DefaultGroupName=gazectl
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=gazectl-{#AppVersion}-setup
SetupIconFile=gazectl.ico
UninstallDisplayIcon={app}\gazectl.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Tasks]
Name: "desktopicon"; Description: "Desktop shortcut"; Flags: unchecked
Name: "autostart"; Description: "Start gazectl when I sign in to Windows"; Flags: unchecked

[Files]
Source: "..\dist\gazectl\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\gazectl"; Filename: "{app}\gazectl.exe"
Name: "{group}\Uninstall gazectl"; Filename: "{uninstallexe}"
Name: "{userdesktop}\gazectl"; Filename: "{app}\gazectl.exe"; Tasks: desktopicon
Name: "{userstartup}\gazectl"; Filename: "{app}\gazectl.exe"; Tasks: autostart

[Run]
Filename: "{app}\gazectl.exe"; Description: "Start gazectl now"; Flags: nowait postinstall skipifsilent
