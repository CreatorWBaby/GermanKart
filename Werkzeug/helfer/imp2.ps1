param([string]$Strecken,[string]$Wasser='',[switch]$Mat,[string[]]$Fahrt=@())
Set-Location D:\GermanKartUnreal; $env:GK_STRECKEN=$Strecken; $S="D:\GermanKartUnreal\Werkzeug\unreal"; $PY="$env:USERPROFILE\Epic Games\UE_5.9\Engine\Binaries\ThirdParty\Python3\3.13\Win64\python.exe"
function Lauf($n){ "== $n"; & "$S\lauf.ps1" -Skript "$S\$n.py" -Name $n | Select-Object -Last 3 }
foreach($n in $Strecken -split ','){ if(Test-Path "Import\${n}_Tribuene.json"){Remove-Item "Import\${n}_Tribuene.json"}; & $PY -X utf8 Werkzeug\verkehr\tribuene.py $n }
& .\Werkzeug\schilder\schilder.ps1 | Select-Object -Last 1
Lauf effekte
if($Wasser){ & $PY -X utf8 Werkzeug\verkehr\wasser.py @($Wasser -split ',') }
if($Mat){ Lauf materialien }
Lauf strecke_bauen
foreach($f in ($Fahrt -join ',') -split ',' | ? {$_}){ $b=$f -split ':'; & .\Werkzeug\unreal\fahrt.ps1 -Sekunden ([int]$b[1]) -Bild ([int]$b[2]) -Strecke $b[0] -Name "f_$($b[0])" | Select-Object -Last 2; & .\Werkzeug\unreal\bogen.ps1 -Name "f_$($b[0])" -Spalten 4 -Zeilen ([int]$b[3]) -Ab ([int]$b[4]) }
"ALLES FERTIG"
