# Holt das SPX-Logo für den Startbildschirm ins Projekt
import unreal
t=unreal.AssetImportTask(); t.filename=unreal.Paths.project_dir()+'Import/T_Logo.png'; t.destination_path='/Game/Anzeige'; t.destination_name='T_Logo'; t.automated=t.replace_existing=t.save=True
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t]); x=unreal.load_asset('/Game/Anzeige/T_Logo')
for k,v in dict(compression_settings=unreal.TextureCompressionSettings.TC_EDITOR_ICON, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k,v)
unreal.EditorAssetLibrary.save_loaded_asset(x); unreal.log('GK FERTIG Logo %d x %d'%(x.blueprint_get_size_x(),x.blueprint_get_size_y()))
