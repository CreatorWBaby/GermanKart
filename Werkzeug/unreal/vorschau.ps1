# Macht aus einem Bild der letzten Testfahrt (mit -GKOhneAnzeige) das Vorschaubild einer Strecke: vorschau.ps1 -Strecke Skyline -Nr 7
param([string]$Strecke, [int]$Nr)
Add-Type -AssemblyName System.Drawing; $W = (Resolve-Path "$PSScriptRoot\..\..").Path
$b = [Drawing.Image]::FromFile(("$W\Saved\Screenshots\fahrt{0:00}.png" -f $Nr)); $z = New-Object Drawing.Bitmap 1280, 720; $g = [Drawing.Graphics]::FromImage($z); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($b, 0, 0, 1280, 720); $g.Dispose(); $b.Dispose(); $z.Save("$W\Import\T_Vorschau_$Strecke.png"); $z.Dispose()
