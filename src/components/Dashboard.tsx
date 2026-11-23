import React from 'react';
import {
  TrendingUp,
  Receipt,
  Briefcase,
  FileCheck2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { AppSettings, DenchoDocument, JournalEntry, SalaryIncome, TaxCalculationResult } from '../types';
import { NavTab } from './Sidebar';

interface DashboardProps {
  taxResult: TaxCalculationResult;
  entries: JournalEntry[];
  documents: DenchoDocument[];
  salaryIncomes: SalaryIncome[];
  settings: AppSettings;
  onNavigate: (tab: NavTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  taxResult,
  entries,
  documents,
  salaryIncomes,
  settings,
  onNavigate,
}) => {
  const isRefund = taxResult.finalTaxDueOrRefund < 0;
  const profileMissing = !settings.taxpayerName.trim();
  const ownerLabel = [settings.businessName, settings.taxpayerName && `${settings.taxpayerName} 様`]
    .filter(Boolean)
    .join('・');
  const activeDocs = documents.filter((d) => d.status === 'active');
  const linkedDocsCount = activeDocs.filter((d) => d.journalEntryId).length;

  return (
    <div className="px-6 py-6 lg:px-8 space-y-6 max-w-7xl mx-auto">
      {/* 画面トップヘッダー */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ダッシュボード</h2>
          <p className="text-slate-500 text-sm mt-1">
            {ownerLabel ? `${ownerLabel}の ` : ''}
            {settings.taxYear}年分 申告状況
          </p>
        </div>

        {/* 申告スタイルタグ */}
        <div className="flex items-center gap-3">
          <div className="bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm text-sm">
            <span className="text-slate-400 text-xs block">適用申告区分</span>
            <span className="font-bold text-slate-700">
              {settings.taxReturnStyle === 'blue_65'
                ? '青色申告（65万円控除・e-Tax/電帳法要件）'
                : settings.taxReturnStyle === 'blue_55'
                ? '青色申告（55万円控除）'
                : settings.taxReturnStyle === 'blue_10'
                ? '青色申告（10万円控除）'
                : '白色申告（収支内訳書）'}
            </span>
          </div>
          <button
            onClick={() => onNavigate('ai_receipt')}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            AIレシート読取
          </button>
        </div>
      </div>

      {profileMissing && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-sm">
          <div className="flex items-center gap-2 text-amber-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              まずは<strong>設定</strong>で氏名・屋号・申告区分を登録してください。
            </span>
          </div>
          <button
            onClick={() => onNavigate('settings')}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg cursor-pointer"
          >
            設定を開く
          </button>
        </div>
      )}

      {/* 主要税額ハイライトカード */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. 事業所得 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">個人事業（事業所得）</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-800 tracking-tight">
              ¥{taxResult.businessNetIncome.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>売上高: ¥{taxResult.businessGrossRevenue.toLocaleString()}</span>
              <span>必要経費: ¥{taxResult.businessExpenses.toLocaleString()}</span>
            </p>
            {taxResult.blueReturnDeduction > 0 && (
              <div className="mt-2 text-xs bg-emerald-50 text-emerald-700 font-semibold px-2.5 py-1 rounded-md inline-block">
                青色控除 ▲¥{taxResult.blueReturnDeduction.toLocaleString()} 適用済
              </div>
            )}
          </div>
        </div>

        {/* 2. 給与所得（バイト等） */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">給与所得（アルバイト等）</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-800 tracking-tight">
              ¥{taxResult.salaryIncome.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>給与収入総額: ¥{taxResult.salaryTotalPayment.toLocaleString()}</span>
              <span>給与控除: ▲¥{taxResult.salaryDeduction.toLocaleString()}</span>
            </p>
            <div className="mt-2 text-xs bg-amber-50 text-amber-700 font-semibold px-2.5 py-1 rounded-md inline-block">
              天引き源泉徴収税: ¥{taxResult.totalWithholdingTax.toLocaleString()}
            </div>
          </div>
        </div>

        {/* 3. 申告納税 / 還付見込額 */}
        <div
          className={`p-6 rounded-2xl border shadow-sm relative overflow-hidden ${
            isRefund
              ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200'
              : 'bg-gradient-to-br from-slate-900 to-slate-800 text-white border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isRefund ? 'text-emerald-700' : 'text-slate-400'}`}>
              {isRefund ? '確定申告 還付金見込額' : '確定申告 納付税額'}
            </span>
            <div className={`p-2 rounded-xl ${isRefund ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-700 text-emerald-400'}`}>
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div
              className={`text-3xl font-black tracking-tight ${
                isRefund ? 'text-emerald-700' : 'text-emerald-400'
              }`}
            >
              {isRefund
                ? `還付 ¥${Math.abs(taxResult.finalTaxDueOrRefund).toLocaleString()}`
                : `¥${taxResult.finalTaxDueOrRefund.toLocaleString()}`}
            </div>
            <p className={`text-xs mt-2 ${isRefund ? 'text-emerald-600' : 'text-slate-300'}`}>
              {isRefund
                ? '源泉徴収された税額が算出税額を上回るため、還付見込みです'
                : `算出税額 ¥${taxResult.totalIncomeTax.toLocaleString()} - 天引税額 ¥${taxResult.totalWithholdingTax.toLocaleString()}`}
            </p>
            <div className="mt-3 text-xs opacity-80">
              概算住民税見込: 約 ¥{taxResult.estimatedResidentTax.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* 電帳法ステータス＆クイックリンク */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 電帳法ステータスカード */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm mb-3">
              <ShieldCheck className="w-5 h-5" />
              電子帳簿保存法（スキャナ保存・電子取引）
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">保存済み適格書類数:</span>
                <span className="font-bold text-slate-800">{activeDocs.length} 件</span>
              </div>
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">仕訳と連携済みの書類:</span>
                <span className="font-bold text-emerald-600">
                  {linkedDocsCount} / {activeDocs.length} 件
                </span>
              </div>
              <div className="flex justify-between items-center text-sm py-1">
                <span className="text-slate-500">真実性確保 (SHA-256):</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1 text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  {activeDocs.length > 0 ? '全件ハッシュ記録済' : '—'}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('dencho')}
            className="mt-6 w-full py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            電帳法ドキュメント検索・管理へ
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* クイックアクションエリア */}
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm mb-2">
              <Sparkles className="w-5 h-5" />
              確定申告スマート支援ナビゲーション
            </div>
            <p className="text-slate-300 text-xs leading-relaxed mb-4">
              個人事業の売上・経費はもちろん、アルバイトや副業の給与明細、電子レシートを統合して自動計算します。
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => onNavigate('ai_receipt')}
                className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl text-left border border-white/10 transition cursor-pointer"
              >
                <div className="p-2 bg-emerald-500/20 text-emerald-300 rounded-lg w-fit mb-2">
                  <Receipt className="w-5 h-5" />
                </div>
                <div className="font-bold text-sm">レシートAI仕訳</div>
                <div className="text-[11px] text-slate-400 mt-1">画像をドロップで自動抽出</div>
              </button>

              <button
                onClick={() => onNavigate('csv_import')}
                className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl text-left border border-white/10 transition cursor-pointer"
              >
                <div className="p-2 bg-blue-500/20 text-blue-300 rounded-lg w-fit mb-2">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="font-bold text-sm">銀行・カード取込</div>
                <div className="text-[11px] text-slate-400 mt-1">明細CSVから自動仕訳</div>
              </button>

              <button
                onClick={() => onNavigate('salary')}
                className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl text-left border border-white/10 transition cursor-pointer"
              >
                <div className="p-2 bg-amber-500/20 text-amber-300 rounded-lg w-fit mb-2">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="font-bold text-sm">バイト給与管理</div>
                <div className="text-[11px] text-slate-400 mt-1">源泉徴収票を登録・合算</div>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-700/60 flex items-center justify-between text-xs text-slate-400">
            <span>所得税・復興税・住民税の自動試算がリアルタイムで反映されています</span>
            <button
              onClick={() => onNavigate('tax_return')}
              className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
            >
              決算書・申告書Bを見る <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 直近の仕訳・取引履歴 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-base">直近の仕訳データ</h3>
            <p className="text-xs text-slate-400">現在登録されている仕訳一覧（最新5件）</p>
          </div>
          <button
            onClick={() => onNavigate('journal')}
            className="text-emerald-600 hover:text-emerald-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            仕訳帳を開く <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {entries.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-400">
              まだ仕訳がありません。レシート取込・CSV取込・仕訳帳から登録できます。
            </div>
          )}
          {entries.slice(0, 5).map((entry) => (
            <div key={entry.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
              <div className="flex items-center gap-4">
                <span className="text-xs font-mono text-slate-400">{entry.date}</span>
                <span
                  className={`text-xs px-2.5 py-1 rounded-md font-bold ${
                    entry.category === 'income'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {entry.category === 'income' ? '売上' : '経費'}
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-800">{entry.description}</div>
                  <div className="text-xs text-slate-400">
                    {entry.counterparty && <span className="mr-2">取引先: {entry.counterparty}</span>}
                    <span>借方: {entry.debitAccount} / 貸方: {entry.creditAccount}</span>
                    {entry.apportionmentRatio && (
                      <span className="ml-2 text-indigo-600 font-medium">按分{entry.apportionmentRatio}%</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div
                  className={`text-sm font-bold font-mono ${
                    entry.category === 'income' ? 'text-emerald-600' : 'text-slate-800'
                  }`}
                >
                  {entry.category === 'income' ? '+' : '-'}¥{entry.amount.toLocaleString()}
                </div>
                {entry.documentId && (
                  <span className="text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded font-medium">
                    電帳法リンク済
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
