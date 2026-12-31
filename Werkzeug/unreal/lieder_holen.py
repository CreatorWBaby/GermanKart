# Holt die Lieder aus Import/S_Musik_<Strecke>.wav ins Projekt. Welche, steht in GK_LIEDER, z. B. Heide,Harz
import unreal, os
WO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Import'); auf = []
for n in os.environ['GK_LIEDER'].split(','):
    t = unreal.AssetImportTask(); t.filename = os.path.normpath(os.path.join(WO, f'S_Musik_{n}.wav')); t.destination_path = '/Game/Klang'; t.destination_name = f'S_Musik_{n}'; t.automated = True; t.replace_existing = True; t.save = True; auf.append(t)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(auf); V = unreal.load_asset('/Game/Klang/S_Musik_Dresden')
for n in os.environ['GK_LIEDER'].split(','):
    a = unreal.load_asset(f'/Game/Klang/S_Musik_{n}')
    for k in ('looping', 'loading_behavior', 'compression_quality', 'sound_class_object'):
        try: a.set_editor_property(k, V.get_editor_property(k))
        except Exception as e: unreal.log(f'GK {k}: {str(e)[:80]}')
    unreal.EditorAssetLibrary.save_loaded_asset(a); unreal.log(f"GK Lied {n}: {a.get_editor_property('duration'):.1f} s, Schleife {a.get_editor_property('looping')}")
unreal.log('GK FERTIG')
