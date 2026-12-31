# Streckt alle Streckenkarten in der Fläche um WEIT (wie GK::WEIT im Spiel). Höhen bleiben. Jede Karte bekommt eine Marke, damit nichts doppelt wächst.
# Welche Karten: Umgebungsvariable GK_STRECKEN=Hafen,Spree, sonst alle unter /Game/Strecken.
import unreal, os
WEIT = 1.25
log = lambda *a: unreal.log('GK ' + ' '.join(str(x) for x in a))
E = unreal.EditorAssetLibrary; LS = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem); AS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
def breit(netz):  # große oder an Weltkoordinaten gebaute Netze wachsen mit, kleine bewegliche Dinge behalten ihre Größe
    b = netz.get_bounds(); o, e = b.origin, b.box_extent
    return (o.x ** 2 + o.y ** 2) ** .5 > 1500 or (e.x ** 2 + e.y ** 2) ** .5 > 700
def karten():
    fest = os.environ.get('GK_STRECKEN')
    R = unreal.AssetRegistryHelpers.get_asset_registry(); alle = [str(a.package_name) for a in R.get_assets_by_path('/Game/Strecken', recursive=True) if str(a.asset_class_path.asset_name) == 'World']
    return [k for k in alle if not fest or k.rsplit('/', 1)[1] in fest.split(',')]
for karte in karten():
    LS.load_level(karte); alle = AS.get_all_level_actors()
    if any(str(t) == 'GKWeit' for a in alle for t in a.tags): log(karte, 'schon geweitet'); continue
    n = m = 0; marke = None
    for a in alle:
        if a.get_attach_parent_actor(): continue
        l = a.get_actor_location(); a.set_actor_location(unreal.Vector(l.x * WEIT, l.y * WEIT, l.z), False, False); n += 1
        inst = a.get_components_by_class(unreal.InstancedStaticMeshComponent)
        if inst:
            for c in inst:
                netz = c.static_mesh
                if not netz: continue
                gross = breit(netz)
                for i in range(c.get_instance_count()):
                    t = c.get_instance_transform(i, True); p = t.translation; s = t.scale3d
                    # die Lage des Akteurs ist schon gewachsen: Weltlage aus der alten berechnen
                    wx, wy = (p.x - (l.x * WEIT - l.x)) * WEIT, (p.y - (l.y * WEIT - l.y)) * WEIT
                    t.translation = unreal.Vector(wx, wy, p.z)
                    if gross: t.scale3d = unreal.Vector(s.x * WEIT, s.y * WEIT, s.z)
                    c.update_instance_transform(i, t, True, False, True); m += 1
        else:
            netze = [c.static_mesh for c in a.get_components_by_class(unreal.StaticMeshComponent) if c.static_mesh]
            if netze and any(breit(x) for x in netze): s = a.get_actor_scale3d(); a.set_actor_scale3d(unreal.Vector(s.x * WEIT, s.y * WEIT, s.z))
        if marke is None: marke = a
    if marke: marke.tags = list(marke.tags) + [unreal.Name('GKWeit')]
    LS.save_current_level(); log(karte, 'Akteure', n, 'Instanzen', m)
log('FERTIG')
