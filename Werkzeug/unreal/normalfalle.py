# Unreal hält bläuliche Bilder (Eis, Himmel, Wasser) beim Import für Reliefkarten und dreht dabei den Grünkanal um: Eis sieht dann aus wie Rasen.
# Sucht solche Bilder in allen Strecken und im Fuhrpark, dreht sie zurück und nennt sie.
import unreal
E = unreal.EditorAssetLibrary; n = z = 0
for w in ('/Game/Strecken', '/Game/Fuhrpark', '/Game/Anzeige'):
    for a in E.list_assets(w, True):
        if '/T_' not in a: continue
        t = unreal.load_asset(a)
        if not isinstance(t, unreal.Texture2D): continue
        n += 1
        if t.get_editor_property('flip_green_channel') or t.get_editor_property('lod_group') == unreal.TextureGroup.TEXTUREGROUP_WORLD_NORMAL_MAP:
            t.set_editor_property('flip_green_channel', False); t.set_editor_property('lod_group', unreal.TextureGroup.TEXTUREGROUP_WORLD); t.set_editor_property('srgb', True)
            if t.get_editor_property('compression_settings') == unreal.TextureCompressionSettings.TC_NORMALMAP: t.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_BC7)
            E.save_loaded_asset(t); z += 1; unreal.log('GK gedreht ' + a)
unreal.log(f'GK FERTIG {n} Bilder, {z} berichtigt')
