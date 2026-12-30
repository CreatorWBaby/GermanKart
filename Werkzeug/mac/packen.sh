#!/bin/bash
# Baut das Mac-Programm nach Fertig/Mac/. Gegenstück zu Werkzeug/unreal/packen.ps1, zum Testen ohne Verschlüsselung.
# Aufruf: Werkzeug/mac/packen.sh [Development|Shipping]
set -euo pipefail
ART="${1:-Development}"
WURZEL="$(cd "$(dirname "$0")/../.." && pwd)"
UE="${UE_ORDNER:-/Users/Shared/Epic Games/UE_5.9}"
UAT="$UE/Engine/Build/BatchFiles/RunUAT.sh"
LOG="$WURZEL/Saved/Logs/packen-mac.log"
[ -f "$UAT" ] || { echo "Unreal Engine 5.9 nicht gefunden: $UE"; exit 1; }
if head -c 40 "$WURZEL/Content/Strecken/Hafen/Hafen.umap" | grep -q 'git-lfs'; then echo "Spieldaten fehlen, zuerst: git lfs pull"; exit 1; fi
mkdir -p "$(dirname "$LOG")"
# App-Symbol: Unreal nimmt es nur als Symbolsatz unter Build/Mac/Resources (Build/ liegt nicht im Repo, deshalb jedes Mal neu)
SYMBOLE="$WURZEL/Build/Mac/Resources/Assets.xcassets"
mkdir -p "$SYMBOLE/AppIcon.appiconset"
cp "$UE/Engine/Build/Mac/Resources/Assets.xcassets/Contents.json" "$SYMBOLE/"
cp "$UE/Engine/Build/Mac/Resources/Assets.xcassets/AppIcon.appiconset/Contents.json" "$SYMBOLE/AppIcon.appiconset/"
for G in 16 32 128 256 512; do
	sips -s format png -z $G $G "$WURZEL/Werkzeug/mac/SpazzerX.icns" --out "$SYMBOLE/AppIcon.appiconset/icon_${G}x${G}.png" >/dev/null
	sips -s format png -z $((G * 2)) $((G * 2)) "$WURZEL/Werkzeug/mac/SpazzerX.icns" --out "$SYMBOLE/AppIcon.appiconset/icon_${G}x${G}@2x.png" >/dev/null
done
START=$(date +%s); ENDE=0
caffeinate -i "$UAT" BuildCookRun "-project=$WURZEL/GermanKart.uproject" -noP4 -platform=Mac "-clientconfig=$ART" \
	-build -cook -stage -pak -iostore -compressed -nodebuginfo -utf8output -unattended >"$LOG" 2>&1 || ENDE=$?
echo "$(( $(date +%s) - START )) s, Ende $ENDE"
grep -E 'Error:|error: |BUILD (SUCCESSFUL|FAILED)|AutomationTool exiting' "$LOG" | sort -u | head -25 | cut -c1-320 || true
[ "$ENDE" = 0 ] || exit "$ENDE"
# Nicht -archive von Unreal nehmen: das kopiert Binaries/Mac/GermanKart.app ohne Spieldaten. Das vollständige Programm liegt im Stage-Ordner
QUELLE="$WURZEL/Saved/StagedBuilds/Mac/GermanKart.app"
NAME="$(sed -nE 's/^ProjectDisplayedTitle=NSLOCTEXT\("[^"]*", "[^"]*", "([^"]*)"\).*/\1/p' "$WURZEL/Config/DefaultGame.ini")"
ZIEL="$WURZEL/Fertig/Mac/${NAME:-SpazzerX}.app"
[ -s "$QUELLE/Contents/UE/GermanKart/Content/Paks/GermanKart-Mac.utoc" ] || { echo "Spieldaten fehlen im Programm: $QUELLE"; exit 1; }
rm -rf "$ZIEL"; mkdir -p "$(dirname "$ZIEL")"
cp -Rc "$QUELLE" "$ZIEL"
codesign --verify --deep "$ZIEL"
echo "Fertig: $ZIEL ($(du -sh "$ZIEL" | cut -f1))"
