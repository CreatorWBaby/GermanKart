# Baut die Grundmaterialien des Spiels und für jedes exportierte Material eine Fassung davon.
import unreal, os, json, sys
HIER = os.path.dirname(os.path.abspath(__file__)); L = unreal.MaterialEditingLibrary; E = unreal.EditorAssetLibrary; AT = unreal.AssetToolsHelpers.get_asset_tools()
PFAD = '/Game/Materialien'; KOPF = open(os.path.join(HIER, 'muster.hlsl'), encoding='utf8').read()
def log(*a): unreal.log('GK ' + ' '.join(str(x) for x in a))
P = unreal.MaterialProperty; CO = unreal.CustomMaterialOutputType
class Bau:
    def __init__(s, name, **eig):
        ziel = f'{PFAD}/{name}'
        if E.does_asset_exist(ziel): s.m = unreal.load_asset(ziel); L.delete_all_material_expressions(s.m)
        else: s.m = AT.create_asset(name, PFAD, unreal.Material, unreal.MaterialFactoryNew())
        for k, v in eig.items(): s.m.set_editor_property(k, v)
        s.y = 0
    def n(s, art, **eig):
        s.y += 90; e = L.create_material_expression(s.m, getattr(unreal, 'MaterialExpression' + art), -900, s.y)
        for k, v in eig.items(): e.set_editor_property(k, v)
        return e
    def zahl(s, name, v): return s.n('ScalarParameter', parameter_name=name, default_value=v)
    def farbe(s, name, v): return s.n('VectorParameter', parameter_name=name, default_value=unreal.LinearColor(*v, 1) if len(v) == 3 else unreal.LinearColor(*v))
    def code(s, text, ein, aus, extra=()):
        c = s.n('Custom'); c.set_editor_property('code', KOPF + text); c.set_editor_property('output_type', aus)
        L_ = []
        for name, _ in ein: i = unreal.CustomInput(); i.set_editor_property('input_name', name); L_.append(i)
        c.set_editor_property('inputs', L_)
        X = []
        for name, t in extra: o = unreal.CustomOutput(); o.set_editor_property('output_name', name); o.set_editor_property('output_type', t); X.append(o)
        c.set_editor_property('additional_outputs', X)
        for name, q in ein:
            q, pin = q if isinstance(q, tuple) else (q, '')
            if not L.connect_material_expressions(q, pin, c, name): log('KEINE VERBINDUNG', s.m.get_name(), name, pin)
        return c
    def aus(s, q, pin, prop):
        if pin == 'return' and isinstance(q, unreal.MaterialExpressionCustom) and not q.get_editor_property('additional_outputs'): pin = ''
        if not L.connect_material_property(q, pin, prop): log('KEIN AUSGANG', s.m.get_name(), pin, prop)
    def raum(s):
        lp = s.n('LocalPosition', local_origin=unreal.LocalPositionOrigin.INSTANCE) if hasattr(unreal, 'LocalPositionOrigin') else s.n('LocalPosition')
        nw = s.n('VertexNormalWS'); nl = s.n('Transform', transform_source_type=unreal.MaterialVectorCoordTransformSource.TRANSFORMSOURCE_WORLD, transform_type=unreal.MaterialVectorCoordTransform.TRANSFORM_INSTANCE); L.connect_material_expressions(nw, '', nl, '')
        return lp, nl
    def bildtex(s):  # three.js zählt die Bildhöhe von unten, Unreal von oben
        t = s.n('TextureSampleParameter2D', parameter_name='Bild'); c = s.code('return float2(UV.x,1-UV.y);', [('UV', s.n('TextureCoordinate'))], CO.CMOT_FLOAT2); L.connect_material_expressions(c, '', t, 'UVs'); return t
    def fertig(s):
        L.recompile_material(s.m); E.save_loaded_asset(s.m); st = L.get_statistics(s.m); log('Material', s.m.get_name(), 'Pixelbefehle', st.num_pixel_shader_instructions); return s.m
F1, F2, F3, F4 = CO.CMOT_FLOAT1, CO.CMOT_FLOAT2, CO.CMOT_FLOAT3, CO.CMOT_FLOAT4
VOR = '''
float3 p=float3(LP.x,LP.z,LP.y)*.01;float3 n=normalize(float3(LN.x,LN.z,LN.y)+1e-5);
float w=TIEFE*.01*.00068/max(.38,NV);
'''
def nutzen(m):
    for u in ('used_with_nanite', 'used_with_instanced_static_meshes', 'used_with_static_lighting'):
        try: m.set_editor_property(u, True)
        except Exception as e: log(u, e)
def lichtwinkel(b):
    f = b.n('Fresnel', exponent=1.0, base_reflect_fraction=0.0); L.connect_material_expressions(b.n('VertexNormalWS'), '', f, 'Normal'); return b.n('PixelDepth'), f

# Lacke für Kart und Kleidung: 1 Galaxie, 2 Chrom, 3 Gold, 4 Regenbogen, 5 Lava. Für SPX Coins: 6 Eiskristall, 7 Zielflagge, 8 Neongitter, 9 Polarlicht, 10 Perlmutt, 11 SPX, 12 Polarlicht Rubin, 13 Polarlicht Sturm. Reine Optik, bewegt sich mit der Uhr
LACK = '''
struct LACKE { float3 glow,v; float3 farbe(float k,float3 p,float3 n,float t){
  GK g;glow=0;
  if(k<1.5){float3 vt=v-n*dot(v,n);float2 par=float2(vt.x+vt.y*.5,vt.z+vt.y*.35),u0=float2(p.x*.8+p.y*.5,p.z+p.y*.35),u=u0-par*.24+float2(t*.025,t*.045);
    float2 w=float2(g.fb(u*1.3+float2(0,t*.05)),g.fb(u*1.3+float2(7.3,-t*.04)))-.5;float a=g.fb(u*1.8+w*2.6),b=g.fb(u*2.7-w*2.1+11),d=g.fb(u*3.6+w*3+23);
    float3 c=lerp(float3(.002,.002,.012),float3(.012,.004,.05),b);c+=float3(.24,.012,.55)*smoothstep(.42,.74,a);c+=float3(.008,.17,.62)*smoothstep(.46,.78,b);c+=float3(1,.26,.5)*smoothstep(.56,.8,a)*smoothstep(.42,.68,b)*1.1;c*=1-.8*smoothstep(.5,.7,d);
    float3 s=0;for(int j=0;j<4;j++){float e=j;float2 q=(u0-par*(.08+.17*e)+t*.012)*(7+e*6.5)+e*13.7;float2 i=floor(q);float h=g.h21(i+e*17);float2 r=frac(q)-.5-(float2(g.h21(i+3.1),g.h21(i+8.7))-.5)*.6;float z=.5+.5*sin(t*(1.6+h*4.5)+h*60);
      float x=step(.56,h)*exp(-dot(r,r)*(420-e*70))*(.3+.9*z);if(j<2&&h>.86)x+=(exp(-abs(r.x)*70-abs(r.y)*9)+exp(-abs(r.y)*70-abs(r.x)*9))*z*z*z*1.3;s+=lerp(float3(.6,.8,1),float3(1,.78,.6),g.h21(i+31.3))*x*(1.25-e*.2);}
    float nr=floor(u0.y*.28+t*.4),z=frac(u0.y*.28+t*.4);s+=float3(.8,.92,1)*smoothstep(.86,.995,z)*step(z,.995)*(1-smoothstep(0,.045,abs(u0.x-.35*sin(nr*2.4))))*1.4*step(.5,g.h21(float2(nr,3)));
    float rand=pow(1-saturate(dot(v,n)),3);glow=c*.55+s*2.4+float3(.18,.05,.5)*rand;return saturate(c+s);}
  if(k<2.5){float h=n.y*.6+n.x*.25+.45*sin(p.y*13+n.x*4+n.z*2+p.z*2+t*2.4)+.15*g.vn(p.xz*3);float3 c=lerp(float3(.015,.02,.035),float3(.26,.36,.55),smoothstep(-.4,.2,h));c=lerp(c,float3(.95,.97,1),smoothstep(.45,.8,h));
    float q=smoothstep(.86,1,sin((p.z+p.y*.6)*3+t*3.6));glow=q*.8;return saturate(c+q*.5);}
  if(k<3.5){float h=n.y*.6+n.x*.3+.35*sin(p.y*12+n.x*4+n.z*2+p.z*2+t*2)+.15*g.vn(p.xz*3);float3 c=lerp(float3(.16,.06,0),float3(.82,.42,.015),smoothstep(-.4,.25,h));c=lerp(c,float3(1,.82,.25),smoothstep(.5,.95,h));
    float q=smoothstep(.88,1,sin((p.z+p.x*.6)*3.4+t*3.8));glow=float3(1,.8,.3)*q*.9;return saturate(c+q*.45);}
  if(k<4.5){float h=frac((p.z+p.y*.8+p.x*.4)*.42+t*.45);float3 c=saturate(abs(frac(h+float3(0,.666,.333))*6-3)-1);c=c*.8+.05;glow=c*.18;return c;}
  if(k>5.5){
    if(k<6.5){float2 q=float2(p.x*.9+p.y*.6,p.z+p.y*.5)*3.2;float a=1-smoothstep(.0,.09,g.riss(q)),b=1-smoothstep(0,.06,g.riss(q*2.3+4)),h=n.y*.5+.5;float3 c=lerp(float3(.05,.30,.62),float3(.62,.90,1),h*.7+.3*g.vn(q*.7));c=lerp(c,float3(.95,1,1),a*.75+b*.3);float s=step(.9,g.h21(floor(q*5)))*pow(abs(sin(t*2.2+g.h21(floor(q*5)+9)*30)),8);glow=float3(.5,.85,1)*(s*1.3+a*.18);return saturate(c+s*.6);}
    if(k<7.5){float2 q=float2(p.x+p.y*.0,p.z+p.y)*2.6;q.y+=t*.55;q.x+=sin(q.y*1.1+t*1.6)*.14;float c=frac((floor(q.x)+floor(q.y))*.5)*2;float w=.86+.14*sin(q.y*1.1+t*1.6);glow=0;return lerp(float3(.012,.012,.018),float3(.92,.92,.95),step(.5,c))*w;}
    if(k<8.5){float2 q=float2(p.x+p.y*.7,p.z+p.y*.7)*2.4;q.y+=t*.8;float2 f=abs(frac(q)-.5);float l=smoothstep(.40,.485,max(f.x,f.y)),x=smoothstep(.2,.5,max(f.x,f.y))*.16;float3 c=lerp(float3(0,.85,1),float3(1,.03,.65),.5+.5*sin(p.z*1.7+p.y*1.2-t*1.4));glow=c*(l*1.9+x);return float3(.012,.01,.035)+c*l*.7;}
    if(k<9.5||k>11.5){bool R=k>11.5&&k<12.5,S=k>12.5;if(S)t*=2.1;float3 A=R?float3(1,.02,.12):S?float3(.02,.7,1):float3(.03,.95,.42),B=R?float3(1,.34,.02):S?float3(1,.05,.62):float3(.42,.08,.95);float2 u=float2(p.x+p.y*.4,p.z+p.y*.6);float w=g.vn(u*1.1+float2(t*.25,0))*2.2,b=pow(abs(sin(u.y*2.1+w*2.4+t*.5)),3),d=pow(abs(sin(u.y*1.3-w*1.7-t*.35+2)),4);float3 c=float3(.006,.014,.05)+A*b*.75+B*d*(S?.9:.6);if(S)c+=float3(.1,1,.25)*pow(abs(sin(u.y*1.7+w*3.1+t*.7+4)),6)*.6;float s=step(.985,g.h21(floor(u*17)))*abs(sin(t*2+u.x*40));glow=c*.75+s*.8;return saturate(c+s);}
    if(k<10.5){float h=n.y*.55+n.x*.4+n.z*.3+p.z*.16+.22*g.vn(p.xz*2.2+t*.12)+t*.05;float3 c=.5+.5*cos(6.283*(h*1.25+float3(0,.33,.67)));c=lerp(float3(.9,.86,.88),c,.46);float q=smoothstep(.9,1,sin((p.z+p.y*.5)*2.4+t*2.1));glow=q*.35;return saturate(c*.95+q*.25);}
    {float2 u=float2(p.x+p.y*.55,p.z+p.y*.55);float z=frac(u.y*.9-t*.75+abs(u.x)*.55),a=smoothstep(.0,.04,z)*(1-smoothstep(.26,.30,z)),b=smoothstep(.36,.39,z)*(1-smoothstep(.44,.47,z));float q=smoothstep(.9,1,sin(u.y*2.2+t*3.1));float3 c=lerp(float3(.007,.011,.045),float3(1,.21,.004),a);c=lerp(c,float3(.95,.95,1),b);glow=float3(1,.25,.01)*a*.7+b*.5+q*.25*a;return c;}
  }
  float2 u=float2(p.x+p.y*.5,p.z+p.y*.8);float a=g.vn(u*4+float2(0,t*1.1)),b=g.vn(u*9+float2(t*.4,t*.9));float r=1-abs(a*.65+b*.35-.5)*2,q=smoothstep(.84,.99,r);
  glow=float3(1.3,.4,.02)*q*(.75+.4*sin(t*3+p.z*3));return saturate(lerp(float3(.05,.012,.008),float3(1,.3,.01),q)+float3(1,.75,.1)*smoothstep(.93,1,r));
} };
'''
def welt(name, bewegt=0, kart=False, **eig):
    b = Bau(name, tangent_space_normal=False, **eig); nutzen(b.m); lp, nl = b.raum(); tief, fr = lichtwinkel(b)
    vc = b.n('VertexColor'); k = b.n('TextureCoordinate', coordinate_index=1); ic = b.n('PerInstanceCustomData3Vector', const_default_value=unreal.LinearColor(1, 1, 1, 1)); inst = b.zahl('Instanzfarbe', 0)
    fa = b.farbe('Farbe', (1, 1, 1)); gl = b.farbe('Glut', (0, 0, 0)); cv = b.n('CameraVectorWS'); cl = b.n('Transform', transform_source_type=unreal.MaterialVectorCoordTransformSource.TRANSFORMSOURCE_WORLD, transform_type=unreal.MaterialVectorCoordTransform.TRANSFORM_INSTANCE); L.connect_material_expressions(cv, '', cl, ''); rau = b.zahl('Rau', .8); met = b.zahl('Metall', 0); leucht = b.zahl('Leuchtkraft', 14); nass = b.zahl('Nass', .35)
    c = b.code((LACK if kart else '') + 'float NV=1-FR;' + VOR + '''
float3 c=pow(max(VC,0),2.2)*FARBE*lerp(float3(1,1,1),IC,''' + ('step(4,UV1.y)' if bewegt == 2 else 'INST') + ''');float k=floor(UV1.x+.5);if(k==9&&c.r>.97&&(abs(c.g-.658)+abs(c.b-.042)<.025||abs(c.g-.254)+abs(c.b-.0137)<.025))k=19;
''' + ('c+=UV1.y*BERUF;' if kart else '') + '''
// Aus der Nähe wandert das Muster mit dem Blick: Fugen und Ziegel bekommen echte Tiefe
float HM=k<.5?0:k<1.5?.022:k<2.5?.045:k<3.5?.016:k<4.5?.026:k>14.5&&k<15.5?.016:k>21.5?0:k>20.5?.03:k>19.5?.03:0;
[branch] if(HM>0&&w<.03){float3 v=normalize(float3(CV.x,CV.z,CV.y)+1e-5);float vz=max(dot(v,n),.22);float3 vt=(v-n*dot(v,n))/vz*1.7*(1-smoothstep(.014,.03,w));float3 p0=p;p=p0-vt*max(0,HM-g.muster(c,k,p0,n,w).w);p=p0-vt*max(0,HM-g.muster(c,k,p,n,w).w);}
float4 m=g.muster(c,k,p,n,w);float3 t=abs(n.y)>.96?float3(1,0,0):normalize(cross(float3(0,1,0),n)),bb=cross(n,t);
float3 nn=n;if(k<7.5&&k>-1||k>11.5&&k<12.5||k>13.5){float e=max(w,k>16.5&&k<18.5?.25:.004);float3 cc=k>5.5&&k<6.5?float3(-1,0,0):c;float h1=g.muster(cc,k,p+t*e,n,w).w,h2=g.muster(cc,k,p+bb*e,n,w).w;float2 d=clamp(float2(h1-m.w,h2-m.w)/e*1.5,-1.4,1.4);nn=normalize(n-t*d.x-bb*d.y);}
RAUH=RAU;MET=METALL;
if(k>7.5){if(k<8.5){MET=.9;RAUH=.32+.12*g.vn(p.xz*3+p.y);}else if(k<9.5){RAUH=.16;MET=.0;}else if(k<10.5)RAUH=.62;else if(k<11.5)RAUH=.42;else if(k<13.5)RAUH=.9;else if(k<14.5)RAUH=.5;else if(k<15.5)RAUH=.8+.15*(g.vn(p.xz*2+p.y*2)-.5);else if(k<16.5){RAUH=.34+.16*g.vn(p.xz*1.3+p.y*.8);MET=.12;}else if(k<17.5)RAUH=.92;else if(k<18.5)RAUH=.05;else if(k>23.5)RAUH=.09+.3*g.vn(p.xz*.8);else if(k>21.5)RAUH=.93;else if(k>20.5)RAUH=lerp(.52+.2*g.vn(p.xz*1.7),.07,g.pfuetze(p.xz));else if(k>19.5)RAUH=.95;else RAUH=.42+.2*g.vn(p.xz*3.);}
else if(k>.5)RAUH=.78+.16*(g.vn(p.xz*2+p.y*2)-.5);
float oben=smoothstep(.75,.98,n.y)*NASS*(k==6||k==5||k>16.5?0:1);RAUH=lerp(RAUH,.12,oben*smoothstep(.35,.65,g.fb(p.xz*.35)));
GLUEH=GLUT*c;if(k>12.5&&k<13.5)GLUEH=c*LEUCHT;
''' + ('''if(LACKNR>.5&&(k==12||(UV1.y>.24&&(k==9||k==0)))){LACKE L;L.v=normalize(float3(CV.x,CV.z,CV.y)+1e-5);m.xyz=L.farbe(LACKNR,p,nn,ZEIT);GLUEH=L.glow*GLANZ;oben=0;MET=LACKNR<1.5?.1:LACKNR<3.5?.75:.15;RAUH=LACKNR<1.5?.14:LACKNR<3.5?.18:.3;}
''' if kart else '') + '''NORM=float3(nn.x,nn.z,nn.y);return m.xyz*(1-.35*oben);
''', [('CV', cl), ('LP', lp), ('LN', nl), ('TIEFE', tief), ('FR', fr), ('VC', vc), ('UV1', k), ('IC', ic), ('INST', inst), ('FARBE', fa), ('GLUT', gl), ('RAU', rau), ('METALL', met), ('LEUCHT', leucht), ('NASS', nass)] + ([('BERUF', b.n('VectorParameter', parameter_name='Beruf', default_value=unreal.LinearColor(1, .45, .03, 1), use_custom_primitive_data=True, primitive_data_index=0)), ('LACKNR', b.n('ScalarParameter', parameter_name='Lack', default_value=0, use_custom_primitive_data=True, primitive_data_index=4)), ('GLANZ', b.zahl('Glanz', 1)), ('ZEIT', b.n('Time'))] if kart else []), F3, [('RAUH', F1), ('MET', F1), ('GLUEH', F3), ('NORM', F3)])
    nw = b.n('Transform', transform_source_type=unreal.MaterialVectorCoordTransformSource.TRANSFORMSOURCE_INSTANCE, transform_type=unreal.MaterialVectorCoordTransform.TRANSFORM_WORLD); L.connect_material_expressions(c, 'NORM', nw, ''); no = b.n('Normalize'); L.connect_material_expressions(nw, '', no, '')
    b.aus(c, 'return', P.MP_BASE_COLOR); b.aus(c, 'RAUH', P.MP_ROUGHNESS); b.aus(c, 'MET', P.MP_METALLIC); b.aus(c, 'GLUEH', P.MP_EMISSIVE_COLOR); b.aus(no, '', P.MP_NORMAL)
    if bewegt:
        zeit = b.n('Time'); wp = b.n('ObjectPositionWS'); lp2 = b.n('LocalPosition')
        bew = {1: 'float ph=O.x*.0031+O.y*.0023;return float3(sin(T*2.1+ph)*.16,cos(T*1.7+ph)*.1,0)*max(0,P.z);',
               # Zuschauer: atmen, wiegen, in den Knien federn, dazu winken (1), klatschen (2) oder die Faust recken (3). U.y = Farbwahl * 4 + Art + Ausschlag
               2: '''float ph=frac(O.x*.00731+O.y*.00517)*40,z=P.z*.01,u=fmod(U.y,4),art=floor(u),a=frac(u),q=frac(ph*.37);float3 d=0;
float f=pow(abs(sin(T*(2.3+q*.8)+ph)),1.5)*(q>.4?6:1.2);d.z-=f*smoothstep(.1,.85,z);d.y+=f*1.1*saturate(1-abs(z-.5)*2.4);
d.x+=(sin(T*1.1+ph)*1.6+sin(T*.43+ph*2)*1.4)*z*z*.45;d.y+=sin(T*.8+ph*3)*.8*z*z*.4;
if(art==1){float s=sin(T*(5+q*2)+ph)*(.6+.4*sin(T*.7+ph));d.x+=s*a*a*17;d.z-=s*s*a*a*4;}
else if(art==2)d.x-=sign(P.x)*a*a*(.5+.5*sin(T*(13+q*4)+ph))*6;
else if(art==3){float s=.5+.5*sin(T*(6+q*2)+ph);d.z-=s*a*13;d.y+=s*a*9;}return d;''',
               3: 'float ph=O.x*.0021+O.y*.0017,ty=max(0,P.z*.01-1.6);return 100*float3((sin(T*1.1+ph)*.02+sin(T*2.7+ph*2)*.008)*ty,(cos(T*.9+ph)*.016+sin(T*3.1+ph)*.007)*ty,0);',
               4: 'float ph=O.x*.007+O.y*.013,fx=P.x*.01,fa=T*5.4-fx*1.9+ph;return float3(0,sin(fa)*13*fx,-3*fx*fx);'}[bewegt]
        o = b.code(bew, [('O', wp), ('P', lp2), ('T', zeit)] + ([('U', b.n('TextureCoordinate', coordinate_index=1))] if bewegt == 2 else []), F3)
        if bewegt == 2: we = b.n('Transform', transform_source_type=unreal.MaterialVectorCoordTransformSource.TRANSFORMSOURCE_INSTANCE, transform_type=unreal.MaterialVectorCoordTransform.TRANSFORM_WORLD); L.connect_material_expressions(o, '', we, ''); b.aus(we, '', P.MP_WORLD_POSITION_OFFSET)
        else: b.aus(o, 'return', P.MP_WORLD_POSITION_OFFSET)
    return b.fertig()

def strasse():
    b = Bau('M_Strasse', tangent_space_normal=False); nutzen(b.m); lp, nl = b.raum(); tief, fr = lichtwinkel(b); vc = b.n('VertexColor'); uv = b.n('TextureCoordinate')
    tex = b.bildtex(); fa = b.farbe('Farbe', (1, 1, 1)); nass = b.zahl('Naesse', .75); bel = b.zahl('Belag', 0) # 0 Asphalt, 1 Erde, Stein und Holz, 2 Glas und Stahl
    c = b.code('float NV=1-FR;' + VOR + '''
float2 q=p.xz;float e=1-smoothstep(.006,.03,w),e2=1-smoothstep(.03,.2,w);
float korn=g.vn(q*55.),korn2=g.vn(q*23.),gross=g.fb(q*.16),mittel=g.vn(q*1.7);
float r=g.riss(q*.8),spalt=.62*(1-smoothstep(.004,.013+w*.35,r))*smoothstep(.5,.66,g.vn(q*.13+4.))*(1-smoothstep(.03,.2,w));
float netz=smoothstep(.62,.74,g.vn(q*.21+31.));if(netz>.01&&w<.06)spalt=max(spalt,.5*netz*(1-smoothstep(.006,.03+w*.5,g.riss(q*3.6+5.)))*(1-smoothstep(.015,.06,w)));
float lose=step(.5,BELAG),glatt=step(1.5,BELAG);spalt*=1-lose;
float weiss=(1-lose)*smoothstep(.45,.75,min(TEX.r,min(TEX.g,TEX.b))),ab=smoothstep(.50,.63,g.vn(q*2.1+3.)*.45+g.vn(q*7.3)*.33+g.vn(q*19.)*.22+.10*(gross-.5));float3 T0=lerp(TEX,TEX*.20+.02,weiss*(.12+.78*ab));
// Heller Stein wird gedämpft und bekommt Poren und Flecken, Schnee bekommt Wehen mit bläulichem Schatten und Glitzern
float sn=lose*smoothstep(.0,.05,TEX.b-TEX.r)*smoothstep(.5,.72,TEX.r),hell=lose*(1-sn)*smoothstep(.30,.62,dot(TEX,.333));float wel=g.fb(float2(q.x*.55+q.y*.22,q.y*1.5-q.x*.3)),por=smoothstep(.52,.74,g.fb(q*3.1+7.));
T0*=lerp(1,.66-.20*por*e2+.16*(g.vn(q*.7+3.)-.5),hell);T0*=lerp(float3(1,1,1),lerp(float3(.50,.62,.82),float3(.93,.96,1),smoothstep(.30,.66,wel))*(.9+.16*g.vn(q*.23)),sn);
// Wiese: Halme, Klee, trockene Stellen und festgefahrene Erde
float gn=lose*smoothstep(.03,.12,TEX.g-max(TEX.r,TEX.b)),ha=g.vn(q*float2(46.,17.))*.55+g.vn(q*float2(21.,39.))*.45,tr=smoothstep(.50,.70,g.fb(q*.33+21.)),er=smoothstep(.60,.74,g.fb(q*.9+5.)+.10*(ha-.5));
T0=lerp(T0,lerp(T0*lerp(float3(.62,.70,.62),float3(1.06,1.02,.9),smoothstep(.3,.7,g.fb(q*1.9+2.)))*lerp(1,.55+.9*ha,e2),float3(.30,.27,.08)*(.6+.7*ha),tr*.45),gn);T0=lerp(T0,float3(.17,.105,.05)*(.7+.6*g.vn(q*6.)),gn*er*.7);
float pf=smoothstep(.50,.64,gross*.62+.38*g.vn(q*.42+11.))*NAESSE;pf=saturate(pf*(1.2-.5*mittel));
float feucht=NAESSE*.55;
float3 c=T0*pow(max(VC,0),2.2)*FARBE;c*=lerp(lerp(float3(1.38,1.27,1.09),float3(1,1,1),lose),1,weiss);c*=lerp(.80+.4*gross+.14*(mittel-.5),.86+.28*gross,lose)+((korn-.5)*.34*e+(korn2-.5)*.22*e2)*(1-glatt);c*=1-spalt;c*=1+.55*step(.93,g.h21(q*26.))*e*(1-lose);
c*=lerp(1,.52,feucht)*lerp(1,.62,pf);c+=sn*step(.988,g.h21(floor(q*70.)))*e*.5;
RAUH=lerp(lerp(.86,.42,feucht)-.12*g.vn(q*.35)+.1*(korn2-.5)*e2,.035,smoothstep(.25,.75,pf));RAUH=lerp(RAUH,lerp(.92,.24+.1*mittel,glatt),lose*(1-.6*saturate(NAESSE)));
float d=.012;float h0=korn*.35+korn2*.65,hx=g.vn((q+float2(d,0))*55.)*.35+g.vn((q+float2(d,0))*23.)*.65,hy=g.vn((q+float2(0,d))*55.)*.35+g.vn((q+float2(0,d))*23.)*.65;
float2 s=(float2(hx,hy)-h0)*.5*e*(1-glatt)*(1-smoothstep(.15,.6,pf));float hh=(dot(TEX,.333)*.030*(1-weiss)*(1-.7*glatt)-spalt*.022+weiss*.004+(g.fb(q*1.1)-.5)*.03*(1-glatt)+(g.vn(q*9.)-.5)*.004+sn*((wel-.5)*.075+(g.vn(q*5.)-.5)*.012)-hell*por*.006+gn*((ha-.5)*.022-er*.012))*(1-smoothstep(.25,.7,pf))*(1-smoothstep(.02,.11,w));
float3 px=ddx(p),py=ddy(p),r1=cross(py,n),r2=cross(n,px);float dt=dot(px,r1);float3 gr=sign(dt)*(ddx(hh)*r1+ddy(hh)*r2);float gl=length(gr)/max(abs(dt),1e-9);gr*=min(1,.9/max(gl,1e-5))/max(abs(dt),1e-9);
float3 nn=normalize(n+float3(-s.x,0,-s.y)-gr);NORM=float3(nn.x,nn.z,nn.y);
return c;
''', [('LP', lp), ('LN', nl), ('TIEFE', tief), ('FR', fr), ('VC', vc), ('TEX', (tex, 'RGB')), ('FARBE', fa), ('NAESSE', nass), ('BELAG', bel)], F3, [('RAUH', F1), ('NORM', F3)])
    b.aus(c, 'return', P.MP_BASE_COLOR); b.aus(c, 'RAUH', P.MP_ROUGHNESS); b.aus(c, 'NORM', P.MP_NORMAL); return b.fertig()

def bild(name, leuchtet):
    b = Bau(name, two_sided=not leuchtet); nutzen(b.m); tex = b.bildtex(); vc = b.n('VertexColor'); fa = b.farbe('Farbe', (1, 1, 1)); kraft = b.zahl('Leuchtkraft', 5 if leuchtet else 0); rau = b.zahl('Rau', .35)
    c = b.code('float3 c=TEX*pow(max(VC,0),2.2);GLUEH=c*FARBE*KRAFT*(.35+1.3*saturate(max(c.r,max(c.g,c.b))));return min(c,.9)*%s;' % ('.08' if leuchtet else '1'), [('TEX', (tex, 'RGB')), ('VC', vc), ('FARBE', fa), ('KRAFT', kraft)], F3, [('GLUEH', F3)])
    b.aus(c, 'return', P.MP_BASE_COLOR); b.aus(c, 'GLUEH', P.MP_EMISSIVE_COLOR); b.aus(rau, '', P.MP_ROUGHNESS); return b.fertig()

# Schubfelder: Pfeile in Regenbogenfarben, die nach vorn laufen. UV.y zählt je 6 m in Fahrtrichtung
def schub():
    b = Bau('M_Schub'); nutzen(b.m); uv = b.n('TextureCoordinate'); zeit = b.n('Time'); kraft = b.zahl('Leuchtkraft', 2.4)
    c = b.code('''float x=abs(UV.x-.5)*2,v=UV.y*2.4,p=frac(v+x*.62-T*2.1),e=max(fwidth(v+x*.62)*1.2,.015);
float h=frac(UV.y*.55+x*.16-T*.55);float3 R=saturate(abs(frac(h+float3(0,.666,.333))*6-3)-1);R=lerp(R,R*R*(3-2*R),.5);
float pf=smoothstep(.02,.02+e,p)*(1-smoothstep(.56,.56+e,p)),kern=smoothstep(.2,.3,p)*(1-smoothstep(.34,.46,p)),rand=smoothstep(.9,.93,x);
float funkel=pow(saturate(sin(UV.y*21+x*9-T*9)),24)*.7;
float3 c=lerp(R*R*.16+.01,R*1.15+.04,pf);c=lerp(c,1.1,kern*pf*.5);c=lerp(c,R*1.25+.06,rand);c+=funkel*pf;return c*KRAFT;''', [('UV', uv), ('T', zeit), ('KRAFT', kraft)], F3)
    b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.aus(b.code('return .02;', [('UV', uv)], F3), 'return', P.MP_BASE_COLOR); b.aus(b.zahl('Rau', .25), '', P.MP_ROUGHNESS); return b.fertig()
def istschub(d): # das Feld ist das einzige Bild mit 128 mal 192 Punkten
    if d['art'] != 'schild' or 'tex' not in d: return False
    with open(os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), 'Import', d['tex'] + '.png'), 'rb') as f: return f.read(24)[16:24] == b'\0\0\0\x80\0\0\0\xc0'

def leucht():
    b = Bau('M_Leucht'); nutzen(b.m); vc = b.n('VertexColor'); ic = b.n('PerInstanceCustomData3Vector', const_default_value=unreal.LinearColor(1, 1, 1, 1)); inst = b.zahl('Instanzfarbe', 0); fa = b.farbe('Farbe', (1, 1, 1)); kraft = b.zahl('Leuchtkraft', 12)
    c = b.code('return pow(max(VC,0),2.2)*FARBE*lerp(float3(1,1,1),IC,INST)*KRAFT;', [('VC', vc), ('IC', ic), ('INST', inst), ('FARBE', fa), ('KRAFT', kraft)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); return b.fertig()

def strahl():
    b = Bau('M_Strahl', blend_mode=unreal.BlendMode.BLEND_ADDITIVE, shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True); uv = b.n('TextureCoordinate'); fa = b.farbe('Farbe', (1, 1, 1)); kraft = b.zahl('Leuchtkraft', .25)
    c = b.code('return lerp(FARBE,1,.4)*KRAFT*pow(saturate(1-UV.y),1.6);', [('UV', uv), ('FARBE', fa), ('KRAFT', kraft)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); return b.fertig()

def wasser(): # echtes Wasser: man sieht ein Stück hinein, darin wird Licht geschluckt und gestreut. Wellenzüge aus vielen Richtungen, Böen, Schaumkronen
    b = Bau('M_Wasser', tangent_space_normal=False, two_sided=True, shading_model=unreal.MaterialShadingModel.MSM_SINGLE_LAYER_WATER); wp = b.n('WorldPosition'); zeit = b.n('Time'); tief = b.n('PixelDepth'); fa = b.farbe('Farbe', (.01, .06, .08)); flach = b.farbe('Flach', (.03, .2, .24)); uv = b.n('TextureCoordinate'); welle = b.zahl('Welle', 0); lang = b.zahl('Laenge', 172); breit = b.zahl('Breite', 20)
    c = b.code('''
struct W_{GK g;float T,na;
float3 zug(float2 q,float2 r,float k,float a,float s,float ph){float f=dot(q,r)*k-T*s+ph,o=sin(f)*.5+.5,h=pow(o,1.7);return float3(h*a,r*k*a*.85*pow(max(o,1e-3),.7)*cos(f));}
float3 hoch(float2 q){float2 v=q+float2(g.vn(q*.07+T*.05),g.vn(q*.07+9.-T*.04))*7.;float boe=.45+.9*smoothstep(.25,.75,g.vn(q*.021+float2(T*.05,T*.03)));float3 s=0;
s+=zug(v,float2(.80,.60),.55,.26,1.5,0.);s+=zug(v,float2(.36,.93),.83,.17,1.9,1.7);s+=zug(v,float2(.99,-.12),1.21,.12,2.3,4.1);s+=zug(v,float2(-.31,.95),1.77,.075,2.9,2.3);
s+=zug(v,float2(.64,-.77),2.6,.05*boe,3.5,.4)*na;s+=zug(v,float2(.88,.47),3.9,.034*boe,4.4,5.2)*na;s+=zug(v,float2(.12,.99),5.7,.022*boe,5.3,3.3)*na;s+=zug(v,float2(-.7,.71),8.3,.013*boe,6.6,1.1)*na;
return s;}};
W_ W;float2 q=WP.xy*.01;float t=T;W.T=T;W.na=1-smoothstep(22,130,TIEFE*.01);float na=W.na,nah=1-smoothstep(6,38,TIEFE*.01);
float3 H=W.hoch(q);float h=H.x;float2 d=H.yz;float boe=.35+.9*smoothstep(.25,.75,g.vn(q*.021+float2(t*.05,t*.03)));
#define RI(P) (g.vn((P)*2.7+float2(t*.9,t*.5))*.5+g.vn((P)*6.1-float2(t*1.1,-t*.8))*.24+g.vn((P)*13.+float2(-t*1.7,t*1.9))*.11*nah)
float e=.03+TIEFE*.00003,r0=RI(q);d+=float2(RI(q+float2(e,0))-r0,RI(q+float2(0,e))-r0)/e*.11*boe*(.15+.85*na);
NORM=normalize(float3(-d*lerp(.13,.86,na*na),1));
// Schaumkronen: Netz aus Bläschen, nur auf hohen Wellen in Böen
float zell=smoothstep(.17,.02,g.riss(q*2.6+float2(t*.12,-t*.08)+d*.25)),fein=g.vn(q*17.+t*.4);float krone=smoothstep(.34,.56,h)*smoothstep(.75,1.15,boe)*na;float schaum=krone*saturate(zell*.8+fein*.35)*.75;
if(WELLE>0){float ufer=min(UV.y,LANG-UV.y)+sin(T*1.3)*.5+(g.vn(q*.9+T*.2)-.5)*3.;schaum=max(schaum,.9*smoothstep(-5.,-1.,UV.y)*smoothstep(3.6,.9,ufer)*saturate(zell*.7+smoothstep(.3,.7,g.vn(q*2.3+float2(T*.3,-T*.2)))*.6+smoothstep(1.6,.4,ufer)*.6));}
float gz=smoothstep(.72,.9,g.vn(q*5.3+float2(t*1.3,-t*.9)))*smoothstep(.6,.85,g.vn(q*4.1-float2(t*1.1,t*1.4)))*smoothstep(.3,.6,h)*na;GLITZ=FLACH*7*gz;
DECK=schaum;STREU=(FLACH*.5+FARBE*.9)*.0052*(1+1.6*smoothstep(.25,.65,h)*na);SCHLUCK=float3(.0082,.0030,.0025)*(1.35-saturate(FLACH*2.2));
RAUH=lerp(.05+.15*(1-na)*(.6+.4*boe),.7,schaum);return .85;
''', [('WP', wp), ('T', zeit), ('TIEFE', tief), ('FARBE', fa), ('FLACH', flach), ('UV', uv), ('WELLE', welle), ('LANG', lang)], F3, [('NORM', F3), ('RAUH', F1), ('GLITZ', F3), ('DECK', F1), ('STREU', F3), ('SCHLUCK', F3)])
    b.aus(c, 'return', P.MP_BASE_COLOR); b.aus(c, 'RAUH', P.MP_ROUGHNESS); b.aus(c, 'NORM', P.MP_NORMAL); b.aus(c, 'GLITZ', P.MP_EMISSIVE_COLOR); b.aus(c, 'DECK', P.MP_OPACITY); b.aus(b.zahl('Glanz', .5), '', P.MP_SPECULAR)
    w = b.n('SingleLayerWaterMaterialOutput'); log('Wasserausgang', L.get_material_expression_input_names(w))
    for pin, q in zip(L.get_material_expression_input_names(w), ('STREU', 'SCHLUCK')): log(pin, L.connect_material_expressions(c, q, w, pin))
    o = b.code('float u=UV.y,d=UV.x;float h=.55*sin(u*.27-T*2.1+d*.09)+.22*sin(u*.61+d*.33-T*2.9),r=clamp(min(u,LANG-u)/14.,0,1);return float3(0,0,WELLE*100*lerp(max(h,0),h,r)*r*(1-smoothstep(BREIT,BREIT+13,abs(d))));', [('UV', uv), ('T', zeit), ('WELLE', welle), ('LANG', lang), ('BREIT', breit)], F3); b.aus(o, 'return', P.MP_WORLD_POSITION_OFFSET)
    return b.fertig()

def glas():
    b = Bau('M_Glas', blend_mode=unreal.BlendMode.BLEND_TRANSLUCENT, translucency_lighting_mode=unreal.TranslucencyLightingMode.TLM_SURFACE); vc = b.n('VertexColor'); ic = b.n('PerInstanceCustomData3Vector', const_default_value=unreal.LinearColor(1, 1, 1, 1)); inst = b.zahl('Instanzfarbe', 0); fa = b.farbe('Farbe', (1, 1, 1)); d = b.zahl('Deckkraft', .5); r = b.zahl('Rau', .08)
    nutzen(b.m); c = b.code('return pow(max(VC,0),2.2)*FARBE*lerp(float3(1,1,1),IC,INST);', [('VC', vc), ('IC', ic), ('INST', inst), ('FARBE', fa)], F3); b.aus(c, 'return', P.MP_BASE_COLOR); b.aus(d, '', P.MP_OPACITY); b.aus(r, '', P.MP_ROUGHNESS); return b.fertig()

def alle():
    zwei = {'two_sided': True}
    return {'welt0': welt('M_Welt'), 'welt1': welt('M_Gras', 1, **zwei), 'welt2': welt('M_Menge', 2), 'welt3': welt('M_Baum', 3), 'welt4': welt('M_Fahne', 4, **zwei), 'weltz': welt('M_Welt2', 0, **zwei), 'strasse': strasse(), 'schild': bild('M_Schild', True), 'bild': bild('M_Bild', False), 'leucht': leucht(), 'schub': schub(), 'strahl': strahl(), 'wasser': wasser(), 'glas': glas()}

def linear(h, k=1.0):
    h = int(h[1:], 16) if isinstance(h, str) else h; return tuple(k * ((v / 255) / 12.92 if v < 11 else ((v / 255 + .055) / 1.055) ** 2.4) for v in (h >> 16 & 255, h >> 8 & 255, h & 255))
STOFFE = dict(welt0='M_Welt', welt1='M_Gras', welt2='M_Menge', welt3='M_Baum', welt4='M_Fahne', weltz='M_Welt2', strasse='M_Strasse', schild='M_Schild', bild='M_Bild', leucht='M_Leucht', schub='M_Schub', strahl='M_Strahl', wasser='M_Wasser', glas='M_Glas')
def geladen(): return {k: unreal.load_asset(f'{PFAD}/{v}') for k, v in STOFFE.items()}
def himmel():
    # Nacht: Sterne, Mond, Dunst. Tag: Wolken mit Licht von der Sonnenseite
    N = Bau('M_Nachthimmel', shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True, is_sky=True); b = N; lp = b.n('LocalPosition'); zeit = b.n('Time')
    a = b.farbe('Oben', (.0030, .0052, .030)); h = b.farbe('Unten', (.085, .040, .22)); m = b.farbe('Sonne', (-.52, -.52, .68))
    c = b.code('''float3 n=normalize(P);float3 c=lerp(UNTEN,OBEN,smoothstep(-.02,.5,n.z));c+=float3(.35,.12,.18)*.22*pow(saturate(1-abs(n.z)*3.2),3);
float2 s=n.xy/(abs(n.z)+.25);float wo=g.fb(s*1.7+T*.004),d=smoothstep(.45,.8,wo);c=lerp(c,UNTEN*.75+float3(.05,.03,.06),d*.7*smoothstep(.02,.2,n.z));
float3 q=n*170;float3 i=floor(q),f=frac(q)-.5;float r=frac(sin(dot(i,float3(12.9,78.2,37.7)))*43758.5);c+=step(.9968,r)*smoothstep(.3,0,length(f))*(1.6+1.2*sin(T*2+r*900))*smoothstep(.05,.3,n.z)*(1-d);
float3 M=normalize(MOND);float x=dot(n,M);float3 mo=float3(9,8.6,7.6)*(.75+.35*g.fb(n.xy*70));c=lerp(c,mo,smoothstep(.99935,.99955,x));c+=float3(.30,.36,.55)*(.25*smoothstep(.96,1,x)+.5*smoothstep(.995,1,x));return c;''', [('P', lp), ('T', zeit), ('OBEN', a), ('UNTEN', h), ('MOND', m)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
    b = Bau('M_Taghimmel', shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True, is_sky=True); lp = b.n('LocalPosition'); zeit = b.n('Time')
    a = b.farbe('Oben', (.02, .2, .7)); h = b.farbe('Unten', (.5, .8, 1)); m = b.farbe('Sonne', (.5, .45, .8)); sf = b.farbe('Sonnenfarbe', (1, .95, .85)); wk = b.zahl('Wolken', .5)
    c = b.code('''float3 n=normalize(P),S=normalize(SONNE);float x=dot(n,S);float3 c=lerp(UNTEN,OBEN,pow(smoothstep(-.02,.55,n.z),.72));c+=SF*(.10*pow(saturate(x),5)+.25*pow(saturate(x),90));
float2 s=n.xy/(abs(n.z)+.16),wd=float2(T*.0035,T*.0012);float2 q=s*.62+wd;float wo=g.fb(q)*.72+g.fb(q*3.7+7)*.22+g.fb(q*11.+3)*.06;float2 q2=q+normalize(S.xy+1e-4)*.10;float w2=g.fb(q2)*.72+g.fb(q2*3.7+7)*.22;
float gr=lerp(.66,.40,WOLKEN),d=smoothstep(gr,gr+.17,wo),li=saturate(.62+(wo-w2-.03)*3.2);float3 wc=lerp(lerp(UNTEN,float3(.50,.56,.68),.6)*.72,float3(1.04,1.02,.99)*lerp(float3(1,1,1),SF,.5)*1.12,li);wc*=1-.28*smoothstep(gr+.12,gr+.36,wo);
c=lerp(c,wc,d*.94*smoothstep(.015,.16,n.z));float2 z=n.xy/(abs(n.z)+.3);c=lerp(c,float3(1,1,1)*.95,.22*smoothstep(.5,.85,g.fb(float2(z.x*1.1,z.y*4.2)+wd*2))*smoothstep(.08,.3,n.z));
c+=SF*26*smoothstep(.99955,.99978,x)*(1-d*.96);return c;''', [('P', lp), ('T', zeit), ('OBEN', a), ('UNTEN', h), ('SONNE', m), ('SF', sf), ('WOLKEN', wk)], F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
def fassungen(daten, ordner, M, texturen):
    aus = {}; TH = daten.get('thema'); tag = TH is not None and not TH.get('night'); ST = daten.get('strecke') or {}; W = [w for w in ST.get('waters', []) if not w.get('under')]
    for d in daten['materialien']:
        if d['art'] == 'auslassen': continue
        art = d['art']
        if art == 'welt': art = 'welt%d' % (d['bewegt'] if d['bewegt'] in (1, 2, 3, 4) else 0); art = 'weltz' if art == 'welt0' and d.get('beidseitig') else art
        if istschub(d): art = 'schub'
        name = 'MI_' + d['name']; ziel = f'{ordner}/{name}'
        mi = unreal.load_asset(ziel) if E.does_asset_exist(ziel) else AT.create_asset(name, ordner, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
        L.set_material_instance_parent(mi, M[art]); vek = lambda n, v: L.set_material_instance_vector_parameter_value(mi, n, unreal.LinearColor(*v[:3], 1)); za = lambda n, v: L.set_material_instance_scalar_parameter_value(mi, n, v)
        vek('Farbe', d['farbe']); za('Instanzfarbe', d['inst'])
        if 'rau' in d and d['art'] in ('welt', 'bild'): za('Rau', d['rau'])
        if 'metall' in d and d['art'] == 'welt': za('Metall', d['metall'])
        if 'glut' in d: vek('Glut', d['glut'])
        if art == 'schub':
            za('Leuchtkraft', .42 if tag else .8); L.update_material_instance(mi); E.save_loaded_asset(mi); aus[d['name']] = mi; continue
        if d['art'] == 'schild' and d['tex'].startswith('T_Kart'): za('Leuchtkraft', .5)
        if d['art'] == 'wasser': za('Welle', d['welle'])
        if d['art'] == 'strasse': za('Belag', d.get('belag', 0))
        if d['art'] == 'glas': za('Deckkraft', d['deckkraft'])
        if 'tex' in d: L.set_material_instance_texture_parameter_value(mi, 'Bild', texturen[d['tex']])
        if tag: # bei Tag leuchten Schilder und Lampen schwächer als die Sonne, und die Straße ist trocken
            if d['art'] == 'schild': za('Leuchtkraft', .55)
            if d['art'] == 'leucht': za('Leuchtkraft', 2.2)
            if d['art'] == 'welt': za('Leuchtkraft', 1.5); za('Nass', 0)
            if d['art'] == 'strasse': za('Naesse', .03)
        if d['art'] == 'wasser' and TH is not None:
            if W: za('Laenge', W[0]['len']); za('Breite', max(ST['hw']) + ST['shoulder'])
            if TH.get('wasser'): vek('Farbe', linear(TH['wasser'][0], .5)); vek('Flach', linear(TH['wasser'][1], .6)) # zum Beispiel dunkles Moorwasser
            elif tag: vek('Farbe', linear(0x1c6a78 if TH.get('river') else 0x0f5c8c, .5)); vek('Flach', linear(0x4a9c8c if TH.get('river') else 0x3a9db8, .6))
        L.update_material_instance(mi); E.save_loaded_asset(mi); aus[d['name']] = mi
    return aus
if __name__ == '__main__':
    alle(); himmel(); log('FERTIG')
