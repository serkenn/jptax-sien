import React, { useState } from 'react';
import {
  Scale,
  Printer,
  Download,
  FileText,
  Sliders,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { AppSettings, JournalEntry, SalaryIncome, TaxCalculationResult } from '../types';
import { ExportService } from '../services/eTaxExport';
import { StorageService } from '../services/storage';

interface TaxReturnViewProps {
  entries: JournalEntry[];
  salaryIncomes: SalaryIncome[];
  taxResult: TaxCalculationResult;
  settings: AppSettings;
  onSettingsUpdated: () => void;
}

export const TaxReturnView: React.FC<TaxReturnViewProps> = ({
  entries,
  salaryIncomes,
  taxResult,
  settings,
  onSettingsUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'shinkoku_b' | 'blue_return' | 'deduction_sim'>('shinkoku_b');

  // 経費科目別の集計
  const expenseByAccount: Record<string, number> = {};
  for (const e of entries) {
    if (e.category === 'expense') {
      const ratio = e.apportionmentRatio != null ? e.apportionmentRatio / 100 : 1;
      const amt = Math.round(e.amount * ratio);
      expenseByAccount[e.debitAccount] = (expenseByAccount[e.debitAccount] || 0) + amt;
    }
  }

  // 控除シミュレーション用のハンドラ
  const updateDeduction = (field: keyof AppSettings, value: number) => {
    const updated = { ...settings, [field]: value };
    StorageService.saveSettings(updated);
    onSettingsUpdated();
  };

  const isRefund = taxResult.finalTaxDueOrRefund < 0;

  return (
    <div className="px-6 py-6 lg:px-8 max-w-7xl mx-auto space-y-5">
      {/* 上部ヘッダー */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-800">
              決算書・確定申告書B 試算 ＆ e-Tax出力
            </h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            所得税法および青色申告決算書の公式フォーマットに準拠した試算・帳票プレビューです。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            印刷 / PDF保存
          </button>
          <button
            onClick={() =>
              ExportService.exportEtaxSummaryCsv(
                entries,
                salaryIncomes,
                taxResult,
                settings.taxYear
              )
            }
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/20 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            e-Tax提出用CSV出力
          </button>
        </div>
      </div>

      {/* タブ切り替え */}
      <div className="flex bg-slate-100 p-1.5 rounded-2xl w-fit text-xs font-bold">
        <button
          onClick={() => setActiveTab('shinkoku_b')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === 'shinkoku_b'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          確定申告書B（第一表・税額計算）
        </button>
        <button
          onClick={() => setActiveTab('blue_return')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === 'blue_return'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          青色申告決算書（損益計算書）
        </button>
        <button
          onClick={() => setActiveTab('deduction_sim')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'deduction_sim'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-emerald-600" />
          控除＆還付シミュレーター
        </button>
      </div>

      {/* 1. 確定申告書B（第一表）ビュー */}
      {activeTab === 'shinkoku_b' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-bold block">国税庁 申告書様式準拠</span>
              <h3 className="text-lg font-black text-slate-800">
                令和{settings.taxYear - 2018}年分の所得税及び復興特別所得税の確定申告書（第一表）
              </h3>
            </div>
            <div className="text-right text-xs text-slate-500">
              <div>納税地: {settings.taxOffice}</div>
              <div>氏名: <strong>{settings.taxpayerName}</strong></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 左列: 収入金額等 ＆ 所得金額 */}
            <div className="space-y-4">
              {/* 収入金額等 */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200">
                  【収入金額等】
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">事業（営業等）ア</span>
                    <span className="font-mono font-bold text-slate-800">
                      ¥{taxResult.businessGrossRevenue.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">給与（バイト等総支給）カ</span>
                    <span className="font-mono font-bold text-slate-800">
                      ¥{taxResult.salaryTotalPayment.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 bg-slate-50/50 font-bold">
                    <span>収入合計</span>
                    <span className="font-mono">
                      ¥{(taxResult.businessGrossRevenue + taxResult.salaryTotalPayment).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* 所得金額等 */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200">
                  【所得金額等】
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between p-2.5">
                    <div>
                      <span className="text-slate-600 block">事業所得 ①</span>
                      <span className="text-[10px] text-slate-400">
                        青色特別控除 ▲¥{taxResult.blueReturnDeduction.toLocaleString()} 差引後
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-800">
                      ¥{taxResult.businessNetIncome.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <div>
                      <span className="text-slate-600 block">給与所得 ⑥</span>
                      <span className="text-[10px] text-slate-400">
                        給与控除 ▲¥{taxResult.salaryDeduction.toLocaleString()} 差引後
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-800">
                      ¥{taxResult.salaryIncome.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 bg-emerald-50/50 text-emerald-900 font-bold border-t border-emerald-100">
                    <span>合計所得金額 ⑫（損益通算後）</span>
                    <span className="font-mono text-emerald-700 font-black text-sm">
                      ¥{taxResult.totalAggregateIncome.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* 所得から差し引かれる金額（所得控除） */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200">
                  【所得から差し引かれる金額（所得控除）】
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">社会保険料控除 ⑬</span>
                    <span className="font-mono font-bold">
                      ¥{taxResult.socialInsuranceTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">小規模企業共済等掛金控除 (iDeCo) ⑭</span>
                    <span className="font-mono">
                      ¥{(settings.idecoDeduction || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">寄附金控除（ふるさと納税） ⑯</span>
                    <span className="font-mono">
                      ¥{Math.max(0, (settings.furusatoTax || 0) - 2000).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">基礎控除 ㉔</span>
                    <span className="font-mono font-bold">
                      ¥{taxResult.basicDeduction.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 bg-slate-50 font-bold">
                    <span>所得控除合計 ㉕</span>
                    <span className="font-mono text-slate-900">
                      ¥{taxResult.deductionTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 右列: 税金の計算（最終申告額） */}
            <div className="space-y-4">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200">
                  【税金の計算】
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between p-2.5">
                    <div>
                      <span className="text-slate-700 font-bold block">課税される所得金額 ㉖</span>
                      <span className="text-[10px] text-slate-400">⑫ - ㉕ (千円未満切捨)</span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      ¥{taxResult.taxableIncome.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">上の㉖に対する税額 ㉗</span>
                    <span className="font-mono">
                      ¥{taxResult.calculatedIncomeTax.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <span className="text-slate-600">復興特別所得税額 (2.1%) ㊵</span>
                    <span className="font-mono">
                      ¥{taxResult.reconstructionTax.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 bg-slate-50 font-bold">
                    <span>申告所得税及び復興特別所得税額 ㊶</span>
                    <span className="font-mono text-slate-900">
                      ¥{taxResult.totalIncomeTax.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5">
                    <div>
                      <span className="text-slate-700 font-bold block">源泉徴収税額 ㊹</span>
                      <span className="text-[10px] text-slate-400">バイト先等で天引き済みの税金</span>
                    </div>
                    <span className="font-mono font-bold text-blue-600">
                      ¥{taxResult.totalWithholdingTax.toLocaleString()}
                    </span>
                  </div>

                  {/* 最終納付 または 還付金ハイライト */}
                  <div
                    className={`p-4 flex justify-between items-center ${
                      isRefund ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-900 text-white'
                    }`}
                  >
                    <div>
                      <div className="font-black text-sm">
                        {isRefund ? '第48欄: 還付される税金' : '第47欄: 納める税金'}
                      </div>
                      <div className={`text-[11px] ${isRefund ? 'text-emerald-700' : 'text-slate-400'}`}>
                        {isRefund
                          ? '確定申告書提出後、指定口座に全額振り込まれます'
                          : '期日までにe-Taxまたは納付書で納付'}
                      </div>
                    </div>
                    <div
                      className={`text-2xl font-black font-mono ${
                        isRefund ? 'text-emerald-700' : 'text-emerald-400'
                      }`}
                    >
                      ¥{Math.abs(taxResult.finalTaxDueOrRefund).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* 住民税シミュレーション */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 text-xs space-y-2">
                <div className="font-bold text-slate-700 flex items-center justify-between">
                  <span>翌年度 住民税見込額</span>
                  <span className="font-mono text-sm text-slate-900 font-black">
                    約 ¥{taxResult.estimatedResidentTax.toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  課税所得の約10%（都民税・市民税等）＋均等割5,000円の概算です。確定申告データが自治体に連携され、翌年6月頃に決定通知書が届きます。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. 青色申告決算書ビュー */}
      {activeTab === 'blue_return' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-bold block">一般用青色申告決算書</span>
              <h3 className="text-lg font-black text-slate-800">損益計算書（自 1月1日 至 12月31日）</h3>
            </div>
            <div className="text-xs text-slate-500">
              屋号: <strong>{settings.businessName}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 売上・収入 */}
            <div className="border border-slate-200 rounded-xl overflow-hidden h-fit">
              <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200">
                売上（収入）金額
              </div>
              <div className="p-4 space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">売上（収入）金額 ①</span>
                  <span className="font-mono font-bold text-slate-800 text-sm">
                    ¥{taxResult.businessGrossRevenue.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">差引金額（売上総利益）⑦</span>
                  <span className="font-mono font-bold text-slate-800">
                    ¥{taxResult.businessGrossRevenue.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* 経費内訳 */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200 flex justify-between">
                <span>経費科目別内訳（家事按分反映済）</span>
                <span>計 ¥{taxResult.businessExpenses.toLocaleString()}</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs max-h-80 overflow-y-auto">
                {Object.keys(expenseByAccount).length === 0 ? (
                  <div className="p-4 text-center text-slate-400">経費の登録はありません</div>
                ) : (
                  Object.entries(expenseByAccount).map(([acc, amt]) => (
                    <div key={acc} className="flex justify-between p-2.5">
                      <span className="text-slate-700 font-medium">{acc}</span>
                      <span className="font-mono font-bold text-slate-800">¥{amt.toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 所得計算サマリー */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <span className="text-slate-500 block">差引所得金額 ㉗</span>
              <span className="font-mono font-bold text-slate-800 text-sm">
                ¥{taxResult.businessIncomeBeforeDeduction.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">青色申告特別控除額 ㉘</span>
              <span className="font-mono font-bold text-emerald-600 text-sm">
                ▲¥{taxResult.blueReturnDeduction.toLocaleString()}
              </span>
            </div>
            <div className="md:col-span-2 bg-emerald-100/60 p-2.5 rounded-lg border border-emerald-200 flex justify-between items-center">
              <div>
                <span className="font-bold text-emerald-900 block">所得金額 ㉙</span>
                <span className="text-[10px] text-emerald-700">確定申告書Bの事業所得に転記</span>
              </div>
              <span className="font-mono font-black text-emerald-800 text-lg">
                ¥{taxResult.businessNetIncome.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. 控除＆還付シミュレーター */}
      {activeTab === 'deduction_sim' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              各種控除・ふるさと納税・iDeCo シミュレーター
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              各スライダーや数値を調整すると、リアルタイムで税額や還付金への影響が計算されます。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4 text-xs">
              {/* ふるさと納税 */}
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>ふるさと納税（寄附金合計）</span>
                  <span className="font-mono text-emerald-600">
                    ¥{(settings.furusatoTax || 0).toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200000"
                  step="5000"
                  value={settings.furusatoTax || 0}
                  onChange={(e) => updateDeduction('furusatoTax', Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400">
                  自己負担2,000円を除いた全額が控除対象になります。
                </span>
              </div>

              {/* iDeCo / 小規模企業共済 */}
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>小規模企業共済・iDeCo 年間掛金</span>
                  <span className="font-mono text-emerald-600">
                    ¥{(settings.idecoDeduction || 0).toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="816000"
                  step="12000"
                  value={settings.idecoDeduction || 0}
                  onChange={(e) => updateDeduction('idecoDeduction', Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400">
                  個人事業主の上限（月額最大6.8万円・年額81.6万円）まで全額控除可能。
                </span>
              </div>

              {/* 国民健康保険・国民年金 */}
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>社会保険料（国民年金・国保 自己納付分）</span>
                  <span className="font-mono text-emerald-600">
                    ¥{(settings.socialInsuranceDeduction || 0).toLocaleString()}
                  </span>
                </div>
                <input
                  type="number"
                  value={settings.socialInsuranceDeduction || ''}
                  onChange={(e) =>
                    updateDeduction('socialInsuranceDeduction', Number(e.target.value))
                  }
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* 医療費控除 */}
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>年間支払医療費（実負担額）</span>
                  <span className="font-mono text-emerald-600">
                    ¥{(settings.medicalDeduction || 0).toLocaleString()}
                  </span>
                </div>
                <input
                  type="number"
                  value={settings.medicalDeduction || ''}
                  onChange={(e) => updateDeduction('medicalDeduction', Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-400">
                  年間10万円（または総所得の5%のいずれか低い額）を超えた分が控除されます。
                </span>
              </div>
            </div>

            {/* シミュレーション結果カード */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  シミュレーション結果
                </span>
                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-200">
                    <span className="text-slate-600">所得控除 合計額</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">
                      ¥{taxResult.deductionTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-200">
                    <span className="text-slate-600">課税所得金額</span>
                    <span className="font-mono font-bold text-slate-800">
                      ¥{taxResult.taxableIncome.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-200">
                    <span className="text-slate-600">算出所得税額</span>
                    <span className="font-mono font-bold text-slate-800">
                      ¥{taxResult.totalIncomeTax.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-200">
                    <span className="text-slate-600">バイト天引き済み源泉税額</span>
                    <span className="font-mono font-bold text-blue-600">
                      ▲¥{taxResult.totalWithholdingTax.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div
                className={`mt-6 p-4 rounded-xl ${
                  isRefund
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : 'bg-slate-900 text-white'
                }`}
              >
                <div className="text-xs font-bold">
                  {isRefund ? '🎉 還付金見込額' : '納付すべき所得税額'}
                </div>
                <div className="text-2xl font-black font-mono mt-1">
                  {isRefund
                    ? `¥${Math.abs(taxResult.finalTaxDueOrRefund).toLocaleString()} 還付`
                    : `¥${taxResult.finalTaxDueOrRefund.toLocaleString()}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
