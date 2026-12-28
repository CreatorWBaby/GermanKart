# Holt die Gegner-Karts, die Item-Modelle, die Item-Kisten und die Bilder für die Anzeige ins Projekt.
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
        if not isinstance(o, unreal.StaticMesh): continue
        for i, s in enumerate(o.static_materials):
            m = MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', a, s.material_slot_name)
        n += 1
    return n
# Kiste: schillerndes Glas, dessen Farbe mit dem Blickwinkel wandert
b = MA.Bau('M_Kiste', blend_mode=unreal.BlendMode.BLEND_TRANSLUCENT, shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True, used_with_instanced_static_meshes=True); ic = b.n('PerInstanceCustomData3Vector', const_default_value=unreal.LinearColor(1, 1, 1, 1)); _, fr = MA.lichtwinkel(b); lp = b.n('LocalPosition'); zeit = b.n('Time')
form = '''float3 w=P/80;float3 a=abs(w);float mi=a.x+a.y+a.z-max(a.x,max(a.y,a.z))-min(a.x,min(a.y,a.z)),ed=smoothstep(.78,.95,mi),k=saturate(1-FR);float h=w.z*.3+(w.x-w.y)*.18+k*.4+T*.07;float3 re=.5+.5*cos(6.2832*(h+float3(0,.33,.67)));float s=frac((w.x+w.z*1.5+w.y)*.2-T*.3),st=smoothstep(0,.05,s)*smoothstep(.17,.1,s);'''
c = b.code(form + 'return lerp(C*1.1,re*re,.4)*.75+(ed*.45+st*.25)*(.4+.6*re);', [('P', lp), ('FR', fr), ('T', zeit), ('C', ic)], MA.F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR)
c = b.code(form + 'return saturate(.14+ed*.5+st*.12+pow(1-k,2)*.3);', [('P', lp), ('FR', fr), ('T', zeit)], MA.F1); b.aus(c, 'return', P.MP_OPACITY); KISTE = b.fertig()
for f in sorted(glob.glob(os.path.join(N.QUELLE, 'Kart[0-9]*.glb'))):
    n = os.path.splitext(os.path.basename(f))[0]; D = json.load(open(os.path.join(N.QUELLE, n + '.json'), encoding='utf8')); ORD = '/Game/Karts/' + n
    TX = bilder([d['tex'] for d in D['materialien'] if 'tex' in d], ORD + '/Bilder')
    for x in TX.values(): x.set_editor_property('address_x', unreal.TextureAddress.TA_CLAMP); x.set_editor_property('address_y', unreal.TextureAddress.TA_CLAMP)
    MI = MA.fassungen(D, ORD + '/Materialien', M, TX); N.glb(n + '.glb', ORD, True); log(n, zuweisen(ORD, MI))
D = json.load(open(os.path.join(N.QUELLE, 'Items.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Items/Materialien', M, {}); vorne = dict(MI)
L = MA.L; L.set_material_instance_vector_parameter_value(MI['welt_1'], 'Glut', unreal.LinearColor(.55, .22, .02, 1)); L.update_material_instance(MI['welt_1'])
N.glb('Items.glb', '/Game/Items', False); log('Items', zuweisen('/Game/Items', MI)); unreal.load_asset('/Game/Items/Items_Kiste').set_material(0, KISTE)
for n, x in bilder([os.path.splitext(os.path.basename(f))[0] for f in glob.glob(os.path.join(N.QUELLE, 'T_Item_*.png'))], '/Game/Anzeige').items():
    for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_EDITOR_ICON, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k, v)
auf = []
for n in ('box', 'use', 'schluck', 'schirm', 'rakete', 'fass', 'item', 'flash', 'zwerg', 'up', 'down'): t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, f'S_{n}.wav'); t.destination_path = '/Game/Klang'; t.destination_name = 'S_' + n; t.automated = True; t.replace_existing = True; t.save = True; auf.append(t)
AT.import_asset_tasks(auf)
for m in list(M.values()): MA.nutzen(m)
E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
