# Holt Fahnen und Kurventafeln (Import/Rand.glb, gebaut von Werkzeug/verkehr/rand.py) nach /Game/Rand. Danach karte.py laufen lassen.
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
E = unreal.EditorAssetLibrary; D = json.load(open(os.path.join(N.QUELLE, 'Rand.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Rand/Materialien', {'welt0': unreal.load_asset('/Game/Materialien/M_Welt'), 'welt4': unreal.load_asset('/Game/Materialien/M_Fahne')}, {})
for m in MI.values(): MA.L.set_material_instance_scalar_parameter_value(m, 'Nass', 0); MA.L.update_material_instance(m)
N.glb('Rand.glb', '/Game/Rand', True)
for a in E.list_assets('/Game/Rand', False):
    o = unreal.load_asset(a)
    if isinstance(o, unreal.StaticMesh): [o.set_material(i, MI[str(s.material_slot_name)]) for i, s in enumerate(o.static_materials)]; N.log(o.get_name(), o.get_bounding_box().max)
E.save_directory('/Game/Rand', only_if_is_dirty=False); N.log('FERTIG')
