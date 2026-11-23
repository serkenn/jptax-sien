import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import { analyzeReceiptWithClaude, ReceiptAnalysisRequest } from './claudeReceipt';
import { analyzeReceiptWithClaudeCode } from './claudeCodeReceipt';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../build/icon.ico'),
    title: 'TaxPilot - 確定申告支援クライアント (青色申告・電帳法・AI仕訳)',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // dist/index.html が存在する場合はローカルファイルを読み込む（npm start時）
  // 開発サーバーモード (VITE_DEV=true) の場合のみ localhost:5173 を読み込む
  const distHtml = path.join(__dirname, '../dist/index.html');
  const isDevServer = process.env.VITE_DEV === 'true';

  if (isDevServer) {
    mainWindow.loadURL('http://localhost:5173');
  } else if (fs.existsSync(distHtml)) {
    mainWindow.loadFile(distHtml);
  } else {
    mainWindow.loadURL('http://localhost:5173');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 電帳法ストレージディレクトリの確保
const denchoStorageDir = path.join(app.getPath('userData'), 'dencho_documents');
if (!fs.existsSync(denchoStorageDir)) {
  fs.mkdirSync(denchoStorageDir, { recursive: true });
}

// IPC ハンドラ
ipcMain.handle('get-storage-path', () => {
  return denchoStorageDir;
});

ipcMain.handle('save-file', async (_event, { fileName, content }) => {
  const targetPath = path.join(denchoStorageDir, fileName);
  fs.writeFileSync(targetPath, Buffer.from(content));

  // SHA-256ハッシュ算出
  const fileBuffer = fs.readFileSync(targetPath);
  const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

  return { success: true, path: targetPath, sha256: hash };
});

ipcMain.handle('analyze-receipt', async (_event, req: ReceiptAnalysisRequest) => {
  try {
    const result =
      req.engine === 'api' ? await analyzeReceiptWithClaude(req) : await analyzeReceiptWithClaudeCode(req);
    return { ok: true, result };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('select-directory', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  return result.filePaths[0] || null;
});

app.whenReady().then(() => {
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
