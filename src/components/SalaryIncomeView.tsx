import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Trash2,
  FileCheck,
  Calculator,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { SalaryIncome, TaxCalculationResult } from '../types';
import { StorageService } from '../services/storage';
import { calculateSalaryDeduction } from '../services/taxCalculator';

interface SalaryIncomeViewProps {
  salaryIncomes: SalaryIncome[];
  taxResult: TaxCalculationResult;
  onSalaryUpdated: () => void;
}

export const SalaryIncomeView: React.FC<SalaryIncomeViewProps> = ({
  salaryIncomes,
  taxResult,
  onSalaryUpdated,
}) => {
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // フォーム状態
  const [employerName, setEmployerName] = useState<string>('');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [withholdingTax, setWithholdingTax] = useState<number>(0);
  const [socialInsurance, setSocialInsurance] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');

  const handleAddSalary = () => {
    if (!employerName.trim() || paymentAmount <= 0) return;

    const newSalary: SalaryIncome = {
      id: `salary-${Date.now()}`,
      employerName,
      paymentAmount,
      withholdingTax,
      socialInsurance,
      notes: notes || undefined,
    };

    StorageService.addSalaryIncome(newSalary);
    setShowAddModal(false);
    onSalaryUpdated();

    // リセット
    setEmployerName('');
    setPaymentAmount(0);
    setWithholdingTax(0);
    setSocialInsurance(0);
    setNotes('');
  };

  const handleDelete = (id: string) => {
    if (confirm('この給与（源泉徴収票）データを削除しますか？')) {
      StorageService.deleteSalaryIncome(id);
      onSalaryUpdated();
    }
  };

  const totalPayment = salaryIncomes.reduce((sum, s) => sum + s.paymentAmount, 0);
  const totalWithholding = salaryIncomes.reduce((sum, s) => sum + s.withholdingTax, 0);
  const totalDeduction = calculateSalaryDeduction(totalPayment);
  const netSalaryIncome = Math.max(0, totalPayment - totalDeduction);

  return (
    <div className="px-6 py-6 lg:px-8 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-amber-500" />
            <h2 className="text-xl font-bold text-slate-800">
              給与所得（アルバイト・パート）管理
            </h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            個人事業と並行して行ったアルバイトやパートの源泉徴収票を登録・合算します。自動的に給与所得控除を適用し、確定申告書Bに合算計上します。
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          源泉徴収票を追加
        </button>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-400 font-bold block">給与支払総額（バイト額面）</span>
          <div className="text-2xl font-black text-slate-800 font-mono mt-1">
            ¥{totalPayment.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">登録先: {salaryIncomes.length} 社</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-400 font-bold block">給与所得控除額</span>
          <div className="text-2xl font-black text-emerald-600 font-mono mt-1">
            ▲¥{totalDeduction.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">法定最低55万円〜控除</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-400 font-bold block">合算対象 給与所得金額</span>
          <div className="text-2xl font-black text-amber-600 font-mono mt-1">
            ¥{netSalaryIncome.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">事業所得と合算されます</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-400 font-bold block">天引き済み源泉徴収税額</span>
          <div className="text-2xl font-black text-blue-600 font-mono mt-1">
            ¥{totalWithholding.toLocaleString()}
          </div>
          <span className="text-[11px] text-blue-600 font-medium mt-1 block">確定申告で税額から控除・還付</span>
        </div>
      </div>

      {/* 給与所得合算と還付金の解説カード */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 text-xs text-amber-900 space-y-2">
        <div className="font-bold flex items-center gap-1.5 text-amber-800 text-sm">
          <HelpCircle className="w-4 h-4 text-amber-600" />
          個人事業主がバイト給与を確定申告するメリット
        </div>
        <p className="leading-relaxed">
          アルバイト先では、毎月の給与から所得税があらかじめ多めに天引き（源泉徴収）されているケースが一般的です。
          確定申告を行うことで、<strong>事業の必要経費や青色申告特別控除（最大65万円）、基礎控除（48万円）</strong>などを給与所得と総合して計算できるため、
          <strong>納めすぎていた税金が口座に「還付金」として戻ってくる</strong>可能性が非常に高くなります。
        </p>
      </div>

      {/* 源泉徴収票一覧テーブル */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">登録済み源泉徴収票一覧</h3>
          <span className="text-xs text-slate-400">バイト先から交付された源泉徴収票の数字をそのまま入力</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3.5">支払者（勤務先・バイト先）</th>
                <th className="p-3.5 text-right">支払金額（総支給）</th>
                <th className="p-3.5 text-right">源泉徴収税額</th>
                <th className="p-3.5 text-right">社会保険料等の金額</th>
                <th className="p-3.5">備考・メモ</th>
                <th className="p-3.5 text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salaryIncomes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    登録されている給与・源泉徴収票はありません。「源泉徴収票を追加」から登録してください。
                  </td>
                </tr>
              ) : (
                salaryIncomes.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 font-bold text-slate-800 flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-amber-500" />
                      {item.employerName}
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-800">
                      ¥{item.paymentAmount.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold text-blue-600">
                      ¥{item.withholdingTax.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-right font-mono text-slate-600">
                      ¥{item.socialInsurance.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-slate-500">{item.notes || '-'}</td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                        title="削除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 追加モーダル */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base">源泉徴収票の登録</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  支払者名称（勤務先・バイト先）
                </label>
                <input
                  type="text"
                  placeholder="例: 株式会社カフェ〇〇, 〇〇コンビニ"
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  支払金額（源泉徴収票の「支払金額」欄・総支給額）
                </label>
                <input
                  type="number"
                  placeholder="例: 850000"
                  value={paymentAmount || ''}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  源泉徴収税額（源泉徴収票の「源泉徴収税額」欄）
                </label>
                <input
                  type="number"
                  placeholder="例: 25000"
                  value={withholdingTax || ''}
                  onChange={(e) => setWithholdingTax(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  ※天引きされていない（0円）の場合は0のままで構いません
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  社会保険料等の金額（天引きされている場合）
                </label>
                <input
                  type="number"
                  placeholder="例: 0"
                  value={socialInsurance || ''}
                  onChange={(e) => setSocialInsurance(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">メモ・勤務形態</label>
                <input
                  type="text"
                  placeholder="例: 夜間シフト、短期派遣など"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs text-slate-600 font-bold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                onClick={handleAddSalary}
                disabled={!employerName.trim() || paymentAmount <= 0}
                className="px-5 py-2 text-xs bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg disabled:opacity-50 cursor-pointer"
              >
                登録する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
