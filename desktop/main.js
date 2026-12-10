const { app, BrowserWindow, Menu, dialog, ipcMain, shell, nativeTheme } = require('electron');
const fs = require('fs/promises');
const path = require('path');

let win = null;
let loaded = false;
const pending = [];
const isDoc = a => !a.startsWith('-') && /\.(md|markdown|mdown|txt)$/i.test(a);

async function sendFile(p) {
  try {
    const content = await fs.readFile(p, 'utf8');
    const msg = { path: p, content };
    if (win && loaded) win.webContents.send('open-file', msg);
    else pending.push(msg);
  } catch (e) {
    dialog.showErrorBox('Could not open file', `${p}\n\n${e.message}`);
  }
}

function buildMenu() {
  const send = c => () => win && win.webContents.send('menu', c);
  // The page handles these keys itself, so the menu only displays them.
  const k = (label, accelerator, c) => ({ label, accelerator, registerAccelerator: false, click: send(c) });
  const template = [
    { label: '&File', submenu: [
      k('New', 'CmdOrCtrl+N', 'new'),
      k('Open…', 'CmdOrCtrl+O', 'open'),
      { type: 'separator' },
      k('Save', 'CmdOrCtrl+S', 'save'),
      k('Save As…', 'CmdOrCtrl+Shift+S', 'saveAs'),
      { label: 'Export as HTML…', click: send('exportHtml') },
      { type: 'separator' },
      { role: 'quit' }
    ] },
    { label: '&Edit', submenu: [
      k('Undo', 'CmdOrCtrl+Z', 'undo'),
      k('Redo', 'CmdOrCtrl+Shift+Z', 'redo'),
      { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      { type: 'separator' },
      { label: 'Copy as Markdown', click: send('copymd') },
      { label: 'Copy as HTML', click: send('copyhtml') }
    ] },
    { label: '&View', submenu: [
      k('Source Mode', 'CmdOrCtrl+/', 'source'),
      k('Focus Mode', 'F8', 'focus'),
      k('Typewriter Mode', 'F9', 'typewriter'),
      k('Toggle Sidebar', 'CmdOrCtrl+Shift+L', 'sidebar'),
      { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
      { type: 'separator' },
      { role: 'togglefullscreen' }
    ] },
    { label: '&Help', submenu: [
      { label: 'Keyboard Shortcuts', click: send('keys') },
      { label: 'About Plainsight', click: () => dialog.showMessageBox(win, {
        type: 'info', title: 'About Plainsight', message: `Plainsight ${app.getVersion()}`,
        detail: `A live-preview Markdown editor.\nElectron ${process.versions.electron} · Chromium ${process.versions.chrome}`
      }) }
    ] }
  ];
  if (process.platform === 'darwin') {
    template.unshift({ role: 'appMenu' });
    template[1].submenu = template[1].submenu.filter(i => i.role !== 'quit');
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 420, minHeight: 360,
    title: 'Plainsight',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#151518' : '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true
    }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => {
    loaded = true;
    pending.splice(0).forEach(m => win.webContents.send('open-file', m));
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url !== win.webContents.getURL()) {
      e.preventDefault();
      if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
    }
  });
  win.webContents.on('context-menu', (e, p) => {
    const items = p.dictionarySuggestions.slice(0, 5).map(s => ({ label: s, click: () => win.webContents.replaceMisspelling(s) }));
    if (p.misspelledWord) items.push({ label: 'Add to dictionary', click: () => win.webContents.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
    items.push(
      { role: 'cut', enabled: p.editFlags.canCut },
      { role: 'copy', enabled: p.editFlags.canCopy },
      { role: 'paste', enabled: p.editFlags.canPaste },
      { type: 'separator' }, { role: 'selectAll' }
    );
    Menu.buildFromTemplate(items).popup({ window: win });
  });
  win.on('closed', () => { win = null; loaded = false; });
}

ipcMain.handle('open', async () => {
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'txt'] }, { name: 'All files', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePaths[0]) return null;
  try { return { path: r.filePaths[0], content: await fs.readFile(r.filePaths[0], 'utf8') }; }
  catch (e) { dialog.showErrorBox('Could not open file', e.message); return null; }
});

ipcMain.handle('save', async (e, { path: p, content, name }) => {
  try {
    if (!p) {
      const r = await dialog.showSaveDialog(win, {
        defaultPath: path.join(app.getPath('documents'), name || 'Untitled.md'),
        filters: [{ name: 'Markdown', extensions: ['md'] }]
      });
      if (r.canceled || !r.filePath) return null;
      p = path.extname(r.filePath) ? r.filePath : r.filePath + '.md';
    }
    await fs.writeFile(p, content, 'utf8');
    return p;
  } catch (err) { dialog.showErrorBox('Could not save file', err.message); return null; }
});

ipcMain.handle('exportHtml', async (e, { html, name }) => {
  try {
    const r = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath('documents'), name || 'Untitled.html'),
      filters: [{ name: 'HTML', extensions: ['html'] }]
    });
    if (r.canceled || !r.filePath) return null;
    await fs.writeFile(r.filePath, html, 'utf8');
    return r.filePath;
  } catch (err) { dialog.showErrorBox('Could not export', err.message); return null; }
});

// macOS: files opened from Finder or dropped on the Dock icon
app.on('open-file', (e, p) => {
  e.preventDefault();
  if (app.isReady() && !win) createWindow();
  sendFile(p);
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (e, argv, cwd) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    argv.slice(1).filter(isDoc).forEach(a => sendFile(path.resolve(cwd, a)));
  });
  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    process.argv.slice(1).filter(isDoc).forEach(a => sendFile(path.resolve(a)));
  });
  app.on('window-all-closed', () => app.quit());
}
