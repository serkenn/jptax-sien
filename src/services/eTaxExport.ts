import { DenchoDocument, JournalEntry, SalaryIncome, TaxCalculationResult } from '../types';

export class ExportService {
  /**
   * 電帳法 法定検索インデックスCSVエクスポート
   * 税務調査時、税務署長等から提出を求められた際に提示する3要件（年月日、金額、取引先）一覧
   */
  static exportDenchoIndexCsv(docs: DenchoDocument[]): void {
    const header = [
      '書類管理番号(ID)',
      '取引年月日',
      '取引金額',
      '取引先名称',
      '書類種別',
      '適格請求書登録番号(インボイス)',
      'ファイル名',
      'SHA256ハッシュ(改ざん防止)',
      '登録日時',
      '状態',
      '紐付仕訳ID',
    ];

    const rows = docs.map((d) => [
      d.id,
      d.issueDate,
      d.amount.toString(),
      `"${(d.counterparty || '').replace(/"/g, '""')}"`,
      d.docType,
      d.invoiceNumber || '',
      `"${(d.fileName || '').replace(/"/g, '""')}"`,
      d.sha256,
      d.auditLogs[0]?.timestamp || '',
      d.status === 'active' ? '有効' : '取消(無効)',
      d.journalEntryId || '',
    ]);

    const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    this.downloadFile(csvContent, `電帳法取引履歴インデックス_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
  }

  /**
   * 青色申告決算書／白色収支内訳書 科目別集計CSV（e-Tax取り込み用）
   */
  static exportEtaxSummaryCsv(
    entries: JournalEntry[],
    salaryIncomes: SalaryIncome[],
    taxResult: TaxCalculationResult,
    year: number
  ): void {
    // 経費科目別の集計
    const expenseByAccount: Record<string, number> = {};
    for (const e of entries) {
      if (e.category === 'expense') {
        const ratio = e.apportionmentRatio != null ? e.apportionmentRatio / 100 : 1;
        const amt = Math.round(e.amount * ratio);
        expenseByAccount[e.debitAccount] = (expenseByAccount[e.debitAccount] || 0) + amt;
      }
    }

    const lines: string[] = [
      `"項目","金額"`,
      `"年度","${year}年分"`,
      `"【事業所得】売上（収入）金額","${taxResult.businessGrossRevenue}"`,
      `"【事業所得】必要経費合計","${taxResult.businessExpenses}"`,
      `"【事業所得】青色申告特別控除前所得","${taxResult.businessIncomeBeforeDeduction}"`,
      `"【事業所得】青色申告特別控除額","${taxResult.blueReturnDeduction}"`,
      `"【事業所得】事業所得金額","${taxResult.businessNetIncome}"`,
      `"【給与所得】給与収入金額（バイト等総支給）","${taxResult.salaryTotalPayment}"`,
      `"【給与所得】給与所得控除額","${taxResult.salaryDeduction}"`,
      `"【給与所得】給与所得金額","${taxResult.salaryIncome}"`,
      `"【所得合計】合計所得金額","${taxResult.totalAggregateIncome}"`,
      `"【所得控除】基礎控除","${taxResult.basicDeduction}"`,
      `"【所得控除】社会保険料控除","${taxResult.socialInsuranceTotal}"`,
      `"【所得控除】所得控除合計","${taxResult.deductionTotal}"`,
      `"【課税所得】課税される所得金額","${taxResult.taxableIncome}"`,
      `"【税額計算】算出所得税額","${taxResult.calculatedIncomeTax}"`,
      `"【税額計算】復興特別所得税","${taxResult.reconstructionTax}"`,
      `"【税額計算】申告納税額（所得税＋復興税）","${taxResult.totalIncomeTax}"`,
      `"【源泉徴収】源泉徴収税額合計","${taxResult.totalWithholdingTax}"`,
      `"【差引納付/還付】納付又は還付税額","${taxResult.finalTaxDueOrRefund}"`,
      `""`,
      `"--- 経費科目別内訳 ---",""`,
    ];

    for (const [account, amount] of Object.entries(expenseByAccount)) {
      lines.push(`"${account}","${amount}"`);
    }

    lines.push(`""`);
    lines.push(`"--- 給与所得源泉徴収先別内訳 ---",""`);
    for (const s of salaryIncomes) {
      lines.push(`"${s.employerName}（支払額/源泉税）","${s.paymentAmount} / ${s.withholdingTax}"`);
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    this.downloadFile(csvContent, `確定申告計算サマリー_${year}年分.csv`, 'text/csv');
  }

  /**
   * 仕訳帳全件CSVエクスポート
   */
  static exportJournalCsv(entries: JournalEntry[]): void {
    const header = [
      '仕訳番号',
      '取引日',
      '借方勘定科目',
      '貸方勘定科目',
      '金額',
      '税区分',
      '家事按分比率(%)',
      '有効金額(事業分)',
      '摘要',
      '取引先',
      '紐付電帳書類ID',
      '登録元',
    ];

    const rows = entries.map((e) => {
      const ratio = e.apportionmentRatio != null ? e.apportionmentRatio / 100 : 1;
      const effective = Math.round(e.amount * ratio);
      return [
        e.id,
        e.date,
        e.debitAccount,
        e.creditAccount,
        e.amount.toString(),
        e.taxCategory,
        e.apportionmentRatio ? `${e.apportionmentRatio}%` : '100%',
        effective.toString(),
        `"${(e.description || '').replace(/"/g, '""')}"`,
        `"${(e.counterparty || '').replace(/"/g, '""')}"`,
        e.documentId || '',
        e.source,
      ];
    });

    const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    this.downloadFile(csvContent, `仕訳帳_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
  }

  private static downloadFile(content: string, fileName: string, mimeType: string): void {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
