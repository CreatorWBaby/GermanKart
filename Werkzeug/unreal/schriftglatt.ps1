# Macht aus Import\T_SchriftGross.png die Schrift ohne dunklen Rand (T_SchriftGlatt) für dunkle Tinte auf hellem Grund, etwa auf dem Führerschein.
$W = (Resolve-Path "$PSScriptRoot\..\..").Path
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Glatt { public static void Los(string von, string nach) {
  using (var q = new Bitmap(von)) using (var b = q.Clone(new Rectangle(0, 0, q.Width, q.Height), PixelFormat.Format32bppArgb)) {
    var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb); var p = new byte[d.Stride * d.Height]; Marshal.Copy(d.Scan0, p, 0, p.Length);
    for (int i = 0; i < p.Length; i += 4) { double h = Math.Max(0, Math.Min(1, (p[i + 1] / 255.0 - .25) / .6)); p[i + 3] = (byte)(p[i + 3] * h); p[i] = p[i + 1] = p[i + 2] = 255; }
    Marshal.Copy(p, 0, d.Scan0, p.Length); b.UnlockBits(d); b.Save(nach, ImageFormat.Png); } } }
'@
[Glatt]::Los("$W\Import\T_SchriftGross.png", "$W\Import\T_SchriftGlatt.png"); & "$PSScriptRoot\lauf.ps1" -Skript "$PSScriptRoot\schriftglatt.py" -Name schriftglatt | Select-Object -Last 3
