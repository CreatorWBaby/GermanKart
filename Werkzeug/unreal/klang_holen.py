# Holt einzelne Klänge aus Import/S_<Name>.wav ins Projekt. Welche, steht in GK_KLAENGE, z. B. tropfen,anfahrt0
import unreal, os
WO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Import'); auf = []; N = os.environ['GK_KLAENGE'].split(',')
for n in N:
    t = unreal.AssetImportTask(); t.filename = os.path.normpath(os.path.join(WO, f'S_{n}.wav')); t.destination_path = '/Game/Klang'; t.destination_name = f'S_{n}'; t.automated = True; t.replace_existing = True; t.save = True; auf.append(t)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(auf); V = unreal.load_asset('/Game/Klang/S_slam')
for n in N:
    a = unreal.load_asset(f'/Game/Klang/S_{n}')
    for k in ('looping', 'loading_behavior', 'compression_quality', 'sound_class_object'):
        try: a.set_editor_property(k, V.get_editor_property(k))
        except Exception as e: unreal.log(f'GK {k}: {str(e)[:80]}')
    unreal.EditorAssetLibrary.save_loaded_asset(a); unreal.log(f"GK Klang {n}: {a.get_editor_property('duration'):.2f} s")
unreal.log('GK FERTIG')
