Set-Location D:\GermanKartUnreal
foreach($f in $args){ $b=$f -split ':'; Get-ChildItem Saved\Screenshots -Filter 'fahrt*.png' | Remove-Item; Copy-Item ("Saved\Pruefung\v_$($b[0])\fahrt{0:00}.png" -f [int]$b[1]) Saved\Screenshots\; & .\Werkzeug\unreal\vorschau.ps1 -Strecke $b[0] -Nr ([int]$b[1]) }
