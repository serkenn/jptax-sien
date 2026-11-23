import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  CheckSquare,
  Square,
  Sparkles,
  CheckCircle2,
  Settings,
  Plus,
  Trash2,
} from 'lucide-react';
import { CsvRule, JournalEntry } from '../types';
import { StorageService } from '../services/storage';
import { CsvService, ParsedCsvRow } from '../services/csvParser';
import { STANDARD_EXPENSE_ACCOUNTS } from '../services/aiService';

interface CsvImportViewProps {
  onImportComplete: () => void;
}

export const CsvImportView: React.FC<CsvImportViewProps> = ({ onImportComplete }) => {
  const [csvRows, setCsvRows] = useState<ParsedCsvRow[]>([]);
  const [rules, setRules] = useState<CsvRule[]>(StorageService.getCsvRules());
  const [importSuccess, setImportSuccess] = useState<number | null>(null);
  const [showRuleManager, setShowRuleManager] = useState<boolean>(false);

  // 新規ルールフォーム
  const [newKeyword, setNewKeyword] = useState<string>('');
  const [newAccount, setNewAccount] = useState<string>('消耗品費');

  const handleFileUpload = (file: File) => {
    setImportSuccess(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = CsvService.parseCsv(text, rules);
      setCsvRows(parsed);
    };
    // 日本の銀行CSVはShift_JISの場合が多いため、まずはUTF-8で試みる
    reader.readAsText(file);
  };

  const toggleSelectRow = (id: string) => {
    setCsvRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
    );
  };

  const toggleSelectAll = () => {
    const allSelected = csvRows.every((r) => r.selected);
    setCsvRows((prev) => prev.map((r) => ({ ...r, selected: !allSelected })));
  };

  const handleExecuteImport = () => {
    const selectedEntries = CsvService.convertToJournalEntries(csvRows);
    if (selectedEntries.length === 0) return;

    for (const entry of selectedEntries) {
      StorageService.addEntry(entry);
    }

    setImportSuccess(selectedEntries.length);
    setCsvRows([]);
    onImportComplete();
  };

  const handleAddRule = () => {
    if (!newKeyword.trim()) return;
    const rule: CsvRule = {
      id: `rule-${Date.now()}`,
      keyword: newKeyword.trim(),
      account: newAccount,
      taxCategory: 'taxable_10',
      category: 'expense',
    };
    const updated = [...rules, rule];
    setRules(updated);
    StorageService.saveCsvRules(updated);
    setNewKeyword('');
  };

  const handleDeleteRule = (id: string) => {
    const updated = rules.filter((r) => r.id !== id);
    setRules(updated);
    StorageService.saveCsvRules(updated);
  };

  // サンプルCSVの即時生成（動作確認用）
  const handleLoadSampleCsv = () => {
    const sample = `年月日,利用店名・商品名,利用金額,摘要
2026/02/03,AMAZON.CO.JP,5480,開発用USBハブ
2026/02/10,JR東日本 モバイルSuica,3000,業務移動チャージ
2026/02/18,セブンイレブン,680,文房具ボールペン
2026/02/25,ソフトバンク利用料,8800,業務用スマートフォン回線
2026/02/28,システム開発着手金振込,220000,クライアント振込入金`;

    const parsed = CsvService.parseCsv(sample, rules);
    setCsvRows(parsed);
    setImportSuccess(null);
  };

  const selectedCount = csvRows.filter((r) => r.selected).length;

  return (
    <div className="px-6 py-6 lg:px-8 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-800">
              銀行・クレジットカード 明細CSVインポート
            </h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            ネットバンキングやカード会社の利用明細CSVを読み込み、ルールに基づいて勘定科目を自動仕訳して一括登録します。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRuleManager(!showRuleManager)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            <Settings className="w-4 h-4 text-blue-600" />
            {showRuleManager ? 'ルール設定を閉じる' : '自動仕訳ルール設定'}
          </button>
          <button
            onClick={handleLoadSampleCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            サンプル明細で試す
          </button>
        </div>
      </div>

      {/* 自動仕訳ルール管理エリア（トグル表示） */}
      {showRuleManager && (
        <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="font-bold text-slate-800 text-sm">自動仕訳ルール（キーワード学習）</h3>
            <span className="text-xs text-slate-400">明細の摘要に含まれる文字と勘定科目をマッチング</span>
          </div>

          <div className="flex flex-wrap gap-2 items-center text-xs">
            <input
              type="text"
              placeholder="キーワード (例: GitHub, Google, ドトール)"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <select
              value={newAccount}
              onChange={(e) => setNewAccount(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              {STANDARD_EXPENSE_ACCOUNTS.map((acc) => (
                <option key={acc} value={acc}>
                  {acc}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddRule}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ルールを追加
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center gap-2 bg-slate-100 px-3 py-1 rounded-full text-xs"
              >
                <span className="font-bold text-slate-700">{rule.keyword}</span>
                <span className="text-slate-400">→</span>
                <span className="text-blue-600 font-semibold">{rule.account}</span>
                <button
                  onClick={() => handleDeleteRule(rule.id)}
                  className="text-slate-400 hover:text-rose-500 ml-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* インポート完了メッセージ */}
      {importSuccess != null && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <div className="font-bold">{importSuccess} 件の明細を仕訳帳に一括登録しました！</div>
            <div className="text-xs text-emerald-600">
              仕訳帳タブおよびダッシュボードの税額試算に即座に反映されています。
            </div>
          </div>
        </div>
      )}

      {/* CSVファイルアップロード領域 */}
      {csvRows.length === 0 && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileUpload(e.dataTransfer.files[0]);
            }
          }}
          className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white p-12 rounded-2xl text-center cursor-pointer transition shadow-sm"
        >
          <input
            type="file"
            accept=".csv,text/csv"
            id="csv-file-input"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileUpload(e.target.files[0]);
              }
            }}
          />
          <label htmlFor="csv-file-input" className="cursor-pointer block">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Upload className="w-8 h-8" />
            </div>
            <p className="font-bold text-slate-700 text-sm">
              銀行・クレジットカードの明細CSVファイルをここにドロップ
            </p>
            <p className="text-xs text-slate-400 mt-1">または クリックしてCSVファイルを選択</p>
          </label>
        </div>
      )}

      {/* パース済み明細プレビュー＆一括仕訳確認テーブル */}
      {csvRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                {csvRows.every((r) => r.selected) ? (
                  <CheckSquare className="w-4 h-4 text-blue-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                すべて選択 / 解除
              </button>
              <span className="text-xs text-slate-500">
                （選択中: <strong className="text-blue-600">{selectedCount}</strong> / {csvRows.length} 件）
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCsvRows([])}
                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 font-bold cursor-pointer"
              >
                キャンセル
              </button>
              <button
                onClick={handleExecuteImport}
                disabled={selectedCount === 0}
                className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/20 disabled:opacity-50 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                選択した {selectedCount} 件を仕訳帳に一括登録
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3 w-10">選択</th>
                  <th className="p-3">取引日</th>
                  <th className="p-3">明細摘要</th>
                  <th className="p-3">取引先推計</th>
                  <th className="p-3">入出金</th>
                  <th className="p-3 text-right">金額</th>
                  <th className="p-3">推計勘定科目</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {csvRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => toggleSelectRow(row.id)}
                    className={`hover:bg-slate-50 transition cursor-pointer ${
                      row.selected ? 'bg-blue-50/30' : 'opacity-60'
                    }`}
                  >
                    <td className="p-3 text-center">
                      {row.selected ? (
                        <CheckSquare className="w-4 h-4 text-blue-600 inline" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 inline" />
                      )}
                    </td>
                    <td className="p-3 font-mono text-slate-600">{row.date}</td>
                    <td className="p-3 font-medium text-slate-800">{row.description}</td>
                    <td className="p-3 text-slate-500">{row.counterparty}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          row.type === 'income'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {row.type === 'income' ? '入金(売上)' : '出金(経費)'}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">
                      ¥{row.amount.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <select
                        value={row.suggestedAccount}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCsvRows((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, suggestedAccount: val } : r))
                          );
                        }}
                        className="px-2 py-1 border border-slate-300 rounded font-medium text-slate-700 bg-white"
                      >
                        {STANDARD_EXPENSE_ACCOUNTS.map((acc) => (
                          <option key={acc} value={acc}>
                            {acc}
                          </option>
                        ))}
                        <option value="売上高">売上高</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
