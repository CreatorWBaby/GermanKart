# Testfahrt mit Selbstfahrer, unsichtbar im Hintergrund. Bilder: Saved\Screenshots\fahrt*.png
param([int]$Sekunden = 50, [string]$Bild = "8", [string]$Exe = '', [string]$Extra = '', [string]$Name = 'fahrt', [string]$Strecke = 'Reeperbahn', [int]$Breite = 1920, [int]$Hoehe = 1080)
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
$log = "$Wurzel\Saved\Logs\$Name.log"; Get-ChildItem "$Wurzel\Saved\Screenshots" -Filter 'fahrt*.png' -ErrorAction SilentlyContinue | Remove-Item
$a = @('-RenderOffscreen', '-unattended', '-nosplash', '-nopause', '-nosound', '-GKSelbst', "-GKProbe=$Sekunden", "-GKBild=$Bild", "-ResX=$Breite", "-ResY=$Hoehe", '-ForceRes', '-windowed', "-abslog=$log", "-GKStrecke=$Strecke"); $txt = "$Wurzel\Saved\testfahrt.txt"; if (Test-Path $txt) { Clear-Content $txt }; if ($Extra) { $a += $Extra }
if (-not $Exe) { $Exe = "$UE\Engine\Binaries\Win64\UnrealEditor.exe"; $a = @("$Wurzel\GermanKart.uproject", '-game') + $a }
$t = Get-Date; $p = Start-Process -PassThru -FilePath $Exe -ArgumentList $a; if (-not $p.WaitForExit(($Sekunden + 220) * 1000)) { $p.Kill(); 'Abgebrochen' }
"$([int]((Get-Date) - $t).TotalSeconds) s, Ende $($p.ExitCode)"
Select-String -Path $log -Pattern 'Fatal|Ensure|Failed to find' | Select-Object -First 10 | ForEach-Object { $_.Line.Substring(0, [math]::Min(300, $_.Line.Length)) }
if (Test-Path $txt) { Get-Content $txt -Encoding utf8 | Select-Object -Unique | ForEach-Object { $_.Substring(0, [math]::Min(260, $_.Length)) } }
