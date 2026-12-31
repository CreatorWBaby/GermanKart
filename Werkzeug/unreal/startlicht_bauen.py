# Holt das Startlicht des Marienkäfers (export.js startlicht) ins Projekt.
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
D = json.load(open(os.path.join(N.QUELLE, 'Licht.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Start/Materialien', M, {})
N.glb('Licht.glb', '/Game/Start', False); log('Licht', zuweisen('/Game/Start', MI))
for m in list(M.values()): MA.nutzen(m)
E.save_directory('/Game', only_if_is_dirty=True); log('FERTIG')
