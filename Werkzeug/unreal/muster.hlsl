// Muster je Fläche, aus dem bisherigen Spiel übertragen. p in Metern (y oben), n im selben Raum, w = Breite eines Bildpunkts in Metern.
struct GK {
  // Ganzzahlig, damit Nachbarfelder immer exakt denselben Wert sehen (sonst entstehen harte Kanten)
  float h21(float2 p){uint2 q=uint2(int2(floor(p*8.+.5)));uint h=(q.x*1597334677u)^(q.y*3812015801u);h=(h^(h>>15))*2246822519u;h=(h^(h>>13))*3266489917u;return float((h^(h>>16))&0xffffffu)/16777216.;}
  float vn(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);return lerp(lerp(h21(i),h21(i+float2(1,0)),f.x),lerp(h21(i+float2(0,1)),h21(i+float2(1,1)),f.x),f.y);}
  float fb(float2 p){float s=0,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=float2(1.6*p.x-1.2*p.y,1.2*p.x+1.6*p.y)+3.1;a*=.5;}return s;}
  // Wo im Watt Wasser steht
  float pfuetze(float2 q){return smoothstep(.53,.60,fb(q*.17+2.)*.72+vn(q*.9)*.28);}
  // xyz = Farbe, w = Höhe fürs Relief
  float4 muster(float3 c,float k,float3 p,float3 n,float w){
    // Richtung in 24 Stufen: auf runden Türmen und Säulen bleiben Fugen gerade
    float az=floor(atan2(n.z,n.x)*3.8197186+.5)*.2617994;float3 t=abs(n.y)>.96?float3(1,0,0):float3(sin(az),0,-cos(az));float3 b=cross(n,t);float2 u=float2(dot(p,t),dot(p,b));if(b.y<0)u.y=-u.y;
    float2 q,f;float r,e,v,m;
    // Brunnenbecken und Teiche: laufende Kräusel und Lichtnetz am Grund
    // Trockener Sand: vom Wind gelegte Rippeln, Fußspuren verweht, Muschelsplitter und glitzernde Körner
    // Zugefrorener See: dunkle Tiefe, helle Sprünge, eingefrorene Blasen, verwehter Schnee
    if(k>23.5){q=p.xz;e=1.-smoothstep(.03,.2,w);float fl=fb(q*.22),s1=smoothstep(.035,.0,abs(fb(q*.31+7.)-.5)),s2=smoothstep(.03,.0,abs(fb(q*.9+19.)-.48))*e,wh=smoothstep(.55,.72,fb(q*.16+30.)*.8+vn(q*1.3)*.2);float2 ci=floor(q/.3);float bl=h21(ci)>.8?1.-smoothstep(.02,.05,length(frac(q/.3)-.5-(float2(h21(ci+3.),h21(ci+9.))-.5)*.6)*.3):0;
      float3 cc=c*(.55+.6*fl)+s1*.30+s2*.16+bl*e*.16;cc=lerp(cc,float3(.86,.91,.97),wh*.85);return float4(cc,.012*wh+.004*s1);}
    // Schnee: vom Wind geglättete Wellen, Kristalle, kleine Klumpen, im Schatten bläulich
    if(k>22.5){q=n.y>.45?p.xz:u;e=1.-smoothstep(.02,.14,w);float e2=1.-smoothstep(.004,.02,w),fl=fb(q*.35),kl=vn(q*9.)*.6+vn(q*23.)*.4,wi=vn(float2(dot(q,float2(.8,.6))*3.2,dot(q,float2(-.6,.8))*.9)+fl*2.),gl=step(.985,h21(floor(q*140.)))*e2;
      float3 cc=c*lerp(float3(.84,.90,.99),float3(1.02,1.02,1.02),saturate(.25+.75*fl+.3*(wi-.5)))*(1+.07*(kl-.5)*e)+gl*.22;return float4(cc,e*(.010*wi+.006*kl)+.03*fl);}
    if(k>21.5){q=n.y>.5?p.xz:u;e=1.-smoothstep(.02,.14,w);float e2=1.-smoothstep(.006,.03,w),fl=fb(q*.33),wa=fb(q*.8+5.)*3.4+vn(q*3.1)*.5,ph=dot(q,float2(.82,.57))/.24+wa;f.x=frac(ph);float ri=f.x<.68?f.x/.68:(1.-f.x)/.32;ri*=smoothstep(.30,.55,fb(q*.21+9.));float de=smoothstep(.42,.7,vn(q*1.7+3.))*smoothstep(.5,.75,fb(q*.6+20.));
      float2 ci=floor(q/.42);float h=h21(ci),mu=h>.86?1.-smoothstep(.016,.026,length((frac(q/.42)-.5-(float2(h21(ci+7.),h21(ci+13.))-.5)*.7)*.42*float2(1.,1.6))):0;float ko=h21(floor(q*170.));
      float3 cc=c*(.80+.20*ri*e+.42*(fl-.45)-.12*de+.18*(vn(q*37.)-.5)*e+.14*(ko-.5)*e2);cc=lerp(cc,float3(.86,.80,.72)*(.7+.3*h21(ci+3.)),mu*e*.9);return float4(cc,e*(.013*ri+.004*vn(q*37.)+.012*mu-.018*de)+.05*fl);}
    // Watt: feuchte Rippeln, dazwischen stehende Pfützen, Kothäufchen und Algen
    if(k>20.5){q=n.y>.5?p.xz:u;e=1.-smoothstep(.04,.3,w);float pf=pfuetze(q),wa=fb(q*.45)*4.6+vn(q*1.9)*.55,ph=dot(q,float2(.36,.93))/.46+wa;f.x=frac(ph);float ri=smoothstep(0.,.55,f.x)*(1.-smoothstep(.62,1.,f.x)),fl=fb(q*.2),al=smoothstep(.56,.72,fb(q*.9+31.))*(1-pf);
      float2 ci=floor(q/.8);float h=h21(ci);float2 g2=(frac(q/.8)-.5-(float2(h21(ci+5.),h21(ci+11.))-.5)*.6)*.8;float ha=h>.72?1.-smoothstep(.03,.085,length(g2)+.02*sin(atan2(g2.y,g2.x)*3.+length(g2)*160.)):0;
      float3 cc=c*(.66+.40*ri*lerp(.4,1.,e)+.55*(fl-.45)+.16*(vn(q*23.)-.5)*e);cc=lerp(cc,c*float3(.50,.62,.34),al*.45);cc=lerp(cc,c*1.16*(.8+.4*vn(q*60.)),ha*e);cc=lerp(cc,cc*float3(.46,.52,.60),pf*.8);return float4(cc,(1-pf)*(e*(.030*ri+.03*ha+.005*vn(q*23.))+.03)+.0015*vn(q*7.)*pf);}
    // Reetdach: überlappende Lagen aus Halmen mit ausgefransten Kanten, Schatten unter jeder Lage, etwas Moos
    if(k>19.5){e=1.-smoothstep(.05,.5,w);float z=vn(float2(u.x*1.1,3.))*.26+vn(float2(u.x*8.3,7.))*.11+vn(float2(u.x*31.,1.))*.06*e,y=(u.y+z)/.86;r=floor(y);float l=frac(y),h1=vn(float2(u.x*24.+r*13.,u.y*1.2)),h2=vn(float2(u.x*67.+r*5.,u.y*2.7)),fl=fb(u*.45),mo=smoothstep(.55,.72,fb(u*.8+11.));
      float3 cc=c*(.62+.36*h1+.26*h2*e+.34*(fl-.5)+.16*(h21(float2(r,9.))-.5))*lerp(1.,lerp(.42,1.12,1.-smoothstep(.78,1.,l)),.45+.55*e);return float4(lerp(cc,cc*float3(.60,.84,.42),mo*.5),e*(.055*(1-l)+.014*h1+.007*h2));}
    // Riffelblech der Schanzen: erhabene Rauten, verschraubte Platten, abgefahrener Lack
    if(k>18.5){q=p.xz/.24;float2 ci=floor(q);f=frac(q)-.5;f=fmod(abs(ci.x+ci.y),2.)>.5?float2(f.x+f.y,f.x-f.y)*.7071:float2(f.x-f.y,f.x+f.y)*.7071;e=1.-smoothstep(.03,.16,w);float ra=1.-smoothstep(.30,.42,length(f*float2(1.,3.2)));float2 P=float2(2.4,2.4),g=frac(p.xz/P),d=min(g,1-g)*P;e=max(e,0);float e4=1.-smoothstep(.1,.5,w),fu=1-smoothstep(.02,.045,min(d.x,d.y)),bo=1-smoothstep(.05,.07,length(d-.17));
        float ab=smoothstep(.50,.66,vn(p.xz*.9)*.45+vn(p.xz*4.1)*.33+vn(p.xz*13.)*.22+.10*ra*e),sm=fb(p.xz*.45);float3 cc=lerp(c*(.62+.5*sm),float3(.30,.29,.28)*(.7+.6*vn(p.xz*7.)),ab*.85);cc*=lerp(1.,.72+.42*ra,e)*(1-.7*fu*e4)*lerp(1.,.55,bo*e4);return float4(cc,(ra*.006*e+bo*.012*e4-fu*.012*e4));}
    if(k>17.5){float tt=View.GameTime;q=p.xz;float r1=vn(q*2.6+float2(tt*.9,-tt*.6)),r2=vn(q*5.7-float2(tt*1.3,tt*1.1)),r3=vn(q*12.+float2(-tt*1.9,tt*1.6));e=1.-smoothstep(.05,.5,w);float net=1.-smoothstep(.0,.16,riss(q*1.9+float2(r1,r2)*.5+tt*.12));
      return float4(c*(.42+.34*r1+.2*r2)+float3(.35,.5,.5)*net*.22*e,e*(r1*.045+r2*.022+r3*.008));}
    if(k>16.5){float hell=dot(c,.333),z=hell>.55?.4:1;float ga=vn(float2(u.x*.07+vn(u*.02)*3.,u.y*.013)),gb=vn(float2(u.x*.21+vn(u*.05)*2.,u.y*.045)),fl=fb(u*.035),kl=fb(u*.4),fe=fb(u*2.5);e=1.-smoothstep(.15,.9,w);
      float sp=abs(vn(float2(u.x*.09+fl*5.,u.y*.03+fl*3.))-.5),sch=vn(float2(u.x*.006,u.y*.22+fl*6.));float hh=.42*ga+.26*gb+.22*fl+.10*kl;float s=.50+.98*hh+.16*(sch-.5)+.22*(kl-.5)+.2*(fe-.5)*e;s*=lerp(.62,1.,smoothstep(.0,.05,sp));
      return float4(c*lerp(1.,s,z)*lerp(float3(1.05,1.,.93),float3(.95,1.,1.07),fl),hh*5.+kl*.5+fe*.05*e);}
    if(k>15.5){float2 P=float2(3.1,1.55);q=u/P;f=frac(q);e=1.-smoothstep(.12,.6,w);float2 d=min(f,1-f)*P;m=1-smoothstep(.008,.024,min(d.x,d.y));float2 nq=float2(frac(u.x/.31)-.5,min(f.y,1-f.y)*P.y-.09);float nt=(1-smoothstep(.016,.026,length(float2(nq.x*.31,nq.y))))*(1.-smoothstep(.02,.09,w));
      float lauf=vn(float2(u.x*2.3,u.y*.16)),dr=smoothstep(.55,.95,vn(float2(u.x*5.1,u.y*.35)))*f.y,fl=fb(u*.7);v=h21(floor(q))-.5;return float4(c*(1.+v*.08*e)*(.88+.16*lauf+.14*(fl-.5))*(1-.16*dr)*lerp(1.,.5,m*e)*(1+.25*nt),e*(-m*.006+nt*.006));}
    if(k>14.5){float2 P=float2(2.7,1.35);q=u/P;f=frac(q);e=1.-smoothstep(.2,.9,w);float2 d=min(f,1-f)*P;m=1-smoothstep(.012,.035,min(d.x,d.y));float lo=1-smoothstep(.035,.055,length((abs(f-.5)-float2(.3,0))*P));v=h21(floor(q))-.5;
      float lauf=vn(float2(u.x*1.6,u.y*.13)),l2=vn(float2(u.x*6.3,u.y*.28)),fl=fb(u*.42),ko=fb(u*6.),br=vn(float2(u.x*.6,u.y*9.));return float4(c*(1.+v*.17)*(.76+.2*lauf+.10*l2+.34*(fl-.5)+(.16*(ko-.5)+.07*(br-.5))*e+.1)*lerp(1.,.55,m*e)*lerp(1.,.45,lo*e),e*(.01*(1-m)-.018*lo+ko*.006));}
    if(k>13.5){float a=atan2(p.x,p.z+.05),y=p.y;float g=vn(float2(a*34.+.7*sin(y*13.),y*7.)),g2=vn(float2(a*92.+sin(y*17.),y*13.));return float4(c*(.7+.42*g+.28*g2),(g*.6+g2*.4)*.004);}
    if(k>12.5)return float4(c,0);
    if(k>11.5){float2 s=abs(n.z)>.5?p.xy:abs(n.x)>.5?p.zy:p.xz;e=1.-smoothstep(.0008,.0026,w);float2 g=sin(s*820.);return float4(c*(1.+.1*g.x*g.y*e+.12*(vn(s*9.)-.5)),.0006*g.x*g.y*e+.003*vn(s*9.));}
    if(k>7.5)return float4(c,0);
    if(k<.5){e=1.-smoothstep(.06,.5,w);float kk=fb(u*5.);return float4(c*(.90+.14*vn(u*1.1)+.06*vn(float2(u.x*2.1,u.y*.3))+.12*(kk-.5)*e),e*.0045*kk);}
    if(k<1.5){q=u/float2(.95,.38);r=floor(q.y);q.x+=fmod(abs(r),2.)*.5;f=frac(q);e=1.-smoothstep(.12,.42,w);float2 d=min(f,1-f)*float2(.95,.38);m=1-smoothstep(.016,.034,min(d.x,d.y));v=h21(floor(q))-.5;float ru=vn(u*17.);
      return float4(lerp(c,lerp(c*(1.+v*.4+.22*(ru-.5)),c*.62+.05,m),e)*(.86+.28*vn(u*.35)),e*((1-m)*.02+ru*.004*(1-m)));}
    if(k<2.5){q=u/float2(.85,.75);r=floor(q.y);q.x+=fmod(abs(r),2.)*.5;f=frac(q);e=1.-smoothstep(.2,.7,w);float a=f.y-.32*(1.-sqrt(max(0.,1.-pow(2.*f.x-1.,2.))));v=h21(floor(q))-.5;return float4(lerp(c,c*(1.+v*.3)*lerp(.55,1.08,smoothstep(.02,.2,a)),e),e*.045*smoothstep(.0,.25,a)*(1-.5*a));}
    if(k<3.5){q=u/float2(4.,.42);r=floor(q.y);e=1.-smoothstep(.1,.4,w);float g=vn(float2(u.x*1.4+r*7.,u.y*13.)),g2=vn(float2(u.x*5.+r*3.,u.y*60.));m=step(.06,frac(q.y));return float4(lerp(c,c*(.84+.24*g+.12*g2+.18*(h21(float2(r,3.))-.5))*lerp(.45,1.,m),e),e*(m*.014+g2*.002));}
    if(k<4.5){q=u/float2(2.3,1.15);r=floor(q.y);q.x+=fmod(abs(r),2.)*.5;f=frac(q);e=1.-smoothstep(.2,.8,w);float2 d=min(f,1-f)*float2(2.3,1.15);m=1-smoothstep(.02,.055,min(d.x,d.y));v=h21(floor(q))-.5;float ru=fb(u*3.),ve=vn(float2(u.x*1.3,u.y*.17)),fl=fb(u*.35);c*=.86+.16*ve+.3*(fl-.5)+.06;return float4(lerp(c*(1.+v*.12),lerp(c*(1.+v*.34+.3*(ru-.5)),c*.5,m),e),e*((1-m)*.016+ru*.01*(1-m)));}
    if(k<5.5){e=1.-smoothstep(.35,1.5,w);float a=vn(p.xz*2.6+p.y*1.9),d=vn(p.xy*4.3+p.z*3.1),g=vn(p.xy*11.+p.z*7.),h=vn(p.zy*13.-p.x*6.);return float4(c*lerp(1.,.74+.42*smoothstep(.35,.62,a*.6+d*.4)+.34*(smoothstep(.4,.6,g*.5+h*.5)-.5),e)*(.9+.2*vn(p.xz*.5)),e*.05*(g*.5+h*.5));}
    if(k<6.5){float a=vn(p.xz*.11),d=vn(p.xz*float2(2.2,3.4)),g=vn(p.xz*float2(9.,4.));e=1.-smoothstep(.1,.5,w);float ff=vn(p.xz*float2(31.,19.)),e2=1.-smoothstep(.03,.14,w),e3=1.-smoothstep(.5,2.6,w),qq=vn(p.xz*.55+7.);
      // Von weit her: Wiesenflecken, Kleeinseln, trockene Kuppen und Büschel mit Schatten. Aus der Nähe: Halme und Erde
      float bu=smoothstep(.50,.70,vn(p.xz*.83+qq*1.7)*.62+vn(p.xz*1.9+3.)*.38);[branch] if(c.x<0)return float4(0,0,0,e2*(.034*ff+.024*g)+e*.05*bu); // nur Höhe gefragt
      float wg=saturate((c.y-max(c.x*.8,c.z))*9.);float gr=fb(p.xz*.021+5.),mi=fb(p.xz*.13+17.);c=lerp(c,c*float3(1.30,1.08,.55),.62*smoothstep(.50,.72,gr)*wg);c=lerp(c,c*float3(.62,.86,.70),.55*smoothstep(.52,.70,mi)*wg);
      float er=smoothstep(.70,.80,vn(p.xz*.31+41.)*.6+mi*.55)*e;c=lerp(c,float3(.17,.115,.06)*(.8+.5*g),.55*er*wg);
      return float4(c*(.80+.24*a+.14*qq-.20*bu*e3+(.26*(smoothstep(.35,.65,d)-.5)+.22*(g-.5))*e+.34*(ff-.5)*e2),e2*(.034*ff+.024*g)+e*.05*bu);}
    e=1.-smoothstep(.2,.8,w);float g=fb(u*7.),ve=vn(float2(u.x*2.1,u.y*.15)),v2=vn(float2(u.x*8.,u.y*.4));return float4(c*(1.+(.2*(vn(u*1.3)-.5)+.2*(g-.5)+.08*(v2-.5))*e)*(.80+.22*fb(u*.4)*1.2+.12*ve),e*.009*g);
  }
  // Fahrbahn: Körnung, Risse, geflickte Stellen, dazu die Höhe fürs Relief
  float riss(float2 g){float2 z=g+1.6*float2(vn(g*.9),vn(g*.9+9.))-.8;float2 i=floor(z*.33),f=frac(z*.33);float a=9,b=9;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float2 o=float2(x,y),r=o+float2(h21(i+o),h21(i+o+31.7))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
};
GK g;
