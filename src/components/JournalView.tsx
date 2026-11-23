import React, { useState } from 'react';
import {
  BookOpen,
  Plus,
  Download,
  Filter,
  Trash2,
  Edit2,
  FileText,
  Percent,
} from 'lucide-react';
import { JournalEntry } from '../types';
import { StorageService } from '../services/storage';
import { ExportService } from '../services/eTaxExport';
import { STANDARD_EXPENSE_ACCOUNTS } from '../services/aiService';

interface JournalViewProps {
  entries: JournalEntry[];
  onEntriesUpdated: () => void;
}

export const JournalView: React.FC<JournalViewProps> = ({ entries, onEntriesUpdated }) => {
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [filterCategory, setFilterCategory] = useState<'all' | 'income' | 'expense'>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // 新規追加フォーム
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formCategory, setFormCategory] = useState<'income' | 'expense'>('expense');
  const [formDebitAccount, setFormDebitAccount] = useState<string>('消耗品費');
  const [formCreditAccount, setFormCreditAccount] = useState<string>('普通預金');
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formDescription, setFormDescription] = useState<string>('');
  const [formCounterparty, setFormCounterparty] = useState<string>('');
  const [formApportionment, setFormApportionment] = useState<number>(100);

  const filteredEntries = entries.filter((e) => {
    if (filterCategory !== 'all' && e.category !== filterCategory) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchDesc = e.description.toLowerCase().includes(term);
      const matchCp = e.counterparty?.toLowerCase().includes(term);
      const matchDebit = e.debitAccount.toLowerCase().includes(term);
      if (!matchDesc && !matchCp && !matchDebit) return false;
    }
    return true;
  });

  const handleAddEntry = () => {
    if (formAmount <= 0) return;

    const newEntry: JournalEntry = {
      id: `entry-${Date.now()}`,
      date: formDate,
      category: formCategory,
      debitAccount: formDebitAccount,
      creditAccount: formCreditAccount,
      amount: formAmount,
      taxCategory: 'taxable_10',
      description: formDescription,
      counterparty: formCounterparty || undefined,
      apportionmentRatio: formApportionment < 100 ? formApportionment : undefined,
      source: 'manual',
      createdAt: new Date().toISOString(),
    };

    StorageService.addEntry(newEntry);
    setShowAddModal(false);
    onEntriesUpdated();

    // フォームリセット
    setFormAmount(0);
    setFormDescription('');
    setFormCounterparty('');
    setFormApportionment(100);
  };

  const handleDelete = (id: string) => {
    if (confirm('この仕訳を削除してもよろしいですか？')) {
      StorageService.deleteEntry(id);
      onEntriesUpdated();
    }
  };

  // 家事按分比率の変更
  const handleUpdateApportionment = (entry: JournalEntry, newRatio: number) => {
    const updated = {
      ...entry,
      apportionmentRatio: newRatio < 100 ? newRatio : undefined,
    };
    StorageService.updateEntry(updated);
    onEntriesUpdated();
  };

  return (
    <div className="px-6 py-6 lg:px-8 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            <h2 className="text-xl font-bold text-slate-800">仕訳帳・家事按分管理</h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            複式簿記に基づく仕訳一覧です。自宅兼オフィスの家賃や光熱費・通信費の按分比率を自由に設定できます。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => ExportService.exportJournalCsv(entries)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            仕訳帳CSV出力
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            手動で仕訳を追加
          </button>
        </div>
      </div>

      {/* フィルターバー */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between text-xs">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="font-bold text-slate-600 shrink-0">表示区分:</span>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setFilterCategory('all')}
              className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                filterCategory === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
              }`}
            >
              すべて ({entries.length})
            </button>
            <button
              onClick={() => setFilterCategory('income')}
              className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                filterCategory === 'income' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              売上のみ
            </button>
            <button
              onClick={() => setFilterCategory('expense')}
              className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                filterCategory === 'expense' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              経費のみ
            </button>
          </div>
        </div>

        <input
          type="text"
          placeholder="摘要、取引先、科目で検索..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full md:w-64 px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
        />
      </div>

      {/* 仕訳テーブル */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3.5">日付</th>
                <th className="p-3.5">区分</th>
                <th className="p-3.5">借方科目（費用/資産）</th>
                <th className="p-3.5">貸方科目（資金源）</th>
                <th className="p-3.5">摘要・取引内容</th>
                <th className="p-3.5">取引先</th>
                <th className="p-3.5 text-right">取引総額</th>
                <th className="p-3.5 text-center">家事按分比率</th>
                <th className="p-3.5 text-right font-bold text-slate-800">事業算入額</th>
                <th className="p-3.5 text-center">電帳法</th>
                <th className="p-3.5 text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-400">
                    該当する仕訳は見つかりませんでした。
                  </td>
                </tr>
              ) : (
                filteredEntries.map((e) => {
                  const ratio = e.apportionmentRatio != null ? e.apportionmentRatio / 100 : 1;
                  const effectiveAmount = Math.round(e.amount * ratio);

                  return (
                    <tr key={e.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono text-slate-600">{e.date}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            e.category === 'income'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {e.category === 'income' ? '売上' : '経費'}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-800">{e.debitAccount}</td>
                      <td className="p-3.5 text-slate-600">{e.creditAccount}</td>
                      <td className="p-3.5 text-slate-700">{e.description}</td>
                      <td className="p-3.5 text-slate-500">{e.counterparty || '-'}</td>
                      <td className="p-3.5 text-right font-mono text-slate-500">
                        ¥{e.amount.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-center">
                        {e.category === 'expense' ? (
                          <div className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-[11px] font-mono">
                            <Percent className="w-3 h-3 text-slate-400" />
                            <select
                              value={e.apportionmentRatio ?? 100}
                              onChange={(ev) =>
                                handleUpdateApportionment(e, Number(ev.target.value))
                              }
                              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer"
                            >
                              <option value={100}>100%</option>
                              <option value={80}>80%</option>
                              <option value={70}>70%</option>
                              <option value={60}>60%</option>
                              <option value={50}>50%</option>
                              <option value={40}>40%</option>
                              <option value={30}>30%</option>
                              <option value={20}>20%</option>
                            </select>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>
                      <td
                        className={`p-3.5 text-right font-mono font-bold text-sm ${
                          e.category === 'income' ? 'text-emerald-600' : 'text-slate-900'
                        }`}
                      >
                        {e.category === 'income' ? '+' : '-'}¥{effectiveAmount.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-center">
                        {e.documentId ? (
                          <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-bold">
                            保管済
                          </span>
                        ) : (
                          <span className="text-slate-300 text-[10px]">-</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => handleDelete(e.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                          title="削除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 新規仕訳モーダル */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base">新規仕訳の手動登録</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">取引区分</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormCategory('expense');
                      setFormDebitAccount('消耗品費');
                      setFormCreditAccount('普通預金');
                    }}
                    className={`py-2 rounded-lg font-bold border transition cursor-pointer ${
                      formCategory === 'expense'
                        ? 'bg-rose-50 border-rose-300 text-rose-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    経費の支払
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormCategory('income');
                      setFormDebitAccount('普通預金');
                      setFormCreditAccount('売上高');
                    }}
                    className={`py-2 rounded-lg font-bold border transition cursor-pointer ${
                      formCategory === 'income'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    売上の受取
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">取引年月日</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">借方科目</label>
                  {formCategory === 'expense' ? (
                    <select
                      value={formDebitAccount}
                      onChange={(e) => setFormDebitAccount(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      {STANDARD_EXPENSE_ACCOUNTS.map((acc) => (
                        <option key={acc} value={acc}>
                          {acc}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={formDebitAccount}
                      onChange={(e) => setFormDebitAccount(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="普通預金">普通預金</option>
                      <option value="現金">現金</option>
                      <option value="売掛金">売掛金</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">貸方科目</label>
                  {formCategory === 'expense' ? (
                    <select
                      value={formCreditAccount}
                      onChange={(e) => setFormCreditAccount(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="普通預金">普通預金</option>
                      <option value="現金">現金</option>
                      <option value="事業主借">事業主借（個人用口座/立替）</option>
                      <option value="クレジットカード">未払金（クレジットカード）</option>
                    </select>
                  ) : (
                    <select
                      value={formCreditAccount}
                      onChange={(e) => setFormCreditAccount(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="売上高">売上高</option>
                      <option value="雑収入">雑収入</option>
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">金額 (税込)</label>
                <input
                  type="number"
                  value={formAmount || ''}
                  onChange={(e) => setFormAmount(Number(e.target.value))}
                  placeholder="例: 15000"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">摘要・品目</label>
                <input
                  type="text"
                  placeholder="例: クラウドサーバー利用料"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">取引先</label>
                <input
                  type="text"
                  placeholder="例: アマゾンウェブサービスジャパン"
                  value={formCounterparty}
                  onChange={(e) => setFormCounterparty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {formCategory === 'expense' && (
                <div>
                  <div className="flex justify-between font-bold text-slate-600 mb-1">
                    <span>家事按分比率（事業割合）</span>
                    <span className="text-emerald-600">{formApportionment}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={formApportionment}
                    onChange={(e) => setFormApportionment(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs text-slate-600 font-bold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                onClick={handleAddEntry}
                disabled={formAmount <= 0}
                className="px-5 py-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg disabled:opacity-50 cursor-pointer"
              >
                仕訳を登録
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
