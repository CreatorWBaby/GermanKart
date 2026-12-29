# Zwei Spiele auf diesem PC fahren zusammen online. Protokoll: Saved\netz1.txt (Gastgeber) und netz2.txt (Gast)
param([string]$Beide = '-GKVerzug=60', [string]$Gastgeber = '', [int]$Sekunden = 100, [int]$Grenze = 300)
$w = (Resolve-Path "$PSScriptRoot\..\..").Path; Remove-Item "$w\Saved\netz*.txt", "$w\Saved\raum.txt", "$w\Saved\Screenshots\netz*.png", "$w\Saved\Screenshots\raum1.png" -ErrorAction SilentlyContinue
$j = Start-Job { param($s, $a, $g) & $s -Schalter $a -Name netz1 -Grenze $g -Behalten } -ArgumentList "$PSScriptRoot\start.ps1", "-GKHost=1 -GKSelbst -GKEnde=$Sekunden $Beide $Gastgeber", $Grenze
& "$PSScriptRoot\start.ps1" -Schalter "-GKGast -GKSelbst -GKEnde=$Sekunden $Beide" -Name netz2 -Grenze $Grenze -Behalten; Receive-Job $j -Wait; Get-Content "$w\Saved\netz1.txt" -Encoding utf8; '---'; Get-Content "$w\Saved\netz2.txt" -Encoding utf8
