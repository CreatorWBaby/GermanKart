# Rendert die Probebilder unsichtbar im Hintergrund.
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
$t = Get-Date; $aus = "$Wurzel\Saved\Screenshots"; Get-ChildItem $aus -Recurse -Filter 'probe*.png' -ErrorAction SilentlyContinue | Remove-Item
$p = Start-Process -PassThru -FilePath "$UE\Engine\Binaries\Win64\UnrealEditor.exe" -ArgumentList "$Wurzel\Inhalt.uproject", '/Game/Strecken/Reeperbahn/Reeperbahn', "-ExecCmds=`"py $($Wurzel -replace '\\','/')/Werkzeug/unreal/probebilder.py`"", '-RenderOffscreen', '-unattended', '-nosplash', '-nopause', '-nosound', "-abslog=$Wurzel\Saved\Logs\bilder.log"
if (-not $p.WaitForExit(320000)) { $p.Kill(); 'Abgebrochen nach 320 s' }
"$([int]((Get-Date) - $t).TotalSeconds) s"
Select-String -Path "$Wurzel\Saved\Logs\bilder.log" -Pattern 'GK |LogPython: Error|Fatal|Failed to compile' | Select-Object -First 20 | ForEach-Object { $_.Line.Substring(0, [math]::Min(300, $_.Line.Length)) }
Get-ChildItem $aus -Recurse -Filter 'probe*.png' | Select-Object -ExpandProperty FullName
