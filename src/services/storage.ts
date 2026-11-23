import { AppSettings, CsvRule, DenchoDocument, JournalEntry, SalaryIncome } from '../types';

const STORAGE_KEYS = {
  ENTRIES: 'taxpilot_journal_entries',
  DOCUMENTS: 'taxpilot_dencho_documents',
  SALARY: 'taxpilot_salary_incomes',
  SETTINGS: 'taxpilot_app_settings',
  CSV_RULES: 'taxpilot_csv_rules',
};

// SHA-256ハッシュ計算（ブラウザWebCryptoまたはNode crypto互換）
export async function calculateSha256(data: ArrayBuffer | Uint8Array | string): Promise<string> {
  let uint8: Uint8Array;
  if (typeof data === 'string') {
    uint8 = new TextEncoder().encode(data);
  } else if (data instanceof Uint8Array) {
    uint8 = data;
  } else {
    uint8 = new Uint8Array(data);
  }
  const hashBuffer = await crypto.subtle.digest('SHA-256', uint8 as any);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// デフォルト設定
export const DEFAULT_SETTINGS: AppSettings = {
  taxYear: new Date().getFullYear(),
  taxReturnStyle: 'blue_65',
  taxpayerName: '',
  taxpayerAddress: '',
  taxOffice: '',
  businessName: '',
  businessType: '',
  aiEngine: 'claude_code',
  claudeApiKey: '',
  spouseDeduction: 0,
  dependentCount: 0,
  medicalDeduction: 0,
  furusatoTax: 0,
  socialInsuranceDeduction: 0,
  idecoDeduction: 0,
  lifeInsuranceDeduction: 0,
  earthquakeInsuranceDeduction: 0,
};

// 初期データ（空で開始）
const INITIAL_ENTRIES: JournalEntry[] = [];

// 初期電帳法ドキュメントデータ
const INITIAL_DOCS: DenchoDocument[] = [];

// 初期給与所得（バイト・パート等の源泉徴収票）データ
const INITIAL_SALARY: SalaryIncome[] = [];

// 初期自動仕訳ルール
const INITIAL_RULES: CsvRule[] = [
  { id: 'rule-1', keyword: 'AMAZON', account: '消耗品費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-2', keyword: 'NTT', account: '通信費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-3', keyword: 'ソフトバンク', account: '通信費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-4', keyword: 'セブンイレブン', account: '消耗品費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-5', keyword: 'ファミリーマート', account: '会議費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-6', keyword: 'タクシー', account: '旅費交通費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-7', keyword: 'JR', account: '旅費交通費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-8', keyword: '東京電力', account: '水道光熱費', taxCategory: 'taxable_10', category: 'expense' },
  { id: 'rule-9', keyword: '振込', account: '売上高', taxCategory: 'taxable_10', category: 'income' },
];

export class StorageService {
  static getSettings(): AppSettings {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    const { geminiApiKey: _legacy, ...saved } = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...saved };
  }

  static saveSettings(settings: AppSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  static getEntries(): JournalEntry[] {
    const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(INITIAL_ENTRIES));
      return INITIAL_ENTRIES;
    }
    return JSON.parse(raw);
  }

  static saveEntries(entries: JournalEntry[]): void {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  static addEntry(entry: JournalEntry): void {
    const entries = this.getEntries();
    entries.unshift(entry);
    this.saveEntries(entries);
  }

  static updateEntry(entry: JournalEntry): void {
    const entries = this.getEntries().map((e) => (e.id === entry.id ? entry : e));
    this.saveEntries(entries);
  }

  static deleteEntry(id: string): void {
    const entries = this.getEntries().filter((e) => e.id !== id);
    this.saveEntries(entries);
  }

  // 電帳法ドキュメント管理
  static getDocuments(): DenchoDocument[] {
    const raw = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(INITIAL_DOCS));
      return INITIAL_DOCS;
    }
    return JSON.parse(raw);
  }

  static saveDocuments(docs: DenchoDocument[]): void {
    localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(docs));
  }

  static addDocument(doc: DenchoDocument): void {
    const docs = this.getDocuments();
    docs.unshift(doc);
    this.saveDocuments(docs);
  }

  static updateDocument(doc: DenchoDocument, note: string = '書類情報の更新'): void {
    const docs = this.getDocuments().map((d) => {
      if (d.id === doc.id) {
        const auditLogs = [
          ...d.auditLogs,
          {
            timestamp: new Date().toISOString(),
            action: 'updated' as const,
            note,
            user: 'ユーザー',
          },
        ];
        return { ...doc, auditLogs };
      }
      return d;
    });
    this.saveDocuments(docs);
  }

  // 電帳法: 物理削除せず無効化（改ざん防止・監査証跡）
  static voidDocument(id: string, reason: string): void {
    const docs = this.getDocuments().map((d) => {
      if (d.id === id) {
        return {
          ...d,
          status: 'voided' as const,
          auditLogs: [
            ...d.auditLogs,
            {
              timestamp: new Date().toISOString(),
              action: 'voided' as const,
              note: `書類無効化（取消）: ${reason}`,
              user: 'ユーザー',
            },
          ],
        };
      }
      return d;
    });
    this.saveDocuments(docs);
  }

  // 給与所得管理（バイト・パート）
  static getSalaryIncomes(): SalaryIncome[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SALARY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SALARY, JSON.stringify(INITIAL_SALARY));
      return INITIAL_SALARY;
    }
    return JSON.parse(raw);
  }

  static saveSalaryIncomes(items: SalaryIncome[]): void {
    localStorage.setItem(STORAGE_KEYS.SALARY, JSON.stringify(items));
  }

  static addSalaryIncome(item: SalaryIncome): void {
    const items = this.getSalaryIncomes();
    items.push(item);
    this.saveSalaryIncomes(items);
  }

  static updateSalaryIncome(item: SalaryIncome): void {
    const items = this.getSalaryIncomes().map((s) => (s.id === item.id ? item : s));
    this.saveSalaryIncomes(items);
  }

  static deleteSalaryIncome(id: string): void {
    const items = this.getSalaryIncomes().filter((s) => s.id !== id);
    this.saveSalaryIncomes(items);
  }

  // CSV自動仕訳ルール
  static getCsvRules(): CsvRule[] {
    const raw = localStorage.getItem(STORAGE_KEYS.CSV_RULES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CSV_RULES, JSON.stringify(INITIAL_RULES));
      return INITIAL_RULES;
    }
    return JSON.parse(raw);
  }

  static saveCsvRules(rules: CsvRule[]): void {
    localStorage.setItem(STORAGE_KEYS.CSV_RULES, JSON.stringify(rules));
  }

  // 保存データをすべて消去（仕訳・書類・給与・設定・CSVルール）
  static resetAll(): void {
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  }
}
