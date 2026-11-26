const { app, BrowserWindow, ipcMain, screen, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');
const https = require('node:https');
const { spawn, execFile } = require('node:child_process');

const PORT = 3847;
const URL = `http://127.0.0.1:${PORT}`;
const getStateFile = () => path.join(app.getPath('userData'), 'window-state.json');

let pkgMeta = { version: '2.0.0', kromaLocalBuildDir: '', kromaUpdateRepo: '' };
try {
  pkgMeta = { ...pkgMeta, ...JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')) };
} catch {}

// Seamlessly migrate user settings, Gemini API key, AI caches & custom .mp4 covers from legacy "kroma" AppData!
function migrateLegacyKromaData() {
  try {
    const newDir = app.getPath('userData');
    const oldDir = path.join(path.dirname(newDir), 'kroma');
    if (path.resolve(oldDir) === path.resolve(newDir) || !fs.existsSync(oldDir)) return;
    fs.mkdirSync(newDir, { recursive: true });
    for (const fname of ['.kroma-config.json', '.kroma-ai-cache.json', '.kroma-motion-cache.json', 'window-state.json']) {
      const src = path.join(oldDir, fname);
      const dst = path.join(newDir, fname);
      if (fs.existsSync(src) && !fs.existsSync(dst)) {
        try { fs.copyFileSync(src, dst); } catch {}
      }
    }
    const oldCustom = path.join(oldDir, 'custom-motion');
    const newCustom = path.join(newDir, 'custom-motion');
    if (fs.existsSync(oldCustom) && !fs.existsSync(newCustom)) {
      try { fs.cpSync(oldCustom, newCustom, { recursive: true }); } catch {}
    }
  } catch {}
}
migrateLegacyKromaData();

let mainWin = null;
let serverProc = null;
let isPinned = false;
let closeWithSpotify = true;
let spotifyCloseTimer = null;
let sawSpotifyOpen = false;
let pendingUpdateInfo = null;

function resolveFastLaunchTarget() {
  // Always prefer instant unpacked LUMINA.exe (~0.4s launch) over compressed Portable!
  const installedExe = path.join(process.env.LOCALAPPDATA || '', 'Programs', 'LUMINA', 'LUMINA.exe');
  if (fs.existsSync(installedExe)) return installedExe;
  if (app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE) return process.execPath;
  const unpackedDev = path.join(pkgMeta.kromaLocalBuildDir || '', 'win-unpacked', 'LUMINA.exe');
  if (unpackedDev && fs.existsSync(unpackedDev)) return unpackedDev;
  return process.env.PORTABLE_EXECUTABLE_FILE || (app.isPackaged ? process.execPath : path.join(__dirname, 'LUMINA.bat'));
}

function checkServerUp() {
  return new Promise((resolve) => {
    const req = http.get(`${URL}/api/state`, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(180, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureServerRunning() {
  if (await checkServerUp()) return;
  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
    KROMA_LAUNCH_TARGET: resolveFastLaunchTarget(),
  };
  if (app.isPackaged) {
    env.KROMA_DATA_DIR = app.getPath('userData');
  }
  serverProc = spawn(process.execPath, [path.join(__dirname, 'server.mjs')], {
    cwd: __dirname,
    env,
    stdio: 'ignore',
    windowsHide: true,
  });

  // Fast 40ms readiness polling so UI paints immediately!
  for (let i = 0; i < 80; i++) {
    if (await checkServerUp()) return;
    await new Promise((r) => setTimeout(r, 40));
  }
}

// Start server boot IMMEDIATELY in parallel with Electron initialization (~400ms faster launch!)
const earlyServerPromise = ensureServerRunning();

function loadWindowState() {
  try {
    const raw = fs.readFileSync(getStateFile(), 'utf8');
    const st = JSON.parse(raw);
    if (st && typeof st.width === 'number' && typeof st.height === 'number') {
      return st;
    }
  } catch {}
  return { width: 1180, height: 700, pinned: false, closeWithSpotify: true };
}

function saveWindowState() {
  if (!mainWin || mainWin.isDestroyed()) return;
  if (mainWin.isFullScreen() || mainWin.isMaximized() || mainWin.isMinimized()) return;
  try {
    const b = mainWin.getBounds();
    fs.writeFileSync(
      getStateFile(),
      JSON.stringify({ x: b.x, y: b.y, width: b.width, height: b.height, pinned: isPinned, closeWithSpotify }),
      'utf8'
    );
  } catch {}
}

const IGNORED_WIN_TITLES = new Set([
  '',
  'N/A',
  'N/D',
  'OLEMAINTHREADWNDNAME',
  'DEFAULT IME',
  'MSCTFIME UI',
  'GDI+ WINDOW',
]);

function checkSpotifyProcessRunning() {
  return new Promise((resolve) => {
    // /V /FO CSV exposes Window Title in ALL Windows locales (EN "N/A", ES "N/D", plus hidden OLE threads)
    execFile(
      'tasklist.exe',
      ['/FI', 'IMAGENAME eq Spotify.exe', '/V', '/FO', 'CSV', '/NH'],
      { windowsHide: true, timeout: 2200 },
      (err, stdout) => {
        if (err || !stdout || !/spotify\.exe/i.test(stdout)) return resolve(false);
        const lines = stdout.trim().split(/\r?\n/);
        for (const line of lines) {
          const m = /"([^"]*)"\s*$/.exec(line.trim());
          const winTitle = (m ? m[1] : '').trim();
          if (winTitle && !IGNORED_WIN_TITLES.has(winTitle.toUpperCase())) return resolve(true);
        }
        resolve(false);
      }
    );
  });
}

function updateSpotifyCloseWatcher() {
  if (spotifyCloseTimer) {
    clearInterval(spotifyCloseTimer);
    spotifyCloseTimer = null;
  }
  sawSpotifyOpen = false;
  if (!closeWithSpotify) return;

  const tick = async () => {
    const running = await checkSpotifyProcessRunning();
    if (running) {
      sawSpotifyOpen = true;
    } else if (sawSpotifyOpen) {
      sawSpotifyOpen = false;
      clearInterval(spotifyCloseTimer);
      spotifyCloseTimer = null;
      if (mainWin && !mainWin.isDestroyed()) mainWin.close();
    }
  };
  tick();
  spotifyCloseTimer = setInterval(tick, 3000);
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function httpsGetJson(urlStr) {
  return new Promise((resolve) => {
    const req = https.get(
      urlStr,
      { headers: { 'User-Agent': 'KROMA-Updater/1.1' }, timeout: 6000 },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        let body = '';
        res.on('data', (c) => { body += c.toString('utf8'); });
        res.on('end', () => {
          try { resolve(JSON.parse(body)); } catch { resolve(null); }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

function downloadFileTo(urlStr, destPath, onProgress = null, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 6) return reject(new Error('Demasiadas redirecciones'));
    const client = urlStr.startsWith('https:') ? https : http;
    const req = client.get(urlStr, { headers: { 'User-Agent': 'LUMINA-Updater/2.4' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(downloadFileTo(res.headers.location, destPath, onProgress, redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const totalBytes = Number(res.headers['content-length'] || 0);
      let received = 0;
      let lastPct = -1;
      const out = fs.createWriteStream(destPath);
      res.on('data', (chunk) => {
        received += chunk.length;
        if (onProgress && totalBytes > 0) {
          const pct = Math.min(100, Math.round((received / totalBytes) * 100));
          if (pct !== lastPct) {
            lastPct = pct;
            onProgress(pct);
          }
        }
      });
      res.pipe(out);
      out.on('finish', () => out.close(() => resolve(true)));
      out.on('error', (e) => reject(e));
    });
    req.on('error', reject);
  });
}

async function checkForKromaUpdate() {
  const currentVersion = pkgMeta.version || app.getVersion() || '2.0.0';
  if (!app.isPackaged) {
    pendingUpdateInfo = null;
    return { available: false, mode: 'dev', currentVersion, message: 'Modo desarrollo activo (siempre al día)' };
  }

  const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
  const runningExe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  let runningStat = null;
  try { runningStat = fs.statSync(runningExe); } catch {}

  // 1. Check local build output (supports instant NSIS LUMINA-Setup.exe AND LUMINA-Portable.exe!)
  const localDistDir = pkgMeta.kromaLocalBuildDir || '';
  const localSetup = localDistDir ? path.join(localDistDir, 'LUMINA-Setup.exe') : '';
  const localPortable = localDistDir ? path.join(localDistDir, 'LUMINA-Portable.exe') : '';
  const localCandidate = (!isPortable && fs.existsSync(localSetup))
    ? localSetup
    : (fs.existsSync(localPortable) ? localPortable : localSetup);

  if (localCandidate && fs.existsSync(localCandidate) && path.resolve(localCandidate) !== path.resolve(runningExe)) {
    try {
      const candStat = fs.statSync(localCandidate);
      let candVersion = currentVersion;
      const localPkgPath = path.join(path.dirname(localDistDir), 'package.json');
      if (fs.existsSync(localPkgPath)) {
        const localPkg = JSON.parse(fs.readFileSync(localPkgPath, 'utf8'));
        if (localPkg?.version) candVersion = localPkg.version;
      }
      const isNewerVer = compareSemver(candVersion, currentVersion) > 0;
      // Strict semver comparison avoids false update loops caused by ZIP vs extracted EXE timestamps!
      if (isNewerVer && candStat.size > 40 * 1024 * 1024) {
        const isInstaller = /Setup\.exe$/i.test(localCandidate);
        pendingUpdateInfo = {
          source: isInstaller ? 'local-setup' : 'local',
          filePath: localCandidate,
          mtime: candStat.mtime,
          latestVersion: candVersion,
        };
        return {
          available: true,
          source: pendingUpdateInfo.source,
          currentVersion,
          latestVersion: pendingUpdateInfo.latestVersion,
          sizeMB: (candStat.size / 1048576).toFixed(1),
        };
      }
    } catch {}
  }

  // 2. Optional GitHub Releases check if kromaUpdateRepo ("owner/repo") is configured
  const repo = (pkgMeta.kromaUpdateRepo || '').trim();
  if (repo && repo.includes('/')) {
    const rel = await httpsGetJson(`https://api.github.com/repos/${repo}/releases/latest`);
    const tag = (rel?.tag_name || '').replace(/^v/i, '');
    const asset = Array.isArray(rel?.assets)
      ? rel.assets.find((a) => (isPortable ? /LUMINA-Portable\.exe$/i : /LUMINA-Setup\.exe$/i).test(a.name || ''))
        || rel.assets.find((a) => /LUMINA-(Setup|Portable)\.exe$/i.test(a.name || ''))
      : null;
    if (tag && asset?.browser_download_url && compareSemver(tag, currentVersion) > 0) {
      pendingUpdateInfo = {
        source: /Setup\.exe$/i.test(asset.name || '') ? 'remote-setup' : 'remote',
        downloadUrl: asset.browser_download_url,
        latestVersion: tag,
      };
      return {
        available: true,
        source: pendingUpdateInfo.source,
        currentVersion,
        latestVersion: tag,
        sizeMB: ((asset.size || 0) / 1048576).toFixed(1),
      };
    }
  }

  pendingUpdateInfo = null;
  return { available: false, currentVersion, message: `Estás en la última versión (v${currentVersion})` };
}

async function applyPendingKromaUpdate() {
  if (!pendingUpdateInfo) {
    const recheck = await checkForKromaUpdate();
    if (!recheck.available || !pendingUpdateInfo) {
      return { ok: false, error: 'No hay ninguna actualización pendiente' };
    }
  }

  // Fast silent LUMINA-Setup.exe installer update (downloads from GitHub Releases on friends' PCs or uses local build!)
  if (pendingUpdateInfo.source === 'local-setup' || pendingUpdateInfo.source === 'remote-setup') {
    const setupPath = pendingUpdateInfo.source === 'local-setup'
      ? pendingUpdateInfo.filePath
      : path.join(os.tmpdir(), `LUMINA-Setup-${Date.now()}.exe`);
    try {
      if (pendingUpdateInfo.source === 'remote-setup') {
        await downloadFileTo(pendingUpdateInfo.downloadUrl, setupPath, (pct) => {
          if (mainWin && !mainWin.isDestroyed()) {
            mainWin.webContents.send('app:updateProgress', pct);
          }
        });
        // Verify downloaded PE executable integrity before running
        const st = fs.statSync(setupPath);
        const fd = fs.openSync(setupPath, 'r');
        const hdr = Buffer.alloc(2);
        fs.readSync(fd, hdr, 0, 2, 0);
        fs.closeSync(fd);
        if (st.size < 40 * 1024 * 1024 || hdr[0] !== 0x4d || hdr[1] !== 0x5a) {
          try { fs.unlinkSync(setupPath); } catch {}
          return { ok: false, error: 'La descarga de la actualización quedó incompleta' };
        }
      }
      const cleanEnv = { ...process.env };
      delete cleanEnv.ELECTRON_RUN_AS_NODE;
      const child = spawn(setupPath, ['/S'], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        env: cleanEnv,
      });
      child.unref();
      setTimeout(() => {
        cleanupServerOnExit();
        app.quit();
      }, 300);
      return { ok: true };
    } catch (err) {
      if (pendingUpdateInfo.source === 'remote-setup') {
        try { fs.unlinkSync(setupPath); } catch {}
      }
      return { ok: false, error: err.message };
    }
  }

  const runningExe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  const stagedExe = `${runningExe}.new`;

  try {
    if (pendingUpdateInfo.source === 'local') {
      fs.copyFileSync(pendingUpdateInfo.filePath, stagedExe);
      if (pendingUpdateInfo.mtime) {
        try { fs.utimesSync(stagedExe, pendingUpdateInfo.mtime, pendingUpdateInfo.mtime); } catch {}
      }
    } else if (pendingUpdateInfo.source === 'remote') {
      await downloadFileTo(pendingUpdateInfo.downloadUrl, stagedExe);
    } else {
      return { ok: false, error: 'Origen de actualización inválido' };
    }

    // Verify valid Windows PE executable ("MZ" header & > 40 MB)
    const stat = fs.statSync(stagedExe);
    const fd = fs.openSync(stagedExe, 'r');
    const hdr = Buffer.alloc(2);
    fs.readSync(fd, hdr, 0, 2, 0);
    fs.closeSync(fd);
    if (stat.size < 40 * 1024 * 1024 || hdr[0] !== 0x4d || hdr[1] !== 0x5a) {
      try { fs.unlinkSync(stagedExe); } catch {}
      return { ok: false, error: 'El archivo de actualización está incompleto o dañado' };
    }

    const batPath = path.join(os.tmpdir(), `kroma-updater-${Date.now()}.cmd`);
    const bat = [
      '@echo off',
      'timeout /t 2 /nobreak >nul',
      'set "SRC=%~1"',
      'set "DST=%~2"',
      'for /L %%i in (1,1,18) do (',
      '  move /Y "%SRC%" "%DST%" >nul 2>&1',
      '  if not exist "%SRC%" goto LAUNCH',
      '  timeout /t 1 /nobreak >nul',
      ')',
      ':LAUNCH',
      'start "" "%DST%"',
      'del "%~f0" >nul 2>&1',
    ].join('\r\n');
    fs.writeFileSync(batPath, bat, 'utf8');

    const child = spawn('cmd.exe', ['/c', batPath, stagedExe, runningExe], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();

    setTimeout(() => {
      cleanupServerOnExit();
      app.quit();
    }, 350);

    return { ok: true };
  } catch (err) {
    try { fs.unlinkSync(stagedExe); } catch {}
    return { ok: false, error: err.message };
  }
}

function createWindow() {
  const saved = loadWindowState();
  isPinned = Boolean(saved.pinned);
  // Always default to auto-closing alongside Spotify unless user explicitly disables it!
  closeWithSpotify = saved.closeWithSpotify !== undefined ? Boolean(saved.closeWithSpotify) : true;
  updateSpotifyCloseWatcher();

  mainWin = new BrowserWindow({
    title: 'LUMINA',
    icon: path.join(__dirname, 'public', 'icon.png'),
    width: Math.max(300, saved.width || 1180),
    height: Math.max(112, saved.height || 700),
    x: typeof saved.x === 'number' ? saved.x : undefined,
    y: typeof saved.y === 'number' ? saved.y : undefined,
    minWidth: 300,
    minHeight: 112,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#090b12',
    autoHideMenuBar: true,
    hasShadow: true,
    resizable: true,
    show: true,
    alwaysOnTop: isPinned,
    webPreferences: {
      preload: path.join(__dirname, 'electron-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  if (isPinned) {
    mainWin.setAlwaysOnTop(true, 'floating');
  }

  mainWin.loadURL(URL);

  // Open external links (e.g. Gemini Pro / Flow) in the user's real browser
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWin.on('resize', saveWindowState);
  mainWin.on('move', saveWindowState);
  mainWin.on('closed', () => {
    mainWin = null;
  });
}

// --- IPC Window Controls ---
ipcMain.handle('win:getState', () => ({
  pinned: isPinned,
  closeWithSpotify,
  version: pkgMeta.version || app.getVersion() || '1.1.0',
  isPackaged: app.isPackaged,
  maximized: mainWin ? mainWin.isMaximized() : false,
  fullscreen: mainWin ? mainWin.isFullScreen() : false,
}));

ipcMain.handle('win:setCloseWithSpotify', (_ev, enabled) => {
  closeWithSpotify = Boolean(enabled);
  saveWindowState();
  updateSpotifyCloseWatcher();
  return closeWithSpotify;
});

ipcMain.handle('app:checkUpdate', () => checkForKromaUpdate());
ipcMain.handle('app:installUpdate', () => applyPendingKromaUpdate());

ipcMain.on('win:minimize', () => mainWin?.minimize());

ipcMain.on('win:toggleMaximize', () => {
  if (!mainWin) return;
  if (mainWin.isFullScreen()) mainWin.setFullScreen(false);
  else if (mainWin.isMaximized()) mainWin.unmaximize();
  else mainWin.maximize();
});

ipcMain.on('win:toggleFullscreen', () => {
  if (!mainWin) return;
  mainWin.setFullScreen(!mainWin.isFullScreen());
});

ipcMain.on('win:close', () => mainWin?.close());

ipcMain.handle('win:togglePin', () => {
  if (!mainWin) return false;
  isPinned = !isPinned;
  mainWin.setAlwaysOnTop(isPinned, isPinned ? 'floating' : 'normal');
  saveWindowState();
  return isPinned;
});

ipcMain.on('win:setPreset', (_ev, preset) => {
  if (!mainWin) return;
  if (mainWin.isFullScreen()) mainWin.setFullScreen(false);
  if (mainWin.isMaximized()) mainWin.unmaximize();

  const wa = screen.getDisplayMatching(mainWin.getBounds()).workArea;
  const presets = {
    wide:     { w: 1180, h: 700 },
    portrait: { w: 430,  h: 780 },
    square:   { w: 440,  h: 460 },
    mini:     { w: 420,  h: 132 },
  };
  const p = presets[preset];
  if (!p) return;

  const w = Math.min(p.w, wa.width - 32);
  const h = Math.min(p.h, wa.height - 32);

  if (preset === 'mini') {
    // Dock cleanly in bottom-right corner when switching to Mini Player!
    mainWin.setBounds({ x: wa.x + wa.width - w - 20, y: wa.y + wa.height - h - 20, width: w, height: h }, true);
  } else {
    const x = wa.x + Math.round((wa.width - w) * 0.5);
    const y = wa.y + Math.round((wa.height - h) * 0.5);
    mainWin.setBounds({ x, y, width: w, height: h }, true);
  }
  saveWindowState();
});

ipcMain.on('win:snapCorner', (_ev, corner) => {
  if (!mainWin) return;
  if (mainWin.isFullScreen()) mainWin.setFullScreen(false);
  if (mainWin.isMaximized()) mainWin.unmaximize();

  const b = mainWin.getBounds();
  const wa = screen.getDisplayMatching(b).workArea;
  const pad = 18;
  let x = b.x;
  let y = b.y;
  if (corner === 'tl') { x = wa.x + pad; y = wa.y + pad; }
  else if (corner === 'tr') { x = wa.x + wa.width - b.width - pad; y = wa.y + pad; }
  else if (corner === 'bl') { x = wa.x + pad; y = wa.y + wa.height - b.height - pad; }
  else if (corner === 'br') { x = wa.x + wa.width - b.width - pad; y = wa.y + wa.height - b.height - pad; }
  mainWin.setBounds({ x, y, width: b.width, height: b.height }, true);
  saveWindowState();
});

app.whenReady().then(async () => {
  await earlyServerPromise;
  createWindow();
});

function cleanupServerOnExit() {
  if (!serverProc) return;
  const pid = serverProc.pid;
  serverProc = null;
  try {
    const req = http.request(`${URL}/api/shutdown`, { method: 'POST', timeout: 400 });
    req.on('error', () => {});
    req.end();
  } catch {}
  if (pid) {
    try {
      spawn('taskkill.exe', ['/PID', String(pid), '/T', '/F'], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }).unref();
    } catch {}
  }
}

app.on('window-all-closed', () => {
  if (spotifyCloseTimer) {
    clearInterval(spotifyCloseTimer);
    spotifyCloseTimer = null;
  }
  cleanupServerOnExit();
  app.quit();
});
