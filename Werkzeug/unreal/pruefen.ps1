# Prüft das fertige Programm unsichtbar: ein Lauf mit den angegebenen Schaltern, Bilder und Messwerte landen in Saved.
param([string]$Schalter, [string]$Ziel, [int]$Grenze = 100, [int]$Breite = 1920, [int]$Hoehe = 1080)
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
$name = ([regex]::Match([IO.File]::ReadAllText("$Wurzel\Config\DefaultGame.ini"), 'ProjectDisplayedTitle=NSLOCTEXT\("[^"]*", "[^"]*", "([^"]*)"\)')).Groups[1].Value # der angezeigte Name steht nur dort
$exe = "$Wurzel\Fertig\Windows\$name.exe"; $orte = @("$env:LOCALAPPDATA\GermanKart\Saved", "$Wurzel\Fertig\Windows\GermanKart\Saved")
foreach ($o in $orte) { Remove-Item "$o\testfahrt.txt", "$o\Screenshots\fahrt*.png" -ErrorAction SilentlyContinue }
$t = Get-Date; $p = Start-Process -PassThru -FilePath $exe -ArgumentList ("-RenderOffscreen -unattended -nosound -windowed -ForceRes -ResX=$Breite -ResY=$Hoehe " + $Schalter)
if (-not $p.WaitForExit($Grenze * 1000)) { Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; if (-not $p.HasExited) { $p.Kill() }; 'Abgebrochen' }
"== $Ziel ($Schalter): $([int]((Get-Date) - $t).TotalSeconds) s, Ende $($p.ExitCode)"
New-Item -ItemType Directory -Force "$Wurzel\Saved\Pruefung\$Ziel" | Out-Null
foreach ($o in $orte) { if (Test-Path "$o\testfahrt.txt") { "aus $o"; Get-Content "$o\testfahrt.txt" }; Copy-Item "$o\Screenshots\fahrt*.png" "$Wurzel\Saved\Pruefung\$Ziel" -ErrorAction SilentlyContinue }
