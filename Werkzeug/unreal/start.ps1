# Startet das Spiel unsichtbar mit beliebigen Schaltern, wartet auf das Ende. Bilder: Saved\Screenshots\fahrt*.png
param([string]$Schalter = '', [int]$Grenze = 200, [string]$Name = 'start', [switch]$Behalten)
$w = (Resolve-Path "$PSScriptRoot\..\..").Path; $ue = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
if (-not $Behalten) { Get-ChildItem "$w\Saved\Screenshots" -Filter 'fahrt*.png' -ErrorAction SilentlyContinue | Remove-Item }
$Tonart = if ($Schalter -match 'GKAufnahme') { '-DeterministicAudio' } else { '-nosound' } # die Aufnahme rechnet den Ton lautlos in eine Datei
$a = "`"$w\GermanKart.uproject`" -game -RenderOffscreen -unattended -nosplash -nopause $Tonart -ResX=1920 -ResY=1080 -ForceRes -windowed -abslog=`"$w\Saved\Logs\$Name.log`" $Schalter"
$t = Get-Date; $p = Start-Process -PassThru -FilePath "$ue\Engine\Binaries\Win64\UnrealEditor.exe" -ArgumentList $a; if (-not $p.WaitForExit($Grenze * 1000)) { $p.Kill(); 'Abgebrochen' }
"$([int]((Get-Date) - $t).TotalSeconds) s, Ende $($p.ExitCode)"; Select-String -Path "$w\Saved\Logs\$Name.log" -Pattern 'Fatal|Ensure|Failed to find' | Select-Object -First 8 | ForEach-Object { $_.Line.Substring(0, [math]::Min(300, $_.Line.Length)) }
