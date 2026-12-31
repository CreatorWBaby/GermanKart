# Macht aus den Porträts eines Laufs mit -GKPassbild die Fahrerbilder Import\T_Fahrer_<Nr>.png und holt sie ins Spiel.
# Vorher: start.ps1 -Schalter ('/Game/Strecken/Schloss/Schloss -GKMenue -GKPassbild -GKOhneAnzeige -GKFolge=Wddde' + 'W' * 60)
Add-Type -AssemblyName System.Drawing; $W = (Resolve-Path "$PSScriptRoot\..\..").Path
foreach ($d in Get-ChildItem "$W\Saved\Screenshots\fahrtP*.png") {
	$n = [int]$d.BaseName.Substring(6); $b = [Drawing.Image]::FromFile($d.FullName); $z = New-Object Drawing.Bitmap 256, 256; $g = [Drawing.Graphics]::FromImage($z); $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
	$g.DrawImage($b, (New-Object Drawing.Rectangle 0, 0, 256, 256), 530, 130, 830, 830, [Drawing.GraphicsUnit]::Pixel); $g.Dispose(); $b.Dispose(); $z.Save("$W\Import\T_Fahrer_$n.png"); $z.Dispose()
}
& "$PSScriptRoot\lauf.ps1" -Skript "$PSScriptRoot\passbild.py" -Name passbild | Select-Object -Last 3
