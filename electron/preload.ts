import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  saveFile: (fileName: string, content: string | Uint8Array) =>
    ipcRenderer.invoke('save-file', { fileName, content }),
  getStoragePath: () => ipcRenderer.invoke('get-storage-path'),
  analyzeReceipt: (req: { base64Data: string; mimeType: string; fileName: string; apiKey?: string; engine?: 'claude_code' | 'api' }) =>
    ipcRenderer.invoke('analyze-receipt', req),
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
});
