# Baut das fertige, verschlüsselte Windows-Programm nach Fertig\Windows\SpazzerX.exe
# Der Schlüssel liegt außerhalb des Projekts (Umgebungsvariable GK_SCHLUESSEL oder Ordner "GermanKart-Schluessel" neben dem Projektordner).
# Er gehört nie ins Repo. Fehlt er, wird ein neuer erzeugt. Die Datei Config\DefaultCrypto.ini gibt es nur während des Packens.
# -Oeffentlich: ohne die Erweiterungen von NVIDIA, denn deren Lizenz verlangt Logo und Nennung im Spiel. Die Ordner werden nur für diese Zeit beiseitegelegt
param([string]$Art = 'Shipping', [switch]$Oeffentlich)
$Wurzel = (Resolve-Path "$PSScriptRoot\..\..").Path; $UE = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
$ort = if ($env:GK_SCHLUESSEL) { $env:GK_SCHLUESSEL } else { Join-Path (Split-Path $Wurzel) 'GermanKart-Schluessel\schluessel.txt' }
if (-not (Test-Path $ort)) { New-Item -ItemType Directory -Force (Split-Path $ort) | Out-Null; $b = New-Object byte[] 32; $z = [Security.Cryptography.RandomNumberGenerator]::Create(); $z.GetBytes($b); [IO.File]::WriteAllText($ort, [Convert]::ToBase64String($b)); 'Neuer Schlüssel erzeugt' }
$k = [IO.File]::ReadAllText($ort).Trim(); if ([Convert]::FromBase64String($k).Length -ne 32) { throw 'Der Schlüssel ist beschädigt.' }
$ini = "$Wurzel\Config\DefaultCrypto.ini"; $t = Get-Date
# Der Schlüssel der Spielstände wird daraus abgeleitet und liegt nur im verschlüsselten Paket. Er muss immer gleich bleiben, sonst lassen sich vorhandene Konten nicht mehr öffnen
$siegel = "$Wurzel\Content\Daten\siegel.bin"; $h = New-Object Security.Cryptography.HMACSHA512 (, [Convert]::FromBase64String($k)); $sb = $h.ComputeHash([Text.Encoding]::UTF8.GetBytes('SpazzerX Spielstand 1')); if ($sb.Length -ne 64) { throw 'Kein Schlüssel für die Spielstände.' }
# Zugang zu den Epic-Diensten (Online ohne Portfreigabe), ebenfalls nur im verschlüsselten Paket. Fehlt die Datei, geht Online nur im Heimnetz
$epic = "$Wurzel\Content\Daten\epic.bin"; $epicDatei = Join-Path (Split-Path $ort) 'epic.txt'
$beiseite = "$(Split-Path $Wurzel)\GermanKart-Nvidia"; $nv = 'DLSS', 'NIS', 'StreamlineCore', 'StreamlineDLSSG', 'StreamlineNGXCommon', 'StreamlineReflex'
try
{
	if ($Oeffentlich) { New-Item -ItemType Directory -Force $beiseite | Out-Null; foreach ($n in $nv) { if (Test-Path "$Wurzel\Plugins\$n") { Move-Item "$Wurzel\Plugins\$n" "$beiseite\$n" -ErrorAction Stop } }; if (Test-Path "$Wurzel\Fertig\Windows") { Move-Item "$Wurzel\Fertig\Windows" "$Wurzel\Fertig\Windows-privat-$(Get-Date -Format MMddHHmmss)" -ErrorAction Stop } }
	(Get-Item "$Wurzel\Source\GermanKart\GermanKart.Build.cs").LastWriteTime = Get-Date # sonst merkt das Bauwerkzeug nicht, dass sich der Ordner Plugins geändert hat
	[IO.File]::WriteAllBytes($siegel, $sb)
	if (Test-Path $epicDatei) { Copy-Item $epicDatei $epic -Force } else { 'Ohne Epic-Zugang gepackt' }
	[IO.File]::WriteAllText($ini, "[/Script/CryptoKeys.CryptoKeysSettings]`r`nEncryptionKey=$k`r`nbEncryptPakIniFiles=True`r`nbEncryptPakIndex=True`r`nbEncryptUAssetFiles=True`r`nbEncryptAllAssetFiles=True`r`nbEnablePakSigning=False`r`n")
	& "$UE\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$Wurzel\GermanKart.uproject" -noP4 -platform=Win64 "-clientconfig=$Art" -build -cook -stage -pak -iostore -compressed -prereqs "-applocaldirectory=$UE\Engine\Binaries\ThirdParty\AppLocalDependencies" -nodebuginfo -archive "-archivedirectory=$Wurzel\Fertig" -utf8output -unattended *> "$Wurzel\Saved\Logs\packen.log"
}
finally { Remove-Item $ini, $siegel, $epic -ErrorAction SilentlyContinue; foreach ($n in $nv) { if (Test-Path "$beiseite\$n") { Move-Item "$beiseite\$n" "$Wurzel\Plugins\$n" } } }
"$([int]((Get-Date) - $t).TotalSeconds) s, Ende $LASTEXITCODE"
Select-String -Path "$Wurzel\Saved\Logs\packen.log" -Pattern 'Error:|error C|BUILD (SUCCESSFUL|FAILED)|AutomationTool exiting' | Select-Object -Unique -First 25 | ForEach-Object { $_.Line.Substring(0, [math]::Min(320, $_.Line.Length)) }
$name = ([regex]::Match([IO.File]::ReadAllText("$Wurzel\Config\DefaultGame.ini"), 'ProjectDisplayedTitle=NSLOCTEXT\("[^"]*", "[^"]*", "([^"]*)"\)')).Groups[1].Value # der angezeigte Name steht nur dort
$f = "$Wurzel\Fertig\Windows"; if (Test-Path "$f\GermanKart.exe") { Move-Item "$f\GermanKart.exe" "$f\$name.exe" -Force; Copy-Item "$Wurzel\Lizenzen" $f -Recurse -Force
	if ($Oeffentlich) { $rest = @(Get-ChildItem $f -Recurse -File | Where-Object Name -match 'nvngx|^sl\.|dlss|streamline'); if ($rest) { 'NVIDIA-DATEIEN IM PAKET: ' + ($rest.Name -join ', ') } else { 'Ohne NVIDIA gepackt' } }
	foreach ($l in @("$Wurzel\Plugins\DLSS\Source\ThirdParty\NGX\LICENSE.txt", 'LICENSE-NVIDIA.txt'), @("$Wurzel\Plugins\FSR\LICENSE.txt", 'LICENSE-FSR.txt')) { if ((Test-Path $l[0]) -and -not ($Oeffentlich -and $l[1] -match 'NVIDIA')) { Copy-Item $l[0] "$f\Lizenzen\$($l[1])" -Force } } }
