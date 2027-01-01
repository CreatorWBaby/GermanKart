# Dreht alle Zuschauer, die nicht zur Strecke schauen, zur Straße um und nimmt doppelte weg. Läuft auf fertigen, schon geweiteten Karten und darf mehrfach laufen.
# Welche Karten: Umgebungsvariable GK_STRECKEN=Hafen,Spree, sonst alle. GK_NUR_MESSEN=1 ändert nichts.
import unreal, os, sys, json, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N
WEIT = 1.25; GRENZE = 40; messen = bool(os.environ.get('GK_NUR_MESSEN')); fest = os.environ.get('GK_STRECKEN')
log = lambda *a: unreal.log('GK ' + ' '.join(str(x) for x in a))
LS = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem); AS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem); R = unreal.AssetRegistryHelpers.get_asset_registry()
alle = sorted(str(a.package_name) for a in R.get_assets_by_path('/Game/Strecken', recursive=True) if str(a.asset_class_path.asset_name) == 'World')
def naechste(S, x, y, z):  # Höhe zählt mit, sonst schaut man unter einer Brücke zur falschen Straße
    k = min(range(S['n']), key=lambda k: (S['x'][k] * WEIT - x) ** 2 + (S['z'][k] * WEIT - y) ** 2 + 4 * (S['y'][k] - z) ** 2); return S['x'][k] * WEIT - x, S['z'][k] * WEIT - y
for karte in alle:
    name = karte.rsplit('/', 1)[1]
    if fest and name not in fest.split(','): continue
    pfad = os.path.join(N.QUELLE, name + '.json')
    if not os.path.exists(pfad): log(name, 'ohne Daten'); continue
    S = json.load(open(pfad, encoding='utf8'))['strecke']
    if not S.get('n'): log(name, 'ohne Strecke'); continue
    LS.load_level(karte); akteure = AS.get_all_level_actors()
    if not any(str(t) == 'GKWeit' for a in akteure for t in a.tags): log(name, 'nicht geweitet, ausgelassen'); continue
    zahl = falsch = nah = danach = doppelt = 0; da = set(); Z = random.Random(11)
    for a in akteure:
        for c in a.get_components_by_class(unreal.InstancedStaticMeshComponent):
            if not c.static_mesh or not c.static_mesh.get_name().startswith('Menschen_'): continue
            weg = []
            for i in range(c.get_instance_count()):
                t = c.get_instance_transform(i, True); p = t.translation; ort = (round(p.x / 5), round(p.y / 5), round(p.z / 40))
                if ort in da: weg.append(i); continue
                da.add(ort); zahl += 1; dx, dy = naechste(S, p.x / 100, p.y / 100, p.z / 100); soll = math.degrees(math.atan2(dy, dx)) - 90; ist = t.rotation.rotator().yaw; ab = abs((ist - soll + 180) % 360 - 180)
                if ab <= GRENZE: continue
                falsch += 1; nah += math.hypot(dx, dy) < 40
                if messen: continue
                t.rotation = unreal.Rotator(roll=0, pitch=0, yaw=soll + Z.uniform(-14, 14)).quaternion(); c.update_instance_transform(i, t, True, False, True)
                danach += abs((c.get_instance_transform(i, True).rotation.rotator().yaw - soll + 180) % 360 - 180) > GRENZE
            doppelt += len(weg)
            if weg and not messen:
                for i in reversed(weg): c.remove_instance(i)
    if not messen and (falsch or doppelt): LS.save_current_level()
    log(name, 'Zuschauer', zahl, 'falsch herum', falsch, 'davon näher als 40 m', nah, 'doppelt', doppelt, 'danach falsch', '-' if messen else danach)
log('FERTIG')
