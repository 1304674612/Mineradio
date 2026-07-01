/**
 * Mineradio macOS Native Features
 * - Menu bar tray player
 * - Floating mini window
 */
const { Tray, BrowserWindow, ipcMain, nativeImage, screen } = require('electron');
const path = require('path');

let tray = null;
let trayWindow = null;
let floatingWindow = null;
let currentTrack = { title: '', artist: '', album: '', coverUrl: '', isPlaying: false };

const TRAY_ICON_PATH = path.join(__dirname, '..', 'build', 'tray-icon.png');
const FLOATING_WIN_WIDTH = 360;
const FLOATING_WIN_HEIGHT = 160;
const TRAY_WIN_WIDTH = 300;
const TRAY_WIN_HEIGHT = 340;

// ===== Tray Menu Bar Player =====

function createTrayWindow() {
  if (trayWindow) return trayWindow;
  trayWindow = new BrowserWindow({
    width: TRAY_WIN_WIDTH,
    height: TRAY_WIN_HEIGHT,
    show: false,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    hasShadow: true,
    vibrancy: 'popover',
    visualEffectState: 'active',
    webPreferences: { nodeIntegration: true, contextIsolation: false },
  });
  trayWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(getTrayHTML())}`);
  trayWindow.on('blur', () => { if (trayWindow) trayWindow.hide(); });
  trayWindow.on('close', (e) => { e.preventDefault(); trayWindow.hide(); });
  return trayWindow;
}

function toggleTrayWindow() {
  const win = createTrayWindow();
  if (win.isVisible()) {
    win.hide();
    return;
  }
  const trayBounds = tray.getBounds();
  const display = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y });
  const workArea = display.workArea;
  let x = Math.round(trayBounds.x + trayBounds.width / 2 - TRAY_WIN_WIDTH / 2);
  let y = Math.round(trayBounds.y + trayBounds.height);
  if (x + TRAY_WIN_WIDTH > workArea.x + workArea.width) x = workArea.x + workArea.width - TRAY_WIN_WIDTH;
  if (x < workArea.x) x = workArea.x;
  win.setPosition(x, y);
  win.show();
  win.focus();
  win.webContents.send('update-track', currentTrack);
}

function updateTray(track) {
  currentTrack = { ...currentTrack, ...track };
  if (tray) tray.setTitle(currentTrack.isPlaying ? '▶' : '⏸');
  if (trayWindow && trayWindow.isVisible()) {
    trayWindow.webContents.send('update-track', currentTrack);
  }
  if (floatingWindow && !floatingWindow.isDestroyed()) {
    floatingWindow.webContents.send('update-track', currentTrack);
  }
  // Update Dock with current song info
  const { app } = require('electron');
  if (app.dock) {
    const label = currentTrack.title
      ? `${currentTrack.title} — ${currentTrack.artist || 'Unknown'}`
      : 'Mineradio';
    app.dock.setBadge(currentTrack.isPlaying ? '▶' : '');
  }
}

function initTray() {
  const icon = nativeImage.createFromPath(TRAY_ICON_PATH).resize({ width: 18, height: 18 });
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('Mineradio');
  tray.on('click', () => toggleTrayWindow());
  tray.on('right-click', () => {
    const { Menu } = require('electron');
    const menu = Menu.buildFromTemplate([
      { label: '显示 / 隐藏 Mineradio', click: () => toggleMainWindow() },
      { type: 'separator' },
      { label: '显示悬浮播放器', type: 'checkbox', checked: floatingWindow && !floatingWindow.isDestroyed(), click: (item) => toggleFloating(item.checked) },
      { label: '上一首', click: () => sendAction('previous-track') },
      { label: '播放 / 暂停', click: () => sendAction('toggle-play') },
      { label: '下一首', click: () => sendAction('next-track') },
      { type: 'separator' },
      { label: '退出 Mineradio', click: () => { const { app } = require('electron'); app.quit(); } },
    ]);
    tray.popUpContextMenu(menu);
  });
}

// ===== Floating Mini Window =====

function createFloatingWindow() {
  if (floatingWindow) return floatingWindow;
  floatingWindow = new BrowserWindow({
    width: FLOATING_WIN_WIDTH,
    height: FLOATING_WIN_HEIGHT,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    hasShadow: true,
    vibrancy: 'hud',
    visualEffectState: 'active',
    webPreferences: { nodeIntegration: true, contextIsolation: false },
  });
  floatingWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(getFloatingHTML())}`);
  floatingWindow.on('closed', () => { floatingWindow = null; });
  return floatingWindow;
}

function toggleFloating(show) {
  if (show) {
    const win = createFloatingWindow();
    const display = screen.getPrimaryDisplay();
    const { width } = display.workArea;
    win.setPosition(width - FLOATING_WIN_WIDTH - 16, 60);
    win.show();
    win.webContents.send('update-track', currentTrack);
  } else {
    if (floatingWindow) { floatingWindow.close(); floatingWindow = null; }
  }
}

function sendAction(action) {
  const { BrowserWindow } = require('electron');
  const mainWin = BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && w.title !== 'mineradio-tray' && w.title !== 'mineradio-floating');
  if (mainWin) mainWin.webContents.send('mineradio-global-hotkey', { action });
}

function toggleMainWindow() {
  const mainWin = BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && w.getTitle() === 'Mineradio');
  if (mainWin) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.show();
    mainWin.focus();
  }
}

// ===== HTML Templates =====

function getTrayHTML() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;width:${TRAY_WIN_WIDTH}px;height:${TRAY_WIN_HEIGHT}px;display:flex;flex-direction:column;align-items:center;padding:16px 12px;color:#fff;user-select:none;-webkit-app-region:no-drag}
.cover{width:120px;height:120px;border-radius:8px;background:rgba(255,255,255,.1);margin-bottom:12px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.cover img{width:100%;height:100%;object-fit:cover}
.cover .placeholder{font-size:40px;opacity:.3}
.title{font-size:13px;font-weight:600;text-align:center;line-height:1.3;margin-bottom:2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.artist{font-size:11px;opacity:.6;margin-bottom:16px}
.controls{display:flex;align-items:center;gap:20px}
.ctrl-btn{width:36px;height:36px;border-radius:50%;border:none;background:rgba(255,255,255,.12);color:#fff;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s}
.ctrl-btn:hover{background:rgba(255,255,255,.25)}
.ctrl-btn.play{width:48px;height:48px;font-size:18px}
</style></head><body>
<div class="cover"><img id="coverImg" src="" onerror="this.style.display='none';document.querySelector('.placeholder').style.display='block'" /><span class="placeholder">🎵</span></div>
<div class="title" id="trackTitle">Minieradio</div>
<div class="artist" id="trackArtist">--</div>
<div class="controls">
<button class="ctrl-btn" onclick="send('previous-track')">⏮</button>
<button class="ctrl-btn play" id="playBtn" onclick="send('toggle-play')">▶</button>
<button class="ctrl-btn" onclick="send('next-track')">⏭</button>
</div>
<script>
const {ipcRenderer}=require('electron');
function send(action){ipcRenderer.send('mineradio-player-action',action)}
function updateTrack(t){
  document.getElementById('trackTitle').textContent=t.title||'Mineradio';
  document.getElementById('trackArtist').textContent=t.artist||'--';
  document.getElementById('playBtn').textContent=t.isPlaying?'⏸':'▶';
  if(t.coverUrl){var img=document.getElementById('coverImg');img.src=t.coverUrl;img.style.display=''}
}
ipcRenderer.on('update-track',(e,t)=>updateTrack(t));
</script></body></html>`;
}

function getFloatingHTML() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;width:${FLOATING_WIN_WIDTH}px;height:${FLOATING_WIN_HEIGHT}px;display:flex;align-items:center;gap:12px;padding:12px 16px;color:#fff;user-select:none;-webkit-app-region:drag;border-radius:12px;overflow:hidden}
.cover{width:80px;height:80px;border-radius:6px;flex-shrink:0;background:rgba(255,255,255,.1);overflow:hidden}
.cover img{width:100%;height:100%;object-fit:cover}
.info{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;-webkit-app-region:no-drag}
.title{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.artist{font-size:11px;opacity:.6}
.lyric{font-size:10px;opacity:.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.controls{display:flex;gap:8px;flex-shrink:0;-webkit-app-region:no-drag}
.btn{width:28px;height:28px;border-radius:50%;border:none;background:rgba(255,255,255,.12);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.btn:hover{background:rgba(255,255,255,.25)}
.close{position:absolute;top:4px;right:8px;background:none;border:none;color:rgba(255,255,255,.4);font-size:12px;cursor:pointer;-webkit-app-region:no-drag}
</style></head><body>
<div class="cover"><img id="coverImg" src="" /></div>
<div class="info">
<div class="title" id="trackTitle">Mineradio</div>
<div class="artist" id="trackArtist">--</div>
<div class="lyric" id="trackLyric"></div>
</div>
<div class="controls">
<button class="btn" onclick="send('previous-track')">⏮</button>
<button class="btn" id="playBtn" onclick="send('toggle-play')">▶</button>
<button class="btn" onclick="send('next-track')">⏭</button>
</div>
<button class="close" onclick="window.closeFloating()">✕</button>
<script>
const {ipcRenderer}=require('electron');
function send(action){ipcRenderer.send('mineradio-player-action',action)}
function updateTrack(t){
  document.getElementById('trackTitle').textContent=t.title||'Mineradio';
  document.getElementById('trackArtist').textContent=t.artist||'--';
  document.getElementById('trackLyric').textContent=t.lyric||'';
  document.getElementById('playBtn').textContent=t.isPlaying?'⏸':'▶';
  if(t.coverUrl){document.getElementById('coverImg').src=t.coverUrl}
}
ipcRenderer.on('update-track',(e,t)=>updateTrack(t));
window.closeFloating=function(){ipcRenderer.send('mineradio-close-floating')}
</script></body></html>`;
}

// ===== IPC Handlers =====

ipcMain.handle('mineradio-track-update', (_event, track) => {
  updateTray(track || {});
});

ipcMain.handle('mineradio-toggle-floating', (_event, show) => {
  toggleFloating(show !== false);
});

module.exports = { initTray, updateTray, toggleFloating, createFloatingWindow };
