# Holt die Zuschauer (Menschen.glb) ins Projekt. Danach karte.py laufen lassen, das stellt sie an die Strecke.
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
E = unreal.EditorAssetLibrary; M = {'welt2': MA.welt('M_Menge', 2)}
D = json.load(open(os.path.join(N.QUELLE, 'Menschen.json'), encoding='utf8')); MI = MA.fassungen(D, '/Game/Menschen/Materialien', M, {}); MA.L.set_material_instance_vector_parameter_value(MI['welt_0'], 'Glut', unreal.LinearColor(.16, .14, .15, 1)); MA.L.update_material_instance(MI['welt_0']); N.glb('Menschen.glb', '/Game/Menschen', True)
for a in E.list_assets('/Game/Menschen', False):
    o = unreal.load_asset(a)
    if isinstance(o, unreal.StaticMesh):
        for i, s in enumerate(o.static_materials): o.set_material(i, MI[str(s.material_slot_name)])
        N.log(a, o.get_bounding_box().max)
E.save_directory('/Game', only_if_is_dirty=True); N.log('FERTIG')
