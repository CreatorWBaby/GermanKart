# Startet ein Unreal-Python-Skript ohne Fenster und zeigt nur die wichtigen Zeilen.
param([string]$Skript, [string]$Projekt = '', [string]$Name = 'lauf')
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
if (-not $Projekt) { $Projekt = "$Wurzel\Inhalt.uproject" }
$log = "$Wurzel\Saved\Logs\$Name.log"
& "$UE\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" $Projekt -run=pythonscript "-script=$Skript" -unattended -nosplash -nopause "-abslog=$log" -AllowCommandletRendering | Out-Null
"Ende: $LASTEXITCODE"
Select-String -Path $log -Pattern 'GK |Error:|error X|Traceback|Fatal|LogPython: Warning' | Where-Object { $_.Line -notmatch 'init_unreal' } | Select-Object -First 70 | ForEach-Object { $z = $_.Line -replace '^\[[^\]]+\]\[[^\]]+\]', ''; $z.Substring(0, [math]::Min(420, $z.Length)) }
exit 0
