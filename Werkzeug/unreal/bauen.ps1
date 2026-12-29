# Übersetzt das Spiel für den Editor und zeigt nur Fehler und Warnungen
$w = (Resolve-Path "$PSScriptRoot\..\..").Path; $ue = if ($env:UE_ORDNER) { $env:UE_ORDNER } else { "$env:USERPROFILE\Epic Games\UE_5.9" }
& "$ue\Engine\Build\BatchFiles\Build.bat" GermanKartEditor Win64 Development "-Project=$w\GermanKart.uproject" -WaitMutex -NoHotReload | Select-String '\): (fatal )?error|warning C|LNK|Result|Total' | Select-Object -First 40 | ForEach-Object { $_.Line.Substring(0, [Math]::Min(260, $_.Line.Length)) }
