# Holt Gewitterwolke, Blitz, das Item-Bild, den Donner und die Köpfe für den Glanzhelm ins Projekt (export.js wetter und helmkoepfe, klaenge.py)
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log, E, AT, P = N.log, unreal.EditorAssetLibrary, MA.AT, MA.P
def holen(datei, ordner, name): t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, datei); t.destination_path = ordner; t.destination_name = name; t.automated = True; t.replace_existing = True; t.save = False; AT.import_asset_tasks([t]); return unreal.load_asset(f'{ordner}/{name}')
# Köpfe: dieselben Grundmaterialien wie im Fuhrpark
M = {k: unreal.load_asset('/Game/Materialien/' + n) for k, n in dict(schild='M_Schild', bild='M_Bild').items()}; M['welt0'] = M['weltz'] = unreal.load_asset('/Game/Materialien/M_Kart')
D = json.load(open(os.path.join(N.QUELLE, 'Helmkopf.json'), encoding='utf8')); O = '/Game/Fuhrpark/Helm'
TX = {d['tex']: holen(d['tex'] + '.png', O, d['tex']) for d in D['materialien'] if 'tex' in d}; MI = MA.fassungen(D, O + '/Materialien', M, TX); N.glb('Helmkopf.glb', O, True); n = 0
for a in E.list_assets(O, False):
    o = unreal.load_asset(a)
    if not isinstance(o, unreal.StaticMesh): continue
    n += 1
    for i, s in enumerate(o.static_materials):
        m = MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', a, s.material_slot_name)
log('Helmköpfe', n, 'von', len(D['teile']))
N.glb('Wetter.glb', '/Game/Items', False)
# Blitz: weißglühender Kern, violetter Saum, zuckende Helligkeit
b = MA.Bau('M_Blitzschlag', shading_model=unreal.MaterialShadingModel.MSM_UNLIT); lp = b.n('LocalPosition'); zeit = b.n('Time'); _, fr = MA.lichtwinkel(b)
c = b.code('float z=.65+.35*sin(P.z*.045-T*70)*sin(T*47+P.z*.011);float k=saturate(FR*1.15);return lerp(float3(5,6.5,9),float3(1.6,.55,7),k)*z*2.2;', [('P', lp), ('FR', fr), ('T', zeit)], MA.F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); blitz = b.fertig()
# Wolke: quellende Schwaden, oben heller, innen wetterleuchtet es
b = MA.Bau('M_Gewitterwolke'); lp = b.n('LocalPosition'); zeit = b.n('Time'); _, fr = MA.lichtwinkel(b)
c = b.code('float3 q=P*.045;float n=0,a=.5;for(int i=0;i<4;i++){n+=a*(.5+.5*sin(q.x+1.7*sin(q.y*1.3+T*.5))*sin(q.y*1.1+1.3*sin(q.z*1.2))*sin(q.z+1.5*sin(q.x*.9-T*.4)));q=q.yzx*2.03+float3(3.1,1.7,5.3);a*=.5;}float h=saturate(P.z/90+.45);float w=pow(saturate(sin(T*9)*sin(T*23+1)),3);float3 f=lerp(float3(.022,.022,.055),float3(.2,.21,.33),saturate(n*.85+h*.45-.2));G=float3(.55,.35,2.6)*(w*pow(saturate(1-n),2)*5+pow(saturate(FR),3)*.12);return f;', [('P', lp), ('FR', fr), ('T', zeit)], MA.F3, [('G', MA.F3)])
b.aus(c, 'return', P.MP_BASE_COLOR); b.aus(c, 'G', P.MP_EMISSIVE_COLOR); r = b.n('Constant', r=.95); b.aus(r, '', P.MP_ROUGHNESS); wolke = b.fertig()
for k, m in dict(Blitz=blitz, Wolke=wolke).items():
    o = unreal.load_asset('/Game/Items/Wetter_' + k)
    for i in range(len(o.static_materials)): o.set_material(i, m)
    log(k, o.get_bounding_box())
x = holen('T_Item_12.png', '/Game/Anzeige', 'T_Item_12')
for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_EDITOR_ICON, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): x.set_editor_property(k, v)
for n in ('donner', 'grollen'): log(n, holen(f'S_{n}.wav', '/Game/Klang', 'S_' + n) is not None)
for m in list(M.values()): MA.nutzen(m)
E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
