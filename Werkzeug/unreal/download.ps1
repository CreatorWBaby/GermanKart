# Packt das fertige Programm für die Veröffentlichung: Fertig\$($name -replace ' ', '-')-win-x64.zip. Diesen Namen erwartet der Launcher
$w = (Resolve-Path "$PSScriptRoot\..\..").Path
$name = ([regex]::Match([IO.File]::ReadAllText("$w\Config\DefaultGame.ini"), 'ProjectDisplayedTitle=NSLOCTEXT\("[^"]*", "[^"]*", "([^"]*)"\)')).Groups[1].Value # der angezeigte Name steht nur dort
$z = "$w\Fertig\$($name -replace ' ', '-')-win-x64.zip"; if (Test-Path $z) { Remove-Item $z }
Push-Location "$w\Fertig\Windows"; & "$env:SystemRoot\System32\tar.exe" -a -c -f $z --exclude 'Manifest_*' --exclude 'Saved' *; Pop-Location; "$([math]::Round((Get-Item $z).Length / 1MB)) MB"
