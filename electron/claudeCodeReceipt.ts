import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { RECEIPT_SCHEMA, ReceiptAnalysisRequest, SYSTEM_PROMPT } from './claudeReceipt';

const TIMEOUT_MS = 180_000;

const EXT_BY_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

// Claude Code CLI の場所を探す（ショートカット起動だとPATHが通っていない場合がある）
function findClaudeExecutable(): string {
  const exe = process.platform === 'win32' ? 'claude.exe' : 'claude';
  const candidates = [
    ...(process.env.PATH || '').split(path.delimiter).map((d) => path.join(d, exe)),
    path.join(os.homedir(), '.local', 'bin', exe),
  ];
  const found = candidates.find((p) => p && fs.existsSync(p));
  if (!found) {
    throw new Error('Claude Code（claude コマンド）が見つかりません。Claude Code をインストールしてログインしてください。');
  }
  return found;
}

/**
 * ローカルの Claude Code (`claude -p`) にレシートを読ませて構造化データを得る。
 * Claude Code のログイン（サブスクリプション）で動くため APIキー不要。
 */
export async function analyzeReceiptWithClaudeCode(req: ReceiptAnalysisRequest) {
  const claude = findClaudeExecutable();

  // 一時フォルダにファイルを書き出し、そのフォルダだけを作業ディレクトリにする
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'taxpilot-receipt-'));
  const ext = EXT_BY_MIME[req.mimeType] || path.extname(req.fileName) || '.png';
  const fileName = `receipt${ext}`;
  fs.writeFileSync(
    path.join(workDir, fileName),
    Buffer.from(req.base64Data.replace(/^data:[^;]+;base64,/, ''), 'base64')
  );

  const prompt = `${SYSTEM_PROMPT}

作業ディレクトリの ${fileName} が対象の書類です（元のファイル名: ${req.fileName}）。
Read ツールでこのファイルを読み、取引情報を抽出してください。他のファイルは読まないでください。`;

  try {
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = spawn(
        claude,
        [
          '-p',
          '--output-format', 'json',
          '--json-schema', JSON.stringify(RECEIPT_SCHEMA),
          '--tools', 'Read',
          '--allowed-tools', 'Read',
          '--no-session-persistence',
        ],
        { cwd: workDir, windowsHide: true }
      );

      let out = '';
      let err = '';
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('Claude Code の応答がタイムアウトしました。'));
      }, TIMEOUT_MS);

      child.stdout.on('data', (d) => (out += d.toString('utf8')));
      child.stderr.on('data', (d) => (err += d.toString('utf8')));
      child.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0 || out.trim().startsWith('{')) resolve(out);
        else reject(new Error(`Claude Code が終了コード ${code} で失敗しました: ${err.trim() || out.trim()}`));
      });

      child.stdin.end(prompt, 'utf8');
    });

    const result = JSON.parse(stdout);
    if (result.is_error) {
      throw new Error(`Claude Code エラー: ${result.result || result.subtype || '不明なエラー'}`);
    }
    if (!result.structured_output) {
      throw new Error('Claude Code から構造化された解析結果が返りませんでした。');
    }
    return result.structured_output;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
