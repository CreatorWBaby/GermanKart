Set-Location D:\GermanKartUnreal; $S="D:\GermanKartUnreal\Werkzeug\unreal"
$env:GK_STRECKEN=''
foreach($n in 'effekte','sonder_bauen','materialien','gegner_bauen'){ "== $n"; & "$S\lauf.ps1" -Skript "$S\$n.py" -Name $n | Select-Object -Last 4 }
$env:GK_STRECKEN='Hafen,Landungsbruecken'
"== strecken"; & "$S\lauf.ps1" -Skript "$S\strecke_bauen.py" -Name strecke_bauen | Select-Object -Last 2
$env:GK_STRECKEN=''
"== schub"; & "$S\lauf.ps1" -Skript "$S\schub_setzen.py" -Name schub_setzen | Select-Object -Last 4
foreach($f in 'Landungsbruecken:60:3','Reeperbahn:44:2','Zugspitze:40:2'){ $b=$f -split ':'; & "$S\fahrt.ps1" -Sekunden ([int]$b[1]) -Bild ([int]$b[2]) -Strecke $b[0] -Name "m_$($b[0])" | Select-Object -Last 2; & "$S\bogen.ps1" -Name "m_$($b[0])" -Spalten 4 -Zeilen 5 -Ab 1 }
"ALLES FERTIG"
