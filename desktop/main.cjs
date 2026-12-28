// Das Windows-Programm: eigenes Fenster, eigener Server im Hintergrund, keine Bindung an die Bildwiederholrate.
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron'), achievements = require('./achievements.cjs');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const TEST = process.env.GK_TEST;                                   // Selbsttest beim Bauen: Pfad für das Bildschirmfoto

app.commandLine.appendSwitch('disable-frame-rate-limit');            // Das Limit setzt das Spiel selbst (Standard 400)
app.commandLine.appendSwitch('disable-gpu-vsync');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('js-flags', '--min-semi-space-size=32 --max-semi-space-size=64'); // seltener Speicher aufräumen, das vermeidet kurze Hänger
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (TEST) { app.commandLine.appendSwitch('enable-unsafe-swiftshader'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); }

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(async () => {
  // Am Mac braucht es das Programm-Menü, sonst geht Cmd+Q nicht
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  const { startLocal } = await import(pathToFileURL(path.join(__dirname, '..', 'server.mjs')).href), url = await startLocal();
  const ordner = TEST ? path.join(path.dirname(TEST), 'achievements-test') : path.join(app.getPath('appData'), 'W-BABY', 'Achievements'), eigen = e => e.senderFrame?.url.startsWith(url + '/');
  ipcMain.handle('achievements-lesen', e => eigen(e) ? achievements.lesen(ordner) : null); ipcMain.handle('achievements-schreiben', (e, liste) => eigen(e) && achievements.schreiben(ordner, liste));
  const win = new BrowserWindow({ width: TEST ? 960 : 1600, height: TEST ? 540 : 900, minWidth: 800, minHeight: 500, backgroundColor: '#2f8fd6', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'bruecke.cjs'), backgroundThrottling: false, contextIsolation: true, nodeIntegration: false, sandbox: true } });
  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || i.alt && i.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.on('will-navigate', (e, to) => { if (!to.startsWith(url)) e.preventDefault(); });
  win.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https:/.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  // Das Ruckler-Protokoll landet ohne Nachfrage in den Dokumenten und wird im Explorer gezeigt
  win.webContents.session.on('will-download', (e, item) => { const name = path.basename(item.getFilename()); if (!/^GermanKart-Ruckler-[\d-]+\.txt$/.test(name)) return e.preventDefault(); const dir = path.join(app.getPath('documents'), 'GermanKart'); fs.mkdirSync(dir, { recursive: true }); const to = path.join(dir, name); item.setSavePath(to); item.once('done', (_, how) => { if (how === 'completed' && !TEST) shell.showItemInFolder(to); }); });
  if (!TEST) win.maximize();
  await win.loadURL(url); if (TEST) await selfTest(win, ordner);
}).catch(e => { console.error(e); if (TEST) app.exit(1); else { require('electron').dialog.showErrorBox('GermanKart startet nicht', String(e.message || e)); app.quit(); } });
app.on('window-all-closed', () => app.quit());

async function selfTest(win, ordner) {
  const js = c => win.webContents.executeJavaScript(c), wait = ms => new Promise(r => setTimeout(r, ms)), von = Date.now(), end = von + 240000, zeit = {}; let out = {}, ok = false;
  try {
    while (!await js('!!globalThis.__gk?.ready')) { if (Date.now() > end) throw Error('Menü kam nicht'); await wait(300); }
    zeit.menue = Date.now() - von;
    // Ohne Grafikkarte rechnet der Prozessor das Bild, deshalb klein und schlicht. Das Tempo ohne Monitorbindung misst ein leerer Schirm.
    await js('__gk.cfg.quality=0;__gk.cfg.scale=.5;__gk.view.options({quality:0,scale:.5});__gk.pick.mode="one";__gk.pick.track=1;__gk.auto=true;__gk.go.startSolo().then(()=>1)');
    const t = Date.now(), a = await js('__gk.frames'); let b = a, u = t; zeit.laden = t - von - zeit.menue;
    while (await js('__gk.game.race.karts[__gk.game.me].clock') < 300) { if (Date.now() > end) break; await wait(500); }
    b = await js('__gk.frames'); u = Date.now();
    out = await js('({clock:__gk.game.race.karts[__gk.game.me].clock,prog:__gk.game.race.karts[__gk.game.me].prog,gpu:(()=>{const g=__gk.view.r.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()})'); out.fps = Math.round((b - a) * 1000 / (u - t)); out.zeit = zeit;
    out.leer = await js('new Promise(ok=>{let n=0,t=performance.now();const f=x=>{n++;x-t>1000?ok(n):requestAnimationFrame(f)};__gk.halt=true;requestAnimationFrame(f)})');
    out.limit400 = await js('new Promise(ok=>{__gk.halt=false;const v=__gk.view,f=v.frame;v.frame=()=>{};__gk.cfg.fps=400;const a=__gk.frames,t=performance.now();setTimeout(()=>{v.frame=f;ok(Math.round((__gk.frames-a)*1000/(performance.now()-t)))},1500)})');
    await wait(500); fs.writeFileSync(TEST, (await win.webContents.capturePage()).toPNG()); out.achievements = (await achievements.lesen(ordner))?.achievements?.length ?? 0; ok = out.clock >= 300 && out.prog > 0 && out.achievements > 0;
  } catch (e) { out.error = String(e); }
  console.log('SELBSTTEST', JSON.stringify({ ok, ...out })); fs.writeFileSync(TEST + '.json', JSON.stringify({ ok, ...out })); app.exit(ok ? 0 : 1);
}
