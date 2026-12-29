# Setzt auf allen Strecken das Regenbogen-Material auf die Schubfelder, ohne die Strecken neu zu bauen. GK_STRECKEN=A,B oder alle
import unreal, json, glob, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import materialien as m
W = unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()); S = m.schub(); n = 0
for f in glob.glob(W + '/Import/*.json'):
    d = json.load(open(f, encoding='utf8')); name = os.path.basename(f)[:-5]
    if not isinstance(d, dict) or 'materialien' not in d: continue
    tag = d.get('thema') is not None and not d['thema'].get('night')
    for q in d['materialien']:
        if not m.istschub(q): continue
        for o in (f'/Game/Strecken/{name}/Material', f'/Game/Strecken/{name}', f'/Game/Strecken/{name}/Materialien'):
            z = f"{o}/MI_{q['name']}"
            if m.E.does_asset_exist(z): mi = unreal.load_asset(z); m.L.set_material_instance_parent(mi, S); m.L.set_material_instance_scalar_parameter_value(mi, 'Leuchtkraft', .42 if tag else .8); m.L.update_material_instance(mi); m.E.save_loaded_asset(mi); n += 1; m.log('Schubfeld', z)
m.log('FERTIG', n)
