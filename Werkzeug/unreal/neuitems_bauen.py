# Holt die Item-Modelle ab 0.10.1 (export.js neuitems) und ihre Bilder ins Projekt.
import unreal, os, sys, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log, E, AT, P = N.log, unreal.EditorAssetLibrary, MA.AT, MA.P
NAMEN = dict(welt0='M_Welt', welt1='M_Gras', welt2='M_Menge', welt3='M_Baum', welt4='M_Fahne', weltz='M_Welt2', schild='M_Schild', bild='M_Bild', leucht='M_Leucht', glas='M_Glas')
M = {}
for k, n in NAMEN.items():
    if E.does_asset_exist('/Game/Materialien/' + n): M[k] = unreal.load_asset('/Game/Materialien/' + n)
    else: log('Material fehlt', n)
def bilder(liste, ordner):
    auf = []
    for f in liste: t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, f + '.png'); t.destination_path = ordner; t.destination_name = f; t.automated = True; t.replace_existing = True; t.save = False; auf.append(t)
    AT.import_asset_tasks(auf); return {f: unreal.load_asset(f'{ordner}/{f}') for f in liste}
def zuweisen(ordner, MI):
    n = 0
    for a in E.list_assets(ordner, False):
        o = unreal.load_asset(a)
        if not isinstance(o, unreal.StaticMesh) or not o.get_name().startswith('Neu_'): continue
        for i, s in enumerate(o.static_materials):
            m = MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', a, s.material_slot_name)
        n += 1
    return n
D = json.load(open(os.path.join(N.QUELLE, 'Neu.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Items/NeuMaterialien', M, {})
N.glb('Neu.glb', '/Game/Items', False); log('Neu', zuweisen('/Game/Items', MI))
# Glanzhelm: Regenbogen, der über den Helm wandert und leuchtet
b = MA.Bau('M_Regenbogen', shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True)
lp = b.n('LocalPosition'); zeit = b.n('Time'); _, fr = MA.lichtwinkel(b)
c = b.code('float h=atan2(P.x,P.y)/6.2832+P.z/90+T*.9;float3 re=.5+.5*cos(6.2832*(h+float3(0,.67,.33)));float k=saturate(1-FR);float s=smoothstep(.9,1,sin((P.z*.12+P.x*.05)-T*7));return re*(1.5+pow(k,2)*2.5)+s*2.5;', [('P', lp), ('FR', fr), ('T', zeit)], MA.F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR)
bunt = b.fertig(); unreal.load_asset('/Game/Items/Neu_Glanzhelm').set_material(0, bunt)
for n, x in bilder([f'T_Item_{i}' for i in (1, 2, 5, 7, 8, 12)], '/Game/Anzeige').items():
    for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_EDITOR_ICON, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k, v)
t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, 'S_glanz.wav'); t.destination_path = '/Game/Klang'; t.destination_name = 'S_glanz'; t.automated = True; t.replace_existing = True; t.save = False; AT.import_asset_tasks([t])
for m in list(M.values()): MA.nutzen(m)
E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
