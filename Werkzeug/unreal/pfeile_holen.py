# Holt die Pfeile für das Rennergebnis ins Projekt (vorher pfeile.ps1)
import unreal
for n in ('An','Aus','Maske','Winkel'):
    n='T_Pfeil_'+n; t=unreal.AssetImportTask(); t.filename=unreal.Paths.project_dir()+'Import/%s.png'%n; t.destination_path='/Game/Anzeige'; t.destination_name=n; t.automated=t.replace_existing=t.save=True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t]); x=unreal.load_asset('/Game/Anzeige/'+n)
    for k,v in dict(compression_settings=unreal.TextureCompressionSettings.TC_BC7,power_of_two_mode=unreal.TexturePowerOfTwoSetting.STRETCH_TO_POWER_OF_TWO,mip_gen_settings=unreal.TextureMipGenSettings.TMGS_SIMPLE_AVERAGE,lod_group=unreal.TextureGroup.TEXTUREGROUP_UI,srgb=True,never_stream=True,address_x=unreal.TextureAddress.TA_CLAMP,address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k,v)
    unreal.EditorAssetLibrary.save_loaded_asset(x); unreal.log('GK FERTIG %s %d x %d'%(n,x.blueprint_get_size_x(),x.blueprint_get_size_y()))
