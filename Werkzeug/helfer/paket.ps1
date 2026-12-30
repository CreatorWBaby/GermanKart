param([string]$S,[string]$W='',[switch]$Mat)
Set-Location D:\GermanKartUnreal
if($Mat){ & .\Werkzeug\helfer\imp2.ps1 -Strecken $S -Wasser $W -Mat } else { & .\Werkzeug\helfer\imp2.ps1 -Strecken $S -Wasser $W }
foreach($n in $S -split ','){ & .\Werkzeug\helfer\vor.ps1 "${n}:44:5:1" }
"PAKET FERTIG $S"
