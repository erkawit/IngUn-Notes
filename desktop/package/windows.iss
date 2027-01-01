; Inno Setup script. Build with: iscc /DVersion=0.1.0 windows.iss
[Setup]
AppId={{C8E2F7A1-3B9D-4E6A-9F12-7D4B5A0C3E91}
AppName=IngUn Notes
AppVersion={#Version}
AppPublisher=IngUn Soft Tech
AppPublisherURL=https://github.com/erkawit/IngUn-Notes
DefaultDirName={autopf}\IngUn Notes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=commandline
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir=..\..\dist
OutputBaseFilename=IngUn-Notes-Setup-x64
WizardImageFile=..\..\assets\wizard.bmp
WizardSmallImageFile=..\..\assets\wizard-small.bmp
SetupIconFile=..\..\assets\icon.ico
UninstallDisplayIcon={app}\IngUnNotes.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=force
RestartApplications=no

[Languages]
Name: th; MessagesFile: "compiler:Languages\Thai.isl,compiler:Default.isl"
Name: en; MessagesFile: "compiler:Default.isl"

[Files]
Source: "..\..\dist\IngUnNotes.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
; The identifier lets the app show notifications under its own name.
Name: "{autoprograms}\IngUn Notes"; Filename: "{app}\IngUnNotes.exe"; AppUserModelID: "com.ingun.notes"
Name: "{autodesktop}\IngUn Notes"; Filename: "{app}\IngUnNotes.exe"; Tasks: desktopicon; AppUserModelID: "com.ingun.notes"

[Tasks]
Name: desktopicon; Description: "{cm:CreateDesktopIcon}"

[Run]
Filename: "{app}\IngUnNotes.exe"; Description: "{cm:LaunchProgram,IngUn Notes}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{sys}\taskkill.exe"; Parameters: "/F /IM IngUnNotes.exe"; Flags: runhidden; RunOnceId: "End"
