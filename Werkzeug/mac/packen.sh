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
START=$(date +%s); ENDE=0
"$UAT" BuildCookRun "-project=$WURZEL/GermanKart.uproject" -noP4 -platform=Mac "-clientconfig=$ART" \
	-build -cook -stage -pak -iostore -compressed -nodebuginfo \
	-archive "-archivedirectory=$WURZEL/Fertig" -utf8output -unattended >"$LOG" 2>&1 || ENDE=$?
echo "$(( $(date +%s) - START )) s, Ende $ENDE"
grep -E 'Error:|error: |BUILD (SUCCESSFUL|FAILED)|AutomationTool exiting' "$LOG" | sort -u | head -25 | cut -c1-320 || true
exit "$ENDE"
