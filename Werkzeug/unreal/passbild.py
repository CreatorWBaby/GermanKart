# Holt Import/T_Fahrer_*.png nach /Game/Anzeige. Wird von passbild.ps1 aufgerufen
import glob, os, unreal
Q = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), 'Import'); auf = []
for f in glob.glob(os.path.join(Q, 'T_Fahrer_*.png')):
    t = unreal.AssetImportTask(); t.filename = f; t.destination_path = '/Game/Anzeige'; t.destination_name = os.path.splitext(os.path.basename(f))[0]; t.automated = True; t.replace_existing = True; t.save = False; auf.append(t)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(auf); n = 0
for t in auf:
    a = unreal.load_asset('/Game/Anzeige/' + t.destination_name); a.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_EDITOR_ICON); a.set_editor_property('lod_group', unreal.TextureGroup.TEXTUREGROUP_UI); a.set_editor_property('virtual_texture_streaming', False); a.set_editor_property('never_stream', True); a.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_SIMPLE_AVERAGE); n += unreal.EditorAssetLibrary.save_loaded_asset(a, False)
print('GK FERTIG Fahrerbilder', n)
