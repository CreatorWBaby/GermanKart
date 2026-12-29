# Holt die Vorschaubilder der Streckenauswahl (Import/T_Vorschau_*.png) nach /Game/Anzeige.
import unreal, os, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N
auf = []
for f in glob.glob(os.path.join(N.QUELLE, 'T_Vorschau_*.png')):
    t = unreal.AssetImportTask(); t.filename = f; t.destination_path = '/Game/Anzeige'; t.destination_name = os.path.basename(f)[:-4]; t.replace_existing = True; t.automated = True; t.save = True; auf.append(t)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(auf)
for t in auf:
    a = unreal.load_asset('/Game/Anzeige/' + t.destination_name); a.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_DEFAULT); a.set_editor_property('srgb', True); a.set_editor_property('flip_green_channel', False); a.set_editor_property('never_stream', True); a.set_editor_property('lod_group', unreal.TextureGroup.TEXTUREGROUP_UI); a.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS); unreal.EditorAssetLibrary.save_loaded_asset(a)
N.log('FERTIG', len(auf))
