# Legt die Bilder der letzten Testfahrt auf einen Bogen: Saved\Pruefung\<Name>.png
param([string]$Name = 'bogen', [int]$Spalten = 2, [int]$Zeilen = 3, [int]$Ab = 0)
Add-Type -AssemblyName System.Drawing; $w = (Resolve-Path "$PSScriptRoot\..\..").Path; $bw = [int](1920 / $Spalten); $bh = [int]($bw * 9 / 16); $b = New-Object Drawing.Bitmap 1920, ($bh * $Zeilen); $g = [Drawing.Graphics]::FromImage($b); $i = 0
foreach ($x in (Get-ChildItem "$w\Saved\Screenshots" -Filter fahrt*.png | Sort-Object Name | Select-Object -Skip $Ab -First ($Spalten * $Zeilen))) { $p = [Drawing.Image]::FromFile($x.FullName); $g.DrawImage($p, ($i % $Spalten) * $bw, [math]::Floor($i / $Spalten) * $bh, $bw, $bh); $p.Dispose(); $i++ }
$b.Save("$w\Saved\Pruefung\$Name.png"); "$i Bilder"
