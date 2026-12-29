# Holt Umleitungsschild, Kuckucksuhr, Strafzettel, Herzen, Krone, Kehrmaschine, Flaggen und Käfer samt Bildern und Klängen ins Projekt.
import unreal, os, sys, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log, E, AT = N.log, unreal.EditorAssetLibrary, MA.AT
NAMEN = dict(welt0='M_Welt', welt1='M_Gras', welt2='M_Menge', welt3='M_Baum', welt4='M_Fahne', weltz='M_Welt2', schild='M_Schild', bild='M_Bild', leucht='M_Leucht', glas='M_Glas')
M = {k: unreal.load_asset('/Game/Materialien/' + n) for k, n in NAMEN.items() if E.does_asset_exist('/Game/Materialien/' + n)}
def holen(namen, ordner):
    auf = []
    for datei in namen: t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, datei); t.destination_path = ordner; t.destination_name = os.path.splitext(datei)[0]; t.automated = True; t.replace_existing = True; t.save = True; auf.append(t)
    AT.import_asset_tasks(auf)
D = json.load(open(os.path.join(N.QUELLE, 'Sonder.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Sonder/Materialien', M, {})
N.glb('Sonder.glb', '/Game/Sonder', False); n = 0
for a in E.list_assets('/Game/Sonder', False):
    o = unreal.load_asset(a)
    if not isinstance(o, unreal.StaticMesh): continue
    for i, s in enumerate(o.static_materials):
        m = MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', a, s.material_slot_name)
    b = o.get_bounding_box(); log('Netz', o.get_name(), [round(x) for x in b.min.to_tuple()], [round(x) for x in b.max.to_tuple()]); n += 1
log('Netze', n, 'von', len(D['teile']))
B = [f'T_Item_{i}.png' for i in (3, 9, 10, 12)] + [os.path.basename(f) for f in glob.glob(os.path.join(N.QUELLE, 'T_Zeichen_*.png'))]; holen(B, '/Game/Anzeige')
for f in B:
    x = unreal.load_asset('/Game/Anzeige/' + f[:-4])
    for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_EDITOR_ICON, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k, v)
holen([f'S_{n}.wav' for n in ('seil', 'bug', 'knall', 'gib', 'tick', 'tack', 'wirr', 'zettel', 'stempel', 'erfolg', 'kehr', 'piep', 'herz', 'herzweg', 'gold', 'goldda', 'move', 'ok', 'back', 'win', 'end', 'ehrung', 'last', 'schritt0', 'roul0', 'roul1', 'roul2', 'roul3', 'roul4', 'hafen', 'stadt', 'nacht', 'berge', 'zeche', 'leute', 'jubel', 'kirmes', 'wald', 'platz', 'tunnel', 'Musik_Dom', 'Musik_Drachenfels', 'Musik_Heidelberg', 'Musik_Titisee', 'Musik_Fernsehturm', 'Musik_Skyline', 'Musik_Saalburg', 'Musik_Wilhelmshoehe', 'Musik_Menue', 'Musik_Kirmes') + tuple(f'{a}{i}a' for a in ('boxer', 'trecker', 'acht', 'strom') for i in range(5))], '/Game/Klang')
# Geist im Zeitrennen: durchscheinendes blaues Kart, am Rand heller
b = MA.Bau('M_Geist', blend_mode=unreal.BlendMode.BLEND_TRANSLUCENT, shading_model=unreal.MaterialShadingModel.MSM_UNLIT); _, fr = MA.lichtwinkel(b)
c = b.code('return lerp(float3(.05,.28,.9),float3(.6,.9,1),saturate(FR*1.4))*.9;', [('FR', fr)], MA.F3); b.aus(c, 'return', MA.P.MP_EMISSIVE_COLOR); c = b.code('return saturate(.16+FR*.7);', [('FR', fr)], MA.F1); b.aus(c, 'return', MA.P.MP_OPACITY); b.fertig()
for m in list(M.values()): MA.nutzen(m)
E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
