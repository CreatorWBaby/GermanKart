Set-Location D:\GermanKartUnreal; & .\Werkzeug\unreal\bauen.ps1 | Select-String 'error|Result' | Select-Object -First 12
foreach($n in $args){ $b=$n -split ':'; & .\Werkzeug\unreal\fahrt.ps1 -Sekunden ([int]$b[1]) -Bild ([int]$b[2]) -Strecke $b[0] -Name "f_$($b[0])" | Select-Object -Last 4; & .\Werkzeug\unreal\bogen.ps1 -Name "f_$($b[0])" -Spalten 3 -Zeilen ([int]$b[3]) -Ab ([int]$b[4]) }
