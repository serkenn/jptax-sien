export type TaxReturnStyle = 'blue_65' | 'blue_55' | 'blue_10' | 'white';

export interface AuditLog {
  timestamp: string;
  action: 'created' | 'updated' | 'verified' | 'voided';
  note: string;
  user: string;
}

export interface DenchoDocument {
  id: string;
  fileId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl?: string; // 画像/PDFプレビュー用データ
  sha256: string; // 電帳法: 改ざん検知SHA-256ハッシュ
  issueDate: string; // 電帳法必須検索項目: 取引年月日 (YYYY-MM-DD)
  amount: number; // 電帳法必須検索項目: 金額
  counterparty: string; // 電帳法必須検索項目: 取引先名称
  docType: 'receipt' | 'invoice' | 'bill' | 'contract' | 'other';
  status: 'active' | 'voided';
  journalEntryId?: string; // 紐づく仕訳ID
  auditLogs: AuditLog[]; // 改ざん防止・真実性確保のための監査ログ
  invoiceNumber?: string; // インボイス制度 T番号
  notes?: string;
  suggestedAccount?: string; // AIが提案した勘定科目
}

export type TaxCategory = 'taxable_10' | 'taxable_8_reduced' | 'tax_exempt' | 'non_taxable';

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: 'income' | 'expense' | 'transfer';
  debitAccount: string; // 借方勘定科目
  creditAccount: string; // 貸方勘定科目
  amount: number;
  taxCategory: TaxCategory;
  description: string; // 摘要
  counterparty?: string; // 取引先
  documentId?: string; // 電帳法書類IDへのリンク
  apportionmentRatio?: number; // 家事按分比率 (1-100%)
  source: 'manual' | 'ai_receipt' | 'csv_import';
  createdAt: string;
}

export interface SalaryIncome {
  id: string;
  employerName: string; // 支払者（バイト先・勤務先）
  paymentAmount: number; // 支払金額（税込総支給額）
  withholdingTax: number; // 源泉徴収税額
  socialInsurance: number; // 社会保険料等の金額
  notes?: string;
}

export interface AppSettings {
  taxYear: number;
  taxReturnStyle: TaxReturnStyle;
  taxpayerName: string;
  taxpayerAddress: string;
  taxOffice: string;
  businessName: string;
  businessType: string;
  aiEngine: 'claude_code' | 'api'; // claude_code: ローカルの Claude Code で解析
  claudeApiKey: string; // 空欄なら ANTHROPIC_API_KEY 環境変数を使用
  // 控除設定
  spouseDeduction: number; // 配偶者控除
  dependentCount: number; // 扶養親族数
  medicalDeduction: number; // 医療費自己負担額（10万円超部分）
  furusatoTax: number; // ふるさと納税（寄附金控除）
  socialInsuranceDeduction: number; // 国民健康保険・国民年金（事業主本人分）
  idecoDeduction: number; // 小規模企業共済・iDeCo
  lifeInsuranceDeduction: number; // 生命保険料控除額
  earthquakeInsuranceDeduction: number; // 地震保険料控除額
  storagePath?: string; // 電帳法書類の保存フォルダパス
}

export interface CsvRule {
  id: string;
  keyword: string;
  account: string;
  taxCategory: TaxCategory;
  category: 'income' | 'expense';
  descriptionTemplate?: string;
}

export interface TaxCalculationResult {
  businessGrossRevenue: number; // 事業売上高
  businessExpenses: number; // 必要経費合計
  businessIncomeBeforeDeduction: number; // 青色申告特別控除前 所得
  blueReturnDeduction: number; // 青色申告特別控除額 (最大65万/55万/10万/0)
  businessNetIncome: number; // 事業所得金額
  
  salaryTotalPayment: number; // 給与収入総額 (バイト等)
  salaryDeduction: number; // 給与所得控除額
  salaryIncome: number; // 給与所得金額
  
  totalAggregateIncome: number; // 合計所得金額 (事業 + 給与)
  
  // 各種控除
  basicDeduction: number; // 基礎控除 (通常48万円)
  socialInsuranceTotal: number; // 社会保険料控除合計 (給与天引き + 個人支払)
  deductionTotal: number; // 所得控除合計
  
  taxableIncome: number; // 課税所得金額 (千円未満切捨)
  calculatedIncomeTax: number; // 算出所得税額
  reconstructionTax: number; // 復興特別所得税 (2.1%)
  totalIncomeTax: number; // 所得税及び復興特別所得税の額
  totalWithholdingTax: number; // 既に天引きされた源泉徴収税額 (給与 + 報酬等)
  finalTaxDueOrRefund: number; // 納付すべき税額 (プラスなら納税、マイナスなら還付)
  estimatedResidentTax: number; // 概算住民税 (約10%)
}
