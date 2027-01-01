# Stellt je Strecke die Karte /Game/Strecken/<Name>/<Name> zusammen (GK_STRECKEN=Hafen,Spree): Netze, viele gleiche Dinge, Licht, Himmel, Nebel.
import unreal, os, sys, json, time, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_netze as N, materialien as MA
log = N.log; E = unreal.EditorAssetLibrary; L = MA.L; AT = MA.AT; t0 = time.time(); V = unreal.Vector
les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem); eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem); sds = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
def setz(o, **k):
    for n, v in k.items():
        try: o.set_editor_property(n, v)
        except Exception as e: log('fehlt', type(o).__name__, n, str(e)[:100])
def neu(kl, ort=V(0, 0, 0), dreh=unreal.Rotator(0, 0, 0), name=None):
    a = eas.spawn_actor_from_class(kl, ort, dreh); a.set_actor_label(name or kl.__name__); return a
def dazu(akt, kl, name):
    h = sds.k2_gather_subobject_data_for_instance(akt)[0]; q, grund = sds.add_new_subobject(unreal.AddNewSubobjectParams(parent_handle=h, new_class=kl)); sds.rename_subobject(q, unreal.Text(name))
    return unreal.SubobjectDataBlueprintFunctionLibrary.get_associated_object(sds.k2_find_subobject_data_from_handle(q))
# Fahnengruppen und Kurventafeln am Rand, innen an der Leitplanke
BUNT = [(.80, .03, .03), (1, .62, .02), (.02, .22, .72), (.02, .45, .14), (.85, .85, .85), (.55, .05, .45), (0, .45, .55)]
def rand(NAME, x, traeger):
    n, st, la = x['n'], x['step'], x['len']; zu = [False] * n; Z = random.Random(NAME); L_ = {}
    def sperre(a, b):
        for i in range(int(a / st), int(b / st) + 1): zu[i % n] = True
    for t in x.get('tunnels') or []: sperre(t['s'] - 6, t['s'] + t['len'] + 6)
    for t in x.get('waters') or []: sperre(t['s'] - 6, t['s'] + t['len'] + 6)
    for t in x.get('trains') or []: sperre(t['s'] - 9, t['s'] + 9)
    for t in x.get('ramps') or []: sperre(t['s'] - 4, t['s'] + t.get('len', 0) + 22)
    for t in x.get('abk') or []: sperre(t['s0'] - 14, t['s0'] + 14); sperre(t['s1'] - 14, t['s1'] + 14)
    if x.get('gap'): sperre(x['gap']['s0'] - 8, x['gap']['s1'] + 8)
    def ort(s, seite, innen, dreh, netz, farbe=None, gross=1.0):
        i = int(round(s / st)) % n
        if zu[i]: return
        d = seite * (x['hw'][i] + x['shoulder'] - innen); p = V((x['x'][i] - x['tz'][i] * d) * 100, (x['z'][i] + x['tx'][i] * d) * 100, x['y'][i] * 100); w = math.degrees(math.atan2(x['tz'][i], x['tx'][i])) + dreh
        L_.setdefault(netz, []).append((unreal.Transform(p, unreal.Rotator(roll=0, pitch=0, yaw=w), V(gross, gross, gross)), farbe or (1, 1, 1)))
    s = 34.0; seite = 1; g = 0
    while s < la - 20:
        art = g % 3; f = Z.sample(BUNT, 2)
        for j in range(5 if s > 40 else 7):
            for e in ((1, -1) if s < 40 else (seite,)): ort(s + j * 5.5, e, .45, 90 if e > 0 else -90, f'Fahne{art}', f[j % 2], 1 + .12 * (j % 2))
        s += 78 + Z.random() * 40; seite = -seite; g += 1
    s = 90.0
    while s < la - 30: # Tafeln außen in engen Kurven
        i = int(s / st) % n; k = x['k'][i]
        if abs(k) > .015: ort(s, -1 if k > 0 else 1, .55, 90 + (22 if k > 0 else -22), 'TafelR' if k > 0 else 'TafelL'); s += 8.5
        else: s += 3
    for netz, l in L_.items():
        m = unreal.load_asset('/Game/Rand/Rand_' + netz); c = dazu(traeger, unreal.InstancedStaticMeshComponent, 'Rand_' + netz); c.set_static_mesh(m); setz(c, mobility=unreal.ComponentMobility.STATIC, num_custom_data_floats=3); c.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION); c.add_instances([t for t, _ in l], False, True)
        for j, (_, f) in enumerate(l): [c.set_custom_data_value(j, q, f[q], False) for q in range(3)]
    log('Rand', {a: len(b) for a, b in L_.items()})
def bauen(NAME):
    ORD = '/Game/Strecken/' + NAME; D = json.load(open(os.path.join(N.QUELLE, NAME + '.json'), encoding='utf8')); TH = D['thema']; nacht = bool(TH.get('night')); kiez = NAME == 'Reeperbahn'
    KARTE = ORD + '/' + NAME
    if E.does_asset_exist(KARTE): les.load_level(KARTE); [eas.destroy_actor(a) for a in eas.get_all_level_actors() if not isinstance(a, (unreal.WorldSettings, unreal.Brush))]
    else: les.new_level(KARTE)
    for a in eas.get_all_level_actors(): a.tags = [t for t in a.tags if str(t) != 'GKWeit']  # frisch gebaut heißt noch nicht geweitet: danach immer weiten.py laufen lassen
    # Welt
    for z in D['zellen']:
        m = unreal.load_asset(f'{ORD}/Welt/{z}')
        if not m: log('Netz fehlt', z); continue
        a = neu(unreal.StaticMeshActor, name=z); c = a.static_mesh_component; c.set_static_mesh(m); setz(c, mobility=unreal.ComponentMobility.STATIC); c.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
        if z.startswith('W_'): setz(c, cast_shadow=False)
    # Bewegtes: das Spiel findet diese Akteure über die Marke mit dem Netznamen und fährt sie auf ihren Wegen (Daten/Reeperbahn_Bewegt.json)
    B = json.load(open(os.path.join(N.QUELLE, NAME + '_Bewegt.json'), encoding='utf8'))
    for b in B['teile']:
        m = unreal.load_asset(f"{ORD}/Bewegt/{b['netz']}")
        if not m: log('Bewegtes fehlt', b['netz']); continue
        T = b['t']; a = neu(unreal.StaticMeshActor, V(*T[0:3]), unreal.Quat(*T[3:7]).rotator(), b['netz']); a.set_actor_scale3d(V(*T[7:10])); c = a.static_mesh_component; setz(c, mobility=unreal.ComponentMobility.MOVABLE); c.set_static_mesh(m); c.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION); a.set_editor_property('tags', [b['netz']])
    traeger = neu(unreal.Actor, name='Dinge'); quelle = neu(unreal.Actor, name='Fontaene'); quelle.set_editor_property('tags', ['Fontaene']); zahl = 0
    # Zuschauer: die Plätze kommen aus der Strecke, die Menschen aus Menschen.glb. Nachbarn sehen nie gleich aus
    BEW = {m['name']: m['bewegt'] for m in D['materialien']}; Z = random.Random(7); PLATZ = [i['t'][j:j + 10] for i in D['instanzen'] if BEW.get(i['mat']) == 2 for j in range(0, len(i['t']), 10)]; WER = [[] for _ in range(16)]; steht = []
    STOFF = [(.035, .06, .14), (.30, .025, .035), (.10, .13, .06), (.46, .25, .035), (.09, .09, .105), (.02, .16, .19), (.55, .52, .46), (.16, .08, .045), (.25, .30, .38), (.012, .012, .016), (.42, .11, .03), (.16, .05, .17), (.05, .20, .42), (.36, .30, .22)]
    # Alle schauen zur Straße, auch an breiten Straßen und auf Brücken (die Höhe zählt mit). Fertige Karten dreht blick.py nach. Auf der Tribüne stehen dieselben Leute (Plätze aus Werkzeug/verkehr/tribuene.py)
    tr = os.path.join(N.QUELLE, NAME + '_Tribuene.json'); S_ = D['strecke']; TRIB = json.load(open(tr, encoding='utf8')) if os.path.exists(tr) else []; PLATZ += [[x * 100, z * 100, y * 100, 0, 0, 0, 1, 1, 1, 1] for x, y, z in TRIB]
    def hin(t):
        x, y, h = t[0] / 100, t[1] / 100, t[2] / 100; k = min(range(S_['n']), key=lambda k: (S_['x'][k] - x) ** 2 + (S_['z'][k] - y) ** 2 + 2.56 * (S_['y'][k] - h) ** 2); dx, dy = S_['x'][k] - x, S_['z'][k] - y
        w = math.atan2(dy, dx) - math.pi / 2; return [*t[0:3], 0, 0, math.sin(w / 2), math.cos(w / 2), *t[7:10]]
    PLATZ = list({(round(t[0] / 4), round(t[1] / 4), round(t[2] / 40)): t for t in PLATZ}.values()); PLATZ = [hin(t) for t in PLATZ] if S_.get('n') else PLATZ
    for t in PLATZ:
        nah = {w for x_, y_, w in steht if abs(x_ - t[0]) + abs(y_ - t[1]) < 900}; frei = [w for w in range(16) if w not in nah and (w < 14 or Z.random() < .6)] or list(range(14)); w = Z.choice(frei); steht.append((t[0], t[1], w)); WER[w].append((t, Z.choice(STOFF), 1.12 + Z.random() * .13, Z.uniform(-14, 14)))
    for w, leute in enumerate(WER):
        m = unreal.load_asset(f'/Game/Menschen/Menschen_{w}')
        if not m or not leute: continue
        c = dazu(traeger, unreal.InstancedStaticMeshComponent, f'Menschen_{w}'); c.set_static_mesh(m); setz(c, mobility=unreal.ComponentMobility.STATIC, num_custom_data_floats=3); c.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
        c.add_instances([unreal.Transform(V(*t[0:3]), unreal.MathLibrary.compose_rotators(unreal.Rotator(roll=0, pitch=0, yaw=dr), unreal.Quat(*t[3:7]).rotator()), V(g, g, g)) for t, f, g, dr in leute], False, True)
        for j, (t, f, g, dr) in enumerate(leute):
            for k in range(3): c.set_custom_data_value(j, k, f[k], False)
    log('Zuschauer', len(PLATZ), [len(q) for q in WER])
    for i in D['instanzen']:
        if BEW.get(i['mat']) == 2: continue
        m = unreal.load_asset(f"{ORD}/Dinge/{i['netz']}")
        if not m: log('Ding fehlt', i['netz']); continue
        c = dazu(quelle if i.get('fontaene') else traeger, unreal.InstancedStaticMeshComponent, i['netz']); c.set_static_mesh(m); setz(c, mobility=unreal.ComponentMobility.MOVABLE if i.get('fontaene') else unreal.ComponentMobility.STATIC); c.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION); T = i['t']; L_ = []
        for j in range(0, len(T), 10): q = unreal.Quat(*T[j + 3:j + 7]); L_.append(unreal.Transform(V(*T[j:j + 3]), q.rotator(), V(*T[j + 7:j + 10])))
        if i['f']: setz(c, num_custom_data_floats=3)
        c.add_instances(L_, False, True)
        for j, f in enumerate(i['f']): c.set_custom_data_value(j // 3, j % 3, f, False)
        if len(L_) > 5000: setz(c, cast_shadow=False)
        zahl += len(L_)
    log('Dinge', zahl, round(time.time() - t0))
    # Licht: Farben und Sonnenstand kommen aus dem Thema der Strecke
    sd = TH['sunDir']; md = V(sd[0], sd[2], sd[1]); lin = MA.linear; sf = lin(TH['sun']); mild = lambda c, z, k: tuple(a + (b - a) * k for a, b in zip(c, z)) if not nacht and not TH.get('abend') and c[0] > c[2] else c; sf = mild(sf, (1, 1, 1), .5); mx = max(sf); sb = unreal.Color(r=int(255 * (sf[0] / mx) ** (1 / 2.2)), g=int(255 * (sf[1] / mx) ** (1 / 2.2)), b=int(255 * (sf[2] / mx) ** (1 / 2.2)), a=255)
    sonne = neu(unreal.DirectionalLight, name='Mond' if nacht else 'Sonne'); s = sonne.light_component; sonne.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(md, V(0, 0, 0)), False)
    setz(s, mobility=unreal.ComponentMobility.MOVABLE, intensity=1.5 if kiez else 1.8 * TH.get('flut', 1) if nacht else 3.5 * TH.get('sunI', 1.05), light_color=unreal.Color(r=150, g=175, b=255, a=255) if kiez else sb, light_source_angle=.6, volumetric_scattering_intensity=.6, atmosphere_sun_light=False)
    x = D['strecke']; cx, cy = sum(x['x']) / x['n'] * 100, sum(x['z']) / x['n'] * 100
    HI = ORD + '/Materialien/MI_Himmel'; H = unreal.load_asset(HI) if E.does_asset_exist(HI) else AT.create_asset('MI_Himmel', ORD + '/Materialien', unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew()); L.set_material_instance_parent(H, unreal.load_asset('/Game/Materialien/' + ('M_Nachthimmel' if nacht else 'M_Taghimmel'))); vek = lambda n, v: L.set_material_instance_vector_parameter_value(H, n, unreal.LinearColor(*v, 1))
    if not kiez: vek('Oben', mild(lin(TH['sky'][0], .25 if nacht else .8), (.03, .19, .66), .75)); vek('Unten', mild(lin(TH['sky'][1], .22 if nacht else .78), (.34, .58, .86), .6)); vek('Sonne', (md.x, md.y, md.z))
    if not nacht: vek('Sonnenfarbe', sf); L.set_material_instance_scalar_parameter_value(H, 'Wolken', TH['wolken'] if 'wolken' in TH else .50 + .3 * (sum(map(ord, NAME)) % 10) / 10)
    L.update_material_instance(H); E.save_loaded_asset(H)
    dom = neu(unreal.StaticMeshActor, V(cx, cy, 0), name='Himmel'); c = dom.static_mesh_component; c.set_static_mesh(unreal.load_asset('/Engine/EngineSky/SM_SkySphere')); c.set_material(0, H); setz(c, mobility=unreal.ComponentMobility.MOVABLE, cast_shadow=False); c.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION); dom.set_actor_scale3d(V(400, 400, 400))
    sk = neu(unreal.SkyLight, name='Himmelslicht'); setz(sk.light_component, mobility=unreal.ComponentMobility.MOVABLE, real_time_capture=True, intensity=5.2 if kiez else 4.4 * TH.get('flut', 1) if nacht else 2.6 * TH.get('hemiI', 1.05), light_color=unreal.Color(255, 255, 255, 255) if nacht else unreal.Color(r=255, g=232, b=200, a=255))
    nb = neu(unreal.ExponentialHeightFog, V(cx, cy, -300), name='Dunst')
    if nacht: setz(nb.component, fog_density=.008, fog_height_falloff=.08, start_distance=4500.0, enable_volumetric_fog=True, volumetric_fog_scattering_distribution=.35, volumetric_fog_extinction_scale=1.2, volumetric_fog_distance=9000.0)
    else: setz(nb.component, fog_density=.0026 * TH.get('dunst', 1), fog_height_falloff=.03, start_distance=16000.0, fog_max_opacity=.55, fog_cutoff_distance=160000.0, enable_volumetric_fog=False)
    for prop in ('fog_inscattering_luminance', 'fog_inscattering_color'):
        try: nb.component.set_editor_property(prop, unreal.LinearColor(*((.030, .018, .075) if kiez else mild(lin(TH['fog'], .35 if nacht else .62), (.30, .44, .62), .42)), 1)); break
        except Exception: pass
    def punkt(sm, d=0):
        i = int(round(sm / x['step'])) % x['n']; return V((x['x'][i] - x['tz'][i] * d) * 100, (x['z'][i] + x['tx'][i] * d) * 100, x['y'][i] * 100), math.degrees(math.atan2(x['tz'][i], x['tx'][i]))
    # Bei Tag sind Tunnel, Säle und Stollen innen beleuchtet
    if not nacht or NAME in ('Zollverein', 'Denkmal', 'Luebeck'): # Werkhalle und Stollen brauchen auch nachts etwas Licht
        for t in x['tunnels']:
            for i in range(max(1, round(t['len'] / 17))):
              sl = t['s'] + (i + .5) * t['len'] / max(1, round(t['len'] / 17)); o, w = punkt(sl); gr = next((g for g in x.get('grate') or [] if 0 < sl - g['s'] < g['len']), None); j = int(sl / x['step']) % x['n']; stollen = t.get('style') == 'stollen'
              # Teilt eine Trennwand den Stollen, bekommt jeder Weg seine eigenen Lampen
              for e in ([(gr['d'] - gr['w'] - x['hw'][j]) / 2, (gr['d'] + gr['w'] + x['hw'][j]) / 2] if gr else [0]):
                a = neu(unreal.PointLight, V(o.x - x['tz'][j] * e * 100, o.y + x['tx'][j] * e * 100, o.z + (t['h'] - (3.4 if gr else 2.4)) * 100), name=f"Tunnel_{i}_{int(e)}"); setz(a.point_light_component, mobility=unreal.ComponentMobility.MOVABLE, intensity_units=unreal.LightUnits.CANDELAS, intensity=(170.0 if stollen else 190.0 if t.get('style') == 'marzipan' else 60.0) if nacht else 720.0 if t.get('style') == 'radstube' else 150.0, attenuation_radius=5200.0 if t.get('style') == 'radstube' else 2800.0, source_radius=50.0, light_color=unreal.Color(*{'vitriol': (235, 222, 120, 255), 'waben': (120, 205, 255, 255), 'stollen': (165, 216, 255, 255), 'marzipan': (178, 224, 255, 255), 'autodeck': (255, 250, 240, 255), 'grube': (140, 205, 255, 255)}.get(t.get('style'), (196, 230, 255, 255))), cast_shadows=False)
        # Führt die Strecke unter sich selbst durch, hängt unter der oberen Fahrbahn Licht. Kurze Brücken brauchen keins
        q = 15.0; m = int(x['len'] / q); P = [punkt(i * q)[0] for i in range(m)]; tief = [any((a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 900 ** 2 and 450 < b.z - a.z < 3000 for b in P) for a in P]
        for i in range(m):
            if tief[i] and (tief[i - 1] or tief[(i + 1) % m]): a = neu(unreal.PointLight, V(P[i].x, P[i].y, P[i].z + 440), name=f'Rampe_{i}'); setz(a.point_light_component, mobility=unreal.ComponentMobility.MOVABLE, intensity_units=unreal.LightUnits.CANDELAS, intensity=52.0 if kiez else 90.0, attenuation_radius=2600.0, source_radius=60.0, light_color=unreal.Color(r=255, g=214, b=170, a=255), cast_shadows=False)
        log('Licht unter Rampen', sum(tief))
    for i, p in enumerate(D['lichter']):
        f = p['farbe']; o = p['ort']; a = neu(unreal.PointLight, V(o[0], o[1], o[2] + 480), name=f'Licht_{i}'); c = a.point_light_component; mx = max(f) or 1
        setz(c, mobility=unreal.ComponentMobility.STATIONARY if False else unreal.ComponentMobility.MOVABLE, intensity_units=unreal.LightUnits.CANDELAS, intensity=42.0 * (p['radius'] / 20) ** 1.2, attenuation_radius=p['radius'] * 130.0, source_radius=60.0, light_color=unreal.LinearColor(f[0] / mx, f[1] / mx, f[2] / mx, 1).to_rgbe() if False else unreal.Color(r=int(255 * (f[0] / mx) ** (1 / 2.2)), g=int(255 * (f[1] / mx) ** (1 / 2.2)), b=int(255 * (f[2] / mx) ** (1 / 2.2)), a=255), volumetric_scattering_intensity=1.6, cast_shadows=True)
    pp = neu(unreal.PostProcessVolume, name='Bild'); pp.set_editor_property('unbound', True); st = pp.get_editor_property('settings')
    def bild(**k):
        for n, v in k.items():
            try: st.set_editor_property('override_' + n, True); st.set_editor_property(n, v)
            except Exception as e: log('Bild fehlt', n, str(e)[:90])
    bild(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_apply_physical_camera_exposure=False, auto_exposure_bias=1.3 if nacht else .32, bloom_intensity=.75 if nacht else .45, bloom_threshold=-1.0, motion_blur_amount=0.0, motion_blur_max=0.0, vignette_intensity=.28, lumen_scene_lighting_quality=1.0, lumen_final_gather_quality=1.0, lumen_max_trace_distance=20000.0, color_saturation=unreal.Vector4(1.08, 1.08, 1.08, 1), color_contrast=unreal.Vector4(1.02, 1.02, 1.02, 1), film_grain_intensity=0.0, scene_fringe_intensity=0.0)
    pp.set_editor_property('settings', st)
    o, w = punkt(x['len'] - 8); neu(unreal.PlayerStart, V(o.x, o.y, o.z + 100), unreal.Rotator(roll=0, pitch=0, yaw=w), 'Start')
    if not x.get('arena') and NAME != 'Kirmes': rand(NAME, x, traeger)
    # Kameras für Probebilder
    for i, sm in enumerate([x['len'] - 6] + [x['len'] * v for v in (.05, .22, .42, .6, .82)]):
        o, w = punkt(sm); k = neu(unreal.CameraActor, V(o.x, o.y, o.z + 330), unreal.Rotator(roll=0, pitch=-7, yaw=w), f'Probe{i}'); setz(k.camera_component, field_of_view=88.0, constrain_aspect_ratio=False)
    les.save_current_level(); E.save_directory(ORD, only_if_is_dirty=True); log(NAME, 'Akteure', len(eas.get_all_level_actors()), round(time.time() - t0))
if __name__ == '__main__':
    for n in os.environ.get('GK_STRECKEN', 'Reeperbahn').split(','): bauen(n)
    log('FERTIG')
