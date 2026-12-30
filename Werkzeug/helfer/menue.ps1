param([string]$Folge,[string]$Extra='',[string]$Name='menue',[int]$Spalten=3,[int]$Zeilen=3)
Set-Location D:\GermanKartUnreal; Get-ChildItem Saved\Screenshots -Filter 'fahrt*.png' -EA SilentlyContinue | Remove-Item
$a=@("D:\GermanKartUnreal\GermanKart.uproject",'-game','-RenderOffscreen','-unattended','-nosplash','-nosound','-GKMenue',"-GKFolge=$Folge",'-ResX=1280','-ResY=720','-ForceRes','-windowed',"-abslog=D:\GermanKartUnreal\Saved\Logs\$Name.log")
if($Extra){$a+=$Extra -split ' '}
$p=Start-Process -PassThru "$env:USERPROFILE\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe" -ArgumentList $a; if(-not $p.WaitForExit(200000)){$p.Kill();'Abgebrochen'}
Get-ChildItem Saved\Screenshots -Filter 'fahrt*.png' | Select-Object -Expand Name
& .\Werkzeug\unreal\bogen.ps1 -Name $Name -Spalten $Spalten -Zeilen $Zeilen
