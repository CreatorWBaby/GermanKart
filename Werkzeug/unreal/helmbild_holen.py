# Holt Helmvorschau und Platzziffern ins Projekt (vorher helmbild.ps1)
import unreal
K=unreal.TextureCompressionSettings; Z=unreal.TexturePowerOfTwoSetting.STRETCH_TO_POWER_OF_TWO
L={'T_Item_5':dict(compression_settings=K.TC_EDITOR_ICON),'T_Helmfolge':dict(compression_settings=K.TC_BC7,mip_gen_settings=unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)}
for i in (1,2,3):
    for n in ('T_Platz_%d'%i,'T_Platz_%d_Maske'%i): L[n]=dict(compression_settings=K.TC_BC7,power_of_two_mode=Z,mip_gen_settings=unreal.TextureMipGenSettings.TMGS_SIMPLE_AVERAGE)
for n,w in L.items():
    t=unreal.AssetImportTask(); t.filename=unreal.Paths.project_dir()+'Import/%s.png'%n; t.destination_path='/Game/Anzeige'; t.destination_name=n; t.automated=t.replace_existing=t.save=True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t]); x=unreal.load_asset('/Game/Anzeige/'+n)
    for k,v in dict(w,lod_group=unreal.TextureGroup.TEXTUREGROUP_UI,srgb=True,never_stream=True,address_x=unreal.TextureAddress.TA_CLAMP,address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k,v)
    unreal.EditorAssetLibrary.save_loaded_asset(x); unreal.log('GK FERTIG %s %d x %d'%(n,x.blueprint_get_size_x(),x.blueprint_get_size_y()))
