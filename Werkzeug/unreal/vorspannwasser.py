# Baut M_Vorspannwasser: echte Wasserfläche für den Pflichthinweis vor dem Intro. Ein Bild füllt den Schirm, alles rechnet die Grafikkarte.
# Zeit läuft durch, Alter = Sekunden seit dem Eintauchen (vorher negativ), Form = 0 bis 1, so weit stehen die Buchstaben aus T_Welle in den Wellen
import unreal, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import materialien as MA
E, AT, P, CO = MA.E, MA.AT, MA.P, MA.CO
W = json.load(open(os.path.join(MA.HIER, 'meer.json')))  # Messbereiche aus meer_rechnen.py
TC = unreal.TextureCompressionSettings; TA = unreal.TextureAddress; MG = unreal.TextureMipGenSettings
def bild(name, art, rand, mip, ort='/Game/Anzeige'):
    t = unreal.AssetImportTask(); t.filename = os.path.normpath(os.path.join(MA.HIER, '..', '..', 'Import', name + '.png')); t.destination_path = ort; t.destination_name = name; t.automated = t.replace_existing = t.save = True
    if os.path.exists(t.filename): AT.import_asset_tasks([t])
    T = unreal.load_asset(ort + '/' + name)
    for k, v in dict(srgb=False, compression_settings=art, never_stream=True, mip_gen_settings=mip, address_x=rand, address_y=rand, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI).items(): T.set_editor_property(k, v)
    E.save_loaded_asset(T); return T
T = bild('T_Welle', TC.TC_BC7, TA.TA_CLAMP, MG.TMGS_NO_MIPMAPS); SN = bild('T_Schaumnetz', TC.TC_BC7, TA.TA_WRAP, MG.TMGS_SIMPLE_AVERAGE)
# Raumbilder: zwei Achsen Fläche, die dritte ist die Zeit. Die Vorlagen selbst kommen nicht mit ins Spiel
def raum(vorlage, name):
    at = bild(vorlage, TC.TC_BC7, TA.TA_WRAP, MG.TMGS_NO_MIPMAPS, '/Game/Quelle'); vp = '/Game/Anzeige/' + name
    V = unreal.load_asset(vp) if E.does_asset_exist(vp) else AT.create_asset(name, '/Game/Anzeige', unreal.VolumeTexture, unreal.VolumeTextureFactory())
    # Erst die Vorlage, dann die Kachelgröße: Unreal setzt sie beim Zuweisen der Vorlage selbst, und dann passen die Ränder nicht mehr
    for k, v in dict(source2d_texture=at, source2d_tile_size_x=256, source2d_tile_size_y=256, srgb=False, compression_settings=TC.TC_BC7, mip_gen_settings=MG.TMGS_SIMPLE_AVERAGE, never_stream=True).items():
        try: V.set_editor_property(k, v)
        except Exception as e: unreal.log('GK ' + str(e)[:200])
    E.save_loaded_asset(V); unreal.log('GK %s Kachel %s' % (name, [V.get_editor_property('source2d_tile_size_x'), V.get_editor_property('source2d_tile_size_y')])); return V
VT = raum('T_Meer', 'VT_Meer'); WU = raum('T_Wurf', 'VT_Wurf'); GI = bild('T_Gischt', TC.TC_BC7, TA.TA_CLAMP, MG.TMGS_NO_MIPMAPS)
WASSER = """
struct WA { GK g; float T,A,S,B; Texture3D M; SamplerState Ms; Texture3D R; SamplerState Rs; Texture2D N; SamplerState Ns; Texture2D W; SamplerState Ws;
  // Eine Lage Seegang: l Kantenlänge, w Drehung, a Höhe. Kleinere Wellen laufen wie in der Natur im Verhältnis schneller durch. x Höhe, yz Neigung, w brechende Kämme
  float4 lage(float2 p,float l,float w,float a,float px,float ver){float c=cos(w),s=sin(w);float2 q=float2(c*p.x+s*p.y,-s*p.x+c*p.y);float4 m=M.SampleLevel(Ms,float3(q/l+ver,frac(T/8*sqrt(2.55*10/l)*.72)),max(0,log2(px*256/l)-.35));
    float2 n=(m.yz*2-1)*SMAX*a;return float4((m.x*2-1)*HMAX*a*l/10,c*n.x-s*n.y,s*n.x+c*n.y,m.w);}
  // Der Einschlag aus der Flüssigkeitsrechnung (spritzer.cpp): x Höhe, yz Neigung, w Schaum. Danach laufen die Wellen nach der Wellengleichung weiter
  float4 wurf(float2 p){if(A<=0||max(abs(p.x),abs(p.y))>=4)return 0;float4 m=R.SampleLevel(Rs,float3(p/8+.5,(min(A,3.1)/.05+.5)/64),0);m.xyz=(m.xyz*255-128)/127;float k=saturate(A*25)*smoothstep(3.1,2.5,A);return float4(m.x*k,m.yz*2*k,(m.w-.004)*saturate(A*25)*exp(-.55*max(0,A-3.1)));}
  // Buchstaben schwimmen mit: die Wellen ziehen den Schaum etwas hin und her
  float2 uv(float2 p,float2 n){float2 q=p+n*.16+(float2(g.vn(p*1.3+T*.35),g.vn(p*1.3+9-T*.3))-.5)*(.07+.55*(1-S));return float2(q.x/6.9+.5,.5-(q.y-.05)/3.45);}
};
"""
CODE = WASSER.replace('SMAX', '%.5f' % W['sm']).replace('HMAX', '%.5f' % W['hm']) + """
WA w;w.T=Zeit;w.A=Alter;w.S=Form;w.B=Breite;w.M=Meer;w.Ms=MeerSampler;w.R=Ring;w.Rs=RingSampler;w.N=Netz;w.Ns=NetzSampler;w.W=Schrift;w.Ws=SchriftSampler;
float2 q=float2((UV.x*2-1)*Breite,1-UV.y*2);float tz=Zeit-20;float3 a0=float3(0,3.7,-2.75),au=a0+float3(.07*sin(tz*.8),-.035*tz,.02*tz),fw=normalize(float3(0,.1,.05)-a0),re=float3(1,0,0),ob=cross(fw,re),di=normalize(fw*1.55+re*q.x+ob*q.y);
float bp=max(abs(ddx(UV.x)),abs(ddy(UV.y))*.5)*Breite*2/1.55;
// Blick auf die gewellte Fläche
float t0=(au.y-1.1)/-di.y,t1=(au.y+1)/-di.y,dt=(t1-t0)/26,tt=t0,vor=1;
for(int i=0;i<27;i++){float3 p=au+di*tt;float d=p.y-w.lage(p.xz,11,.35,1.15,bp*tt*2,0).x-w.lage(p.xz,4.3,-.5,.8,bp*tt*2,.37).x-w.wurf(p.xz).x;if(d<0){tt-=dt*saturate(-d/(vor-d+1e-4));break;}vor=d;tt+=dt;}
float3 p=au+di*tt;float2 x=p.xz;float px=bp*tt/max(.35,-di.y),r=length(x);
float4 a=w.lage(x,11,.35,1.15,px,0),b=w.lage(x,4.3,-.5,.8,px,.37),c=w.lage(x,1.9,.9,.50,px*1.5,.71),d=w.lage(x,.75,-.2,.24,px*1.8,.13);float4 ri=w.wurf(x);
float2 st=a.yz+b.yz+c.yz+d.yz+ri.yz;float h0=a.x+b.x+ri.x;
// Schaum: Dichte aus Einschlag, Ring, Schrift und brechenden Kämmen, das Netz macht daraus Blasen und Fäden
float2 tr=x+st*.05+float2(.03,-.02)*Zeit;float3 sa=w.N.SampleLevel(w.Ns,tr*.29,max(0,log2(px*.29*1024)-.5)).rgb,sb=w.N.SampleLevel(w.Ns,float2(tr.y,-tr.x)*.83+.4,max(0,log2(px*.83*1024)-.5)).rgb;float netz=sa.r*.62+sb.r*.38;
float2 su=w.uv(x,a.yz+b.yz);float3 sf=w.W.SampleLevel(w.Ws,su,0).rgb;float da=Form*smoothstep(.12,.72,sf.g)*(.60+.34*sb.b)+Form*saturate(sf.b-sf.g*.6)*.28;
float df=ri.w*(.62+.75*sa.b)*1.15*lerp(.12,1,smoothstep(-.42,-.02,ri.x)*smoothstep(1.5,.55,length(ri.yz)));
float kamm=saturate(a.w-.35)*.9+saturate(b.w-.45)*.5;float de=saturate(max(max(df,da),kamm*.5*(sa.b+.2)));
float sm=smoothstep(1-de,1-de+.30,netz+.10*(sb.g-.4))*smoothstep(.02,.14,de);
float2 ns=st*lerp(1,.75,sm);float3 n=normalize(float3(-ns.x,1,-ns.y));float nv=saturate(dot(n,-di)),fr=.02+.98*pow(1-nv,5)/(1+1.5*px*12);
// Himmel am späten Nachmittag
float3 so=normalize(float3(.44,.50,.80)),rf=reflect(di,n);rf.y=abs(rf.y)+.02;float2 wo=rf.xz/(rf.y+.35);float wk=smoothstep(.40,.80,w.g.fb(wo*1.1+Zeit*.015+3));
float3 hi=lerp(float3(.60,.68,.76),float3(.07,.20,.44),pow(saturate(rf.y),.6));hi=lerp(hi,float3(.92,.88,.84),wk*.6);
// Sonne: kleine, weiche Glanzpunkte. Was feiner ist als ein Bildpunkt, macht den Glanz breiter statt zu flimmern
float3 ha=normalize(so-di);float nh=saturate(dot(n,ha)),ra=.0032+px*.18;float D=ra/(3.14159*pow(nh*nh*(ra-1)+1,2)),fh=.02+.98*pow(1-saturate(dot(ha,-di)),5);float son=min(D*fh*.85,4)*(1-Ruhig*.9*exp(-dot(q*float2(.7,1.3),q*float2(.7,1.3))));
// Wasserfarbe: in der Tiefe dunkelblau, in den Kämmen scheint Licht durch, unter Schaum sitzen Luftblasen und hellen auf
float du=saturate(.5+h0*1.7);float ge=pow(saturate(dot(normalize(di.xz),normalize(so.xz)))*.5+.5,2);
float3 fa=lerp(float3(.0010,.0075,.018),float3(.0035,.032,.050),du);fa+=float3(.004,.075,.075)*pow(du,2.5)*(.25+ge*saturate(.35+length(st)));
float luft=smoothstep(.02,.9,de)*(.45+.55*sa.r);fa=lerp(fa,float3(.020,.20,.235),luft*.62);
float3 f=fa*(1-fr)+hi*fr+float3(1,.90,.74)*son*(1-sm);
// Der Schaum selbst: matt, mit kleinen Blasen und Schatten
float ko=.62+.55*(sa.g*.5+sb.g*.5)+.25*(netz-.5);float li=.34+.72*saturate(dot(normalize(float3(-st.x*1.3,1,-st.y*1.3)),so));f=lerp(f,float3(.80,.90,.95)*ko*li*(.62+.42*smoothstep(0,.5,netz+de-1)),sm*lerp(.72,.96,smoothstep(0,.35,netz+de-1)));
// Gischt aus derselben Rechnung, mit Sonne von hinten: dünne Schleier leuchten, dichte Stellen werfen Schatten
if(Alter>0&&Alter<1.5){float3 d0=-au,d1=-a0;float2 ve=float2(dot(d0,re)/dot(d0,fw)-dot(d1,re)/dot(d1,fw),dot(d0,ob)/dot(d0,fw)-dot(d1,ob)/dot(d1,fw))*1.55;float2 g=float2((q.x-ve.x+1.15)/2.3,(-.68+2.3*512/682-(q.y-ve.y))/(2.3*512/682));
  if(all(g>0)&&all(g<1)){float z=clamp(Alter*32-.5,0,46.99);float3 s0=0,sx=0,sy=0;for(int k=0;k<2;k++){float i=floor(z)+k,m=k?frac(z):1-frac(z);float2 o0=float2(fmod(i,6)*682+1+g.x*680,floor(i/6)*512+1+g.y*510);
      float2 o=Gischt.SampleLevel(GischtSampler,o0/4096,0).rg;s0+=float3(-log(1.004-o.x),o.x,o.x*o.y)*m;sx.x+=-log(1.004-Gischt.SampleLevel(GischtSampler,(o0+float2(2.5,0))/4096,0).r)*m;sy.x+=-log(1.004-Gischt.SampleLevel(GischtSampler,(o0+float2(0,2.5))/4096,0).r)*m;}
    // Wasserhaut statt Nebel: dünn ist sie fast klar, dicht schimmert sie türkis, die Kanten spiegeln den Himmel, feine Rippen laufen mit
    float ab=smoothstep(1.5,1.25,Alter),de=max(0,s0.x)*ab,li=s0.z/max(.001,s0.y);float2 rp=float2(g.x*9,g.y*3.2+Alter*(Alter-.9)*1.6);float4 r1=Netz.SampleLevel(NetzSampler,rp*.55,0),r2=Netz.SampleLevel(NetzSampler,rp*float2(1.7,1.2)+.37,0);
    float2 gr=float2(sx.x-s0.x,sy.x-s0.x)*1.5+(float2(r1.r-r1.b,r2.r-r2.b))*.9*saturate(de*2);float3 n=normalize(float3(-gr,1));float ka=1-n.z,gl=pow(saturate(dot(n,normalize(float3(.36,-.50,.78)))),26);
    float3 tr=exp(-de*float3(.85,.34,.28));float weis=saturate(.05+.8*smoothstep(.70,1.05,r1.g*.55+r2.g*.6)+.40*smoothstep(.5,.05,abs(de-.34)*2.4)+.5*smoothstep(.35,0,g.y)+.45*smoothstep(.45,1.1,Alter))*(1-exp(-de*2.4));
    f=f*tr+lerp(float3(.01,.10,.15),float3(.06,.33,.38),saturate(li*1.1+.5*(r1.g-.5)))*(1-tr);f=lerp(f,float3(.52,.68,.76),saturate(ka*.9)*saturate(de*2.5)*.38);f=lerp(f,float3(.30,.42,.48)+float3(.66,.60,.52)*li,weis*.85);f+=float3(1,.95,.84)*gl*saturate(de*2)*(.35+li)*.9;}}
f*=1-.22*saturate(dot(q*.45,q*.45));f*=lerp(1,1-Ruhig*.45,exp(-dot(q*float2(.75,1.5),q*float2(.75,1.5))));
f*=1.75;f=(f*(2.51*f+.03))/(f*(2.43*f+.59)+.14);return saturate(f+(w.g.h21(UV*float2(1917,1081)+frac(Zeit*7.3)*91)-.5)*.014);
"""
b = MA.Bau('M_Vorspannwasser', shading_model=unreal.MaterialShadingModel.MSM_UNLIT); ST = unreal.MaterialSamplerType
s, ring, netz, meer, gischt = [b.n('TextureObjectParameter', parameter_name=n, texture=t, sampler_type=ST.SAMPLERTYPE_LINEAR_COLOR) for n, t in (('Schrift', T), ('Ring', WU), ('Netz', SN), ('Meer', VT), ('Gischt', GI))]
c = b.code(CODE, [('UV', b.n('TextureCoordinate')), ('Zeit', b.zahl('Zeit', 0)), ('Alter', b.zahl('Alter', -1)), ('Form', b.zahl('Form', 0)), ('Breite', b.zahl('Breite', 1.778)), ('Ruhig', b.zahl('Ruhig', 0)), ('Schrift', s), ('Ring', ring), ('Netz', netz), ('Meer', meer), ('Gischt', gischt)], MA.F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
unreal.log('GK FERTIG')
