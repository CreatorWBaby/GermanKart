# Holt Nitroflasche, Magnet und Magnetfeld (export.js kraftitems), ihre Bilder und Klänge (klaenge.py) ins Projekt. Kaffeebecher und Seil fallen weg
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log, E, AT, P = N.log, unreal.EditorAssetLibrary, MA.AT, MA.P
NAMEN = dict(welt0='M_Welt', welt1='M_Gras', welt2='M_Menge', welt3='M_Baum', welt4='M_Fahne', weltz='M_Welt2', schild='M_Schild', bild='M_Bild', leucht='M_Leucht', glas='M_Glas')
M = {k: unreal.load_asset('/Game/Materialien/' + n) for k, n in NAMEN.items() if E.does_asset_exist('/Game/Materialien/' + n)}
def holen(datei, ordner): n = os.path.splitext(datei)[0]; t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, datei); t.destination_path = ordner; t.destination_name = n; t.automated = True; t.replace_existing = True; t.save = False; AT.import_asset_tasks([t]); return unreal.load_asset(f'{ordner}/{n}')
D = json.load(open(os.path.join(N.QUELLE, 'Kraft.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Items/KraftMaterialien', M, {}); N.glb('Kraft.glb', '/Game/Items', False)
# Feldlinien: rot vom einen, blau vom anderen Pol, helle Wellen laufen zum Magneten hin
b = MA.Bau('M_Magnetfeld', blend_mode=unreal.BlendMode.BLEND_ADDITIVE, shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True); lp = b.n('LocalPosition'); zeit = b.n('Time'); _, fr = MA.lichtwinkel(b)
c = b.code('float u=saturate(P.y/100);float w=pow(.5+.5*sin(6.2832*(u*7+T*3.4)),5),f=.75+.25*sin(T*61+u*40);float3 c=lerp(float3(1,.06,.04),float3(.05,.3,1),smoothstep(-12,12,P.x*(1-u)+sin(u*9+T*5)*14*u));return (c*(1.1+7*w)+w*w*float3(.7,.9,1)*2)*f*smoothstep(0,.05,u)*smoothstep(1,.85,u)*(.55+.45*saturate(1-FR));', [('P', lp), ('FR', fr), ('T', zeit)], MA.F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); feld = b.fertig()
for n in ('Nitro', 'Magnet', 'Feld'):
    o = unreal.load_asset('/Game/Items/Kraft_' + n)
    for i, s in enumerate(o.static_materials):
        m = feld if n == 'Feld' else MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', n, s.material_slot_name)
    b = o.get_bounding_box(); log('Netz', n, [round(x) for x in b.min.to_tuple()], [round(x) for x in b.max.to_tuple()])
for n in ('T_Item_3', 'T_Item_11'):
    x = holen(n + '.png', '/Game/Anzeige')
    for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_EDITOR_ICON, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k, v)
for m in list(M.values()): MA.nutzen(m)
E.save_directory('/Game', only_if_is_dirty=True)
for a in ('Items/Items_Kaffee', 'Sonder/Sonder_Seil', 'Klang/S_schluck', 'Klang/S_schub_kaffee', 'Klang/S_seil'):
    if E.does_asset_exist('/Game/' + a): log('weg', a, E.find_package_referencers_for_asset('/Game/' + a), E.delete_asset('/Game/' + a))
log('FERTIG')
