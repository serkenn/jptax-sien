import Papa from 'papaparse';
import { CsvRule, JournalEntry } from '../types';

export interface ParsedCsvRow {
  id: string;
  date: string;
  description: string;
  counterparty: string;
  amount: number;
  type: 'income' | 'expense';
  suggestedAccount: string;
  taxCategory: 'taxable_10' | 'taxable_8_reduced' | 'tax_exempt' | 'non_taxable';
  selected: boolean;
}

export class CsvService {
  /**
   * CSVテキストをパースして仕訳候補一覧を生成
   */
  static parseCsv(csvText: string, rules: CsvRule[]): ParsedCsvRow[] {
    const result = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    if (!result.data || result.data.length === 0) {
      return [];
    }

    const rows: ParsedCsvRow[] = [];
    const fields = result.meta.fields || [];

    // 日付カラムの探索
    const dateCol = fields.find((f) => /日付|年月日|利用日|取引日|取引年月日/i.test(f)) || fields[0];

    // 摘要・利用先カラムの探索
    const descCol =
      fields.find((f) => /摘要|利用先|利用店舗|内容|取引内容|お取引内容|加盟店名/i.test(f)) ||
      fields[1] ||
      fields[0];

    // 金額カラムの探索（入金・出金が分かれている場合と、単一金額の場合）
    const incomeCol = fields.find((f) => /入金|預入|お預り/i.test(f));
    const expenseCol = fields.find((f) => /出金|引落|支払|お支払|利用金額/i.test(f));
    const singleAmountCol = fields.find((f) => /金額|利用額/i.test(f));

    let rowIndex = 0;
    for (const rawRow of result.data as Record<string, string>[]) {
      rowIndex++;
      const rawDate = (rawRow[dateCol] || '').trim();
      const rawDesc = (rawRow[descCol] || '').trim();

      if (!rawDate && !rawDesc) continue;

      // 日付の正規化 (YYYY/MM/DD or YYYY年MM月DD日 -> YYYY-MM-DD)
      const date = this.normalizeDate(rawDate);

      let amount = 0;
      let type: 'income' | 'expense' = 'expense';

      if (incomeCol && expenseCol) {
        const inVal = this.cleanAmount(rawRow[incomeCol]);
        const outVal = this.cleanAmount(rawRow[expenseCol]);

        if (inVal > 0) {
          amount = inVal;
          type = 'income';
        } else if (outVal > 0) {
          amount = outVal;
          type = 'expense';
        }
      } else if (singleAmountCol) {
        const val = this.cleanAmount(rawRow[singleAmountCol]);
        amount = Math.abs(val);
        type = val < 0 ? 'expense' : 'expense'; // クレジットカード利用明細は基本的にexpense
      }

      if (amount === 0) continue;

      // ルールベースマッチングによる勘定科目の自動推定
      const matched = this.matchRule(rawDesc, type, rules);

      rows.push({
        id: `csv-row-${rowIndex}-${Date.now()}`,
        date,
        description: rawDesc,
        counterparty: this.extractCounterparty(rawDesc),
        amount,
        type,
        suggestedAccount: matched.account,
        taxCategory: matched.taxCategory,
        selected: true,
      });
    }

    return rows;
  }

  private static cleanAmount(str?: string): number {
    if (!str) return 0;
    const cleaned = str.replace(/[^\d.-]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  private static normalizeDate(dateStr: string): string {
    const today = new Date().toISOString().split('T')[0];
    if (!dateStr) return today;

    // YYYY/MM/DD, YYYY-MM-DD, YYYY.MM.DD
    const match = dateStr.match(/(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})/);
    if (match) {
      const year = match[1];
      const month = match[2].padStart(2, '0');
      const day = match[3].padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    return today;
  }

  private static extractCounterparty(desc: string): string {
    return desc.split(/\s+|　/)[0] || desc;
  }

  private static matchRule(
    desc: string,
    type: 'income' | 'expense',
    rules: CsvRule[]
  ): { account: string; taxCategory: 'taxable_10' | 'taxable_8_reduced' | 'tax_exempt' | 'non_taxable' } {
    const upper = desc.toUpperCase();

    // ユーザー定義ルールの検索
    for (const rule of rules) {
      if (upper.includes(rule.keyword.toUpperCase())) {
        return { account: rule.account, taxCategory: rule.taxCategory };
      }
    }

    // デフォルト推定
    if (type === 'income') {
      return { account: '売上高', taxCategory: 'taxable_10' };
    }

    if (upper.includes('AMAZON') || upper.includes('ヨドバシ') || upper.includes('ビックカメラ')) {
      return { account: '消耗品費', taxCategory: 'taxable_10' };
    }
    if (upper.includes('JR') || upper.includes('メトロ') || upper.includes('TAXI') || upper.includes('タクシー')) {
      return { account: '旅費交通費', taxCategory: 'taxable_10' };
    }
    if (upper.includes('NTT') || upper.includes('KDDI') || upper.includes('ソフトバンク') || upper.includes('AWS')) {
      return { account: '通信費', taxCategory: 'taxable_10' };
    }
    if (upper.includes('電力') || upper.includes('ガス') || upper.includes('水道')) {
      return { account: '水道光熱費', taxCategory: 'taxable_10' };
    }
    if (upper.includes('セブン') || upper.includes('ローソン') || upper.includes('ファミマ')) {
      return { account: '消耗品費', taxCategory: 'taxable_10' };
    }
    if (upper.includes('カフェ') || upper.includes('STARBUCKS') || upper.includes('タリーズ')) {
      return { account: '会議費', taxCategory: 'taxable_10' };
    }

    return { account: '雑費', taxCategory: 'taxable_10' };
  }

  /**
   * 選択されたCSV行を正規の仕訳エントリに一括変換
   */
  static convertToJournalEntries(rows: ParsedCsvRow[]): JournalEntry[] {
    const now = new Date().toISOString();
    return rows
      .filter((r) => r.selected)
      .map((r, i) => ({
        id: `entry-csv-${Date.now()}-${i}`,
        date: r.date,
        category: r.type,
        debitAccount: r.type === 'expense' ? r.suggestedAccount : '普通預金',
        creditAccount: r.type === 'expense' ? '普通預金' : '売上高',
        amount: r.amount,
        taxCategory: r.taxCategory,
        description: r.description,
        counterparty: r.counterparty,
        source: 'csv_import',
        createdAt: now,
      }));
  }
}
