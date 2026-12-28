// Muster je Fläche, aus dem bisherigen Spiel übertragen. p in Metern (y oben), n im selben Raum, w = Breite eines Bildpunkts in Metern.
struct GK {
  // Ganzzahlig, damit Nachbarfelder immer exakt denselben Wert sehen (sonst entstehen harte Kanten)
  float h21(float2 p){uint2 q=uint2(int2(floor(p*8.+.5)));uint h=(q.x*1597334677u)^(q.y*3812015801u);h=(h^(h>>15))*2246822519u;h=(h^(h>>13))*3266489917u;return float((h^(h>>16))&0xffffffu)/16777216.;}
  float vn(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);return lerp(lerp(h21(i),h21(i+float2(1,0)),f.x),lerp(h21(i+float2(0,1)),h21(i+float2(1,1)),f.x),f.y);}
  float fb(float2 p){float s=0,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=float2(1.6*p.x-1.2*p.y,1.2*p.x+1.6*p.y)+3.1;a*=.5;}return s;}
  // xyz = Farbe, w = Höhe fürs Relief
  float4 muster(float3 c,float k,float3 p,float3 n,float w){
    float3 t=abs(n.y)>.96?float3(1,0,0):normalize(cross(float3(0,1,0),n));float3 b=cross(n,t);float2 u=float2(dot(p,t),dot(p,b));if(b.y<0)u.y=-u.y;
    float2 q,f;float r,e,v,m;
    if(k>13.5){float a=atan2(p.x,p.z+.05),y=p.y;float g=vn(float2(a*34.+.7*sin(y*13.),y*7.)),g2=vn(float2(a*92.+sin(y*17.),y*13.));return float4(c*(.7+.42*g+.28*g2),(g*.6+g2*.4)*.004);}
    if(k>12.5)return float4(c,0);
    if(k>11.5){float2 s=abs(n.z)>.5?p.xy:abs(n.x)>.5?p.zy:p.xz;e=1.-smoothstep(.0008,.0026,w);float2 g=sin(s*820.);return float4(c*(1.+.1*g.x*g.y*e+.12*(vn(s*9.)-.5)),.0006*g.x*g.y*e+.003*vn(s*9.));}
    if(k>7.5)return float4(c,0);
    if(k<.5)return float4(c*(.94+.12*vn(u*1.1)),0);
    if(k<1.5){q=u/float2(.95,.38);r=floor(q.y);q.x+=fmod(abs(r),2.)*.5;f=frac(q);e=1.-smoothstep(.12,.42,w);float2 d=min(f,1-f)*float2(.95,.38);m=1-smoothstep(.016,.034,min(d.x,d.y));v=h21(floor(q))-.5;float ru=vn(u*17.);
      return float4(lerp(c,lerp(c*(1.+v*.4+.22*(ru-.5)),c*.62+.05,m),e)*(.86+.28*vn(u*.35)),e*((1-m)*.02+ru*.004*(1-m)));}
    if(k<2.5){q=u/float2(.85,.75);r=floor(q.y);q.x+=fmod(abs(r),2.)*.5;f=frac(q);e=1.-smoothstep(.2,.7,w);float a=f.y-.32*(1.-sqrt(max(0.,1.-pow(2.*f.x-1.,2.))));v=h21(floor(q))-.5;return float4(lerp(c,c*(1.+v*.3)*lerp(.55,1.08,smoothstep(.02,.2,a)),e),e*.045*smoothstep(.0,.25,a)*(1-.5*a));}
    if(k<3.5){q=u/float2(4.,.42);r=floor(q.y);e=1.-smoothstep(.1,.4,w);float g=vn(float2(u.x*1.4+r*7.,u.y*13.)),g2=vn(float2(u.x*5.+r*3.,u.y*60.));m=step(.06,frac(q.y));return float4(lerp(c,c*(.84+.24*g+.12*g2+.18*(h21(float2(r,3.))-.5))*lerp(.45,1.,m),e),e*(m*.014+g2*.002));}
    if(k<4.5){q=u/float2(2.3,1.15);r=floor(q.y);q.x+=fmod(abs(r),2.)*.5;f=frac(q);e=1.-smoothstep(.2,.8,w);float2 d=min(f,1-f)*float2(2.3,1.15);m=1-smoothstep(.015,.04,min(d.x,d.y));v=h21(floor(q))-.5;float ru=fb(u*3.);return float4(lerp(c,lerp(c*(1.+v*.2+.24*(ru-.5)),c*.6,m),e),e*((1-m)*.016+ru*.01*(1-m)));}
    if(k<5.5){e=1.-smoothstep(.15,.7,w);float a=vn(p.xz*2.6+p.y*1.9),d=vn(p.xy*4.3+p.z*3.1),g=vn(p.xy*11.+p.z*7.),h=vn(p.zy*13.-p.x*6.);return float4(c*lerp(1.,.74+.42*smoothstep(.35,.62,a*.6+d*.4)+.34*(smoothstep(.4,.6,g*.5+h*.5)-.5),e)*(.9+.2*vn(p.xz*.5)),e*.05*(g*.5+h*.5));}
    if(k<6.5){float a=vn(p.xz*.11),d=vn(p.xz*float2(2.2,3.4)),g=vn(p.xz*float2(9.,4.));e=1.-smoothstep(.1,.5,w);float ff=vn(p.xz*float2(31.,19.)),e2=1.-smoothstep(.03,.14,w),qq=vn(p.xz*.55+7.);c=lerp(c,c*float3(1.22,1.06,.62),.5*smoothstep(.52,.78,vn(p.xz*.045+3.)));return float4(c*(.78+.24*a+.14*qq+(.26*(smoothstep(.35,.65,d)-.5)+.22*(g-.5))*e+.3*(ff-.5)*e2),e2*(.03*ff+.02*g));}
    e=1.-smoothstep(.2,.8,w);float g=fb(u*7.);return float4(c*(1.+(.16*(vn(u*1.3)-.5)+.12*(g-.5))*e)*(.88+.24*vn(u*.4)),e*.006*g);
  }
  // Fahrbahn: Körnung, Risse, geflickte Stellen, dazu die Höhe fürs Relief
  float riss(float2 g){float2 z=g+1.6*float2(vn(g*.9),vn(g*.9+9.))-.8;float2 i=floor(z*.33),f=frac(z*.33);float a=9,b=9;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float2 o=float2(x,y),r=o+float2(h21(i+o),h21(i+o+31.7))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
};
GK g;
