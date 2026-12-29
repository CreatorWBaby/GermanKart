p='D:/GermanKartStrecken/public/js/berlin.js'; t=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in t else '\n'; t=t.replace('\r\n','\n')
def e(a,b,n=1):
    global t
    assert t.count(a)>=1,a[:80]; assert n!=1 or t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
e("const arm = abstand([[-118, 330], [-139, 277], [-167, 225], [-200, 163], [-233, 101], [-270, 31], [-340, -40], [-520, -140]]);",
  "// Lauf der Spree: unter der Oberbaumbrücke hindurch und quer durch das Innere der Runde nach Westen\nconst SPREE = [[330, 760], [322, 480], [306, 300], [304, 190], [276, 118], [196, 88], [90, 92], [20, 116], [-45, 134], [-150, 146], [-300, 128], [-560, 150]];\nconst arm = abstand(SPREE);")
e("hoch(s) { return this.a === undefined ? 0 : smooth(0, 16, Math.min(s - this.a, this.e - s)); },",
  "hoch(s) { return this.a === undefined ? 0 : Math.max(smooth(0, 16, Math.min(s - this.a, this.e - s)), smooth(0, 12, Math.min(s - this.a2, this.e2 - s))); },")
e("q = 1 - smooth(15, 24, arm(x, z)); return f * (1 - q) - 6 * q;","q = 1 - smooth(20, 30, arm(x, z)); return f * (1 - q) - 6 * q;")
e("const sa = w.near(-254, 222).s, se = w.near(-147, 88).s; this.a = sa; this.e = se;","const sa = w.near(372, 190).s, se = w.near(238, 190).s, S0 = w.near(-45, 176).s, S1 = w.near(-45, 92).s; this.a = sa; this.e = se; this.a2 = S0; this.e2 = S1; const insel = T.inseln[0];")
e("w.block(132, 78, 30); b.at(132, 0, 80, PI, q => {","w.block(150, -74, 30); b.at(150, 0, -76, 0, q => {")
e("b.at(x, w.height(x, 46), 46, 0, k =>","b.at(x + 20, w.height(x + 20, -38), -38, 0, k =>")
e("w.block(98, 206, 14); b.at(98, w.height(98, 206) + .2, 206, 0, q => {","w.block(insel.x, insel.z, 14); b.add(G.cyl(14.6, 14.9, .5, 64), KALK, insel.x, insel.y + .1, insel.z); ring(44, (i, a) => b.add(G.box(1.95, .5, .5), i % 2 ? RED : W, insel.x + Math.sin(a) * 14.75, insel.y + .3, insel.z + Math.cos(a) * 14.75, 0, a)); ring(8, (i, a) => b.add(G.cyl(.9, 1, .9, 16), [0xffd43a, 0xff6f8a][i % 2], insel.x + Math.sin(a) * 13.7, insel.y + .7, insel.z + Math.cos(a) * 13.7));\n    b.at(insel.x, insel.y + .2, insel.z, 0, q => {")
e("for (let i = 0; i < 4; i++) q.add(G.cyl(13 - i * 1.1, 13 - i * 1.1, .5, 40)","for (let i = 0; i < 4; i++) q.add(G.cyl(12 - i * 1.1, 12 - i * 1.1, .5, 40)")
e("w.block(-38, 286, 25); b.at(-38, -.4, 284, .1, q => {","w.block(18, 226, 25); b.at(18, -.4, 226, 0, q => {")
e("w.block(-118, 412, 32); b.at(-118, -.4, 404, PI + .12, q =>","w.block(4, 384, 32); b.at(4, -.4, 376, PI, q =>")
e("w.block(-26, 92, 14); fernsehturm(b, -26, w.height(-26, 92), 92);","w.block(122, 152, 14); fernsehturm(b, 122, w.height(122, 152), 152);")
e("this.bruecke(w, sa, se);","this.bruecke(w, sa, se, [305, 190]); this.bruecke(w, S0, S1);")
e("bruecke(w, sa, se) {","bruecke(w, sa, se, turm) {")
e("const sm = w.near(-200, 163).s,","if (!turm) return; const sm = w.near(...turm).s,")
a=t.index("    w.row(T.len - 175, T.len + 40, -1"); z=t.index("    // Bunt bemalte Mauer hinter")
t=t[:a]+'''    const s6 = w.near(470, 60).s, s16 = w.near(-45, 262).s, s14 = w.near(26, 311).s, HO = () => 4 + (r() * 2 | 0);
    w.row(4, 40, -1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, 5)); w.row(8, 40, 1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, 5)); w.row(T.len - 52, T.len - 6, -1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, 5)); w.row(S1 + 14, T.len - 60, -1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, HO())); w.row(S1 + 14, T.len - 66, 1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, 4));
    w.row(352, sa - 14, -1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, HO())); w.row(s6 + 4, s6 + 82, 1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, 4)); w.row(se + 6, se + 130, 1, 17, 13, (x, z, a) => altbau(w, x, z, a, 5)); w.row(s16 - 6, S0 - 10, -1, 16.5, 13, (x, z, a) => altbau(w, x, z, a, 5)); w.row(se + 6, se + 130, -1, 17, 22, (x, z, a) => altbau(w, x, z, a, 5));
    // Allee durch den Tiergarten: doppelte Baumreihen bis zum Kreisel und dahinter
    for (const e of [1, -1]) { w.allee(92, 232, e, 11, 4.6); w.allee(98, 226, e, 12, 13); w.allee(356, 428, e, 11, 4.6); }
'''+t[z:]
e("off = p => -(p.hw + T.shoulder + 1.7)","off = p => p.hw + T.shoulder + 1.7") if False else None
a=t.index("    const wz = T.waters[0]; for (const e of [-1, 1])"); z=t.index("\n",a)
t=t[:a]+"""    for (let i = 0; i + 1 < SPREE.length; i++) { const [x0, z0] = SPREE[i], dx = SPREE[i + 1][0] - x0, dz = SPREE[i + 1][1] - z0, l = Math.hypot(dx, dz), n = Math.floor(l / 9); for (let j = 0; j < n; j++) for (const e of [-1, 1]) { const x = x0 + dx * (j + .5) / n + dz / l * e * 27, z = z0 + dz * (j + .5) / n - dx / l * e * 27; if (arm(x, z) < 25.5 || w.near(x, z).e < 5) continue; b.at(x, 0, z, Math.atan2(dx, dz), k => { k.add(G.rbox(1.4, 4.6, l / n + .6, .2), KALK2, 0, -2, 0); k.add(G.rbox(2, .4, l / n + .8, .1), KALK, 0, .4, 0); if (j % 2) { k.add(G.cyl(.16, .2, 1, 8), DARK, 0, 1, 0); k.add(G.ball(.26, 8, 6), GOLD, 0, 1.6, 0); } }); } }"""+t[z:]
open(p,'w',encoding='utf8',newline='').write(t.replace('\n',nl))
p='D:/GermanKartStrecken/public/js/leben.js'; t=open(p,encoding='utf8',newline='').read()
a=t.index("const z = L.w.T.waters[0]; L.ufer(z, -1, 15"); z=t.index("L.vogel",a)
t=t[:a]+"L.boote([['boot', 318, 340, 12, 110, 4, 2, [0xf4f6f9, 0x2f8fe0, RED]], ['segel', 322, 440, 9, 90, 2.6, 3, [W, 0xffcf1f, RED]], ['boot', 150, 90, 90, 9, 3.6, 2, [GOLD, 0xf4f6f9]], ['boot', -230, 138, 130, 9, 4, 2, [0xf4f6f9, 0x2f8fe0]]]); "+t[z:].replace("[[-26, 60, 92, 60], [-60, 20, 330, 80], [150, 30, 80, 50]]","[[122, 60, 152, 60], [310, 20, 330, 80], [150, 30, 80, 50]]",1)
open(p,'w',encoding='utf8',newline='').write(t)
