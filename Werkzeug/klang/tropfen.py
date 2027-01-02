# Wassertropfen mit Cinematic-Bass-Drop: Sog, ein Atemzug Stille, heller Tropfen, tiefer Schlag, langer dunkler Raum
import math,random,struct,wave
R=48000; VOR=.60; D=5.0; N=int(D*R); random.seed(11); L=[0.]*N; Q=[0.]*N; HL=[0.]*N; HR=[0.]*N; pi2=2*math.pi
def dazu(t0,d,f,pan=0,hall=.3):
    i0=int((VOR+t0)*R); gl=math.cos((pan+1)*math.pi/4)*1.414; gr=math.sin((pan+1)*math.pi/4)*1.414
    for i in range(int(d*R)):
        k=i0+i
        if 0<=k<N: y=f(i/R); L[k]+=y*gl; Q[k]+=y*gr; HL[k]+=y*gl*hall; HR[k]+=y*gr*hall
# Blase im Wasser: kurzer Ton, der beim Aufsteigen höher wird. Das ist der typische Tropfenklang
def blase(f0,hoch,ab,g):
    ph=[0.]
    def f(t): ph[0]+=f0*(1+hoch*(1-math.exp(-t*26)))/R; return g*math.sin(pi2*ph[0])*math.exp(-t*ab)*min(1,t*900)
    return f
# Sog vor dem Einschlag, endet kurz vorher
z=[0.,0.]
def sog(t):
    x=t/.54; c=.01+.16*x**3; n=random.uniform(-1,1); z[0]+=c*(n-z[0]); z[1]+=c*(z[0]-z[1]); return 1.5*z[1]*x**2.6*min(1,(.54-t)*60)
dazu(-.60,.54,sog,0,.2)
# Der Tropfen selbst, klar und vorn, danach kleinere Nachtropfen
dazu(0,.30,blase(520,1.35,15,.80),0,.9); dazu(.004,.10,blase(1450,.5,42,.28),0,.7)
for t0,f0,g,p in ((.165,830,.34,-.35),(.30,1120,.22,.4),(.43,690,.20,-.1),(.62,1380,.11,.55),(.86,980,.10,-.5),(1.18,1560,.06,.3),(1.62,1210,.05,-.3)): dazu(t0,.22,blase(f0,1.0,24,g),p,1.1)
# Spritzer: weiches Rauschen, das dunkler wird, dazu viele winzige Tröpfchen, die zurückfallen
def gischt(seed):
    w=[0.,0.,0.]; r=random.Random(seed)
    def f(t): n=r.uniform(-1,1); c=.05+.40*math.exp(-t*5); w[0]+=c*(n-w[0]); w[1]+=c*(w[0]-w[1]); w[2]+=.02*(w[1]-w[2]); return (w[1]-w[2])*(.75*math.exp(-t*6.5)+.16*math.exp(-t*1.7))*min(1,t*160)
    return f
dazu(.012,2.6,gischt(1),-.7,.35); dazu(.018,2.6,gischt(2),.7,.35)
for k in range(150):
    t0=.22+random.expovariate(1/.42); f0=random.uniform(900,3800)
    if t0<2.6: dazu(t0,.05,blase(f0,.7,random.uniform(60,120),.050*random.random()**1.5*math.exp(-t0*.5)),random.uniform(-.9,.9),.5)
# Bass-Drop: Schlag und tiefer Ton, der langsam in den Keller gleitet. Obertöne sorgen dafür, dass er auch auf kleinen Boxen zu hören ist
ph=[0.,0.,0.]
def schlag(t): ph[0]+=(46+150*math.exp(-t*34))/R; return 1.0*math.sin(pi2*ph[0])*math.exp(-t*9)*min(1,t*700)
def sub(t):
    f=27+45*math.exp(-t*1.55)+40*math.exp(-t*14); ph[1]+=f/R; ph[2]+=f*1.006/R; s=math.sin(pi2*ph[1])+.35*math.sin(pi2*ph[2]); h=(1+2.6*math.exp(-t*2.2)); y=math.tanh(s*h)/math.tanh(h); return 1.15*y*min(1,t*55)*(.35*math.exp(-t*.7)+.65*math.exp(-t*1.5))*min(1,(4.2-t)*1.2)
dazu(.03,.6,schlag,0,.25); dazu(.045,4.2,sub,0,.06)
w=[0.,0.]
def grollen(t): n=random.uniform(-1,1); w[0]+=.010*(n-w[0]); w[1]+=.010*(w[0]-w[1]); return 9*w[1]*min(1,t*12)*math.exp(-t*1.1)
dazu(.03,3.6,grollen,0,.3)
# Großer dunkler Raum: acht Echoleitungen, die sich gegenseitig speisen
ds=[int(x*R) for x in (.0437,.0531,.0617,.0719,.0823,.0937,.1049,.1163)]; B=[[0.]*d for d in ds]; lp=[0.]*8; fb=[.5**(d/R/.62) for d in ds]; pre=int(.022*R)
for i in range(N):
    o=[B[j][i%ds[j]] for j in range(8)]; s=sum(o)*.25; xl=HL[i-pre] if i>=pre else 0; xr=HR[i-pre] if i>=pre else 0
    for j in range(8): lp[j]+=.34*((o[j]-s)*fb[j]-lp[j]); B[j][i%ds[j]]=lp[j]+(xl if j&1 else xr)*.5
    L[i]+=.55*(o[0]+o[2]-o[4]+o[6]); Q[i]+=.55*(o[1]-o[3]+o[5]+o[7])
for i in range(int(.5*R)): L[-1-i]*=i/(.5*R); Q[-1-i]*=i/(.5*R)
m=max(max(map(abs,L)),max(map(abs,Q))); k=1.25/m; L=[math.tanh(x*k)*.93/math.tanh(1.25) for x in L]; Q=[math.tanh(x*k)*.93/math.tanh(1.25) for x in Q]
with wave.open('D:/GermanKartUnreal/Import/S_tropfen.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes(b''.join(struct.pack('<hh',int(a*32767),int(b*32767)) for a,b in zip(L,Q)))
# Messung statt Gehör: Pegel je Viertelsekunde in Bass, Mitte, Höhe
def band(x,a,b):
    o=[];u=v=0; ca=1-math.exp(-pi2*a/R); cb=1-math.exp(-pi2*b/R)
    for y in x: u+=ca*(y-u); v+=cb*(y-v); o.append(v-u)
    return o
for n,a,b in (('tief',20,120),('mitte',300,1800),('hoch',2500,9000)):
    x=band(L,a,b); print(n,[round(20*math.log10(1e-5+math.sqrt(sum(y*y for y in x[j:j+12000])/12000))) for j in range(0,N-12000,12000)])
