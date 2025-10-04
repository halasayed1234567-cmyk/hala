import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

let backendServer;

const resolveFromRoot = (...segments) => {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, ...segments);
  }

  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.join(currentDir, '..', ...segments);
};

const ensureDefaultEnvironment = () => {
  process.env.NODE_ENV = process.env.NODE_ENV ?? 'production';
  process.env.OFFLINE_MODE = process.env.OFFLINE_MODE ?? 'true';
  process.env.ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? 'admin';
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin123!';
  process.env.LICENSE_MANAGER_USERNAME = process.env.LICENSE_MANAGER_USERNAME ?? 'license';
  process.env.LICENSE_MANAGER_PASSWORD = process.env.LICENSE_MANAGER_PASSWORD ?? 'License123!';
  process.env.SESSION_SECRET = process.env.SESSION_SECRET ?? 'offline-session-secret';
  process.env.REPLIT_DOMAINS = process.env.REPLIT_DOMAINS ?? 'offline.local';
  process.env.REPL_ID = process.env.REPL_ID ?? 'offline-app';
};

const startBackend = async () => {
  ensureDefaultEnvironment();
  const backendEntry = pathToFileURL(resolveFromRoot('dist', 'index.js')).href;

  let backendModule;
  try {
    backendModule = await import(backendEntry);
  } catch (error) {
    throw new Error(
      'تعذر تحميل الخادم المجمّع. يرجى تشغيل "npm run build" قبل تشغيل نسخة سطح المكتب.'
    );
  }

  const startServer = backendModule.startServer;

  if (typeof startServer !== 'function') {
    throw new Error('لم يتم العثور على الدالة startServer داخل dist/index.js');
  }

  backendServer = await startServer({ host: '127.0.0.1', port: 0 });
  return backendServer;
};

const createMainWindow = async () => {
  const server = await startBackend();
  const address = server.address();

  if (!address || typeof address === 'string') {
    throw new Error('تعذر تحديد منفذ الخادم المحلي');
  }

  const port = address.port;

  const window = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: '#0f172a',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.once('ready-to-show', () => {
    window.show();
  });

  window.on('closed', () => {
    if (backendServer) {
      backendServer.close();
      backendServer = undefined;
    }
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('https://127.0.0.1')) {
      return { action: 'allow' };
    }

    return { action: 'deny' };
  });

  await window.loadURL(`http://127.0.0.1:${port}`);
};

app.whenReady().then(async () => {
  try {
    await createMainWindow();
  } catch (error) {
    console.error('فشل إطلاق التطبيق المكتبي:', error);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    try {
      await createMainWindow();
    } catch (error) {
      console.error('تعذر إعادة فتح النافذة الرئيسية:', error);
    }
  }
});

app.on('quit', () => {
  if (backendServer) {
    backendServer.close();
    backendServer = undefined;
  }
});
