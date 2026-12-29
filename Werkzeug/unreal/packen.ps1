# Baut das fertige Windows-Programm nach Fertig\Windows\GermanKart.exe
param([string]$Art = 'Shipping')
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
$t = Get-Date; & "$UE\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$Wurzel\GermanKart.uproject" -noP4 -platform=Win64 "-clientconfig=$Art" -build -cook -stage -pak -iostore -compressed -prereqs "-applocaldirectory=$UE\Engine\Binaries\ThirdParty\AppLocalDependencies" -nodebuginfo -archive "-archivedirectory=$Wurzel\Fertig" -utf8output -unattended *> "$Wurzel\Saved\Logs\packen.log"
"$([int]((Get-Date) - $t).TotalSeconds) s, Ende $LASTEXITCODE"
Select-String -Path "$Wurzel\Saved\Logs\packen.log" -Pattern 'Error:|error C|BUILD (SUCCESSFUL|FAILED)|AutomationTool exiting' | Select-Object -Unique -First 25 | ForEach-Object { $_.Line.Substring(0, [math]::Min(320, $_.Line.Length)) }
if (Test-Path "$Wurzel\Fertig\Windows\GermanKart.exe") { Copy-Item "$Wurzel\Lizenzen" "$Wurzel\Fertig\Windows" -Recurse -Force }
