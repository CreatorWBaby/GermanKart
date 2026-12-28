# Testfahrt mit Selbstfahrer, unsichtbar im Hintergrund. Bilder: Saved\Screenshots\fahrt*.png
param([int]$Sekunden = 50, [int]$Bild = 8, [string]$Exe = '', [string]$Extra = '', [string]$Name = 'fahrt', [int]$Breite = 1920, [int]$Hoehe = 1080)
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
$log = "$Wurzel\Saved\Logs\$Name.log"; Get-ChildItem "$Wurzel\Saved\Screenshots" -Filter 'fahrt*.png' -ErrorAction SilentlyContinue | Remove-Item
$a = @('-RenderOffscreen', '-unattended', '-nosplash', '-nopause', '-nosound', '-GKSelbst', "-GKProbe=$Sekunden", "-GKBild=$Bild", "-ResX=$Breite", "-ResY=$Hoehe", '-ForceRes', '-windowed', "-abslog=$log"); if ($Extra) { $a += $Extra }
if (-not $Exe) { $Exe = "$UE\Engine\Binaries\Win64\UnrealEditor.exe"; $a = @("$Wurzel\GermanKart.uproject", '-game') + $a }
$t = Get-Date; $p = Start-Process -PassThru -FilePath $Exe -ArgumentList $a; if (-not $p.WaitForExit(($Sekunden + 220) * 1000)) { $p.Kill(); 'Abgebrochen' }
"$([int]((Get-Date) - $t).TotalSeconds) s, Ende $($p.ExitCode)"
Select-String -Path $log -Pattern 'GK |Fatal|Error:|Ensure|Failed to find|LogTemp' | Select-Object -First 40 | ForEach-Object { $z = $_.Line; $z.Substring(0, [math]::Min(300, $z.Length)) }
