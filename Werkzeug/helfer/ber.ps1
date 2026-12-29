Set-Location D:\GermanKartUnreal
& .\Werkzeug\unreal\bauen.ps1 | Select-String 'error|Result' | Select-Object -Last 5
$S="D:\GermanKartUnreal\Werkzeug\unreal"; $env:GK_STRECKEN=''; & "$S\lauf.ps1" -Skript "$S\sonder_bauen.py" -Name sonder_bauen | Select-Object -Last 2
& "$env:TEMP\imp2.ps1" -Strecken 'Spree,Alex,Olympia,Landungsbruecken' -Wasser 'Landungsbruecken' -Fahrt Spree:62:3:5:1,Alex:62:3:5:1,Olympia:40:2:5:1,Landungsbruecken:30:3:3:1
