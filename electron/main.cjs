const { app, BrowserWindow, Menu, protocol, net, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const APP_SCHEME = 'app';
const APP_HOST = 'coreflix';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const DIST_DIR = path.join(__dirname, '..', 'dist');
const IS_SMOKE_TEST = process.argv.includes('--smoke-test');

// Custom privileged scheme so localStorage, fetch, service workers, etc. behave
// like a normal secure origin (and stay stable across launches).
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      codeCache: true,
    },
  },
]);

// Allow autoplay in the desktop theater.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.setAppUserModelId('com.coreflix.desktop');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

/** @type {BrowserWindow | null} */
let mainWindow = null;

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    try {
      const url = new URL(request.url);
      if (url.hostname !== APP_HOST) {
        return new Response('Not Found', { status: 404 });
      }

      let relativePath = decodeURIComponent(url.pathname);
      if (!relativePath || relativePath === '/') {
        relativePath = '/index.html';
      }

      const normalized = path.normalize(relativePath).replace(/^([/\\])+/, '');
      const filePath = path.join(DIST_DIR, normalized);

      // Prevent path traversal outside of the bundled dist directory.
      if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
        return new Response('Forbidden', { status: 403 });
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        // SPA fallback for extension-less routes.
        if (!path.extname(relativePath)) {
          return net.fetch(pathToFileURL(path.join(DIST_DIR, 'index.html')).toString());
        }
        return new Response('Not Found', { status: 404 });
      }

      return await net.fetch(pathToFileURL(filePath).toString());
    } catch (err) {
      console.error('[coreflix] Failed to serve app resource:', err);
      return new Response('Internal Server Error', { status: 500 });
    }
  });
}

function configureSession() {
  const ses = session.defaultSession;

  // YouTube refuses embeds that arrive without an HTTP Referer; supply one
  // so trailers inside the Electron app behave like they do in a browser.
  ses.webRequest.onBeforeSendHeaders(
    { urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*'] },
    (details, callback) => {
      details.requestHeaders['Referer'] = `${APP_ORIGIN}/`;
      callback({ requestHeaders: details.requestHeaders });
    },
  );
}

function isExternalHttpUrl(target) {
  return /^https?:\/\//i.test(target);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0b0b0f',
    title: 'CoreFlix',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !IS_SMOKE_TEST) {
      mainWindow.show();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternalHttpUrl(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(APP_ORIGIN)) {
      event.preventDefault();
      if (isExternalHttpUrl(url)) {
        shell.openExternal(url).catch(() => {});
      }
    }
  });

  // Keep developer shortcuts available even without a menu bar.
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !mainWindow) return;
    const key = input.key.toLowerCase();
    if (input.key === 'F12' || (input.control && input.shift && key === 'i')) {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    } else if (input.key === 'F5' || (input.control && key === 'r')) {
      mainWindow.webContents.reload();
      event.preventDefault();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(`${APP_ORIGIN}/index.html`);

  if (IS_SMOKE_TEST) {
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        const result = await mainWindow.webContents.executeJavaScript(`(async () => {
          const rootChildren = document.getElementById('root')?.children.length ?? 0;
          let storageWorks = false;
          try {
            localStorage.setItem('coreflix.smoke', 'ok');
            storageWorks = localStorage.getItem('coreflix.smoke') === 'ok';
            localStorage.removeItem('coreflix.smoke');
          } catch (e) {
            storageWorks = false;
          }
          let indexedDbWorks = false;
          try {
            indexedDbWorks = await new Promise((resolve) => {
              const req = indexedDB.open('coreflix-smoke-db', 1);
              req.onupgradeneeded = () => req.result.createObjectStore('kv');
              req.onerror = () => resolve(false);
              req.onsuccess = () => {
                const db = req.result;
                const tx = db.transaction('kv', 'readwrite');
                tx.objectStore('kv').put(new Blob(['hello']), 'key');
                tx.oncomplete = () => {
                  const tx2 = db.transaction('kv', 'readonly');
                  const getReq = tx2.objectStore('kv').get('key');
                  getReq.onsuccess = () => {
                    const ok = getReq.result instanceof Blob;
                    db.close();
                    indexedDB.deleteDatabase('coreflix-smoke-db');
                    resolve(ok);
                  };
                  getReq.onerror = () => { db.close(); resolve(false); };
                };
                tx.onerror = () => { db.close(); resolve(false); };
              };
            });
          } catch (e) {
            indexedDbWorks = false;
          }
          let anilistWorks = false;
          try {
            const res = await fetch('https://graphql.anilist.co', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ query: 'query { Page(page: 1, perPage: 1) { media(type: ANIME) { id } } }' })
            });
            anilistWorks = res.ok;
          } catch (e) {
            anilistWorks = false;
          }
          return {
            href: location.href,
            title: document.title,
            rootChildren,
            storageWorks,
            indexedDbWorks,
            anilistWorks,
            bodyText: (document.body.innerText || '').slice(0, 120),
          };
        })()`);
        console.log('SMOKE_RESULT ' + JSON.stringify(result));
      } catch (err) {
        console.error('SMOKE_ERROR', err);
      } finally {
        app.exit(0);
      }
    });
    mainWindow.webContents.once('did-fail-load', (_e, code, desc) => {
      console.error('SMOKE_FAIL_LOAD', code, desc);
      app.exit(1);
    });
  }
}

if (gotSingleInstanceLock) {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    // Strip Electron-specific tokens from the UA so streaming sites don't
    // reject requests coming from the desktop shell.
    app.userAgentFallback = app.userAgentFallback
      .replace(/\sElectron\/[\d.]+/i, '')
      .replace(/\scoreflix\/[\d.]+/i, '');

    Menu.setApplicationMenu(null);
    registerAppProtocol();
    configureSession();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
