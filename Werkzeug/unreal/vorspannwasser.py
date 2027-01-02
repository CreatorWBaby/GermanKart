# Baut M_Vorspannwasser: echte Wasserfläche für den Pflichthinweis vor dem Intro. Ein Bild füllt den Schirm, alles rechnet die Grafikkarte.
# Zeit läuft durch, Alter = Sekunden seit dem Eintauchen (vorher negativ), Form = 0 bis 1, so weit stehen die Buchstaben aus T_Welle in den Wellen
import unreal, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import materialien as MA
E, AT, P, CO = MA.E, MA.AT, MA.P, MA.CO
t = unreal.AssetImportTask(); t.filename = os.path.normpath(os.path.join(MA.HIER, '..', '..', 'Import', 'T_Welle.png')); t.destination_path = '/Game/Anzeige'; t.destination_name = 'T_Welle'; t.automated = t.replace_existing = t.save = True
if os.path.exists(t.filename): AT.import_asset_tasks([t])
T = unreal.load_asset('/Game/Anzeige/T_Welle')
for k, v in dict(srgb=False, compression_settings=unreal.TextureCompressionSettings.TC_BC7, lod_group=unreal.TextureGroup.TEXTUREGROUP_UI, never_stream=True, mip_gen_settings=unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS, address_x=unreal.TextureAddress.TA_CLAMP, address_y=unreal.TextureAddress.TA_CLAMP).items(): T.set_editor_property(k, v)
E.save_loaded_asset(T)
WASSER = '''
struct WA { GK g; float T,A,S;
  // Seegang: viele Wellen aus verschiedenen Richtungen mit spitzen Kämmen, jede verschiebt die nächste ein Stück
  float meer(float2 p,int n){float s=0,w=0,a=1,f=.85,z=.95,r=.7;for(int i=0;i<n;i++){float2 d=float2(sin(r),cos(r));float x=dot(d,p)*f+T*z;float e=exp(sin(x)-1);p-=d*e*cos(x)*a*.30;s+=e*a;w+=a;a*=.805;f*=1.2;z*=1.085;r+=2.399;}return s/w;}
  // Ringe nach dem Eintauchen, dazu Trichter und der Wasserberg, der zurückschwappt
  float ringe(float2 p){if(A<=0)return 0;float r=length(p),c=2.5*A+.25;float2 wi=p/max(r,.01);float zk=lerp(1,.62+1.5*g.vn(wi*3.4+20+A*1.5)*g.vn(wi*7+50+r*1.2-A*2),smoothstep(.15,.6,r));c+=.16*(zk-1);float h=.50*lerp(1,zk,exp(-1.6*A))*smoothstep(c+.2,c-.25,r)*exp(-.50*max(0,c-r))*exp(-.62*A)/(.55+.30*r)*sin((r-c)*7.2);
    h-=.85*exp(-r*r*1.6)*exp(-6*A)*saturate(A*14);h+=.55*(.55+.9*g.vn(p*5+A*3))*exp(-r*r*3.2)*smoothstep(.16,.42,A)*exp(-3.6*max(0,A-.42));return h;}
  float2 uv(float2 p){float2 q=p+(float2(g.vn(p*1.7+T*.5),g.vn(p*1.7+9-T*.45))-.5)*(.10+.9*(1-S));return float2(q.x/6.9+.5,.5-(q.y-.05)/3.45);}
};
'''
CODE = WASSER + '''
WA w;w.T=Zeit;w.A=Alter;w.S=Form;
float2 q=float2((UV.x*2-1)*Breite,1-UV.y*2);float3 au=float3(0,3.7,-2.75),fw=normalize(float3(0,.1,.05)-au),re=float3(1,0,0),ob=cross(fw,re),di=normalize(fw*1.55+re*q.x+ob*q.y);
// Blick auf die gewellte Fläche: in kleinen Schritten hinab, bis der Strahl unter Wasser ist
float t0=(au.y-.95)/-di.y,t1=(au.y+.35)/-di.y,dt=(t1-t0)/14,tt=t0,vor=1;float3 p=au+di*t0;
for(int i=0;i<15;i++){p=au+di*tt;float2 u=w.uv(p.xz);float h=w.meer(p.xz,8)*.55+w.ringe(p.xz)+Form*.34*Texture2DSampleLevel(Schrift,SchriftSampler,u,0).g;float d=p.y-h;if(d<0){tt-=dt*saturate(-d/(vor-d+1e-4));break;}vor=d;tt+=dt;}
p=au+di*tt;float2 x=p.xz;float e=.0022*tt;
#define HH(o) (w.meer(x+o,24)*.55+w.ringe(x+o)+Form*.34*Texture2DSampleLevel(Schrift,SchriftSampler,w.uv(x+o),0).g)
float h0=HH(float2(0,0)),hx=HH(float2(e,0)),hz=HH(float2(0,e));float3 n=normalize(float3(h0-hx,e,h0-hz));
float r=length(x),nv=saturate(dot(n,-di)),fr=.02+.98*pow(1-nv,5);float3 rf=reflect(di,n);rf.y=abs(rf.y);
// Abendhimmel mit Wolken und tiefer Sonne, spiegelt sich im Wasser
float3 so=normalize(float3(-.50,.62,.66));float2 wo=rf.xz/(rf.y+.25);float wk=smoothstep(.42,.78,w.g.fb(wo*1.5+Zeit*.03));
float3 hi=lerp(float3(.62,.66,.68),float3(.035,.12,.30),pow(saturate(rf.y),.55));hi=lerp(hi,float3(.95,.80,.66),wk*.55);
float gl=saturate(dot(rf,so));float3 son=float3(1,.80,.52)*(pow(gl,1400)*42+pow(gl,180)*1.6+pow(gl,24)*.10);
// Tiefe: dunkles Blau, dünne Kämme leuchten türkis
float hk=saturate((h0-.12)*1.9);float3 c=float3(.0012,.014,.026)+float3(.004,.085,.095)*hk*hk*(.35+.65*saturate(1-nv*.7))+float3(.004,.05,.055)*saturate(n.z*.6+.15);
c+=hi*fr+son*(1-Ruhig*.93*exp(-pow(dot(q*float2(.72,1.25),q*float2(.72,1.25)),2)));
// Schaum: bricht beim Eintauchen auf, läuft mit dem ersten Ring nach außen und zerfällt zu einem Netz
float2 sp=x*3.1+n.xz*.5;float ne=w.g.fb(sp*1.7+Zeit*.12),la=1-abs(2*w.g.vn(sp*2.3+ne*2.2)-1),lb=1-abs(2*w.g.vn(sp*5.1-ne*1.7+4)-1);float netz=saturate(pow(la,3)*.9+pow(lb,4)*.6);
float sm=0;if(Alter>0){float ri=2.5*Alter+.1,ba=exp(-pow((r-ri)/(.22+.28*Alter),2))*exp(-1.1*Alter);float sc=exp(-pow(r/(.75+1.35*min(Alter,1.2)),4))*exp(-1.15*Alter);sm=saturate(ba*(.35+1.1*ne)*1.5-.18)+saturate(sc*1.7-(1-netz*.8-ne*.35)*1.35*saturate(.45+Alter*3));}
float3 b=Texture2DSampleLevel(Schrift,SchriftSampler,w.uv(x),0).rgb;float in_=smoothstep(.35,.75,b.g),ra=smoothstep(.05,.42,b.g)*smoothstep(.95,.50,b.g);
c=lerp(c,float3(.006,.115,.135)*(.55+.75*saturate(n.z+.35)+.5*ne)+hi*(fr*1.1+.035)+son*.8,Form*in_*.9);c+=Form*in_*float3(.10,.34,.34)*pow(la,6)*.35;sm+=Form*ra*saturate(ne*1.6-.32+.5*netz)*.9;
sm=saturate(sm)*(.65+.35*ne);c=lerp(c,float3(.74,.86,.90)*(.30+.75*saturate(dot(n,so)))*(.72+.5*ne)+son*.05,sm);
c*=1-.30*saturate(dot(q*.42,q*.42));c*=lerp(1,1-Ruhig*.55,exp(-dot(q*float2(.75,1.5),q*float2(.75,1.5))));
c*=1.5;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return saturate(c);
'''
b = MA.Bau('M_Vorspannwasser', shading_model=unreal.MaterialShadingModel.MSM_UNLIT)
s = b.n('TextureObjectParameter', parameter_name='Schrift', texture=T, sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
c = b.code(CODE, [('UV', b.n('TextureCoordinate')), ('Zeit', b.zahl('Zeit', 0)), ('Alter', b.zahl('Alter', -1)), ('Form', b.zahl('Form', 0)), ('Breite', b.zahl('Breite', 1.778)), ('Ruhig', b.zahl('Ruhig', 0)), ('Schrift', s)], MA.F3); b.aus(c, 'return', P.MP_EMISSIVE_COLOR); b.fertig()
unreal.log('GK FERTIG')
