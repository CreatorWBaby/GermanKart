# Funken, Rauch, Reifenspuren, Tempostreifen, Klänge, Schrift und Datendateien.
import unreal, os, sys, json, glob, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import materialien as MA, import_netze as N
L, E, P, AT, log = MA.L, MA.E, MA.P, MA.AT, MA.log; F1, F3 = MA.F1, MA.F3
def eigen(b): return b.n('PerInstanceCustomData3Vector', const_default_value=unreal.LinearColor(1, 1, 1, 1)), b.n('PerInstanceCustomData', data_index=3, const_default_value=1.0)
AN = dict(used_with_instanced_static_meshes=True); U = unreal.MaterialShadingModel.MSM_UNLIT; B = unreal.BlendMode
b = MA.Bau('M_Funke', blend_mode=B.BLEND_ADDITIVE, shading_model=U, **AN); c3, a = eigen(b); _, fr = MA.lichtwinkel(b)
c = b.code('float k=saturate(1-FR);return (C*k+max(C.r,max(C.g,C.b))*.5*pow(k,6))*A;', [('C', c3), ('A', a), ('FR', fr)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
# Funkenflug beim Driften: Strich mit weißem Kern und weichem Hof, Lichtfleck auf der Straße, Schein am Reifen
b = MA.Bau('M_Glut', blend_mode=B.BLEND_ADDITIVE, shading_model=U, translucency_pass=unreal.MaterialTranslucencyPass.MTP_AFTER_MOTION_BLUR, two_sided=True, **AN); c3, a = eigen(b); uv = b.n('TextureCoordinate'); heiss = b.n('PerInstanceCustomData', data_index=4, const_default_value=1.0); art = b.n('PerInstanceCustomData', data_index=5, const_default_value=0.0); tf = b.n('DepthFade', opacity_default=1.0, fade_distance_default=14.0); zeit = b.n('Time')
c = b.code('''float m=max(C.r,max(C.g,C.b));if(MO>1.5){float2 q=UV*2-1;float r=length(q),w=atan2(q.y,q.x);float s=pow(saturate(.5+.5*sin(w*5+T*23)),9)*.6+pow(saturate(.5+.5*sin(w*7-T*31)),12)*.5;float k=pow(saturate(1-r),4);return (C*(k*3+s*pow(saturate(1-r),2.6)*2.2)+lerp(C,m,.8)*pow(saturate(1-r*2.6),3)*5)*A*DF;}
if(MO>.5){float r=length(UV*2-1);return C*pow(saturate(1-r),2.4)*A;}
float x=UV.x,y=abs(UV.y*2-1);float b=max(.001,(.03+.25*pow(x,1.6))*sqrt(saturate((1-x)*5.5)));float kern=smoothstep(b,b*.2,y)*pow(x,1.7),hof=pow(saturate(1-y),2.6)*pow(x,2.2)*smoothstep(1.,.72,x);
return (lerp(C,float3(1,.93,.8)*m,H*H*.7)*kern*(2.2+5*H*H)+C*hof*1.5)*A*DF;''', [('C', c3), ('A', a), ('UV', uv), ('H', heiss), ('MO', art), ('DF', tf), ('T', zeit)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
b = MA.Bau('M_Rauch', blend_mode=B.BLEND_TRANSLUCENT, translucency_lighting_mode=unreal.TranslucencyLightingMode.TLM_VOLUMETRIC_NON_DIRECTIONAL, **AN); c3, a = eigen(b); _, fr = MA.lichtwinkel(b); wp = b.n('WorldPosition')
c = b.code('float k=saturate(1-FR);return A*k*k*(.45+.9*g.fb(WP.xy*.03+WP.z*.021));', [('A', a), ('FR', fr), ('WP', wp)], F1); b.aus(c3, '', P.MP_BASE_COLOR); b.aus(c, 'return', P.MP_OPACITY); b.aus(b.zahl('Rau', 1), '', P.MP_ROUGHNESS); b.fertig()
# Gischt: dichte weiße Tropfen. Schaum: flache, ausgefranste Flecken auf dem Wasser
b = MA.Bau('M_Gischt', blend_mode=B.BLEND_TRANSLUCENT, translucency_lighting_mode=unreal.TranslucencyLightingMode.TLM_VOLUMETRIC_NON_DIRECTIONAL, **AN); c3, a = eigen(b); _, fr = MA.lichtwinkel(b); wp = b.n('WorldPosition')
c = b.code('float k=saturate(1-FR);float n=g.fb(WP.xy*.075+WP.z*.06),p=smoothstep(.36,.66,n+.34*g.vn(WP.yz*.31+WP.x*.27));return saturate(A*.8*smoothstep(.10,.92,k)*lerp(.3,1.1,p))*smoothstep(150,480,TI);', [('A', a), ('FR', fr), ('WP', wp), ('TI', b.n('PixelDepth'))], F1); b.aus(c3, '', P.MP_BASE_COLOR); b.aus(c, 'return', P.MP_OPACITY); hell = b.code('return C*.45;', [('C', c3)], F3); b.aus(hell, 'return', P.MP_EMISSIVE_COLOR); b.aus(b.zahl('Rau', .7), '', P.MP_ROUGHNESS); b.fertig()
b = MA.Bau('M_Schaum', blend_mode=B.BLEND_TRANSLUCENT, translucency_lighting_mode=unreal.TranslucencyLightingMode.TLM_VOLUMETRIC_NON_DIRECTIONAL, two_sided=True, **AN); c3, a = eigen(b); uv = b.n('TextureCoordinate'); wp = b.n('WorldPosition')
c = b.code('float r=length(UV-.5)*2;float2 q=WP.xy*.01;float n=g.fb(q*2.2);float z=smoothstep(.16,.02,g.riss(q*3.4+n*1.4)),f=smoothstep(.05,.0,g.riss(q*9.+n*3.)),bl=smoothstep(.42,.68,g.fb(q*6.3));return saturate(A*1.15*smoothstep(1.,.3,r+(n-.5)*1.1)*saturate(z*.85+f*.45+bl*.55*A));', [('A', a), ('UV', uv), ('WP', wp)], F1); b.aus(c3, '', P.MP_BASE_COLOR); b.aus(c, 'return', P.MP_OPACITY); hell = b.code('return C*.3;', [('C', c3)], F3); b.aus(hell, 'return', P.MP_EMISSIVE_COLOR); b.aus(b.zahl('Rau', .8), '', P.MP_ROUGHNESS); b.fertig()
# Konfetti: Papier und Folie, von beiden Seiten farbig, glitzert beim Drehen
b = MA.Bau('M_Konfetti', two_sided=True); b.m.set_editor_property('used_with_instanced_static_meshes', True); c3, a = eigen(b); b.aus(c3, '', P.MP_BASE_COLOR); g_ = b.code('return C*.22;', [('C', c3)], F3); b.aus(g_, 'return', P.MP_EMISSIVE_COLOR); b.aus(b.zahl('Rau', .22), '', P.MP_ROUGHNESS); b.aus(b.zahl('Folie', .35), '', P.MP_METALLIC); b.fertig()
b = MA.Bau('M_Spur', blend_mode=B.BLEND_TRANSLUCENT, shading_model=U, **AN); uv = b.n('TextureCoordinate'); wp = b.n('WorldPosition')
c = b.code('float r=1-abs(UV.y*2-1);return .5*smoothstep(0,.35,r)*(.55+.6*g.vn(WP.xy*.09));', [('UV', uv), ('WP', wp)], F1); b.aus(b.farbe('Farbe', (.003, .003, .004)), '', P.MP_EMISSIVE_COLOR); b.aus(c, 'return', P.MP_OPACITY); b.fertig()
b = MA.Bau('M_Tempo', material_domain=unreal.MaterialDomain.MD_POST_PROCESS); sc = b.n('SceneTexture', scene_texture_id=unreal.SceneTextureId.PPI_POST_PROCESS_INPUT0); sp = b.n('ScreenPosition'); zeit = b.n('Time'); st = b.zahl('Staerke', 0); bu = b.zahl('Bunt', 0)
c = b.code('''float2 q=(UV-float2(.5,.46))*float2(1.78,1);float r=length(q),w=atan2(q.y,q.x)*22;float i=floor(w),f=abs(frac(w)-.5)*2;float z=g.h21(float2(i+90,floor(T*14+g.h21(float2(i+90,3))*9)));
float s=step(.62,z)*smoothstep(.55+.35*z,0,f)*smoothstep(.52+.25*g.h21(float2(i+90,7)),1.0,r);// Endspurt: breite bunte Streifen vom Bildrand, sie laufen im Kreis und ziehen nach außen
float w2=atan2(q.y,q.x)*8+sin(T*1.3)*.5;float i2=floor(w2),f2=abs(frac(w2)-.5)*2;float h=g.h21(float2(i2+60,11)),lauf=frac(T*(1.1+h*.9)+h*7);float3 far=saturate(abs(frac(h*3.+T*.12+float3(0,.666,.333))*6-3)-1);
float s2=smoothstep(1,.35,f2)*smoothstep(.62,1.02,r+.10*h)*(.45+.55*smoothstep(0,.25,lauf)*smoothstep(1,.5,lauf));
return SC.rgb*(1-.45*s2*BU)+float3(.85,.92,1)*s*.42*ST+(far*.95+.08)*s2*.75*BU;''', [('UV', (sp, 'ViewportUV')), ('SC', (sc, 'Color')), ('T', zeit), ('ST', st), ('BU', bu)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
# Weicher Bodenschatten unter Karts und Autos, auch dort, wo keine Sonne hinkommt
b = MA.Bau('M_Bodenschatten', material_domain=unreal.MaterialDomain.MD_DEFERRED_DECAL, blend_mode=B.BLEND_TRANSLUCENT); uv = b.n('TextureCoordinate')
c = b.code('float2 q=abs(UV*2-1);float r=length(max(q-.5,0))/.5;return .9*smoothstep(1,0,r);', [('UV', uv)], F1); b.aus(b.farbe('Farbe', (.002, .002, .003)), '', P.MP_BASE_COLOR); b.aus(b.zahl('Rau', 1), '', P.MP_ROUGHNESS); b.aus(c, 'return', P.MP_OPACITY); b.fertig()
auf = []
def hole(datei, ziel, name): t = unreal.AssetImportTask(); t.filename = datei; t.destination_path = ziel; t.destination_name = name; t.automated = True; t.replace_existing = True; t.save = True; auf.append(t)
for f in glob.glob(os.path.join(N.QUELLE, 'S_*.wav')): hole(f, '/Game/Klang', os.path.splitext(os.path.basename(f))[0])
hole(os.path.join(N.QUELLE, 'T_SchriftGross.png'), '/Game/Anzeige', 'T_Schrift'); AT.import_asset_tasks(auf); log('Klänge', len(E.list_assets('/Game/Klang')))
t = unreal.load_asset('/Game/Anzeige/T_Schrift')
for k, v in dict(compression_settings=unreal.TextureCompressionSettings.TC_BC7, mip_gen_settings=unreal.TextureMipGenSettings.TMGS_SIMPLE_AVERAGE, filter=unreal.TextureFilter.TF_TRILINEAR, max_texture_size=8192, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): t.set_editor_property(k, v)
E.save_loaded_asset(t)
Z = os.path.join(os.path.dirname(N.QUELLE.rstrip('/\\')), 'Content', 'Daten'); os.makedirs(Z, exist_ok=True)
shutil.copy(os.path.join(N.QUELLE, 'Schrift.json'), Z)
for f in glob.glob(os.path.join(N.QUELLE, '*_Bewegt.json')):
    n = os.path.basename(f)[:-12]; d = json.load(open(os.path.join(N.QUELLE, n + '.json'), encoding='utf8')); t = d['thema']; s = {k: v for k, v in d['strecke'].items() if v not in (None, [])}; s.update(nacht=bool(t.get('night')), schnee=bool(t.get('snow')), pegel=t.get('water', -1e6))
    json.dump(s, open(os.path.join(Z, n + '.json'), 'w', encoding='utf8'), separators=(',', ':')); shutil.copy(f, Z)
log('Daten', os.listdir(Z)); log('FERTIG')
