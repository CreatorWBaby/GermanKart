# Holt alle Fahrer, Karts, Gepäckstücke und Reifen ins Projekt. Berufsfarbe und Lack stellt das Spiel je Kart über eigene Werte am Netz ein.
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log, E, AT = N.log, unreal.EditorAssetLibrary, MA.AT; ORD = '/Game/Fuhrpark'
MK = MA.welt('M_Kart', kart=True)
if '--nur-material' in os.environ.get('GK_WAS', ''): E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG'); sys.exit()
M = {k: unreal.load_asset('/Game/Materialien/' + n) for k, n in dict(schild='M_Schild', bild='M_Bild').items()}; M['welt0'] = M['weltz'] = MK
D = json.load(open(os.path.join(N.QUELLE, 'Fuhrpark.json'), encoding='utf8')); auf = []; T = [d['tex'] for d in D['materialien'] if 'tex' in d]
for f in T: t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, f + '.png'); t.destination_path = ORD + '/Bilder'; t.destination_name = f; t.automated = True; t.replace_existing = True; t.save = False; auf.append(t)
AT.import_asset_tasks(auf); TX = {f: unreal.load_asset(f'{ORD}/Bilder/{f}') for f in T}
for x in TX.values(): x.set_editor_property('address_x', unreal.TextureAddress.TA_CLAMP); x.set_editor_property('address_y', unreal.TextureAddress.TA_CLAMP)
for d in D['materialien']:
    if d['art'] == 'schild': d['kennzeichen'] = True
MI = MA.fassungen(D, ORD + '/Materialien', M, TX)
for d in D['materialien']:
    if d.get('kennzeichen'): MA.L.set_material_instance_scalar_parameter_value(MI[d['name']], 'Leuchtkraft', .5); MA.L.update_material_instance(MI[d['name']])
for t in ('Karts', 'Leute'): N.glb(f'Fuhrpark_{t}.glb', ORD, True)
n = 0
for a in E.list_assets(ORD, False):
    o = unreal.load_asset(a)
    if not isinstance(o, unreal.StaticMesh): continue
    for i, s in enumerate(o.static_materials):
        m = MI.get(str(s.material_slot_name)); o.set_material(i, m) if m else log('ohne Material', a, s.material_slot_name)
    n += 1
log('Netze', n, 'von', len(D['teile'])); E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
