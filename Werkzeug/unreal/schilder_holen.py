# Holt die neu beschrifteten Schilder (Werkzeug/schilder/schilder.ps1) in die Strecken und den Fuhrpark, Einstellungen der Bilder bleiben.
import unreal, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N
E = unreal.EditorAssetLibrary; T = os.path.join(N.QUELLE, '..', 'Werkzeug', 'schilder', 'texte.txt'); auf = []; EIG = ('address_x', 'address_y', 'srgb', 'mip_gen_settings', 'compression_settings', 'lod_group'); alt = {}
for z in open(T, encoding='utf8'):
    n = 'T_' + z.split('=')[0]; o = n.split('_')[1]; ziel = '/Game/Fuhrpark/Bilder' if o == 'Fuhrpark' else f'/Game/Strecken/{o}/Bilder'; x = unreal.load_asset(f'{ziel}/{n}')
    if not x: N.log('fehlt', n); continue
    alt[f'{ziel}/{n}'] = {k: x.get_editor_property(k) for k in EIG}; t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, n + '.png'); t.destination_path = ziel; t.destination_name = n; t.automated = True; t.replace_existing = True; t.save = False; auf.append(t)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(auf)
for p, w in alt.items():
    x = unreal.load_asset(p); [x.set_editor_property(k, v) for k, v in w.items()]; E.save_loaded_asset(x)
N.log('FERTIG', len(auf))
