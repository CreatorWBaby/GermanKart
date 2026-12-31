# Holt die neun Reifenarten ins Projekt (export.js reifen)
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log, E = N.log, unreal.EditorAssetLibrary; O = '/Game/Fuhrpark/Reifen'
M = {k: unreal.load_asset('/Game/Materialien/' + n) for k, n in dict(schild='M_Schild', bild='M_Bild').items()}; M['welt0'] = M['weltz'] = unreal.load_asset('/Game/Materialien/M_Kart')
D = json.load(open(os.path.join(N.QUELLE, 'Reifen.json'), encoding='utf8')); TX = {}
for d in D['materialien']:
    if 'tex' in d: t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, d['tex'] + '.png'); t.destination_path = O; t.destination_name = d['tex']; t.automated = True; t.replace_existing = True; t.save = False; MA.AT.import_asset_tasks([t]); TX[d['tex']] = unreal.load_asset(f"{O}/{d['tex']}")
MI = MA.fassungen(D, O + '/Materialien', M, TX); N.glb('Reifen.glb', O, True); n = 0
for a in E.list_assets(O, False):
    o = unreal.load_asset(a)
    if not isinstance(o, unreal.StaticMesh): continue
    n += 1; log(o.get_name(), o.get_num_triangles(0), 'Dreiecke')
    for i, s in enumerate(o.static_materials):
        m = MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', a, s.material_slot_name)
log('Reifen', n, 'von', len(D['teile'])); E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
