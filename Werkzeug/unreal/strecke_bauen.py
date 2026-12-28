# Holt Strecke und Kart ins Projekt und legt für jedes Material eine Fassung an. Welche Strecken: Umgebungsvariable GK_STRECKEN=Hafen,Spree. Die Grundmaterialien baut materialien.py. Mit GK_KART=1 wird auch Brunos Kart neu geholt.
import unreal, os, sys, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log = N.log; E = unreal.EditorAssetLibrary; AT = MA.AT; NAMEN = os.environ.get('GK_STRECKEN', 'Reeperbahn').split(',')
t0 = time.time(); KD = json.load(open(os.path.join(N.QUELLE, 'KartBruno.json'), encoding='utf8'))

def texturen(daten, ordner):
    aus, auf = {}, []
    kach = {d['tex']: d.get('kachel', 0) for d in daten['materialien'] if 'tex' in d}
    for n in kach:
        t = unreal.AssetImportTask(); t.filename = os.path.join(N.QUELLE, n + '.png'); t.destination_path = ordner; t.destination_name = n; t.automated = True; t.replace_existing = True; t.save = False; auf.append(t)
    AT.import_asset_tasks(auf)
    for n, k in kach.items():
        x = unreal.load_asset(f'{ordner}/{n}'); m = unreal.TextureAddress.TA_WRAP if k else unreal.TextureAddress.TA_CLAMP; x.set_editor_property('address_x', m); x.set_editor_property('address_y', m); x.set_editor_property('srgb', True); aus[n] = x
        x.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_SHARPEN2) if not k else None
    return aus
def zuweisen(ordner, MI, nanite=True):
    n = 0
    for a in E.list_assets(ordner, False):
        o = unreal.load_asset(a)
        if not isinstance(o, unreal.StaticMesh): continue
        for i, s in enumerate(o.static_materials):
            m = MI.get(str(s.material_slot_name)); 
            if m: o.set_material(i, m)
            else: log('ohne Material', a, s.material_slot_name)
        n += 1
    return n
M = MA.geladen()
if os.environ.get('GK_KART'):
    KT = texturen(KD, '/Game/Karts/Bruno/Bilder'); KM = MA.fassungen(KD, '/Game/Karts/Bruno/Materialien', M, KT); N.glb('KartBruno.glb', '/Game/Karts/Bruno', False); zuweisen('/Game/Karts/Bruno', KM); E.save_directory('/Game/Karts/Bruno', only_if_is_dirty=True)
for NAME in NAMEN:
    ORD = '/Game/Strecken/' + NAME; D = json.load(open(os.path.join(N.QUELLE, NAME + '.json'), encoding='utf8')); TX = texturen(D, ORD + '/Bilder'); MI = MA.fassungen(D, ORD + '/Materialien', M, TX)
    for o in ('Welt', 'Dinge', 'Bewegt'): E.delete_directory(f'{ORD}/{o}') # sonst bleiben alte Netze und Materialplätze übrig
    N.glb(NAME + '_Welt.glb', ORD + '/Welt', True); N.glb(NAME + '_Dinge.glb', ORD + '/Dinge', True); N.glb(NAME + '_Bewegt.glb', ORD + '/Bewegt', False); zuweisen(ORD + '/Bewegt', MI); log(NAME, 'Netze', zuweisen(ORD + '/Welt', MI), zuweisen(ORD + '/Dinge', MI), round(time.time() - t0))
    E.save_directory(ORD, only_if_is_dirty=True); log(NAME, 'gespeichert', round(time.time() - t0)); unreal.SystemLibrary.collect_garbage()
import karte
for NAME in NAMEN: karte.bauen(NAME)
log('FERTIG')
