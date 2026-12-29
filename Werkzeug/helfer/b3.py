import re
p='D:/GermanKartStrecken/public/js/berlin.js'; t=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in t else '\n'; t=t.replace('\r\n','\n')
def e(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
# ---- Alexanderplatz
e("kahl(x, z) { return x > -92 && x < 224 && (z < -16 && z > -88 || z > 16 && z < 40 && x < 172); },","kahl(x, z) { return x > -62 && x < 318 && z > -96 && z < 48; },")
a=t.index("  height(h, x, z, n) { const k = Math.min(smooth(-112, -92, x)"); z=t.index("\n",a)
t=t[:a]+"  height(h, x, z, n) { const k = Math.min(smooth(-78, -62, x), 1 - smooth(312, 322, x), smooth(-112, -96, z), 1 - smooth(48, 64, z)); return n.y > -.6 && n.y < .7 ? h + (-.5 - h) * k : h; },"+t[z:]
e("b.add(G.box(316, .2, 72), 0xb9b2bf, 66, -.46, -52); b.add(G.box(264, .2, 24), 0xb9b2bf, 40, -.46, 28); for (let i = 0; i < 20; i++) b.add(G.box(.5, .22, 72), 0x8f889a, -86 + i * 16, -.455, -52);",
  "b.add(G.box(374, .2, 142), 0xb9b2bf, 125, -.46, -24); for (let i = 0; i < 24; i++) b.add(G.box(.5, .22, 142), 0x8f889a, -56 + i * 16, -.455, -24);")
e("this.uhr = [104, w.height(104, -33), -33]; w.block(104, -33, 5); b.at(104, this.uhr[1], -33, 0, q =>","const I0 = T.inseln[0], I1 = T.inseln[1]; this.uhr = [I0.x, I0.y + .1, I0.z]; w.block(I0.x, I0.z, 6); b.at(...this.uhr, 0, q =>")
e("brunnen(150, -40, 6.5); brunnen(52, 38, 6.5); brunnen(296, -18, 9);","brunnen(I1.x, I1.z, 7); brunnen(52, 42, 6.5); brunnen(290, 62, 9);")
i=t.index("const brunnen = (x, z, R)"); j=t.index("\n",i); seg=t[i:j]; print(seg[:1400])
def schieb(x,z,nx,nz,rot=None):
    global t
    pat=re.compile(r"w\.block\(%s, %s, (\d+)\); b\.at\(%s, w\.height\(%s, %s\) - (\.\d), %s,"%(x,z,x,x,z,z)); m=pat.search(t); assert m,(x,z); t=t[:m.start()]+f"w.block({nx}, {nz}, {m[1]}); b.at({nx}, w.height({nx}, {nz}) - {m[2]}, {nz},"+t[m.end():]
schieb('128','-72','128','-78'); schieb('198','-44','202','-70'); schieb('-44','-62','-14','-66'); schieb('-214','-6','-150','-222')
e("near(236, 46), s45 = near(330, 48), s7 = near(352, -72);","near(-82, -392), s45 = near(-82, -330), s7 = near(-82, -270);")
e("near(-216, -74), s20 = near(-170, 58),","near(-80, -258), s20 = near(-80, -110),")
e("near(-150, 44), T.len - 30, e, 17, 13","near(-82, -100), T.len - 78, e, 17, 13")
e("[near(-108, 10), -1, 'Kaffee Kiez'","[near(-82, -70), 1, 'Kaffee Kiez'")
a=t.index("for (const [x, z, a, f] of [[60, 168, .1, 11]"); z=t.index("]]) if (w.free(x, z, 14, 20))",a)
t=t[:a]+"for (const [x, z, a, f] of [[60, 168, .1, 11], [150, 186, -.2, 14], [250, 168, .2, 12], [350, 142, .5, 10], [440, 62, 1.2, 13], [452, -62, 1.5, 11], [436, -176, 1.5, 12], [420, -300, 1.6, 14], [300, -440, .1, 13], [190, -490, -.1, 14], [70, -500, .1, 12], [-50, -500, -.1, 11], [-190, -430, 1.4, 12], [-214, -320, 1.6, 13], [-210, -120, 1.5, 11], [-200, 40, 1.8, 12], [-150, 160, -.1, 10], [-60, 158, 0, 12], [128, -180, 0, 13], [40, -250, .2, 12], [200, -190, -.2, 11], [10, -150, .1, 9], [60, -350, .1, 12"+t[z:]
# ---- Olympiastadion
e("const SX = 8, SZ = -44, GL = 62, IR = 66,","const SX = 2, SZ = 80, GL = 80, IR = 104, HOCH = 5,"); e("zwei Geraden von 124 m und zwei Halbkreise","zwei Geraden von 160 m und zwei Halbkreise"); e(", see = (x, z) => Math.hypot((x + 95) / 190, (z + 405) / 92), BERG = [214, -300]",", BERG = [214, -330]")
a=t.index("  sea: true,\n  th: { sky: ['#1f8ae8'"); z=t.index("  build(w) {",a)
t=t[:a]+"""  sea: true,
  th: { night: true, licht: .5, flut: 1.5, sky: ['#101c5c', '#6a5fc0'], fog: 0x3a3a78, sun: 0xf4f6ff, sunI: 1.3, hemiI: 2.6, envI: 1, sunDir: [-.35, .85, .4], ground: 0x4f9a48, ground2: 0x438a40, verge: 0xcfd4de, road: '#5a5e69', wall: [0x2f6fd0, W], hills: 8, fir: .3, lamps: false, cars: false, mills: [], trees: 1.2, bus: 0xffcf1f },
  pats: { stone: [KALK, KALK2, CONC], brick: [BRICK, BRICK2, 0xa03a28] },
  kahl(x, z) { return oval(x, z) < 1.04; }, baumlos(x, z) { return oval(x, z) < 1.1; },
  // Das Stadion steht auf einer Ebene, draußen beginnt der Grunewald mit dem Teufelsberg
  height(h, x, z) { const o = 1 - smooth(1, 1.2, oval(x, z)); return h + (-.55 - h) * o + 15 * (1 - smooth(8, 48, Math.hypot(x - BERG[0], z - BERG[1]))); },
"""+t[z:]
e("w.block(x + ux * 20, z + uz * 20, 17); b.at(x, -.5, z, ya, q => {","w.block(x + ux * 20, z + uz * 20, 17); b.at(x, HOCH - .5, z, ya, q => { q.add(G.box(breit(0), HOCH + .6, .6), [0x2f6fd0, W, RED, 0xffcf1f][(i >> 1) % 4], 0, -HOCH / 2, -.2); q.add(G.box(wd, HOCH + 1, 2), KALK2, 0, -HOCH / 2, 34);")
e("y - .28, z - S * u + C * zz","y - .28 + HOCH, z - S * u + C * zz")
e("w.block(SX + d, -62, 45);","w.block(SX + d, SZ, 45);"); e("FX = SX, FZ = -51;","FX = SX, FZ = SZ;")
a=t.index("    { const m = 88, E = (i, d) =>"); z=t.index("    w.tafel('Willkommen im Stadion'",a)
t=t[:a]+"""    // Außen schließt eine Betonfläche die Steilkurve ab, innen liegt ein blauer Streifen
    w.strip(p => [[-(p.hw + T.shoulder + 4.6), -9], [-(p.hw + T.shoulder + 4.6), .02], [-(p.hw + T.shoulder + .5), .02]], { step: 2, color: () => 0xb9c0cc, kind: PAT.stone });
    w.strip(p => [[p.hw + T.shoulder + .5, -.35], [p.hw + T.shoulder + 6, -.35]], { step: 2, color: () => 0x2f6fd0, kind: PAT.stone });
    // Zwei Türme mit den Ringen am Osttor, Flutlichtmasten an den Ecken
    for (const e of [-1, 1]) { b.at(SX - GL - IR - 46, -.5, SZ + e * 15, 0, q => { q.add(G.box(8, 44, 8), KALK, 0, 22, 0); q.add(G.box(9, 1, 9), KALK2, 0, 44, 0); }); w.block(SX - GL - IR - 46, SZ + e * 15, 6); }
    for (const e of [-1, 1]) for (const f of [-1, 1]) { const x = SX + e * (GL + 62), z = SZ + f * (IR + 26); w.block(x, z, 5); b.at(x, -.5, z, Math.atan2(SX - x, SZ - z), q => { q.kind = PAT.metal; for (const k of [-1.4, 1.4]) q.add(G.cyl(.35, .7, 58, 10), STEEL, k, 29, 0); for (let i = 0; i < 12; i++) q.add(G.box(2.8, .2, .2), STEEL, 0, 4 + i * 4.6, 0); q.kind = 0; q.add(G.box(17, 9, .8), DARK, 0, 60, .6, .35); q.kind = PAT.glow; for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) q.add(G.cyl(.85, .85, .3, 14), 0xf6f9ff, -7 + i * 2.33, 57 + j * 2, 1.9 - j * .68, PI / 2 + .35); q.kind = 0; }); }
    // Lichterkette unter dem Dachrand leuchtet auf die Bahn
    for (let s = 12; s < T.len; s += 34) for (const d of [-9, 9]) { const p = place(T, s, d); w.pools.push([p.x, p.y + .1, p.z, 15, 0, 0xe4ecff]); }
    this.feuer = [SX - 70, -.5, SZ]; w.block(SX - 70, SZ, 4); b.at(...this.feuer, 0, q => { q.add(G.cyl(3.6, 4, 1, 28), KALK, 0, .4, 0); q.as(PAT.metal, () => { ring(3, (i, a) => q.add(G.cyl(.16, .22, 5.4, 10), 0x7a5a3a, Math.sin(a) * 1.5, 3.2, Math.cos(a) * 1.5, Math.cos(a) * .2, 0, Math.sin(a) * -.2)); q.add(G.lathe([[.4, 0], [1.6, .4], [2.4, 1.2], [2.6, 1.6], [2.3, 1.6], [0, 1.2]], 28), 0x8a6a42, 0, 5.4, 0); }); });
"""+t[z:]
t=t.replace("SX - GL - IR + 9, 19.4, SZ","SX - GL - IR + 9, 24.4, SZ").replace("SX + GL + IR - 9, 19.4, SZ","SX + GL + IR - 9, 24.4, SZ")
a=t.index("    // Backsteinturm über dem Westufer"); z=t.index("  },\n  life(w) {\n    // Flamme",a)
t=t[:a]+"""    for (let s = 60, i = 0; s < T.len; s += 96, i++) { const p = place(T, s, sample(T, s).hw + T.shoulder + 3.4); if (w.free(p.x, p.z, 1, 1)) baer(w, p.x, p.z, p.yaw - PI / 2, [0x31a6e8, 0xff6f8a, 0xffd43a, 0x5fd35a][i % 4], [RED, W, DARK][i % 3]); }
"""+t[z:]
open(p,'w',encoding='utf8',newline='').write(t.replace('\n',nl))
p='D:/GermanKartStrecken/public/js/leben.js'; t=open(p,encoding='utf8',newline='').read()
a=t.index("  berlin3(L) {"); z=t.index("\n",a); t=t[:a]+"  berlin3(L) { L.bahn({ margin: 66, over: 4, color: 0xc8362a, trains: 5, cars: 4, v: 18, stop: 5, deck: 0xb8ae9c }); L.verkehr(L.strasse(88), .8); L.vogel = [[214, 58, -330, 40], [2, 70, 80, 80]]; },"+("\r" if t[z-1]=="\r" else "")+t[z:]
open(p,'w',encoding='utf8',newline='').write(t)
p='D:/GermanKartStrecken/public/js/dinge.js'; t=open(p,encoding='utf8',newline='').read()
o="q.add(G.tor(.665, .018, 8, 48), 0xffe27a, 0, 0, .085);"; assert t.count(o)==1; t=t.replace(o,"q.add(G.cyl(.655, .655, .03, 48), 0x0c1430, 0, 0, .082, PI / 2); q.add(G.tor(.665, .024, 8, 48), 0xffe27a, 0, 0, .09);"); open(p,'w',encoding='utf8',newline='').write(t)
