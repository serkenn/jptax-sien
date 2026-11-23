export interface AiReceiptParseResult {
  date: string;
  amount: number;
  counterparty: string;
  invoiceNumber?: string;
  account: string; // 提案勘定科目
  taxCategory: 'taxable_10' | 'taxable_8_reduced' | 'tax_exempt' | 'non_taxable';
  description: string;
  items?: Array<{ name: string; price: number }>;
  confidence: number;
  reasoning: string;
}

// 日本の青色申告決算書・白色収支内訳書における標準的な経費勘定科目
export const STANDARD_EXPENSE_ACCOUNTS = [
  '租税公課',
  '荷造運賃',
  '水道光熱費',
  '旅費交通費',
  '通信費',
  '広告宣伝費',
  '接待交際費',
  '損害保険料',
  '修繕費',
  '消耗品費',
  '減価償却費',
  '福利厚生費',
  '給料賃金',
  '外注工賃',
  '利子割引料',
  '地代家賃',
  '貸倒金',
  '諸会費',
  '新聞図書費',
  '会議費',
  '研修費',
  '雑費',
];

interface ElectronReceiptApi {
  analyzeReceipt?: (req: {
    base64Data: string;
    mimeType: string;
    fileName: string;
    apiKey?: string;
    engine?: 'claude_code' | 'api';
  }) => Promise<{ ok: true; result: any } | { ok: false; error: string }>;
}

export const isClaudeAvailable = (): boolean =>
  typeof (window as any).electronAPI?.analyzeReceipt === 'function';

export class AiReceiptService {
  /**
   * レシート画像/PDFを Claude で解析し、仕訳候補を返す。
   * 解析はElectronメインプロセスで実行（APIキーをレンダラーから外部送信しない・CORS回避）。
   */
  static async analyzeReceipt(
    base64Data: string,
    mimeType: string,
    fileName: string,
    apiKey?: string,
    engine: 'claude_code' | 'api' = 'claude_code'
  ): Promise<AiReceiptParseResult> {
    const api: ElectronReceiptApi | undefined = (window as any).electronAPI;
    if (!api?.analyzeReceipt) {
      throw new Error('Claude 解析はデスクトップアプリ（npm start）でのみ利用できます。');
    }

    const res = await api.analyzeReceipt({ base64Data, mimeType, fileName, apiKey, engine });
    if (!res.ok) throw new Error(res.error);

    const p = res.result;
    return {
      date: p.date || '',
      amount: Number(p.amount) || 0,
      counterparty: p.counterparty || '',
      invoiceNumber: p.invoiceNumber || undefined,
      account: STANDARD_EXPENSE_ACCOUNTS.includes(p.account) ? p.account : '雑費',
      taxCategory: p.taxCategory || 'taxable_10',
      description: p.description || '',
      items: p.items || [],
      confidence: typeof p.confidence === 'number' ? p.confidence : 0,
      reasoning: p.reasoning || '',
    };
  }
}
