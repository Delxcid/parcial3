import { app, BrowserWindow, shell } from 'electron';
import { fork } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'client', 'dist');
const serverDir = path.resolve(__dirname, '..', 'server');
const desktopOrigin = 'http://127.0.0.1:3000';
let serverProcess;

function waitForApi(attempts = 40) {
  return new Promise((resolve, reject) => {
    function check(remaining) {
      const request = http.get(`${desktopOrigin}/api/health`, (response) => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        if (remaining <= 1) return reject(new Error('La API no respondió.'));
        setTimeout(() => check(remaining - 1), 125);
      });
      request.on('error', () => {
        if (remaining <= 1) return reject(new Error('La API no pudo iniciarse.'));
        setTimeout(() => check(remaining - 1), 125);
      });
    }
    check(attempts);
  });
}

async function startDesktopServer() {
  try {
    await waitForApi(2);
    return;
  } catch {
    // Start only when no API instance is already listening.
  }

  serverProcess = fork(path.join(serverDir, 'src', 'index.js'), [], {
    cwd: serverDir,
    env: {
      ...process.env,
      PORT: '3000',
      WEB_ORIGIN: desktopOrigin,
      NODE_ENV: 'production',
    },
    stdio: 'ignore',
  });
  await waitForApi();
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });

  if (app.isPackaged || process.argv.includes('--desktop')) {
    await startDesktopServer();
    await win.loadURL(desktopOrigin);
  } else {
    win.loadURL(process.env.SKETCHLOG_DEV_URL || 'http://localhost:5173');
  }
}

app.whenReady().then(() => {
  createWindow().catch((error) => {
    console.error(error);
  });
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow().catch(console.error);
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});
