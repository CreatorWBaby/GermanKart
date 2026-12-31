# Holt Import/T_SchriftGlatt.png nach /Game/Anzeige, mit denselben Einstellungen wie T_Schrift. Wird von schriftglatt.ps1 aufgerufen
import os, unreal
Q = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), 'Import')
t = unreal.AssetImportTask(); t.filename = os.path.join(Q, 'T_SchriftGlatt.png'); t.destination_path = '/Game/Anzeige'; t.destination_name = 'T_SchriftGlatt'; t.automated = True; t.replace_existing = True; t.save = False
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t]); a = unreal.load_asset('/Game/Anzeige/T_SchriftGlatt')
for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_BC7, mip_gen_settings=unreal.TextureMipGenSettings.TMGS_SIMPLE_AVERAGE, filter=unreal.TextureFilter.TF_TRILINEAR, max_texture_size=8192, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): a.set_editor_property(k, v)
print('GK FERTIG glatte Schrift', unreal.EditorAssetLibrary.save_loaded_asset(a, False))
