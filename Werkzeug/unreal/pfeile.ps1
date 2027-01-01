# Malt die Pfeile für „Weiter spielen“ und „Zurück zum Hauptmenü“: lackiertes Schild mit Metallrahmen. Danach pfeile_holen.py
$q = @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices; using System.Threading.Tasks;
public static class Pfeil {
 static double[][] FORM = { new double[]{66,62}, new double[]{680,62}, new double[]{840,150}, new double[]{680,238}, new double[]{66,238}, new double[]{122,150} };
 static double[][] WINKEL = { new double[]{40,34}, new double[]{92,34}, new double[]{164,128}, new double[]{92,222}, new double[]{40,222}, new double[]{112,128} };
 static double Ab(double[][] V, double x, double y) { double d = 1e18; bool drin = false; int n = V.Length; for (int i = 0, j = n - 1; i < n; j = i++) { double ex = V[j][0]-V[i][0], ey = V[j][1]-V[i][1], wx = x-V[i][0], wy = y-V[i][1]; double t = Math.Max(0, Math.Min(1, (wx*ex+wy*ey)/(ex*ex+ey*ey))); double bx = wx-ex*t, by = wy-ey*t; d = Math.Min(d, bx*bx+by*by); if ((V[i][1] > y) != (V[j][1] > y) && x < (V[j][0]-V[i][0])*(y-V[i][1])/(V[j][1]-V[i][1])+V[i][0]) drin = !drin; } return Math.Sqrt(d)*(drin ? -1 : 1); }
 static double S(double a, double b, double x) { x = Math.Max(0, Math.Min(1, (x-a)/(b-a))); return x*x*(3-2*x); }
 static double Mi(double a, double b, double t) { return a+(b-a)*t; }
 static double Korn(int i) { uint h = (uint)i*2654435761u; h ^= h>>15; h *= 2246822519u; h ^= h>>13; return (h & 65535)/65535.0; }
 static void Ueber(double[] z, double r, double g, double b, double a) { double n = a+z[3]*(1-a); if (n <= 0) return; z[0] = (r*a+z[0]*z[3]*(1-a))/n; z[1] = (g*a+z[1]*z[3]*(1-a))/n; z[2] = (b*a+z[2]*z[3]*(1-a))/n; z[3] = n; }
 // art 0: orange Lack, 1: blauer Lack, 2: Maske für den Lichtschein
 static void Schild(double[] z, double x, double y, int art) {
  double R = 16, d = Ab(FORM, x, y)-R;
  if (art == 2) { Ueber(z, 1,1,1, S(.5,-.5,d+9)); return; }
  double sch = Ab(FORM, x-5, y-11)-R; Ueber(z, .01,.005,.03, .55*S(20,-6,sch));
  Ueber(z, .03,.015,.07, S(.6,-.6,d-4)); // dunkler Rand
  double e = 1.2, nx = (Ab(FORM,x+e,y)-Ab(FORM,x-e,y))/(2*e), ny = (Ab(FORM,x,y+e)-Ab(FORM,x,y-e))/(2*e);
  double rund = Math.Sin(Math.Max(0, Math.Min(1, -d/11))*Math.PI); double li = .5-.5*ny*Math.Cos(Math.Max(0,Math.Min(1,-d/11))*Math.PI)-.12*nx; double me = Mi(.38,1,li)*(.94+.06*Korn((int)(x*.5)+(int)(y*2)*911))+.12*rund;
  if (art == 0) Ueber(z, Math.Min(1,me*1.02), Math.Min(1,me*.86), Math.Min(1,me*.50), S(.6,-.6,d)); else Ueber(z, Math.Min(1,me*.80), Math.Min(1,me*.86), Math.Min(1,me*.98), S(.6,-.6,d)); // Metallrahmen
  double f = d+11; Ueber(z, .05,.01,.04, .85*S(.6,-.6,f-1.5)); double v = (y-46)/208, in_ = S(.6,-.6,f+1.5);
  double r, g, b; if (art == 0) { r = Mi(1,.80,v); g = Mi(.60,.17,v); b = Mi(.10,.02,v); } else { r = Mi(.22,.06,v); g = Mi(.34,.10,v); b = Mi(.74,.34,v); }
  double str = Math.Abs(((x+y*.9)/26)%2-1); double sp = S(.45,.55,str)*.055; r += sp; g += sp; b += sp; // schräge Lackstreifen
  double fl = S(290,110,x); int k = ((int)Math.Floor(x/22)+(int)Math.Floor((y-150)/22+100))&1; r = Mi(r, k==0?1:r*.35, .28*fl); g = Mi(g, k==0?1:g*.35, .28*fl); b = Mi(b, k==0?1:b*.35, .28*fl); // Zielflagge am Ende
  double gl = (Korn((int)x*7919+(int)y*104729) > .997 ? .22 : 0)+(Korn((int)x*31+(int)y*17)-.5)*.03; r += gl; g += gl; b += gl; // Glitzer im Lack
  double tief = S(-26,0,f); r *= 1-.30*tief; g *= 1-.34*tief; b *= 1-.30*tief; Ueber(z, r<0?0:r>1?1:r, g<0?0:g>1?1:g, b<0?0:b>1?1:b, in_);
  double w = 118+10*Math.Sin(x/170); Ueber(z, 1,1,1, in_*S(1.2,-1.2,y-w)*S(-7,-10,f)*Mi(.50,.10,(y-56)/62)); Ueber(z, 1,1,1, in_*.22*S(-5,-8,f)*S(-13,-9,f)*S(190,236,y)); // Glanz oben, Lichtkante unten
 }
 static void Winkel(double[] z, double x, double y) { double d = Ab(WINKEL, x, y)-9; Ueber(z, .02,.01,.05, .6*S(16,-4,Ab(WINKEL,x-3,y-7)-9)); Ueber(z, .05,.02,.09, S(.6,-.6,d-5)); double v = y/256; Ueber(z, 1,Mi(1,.82,v),Mi(.92,.42,v), S(.6,-.6,d)); Ueber(z, 1,1,1, .6*S(.6,-.6,d+7)*S(1,-1,y-122)); }
 public static void Male(string datei, int b, int h, int art) { var p = new byte[b*h*4]; const int N = 4; Parallel.For(0, h, j => { for (int i = 0; i < b; i++) { double r=0,g=0,bl=0,a=0; for (int s = 0; s < N*N; s++) { var z = new double[4]; double x = i+(s%N+.5)/N, y = j+(s/N+.5)/N; if (art == 3) Winkel(z,x,y); else Schild(z,x,y,art); r += z[0]*z[3]; g += z[1]*z[3]; bl += z[2]*z[3]; a += z[3]; } int o = (j*b+i)*4; if (a > 0) { p[o] = (byte)(bl/a*255+.5); p[o+1] = (byte)(g/a*255+.5); p[o+2] = (byte)(r/a*255+.5); } p[o+3] = (byte)(a/(N*N)*255+.5); if (art == 2) { p[o] = p[o+1] = p[o+2] = p[o+3]; p[o+3] = 255; } } });
  var B = new Bitmap(b, h, PixelFormat.Format32bppArgb); var D = B.LockBits(new Rectangle(0,0,b,h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb); Marshal.Copy(p, 0, D.Scan0, p.Length); B.UnlockBits(D); B.Save(datei, ImageFormat.Png); }
}
'@
Add-Type -TypeDefinition $q -ReferencedAssemblies System.Drawing; $Ziel = (Resolve-Path "$PSScriptRoot\..\..\Import").Path
[Pfeil]::Male("$Ziel\T_Pfeil_An.png", 900, 300, 0); [Pfeil]::Male("$Ziel\T_Pfeil_Aus.png", 900, 300, 1); [Pfeil]::Male("$Ziel\T_Pfeil_Maske.png", 900, 300, 2); [Pfeil]::Male("$Ziel\T_Pfeil_Winkel.png", 200, 256, 3); 'FERTIG'
