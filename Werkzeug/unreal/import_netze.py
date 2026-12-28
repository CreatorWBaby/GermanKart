# Holt die GLB-Netze und PNG-Schilder aus "Import" ins Unreal-Projekt. Läuft ohne Editorfenster.
import unreal, os, sys, json, time
QUELLE = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), 'Import')
NUR = sys.argv[1:]
def log(*a): unreal.log('GK ' + ' '.join(str(x) for x in a))
def setze(o, name, wert):
    try: o.set_editor_property(name, wert)
    except Exception as e: log('fehlt', type(o).__name__, name, str(e)[:90])
def glb(datei, ziel, nanite):
    p = unreal.InterchangeGenericAssetsPipeline()
    setze(p, 'use_source_name_for_asset', False)
    m = p.get_editor_property('mesh_pipeline'); mp = p.get_editor_property('material_pipeline'); c = p.get_editor_property('common_meshes_properties')
    setze(mp, 'import_materials', False); setze(mp.get_editor_property('texture_pipeline'), 'import_textures', False)
    setze(m, 'build_nanite', nanite); setze(m, 'collision', False); setze(m, 'generate_lightmap_u_vs', False)
    setze(c, 'recompute_normals', False); setze(c, 'recompute_tangents', False); setze(c, 'use_full_precision_u_vs', True); setze(c, 'remove_degenerates', True)
    setze(c, 'vertex_color_import_option', unreal.InterchangeVertexColorImportOption.IVCIO_REPLACE)
    q = unreal.ImportAssetParameters(); q.set_editor_property('is_automated', True); q.set_editor_property('replace_existing', True)
    q.set_editor_property('override_pipelines', [unreal.SoftObjectPath(p.get_path_name())])
    man = unreal.InterchangeManager.get_interchange_manager_scripted(); quelle = unreal.InterchangeManager.create_source_data(os.path.join(QUELLE, datei)); t = time.time()
    ok = man.import_asset(ziel, quelle, q); log('import', datei, ok, round(time.time() - t, 1), 's')
    return [a for a in unreal.EditorAssetLibrary.list_assets(ziel, True)]
if __name__ == '__main__':
    kart = glb('KartBruno.glb', '/Game/Karts/Bruno', False)
    for a in kart:
        o = unreal.load_asset(a); 
        if isinstance(o, unreal.StaticMesh):
            b = o.get_bounding_box(); log(a, b.min, b.max, [str(s.material_slot_name) for s in o.static_materials], o.get_num_triangles(0))
        else: log(a, type(o).__name__)
    unreal.EditorAssetLibrary.save_directory('/Game')
    log('FERTIG')
