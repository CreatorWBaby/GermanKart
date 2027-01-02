# Holt die Driftklänge aus Import/S_drift*.wav ins Projekt (gerechnet von Werkzeug/klang/klaenge.py <Ordner> drift)
import unreal, os
WO = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Import')); auf = []
for n in ('drift', 'drift_leicht', 'drift_gummi', 'drift_lose', 'drift_an'):
    t = unreal.AssetImportTask(); t.filename = os.path.join(WO, f'S_{n}.wav'); t.destination_path = '/Game/Klang'; t.destination_name = f'S_{n}'; t.automated = True; t.replace_existing = True; t.save = True; auf.append(t)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(auf)
for n in ('drift', 'drift_leicht', 'drift_gummi', 'drift_lose', 'drift_an'):
    a = unreal.load_asset(f'/Game/Klang/S_{n}'); a.set_editor_property('looping', n != 'drift_an'); unreal.EditorAssetLibrary.save_loaded_asset(a); unreal.log(f"GK Klang {n}: {a.get_editor_property('duration'):.2f} s")
unreal.log('GK FERTIG')
