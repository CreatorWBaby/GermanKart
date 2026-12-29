# Holt die Fahrzeuge (Import/Verkehr.glb, gebaut von Werkzeug/verkehr/autos.py) nach /Game/Verkehr.
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
E = unreal.EditorAssetLibrary; D = json.load(open(os.path.join(N.QUELLE, 'Verkehr.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Verkehr/Materialien', {'welt0': unreal.load_asset('/Game/Materialien/M_Welt')}, {})
MA.L.set_material_instance_scalar_parameter_value(MI['welt_0'], 'Leuchtkraft', 3.0); MA.L.set_material_instance_scalar_parameter_value(MI['welt_0'], 'Nass', 0); MA.L.update_material_instance(MI['welt_0'])
N.glb('Verkehr.glb', '/Game/Verkehr', True)
for a in E.list_assets('/Game/Verkehr', False):
    o = unreal.load_asset(a)
    if isinstance(o, unreal.StaticMesh): [o.set_material(i, MI['welt_0']) for i in range(len(o.static_materials))]; N.log(o.get_name(), o.get_bounding_box().max)
E.save_directory('/Game/Verkehr', only_if_is_dirty=False); N.log('FERTIG')
