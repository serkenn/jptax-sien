import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  Download,
  Filter,
  CheckCircle,
  AlertCircle,
  FileText,
  Calendar,
  Building,
  DollarSign,
  History,
  XCircle,
  Eye,
} from 'lucide-react';
import { DenchoDocument } from '../types';
import { StorageService } from '../services/storage';
import { ExportService } from '../services/eTaxExport';

interface DenchoStorageViewProps {
  documents: DenchoDocument[];
  onDocumentUpdated: () => void;
}

export const DenchoStorageView: React.FC<DenchoStorageViewProps> = ({
  documents,
  onDocumentUpdated,
}) => {
  // 電帳法 必須検索フィルター状態
  const [searchCounterparty, setSearchCounterparty] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [amountMin, setAmountMin] = useState<string>('');
  const [amountMax, setAmountMax] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'voided'>('active');

  // 詳細モーダル
  const [selectedDoc, setSelectedDoc] = useState<DenchoDocument | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');
  const [showVoidModal, setShowVoidModal] = useState<boolean>(false);

  // フィルタリング処理（電帳法の複合検索要件）
  const filteredDocs = documents.filter((doc) => {
    // 状態フィルター
    if (statusFilter !== 'all' && doc.status !== statusFilter) return false;

    // 取引先名 部分一致
    if (searchCounterparty.trim() && !doc.counterparty.toLowerCase().includes(searchCounterparty.toLowerCase())) {
      return false;
    }

    // 取引年月日 範囲検索
    if (dateFrom && doc.issueDate < dateFrom) return false;
    if (dateTo && doc.issueDate > dateTo) return false;

    // 金額 範囲検索
    if (amountMin && doc.amount < Number(amountMin)) return false;
    if (amountMax && doc.amount > Number(amountMax)) return false;

    return true;
  });

  const handleVoid = () => {
    if (!selectedDoc || !voidReason.trim()) return;
    StorageService.voidDocument(selectedDoc.id, voidReason);
    setShowVoidModal(false);
    setSelectedDoc(null);
    setVoidReason('');
    onDocumentUpdated();
  };

  return (
    <div className="px-6 py-6 lg:px-8 max-w-7xl mx-auto space-y-5">
      {/* ヘッダー */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-800">
              電子帳簿保存法 書類ストレージ
            </h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            電子取引データ及びスキャナ保存の法的要件（真実性の確保・3項目複合検索機能・改ざん防止監査ログ）に完全準拠しています。
          </p>
        </div>

        <button
          onClick={() => ExportService.exportDenchoIndexCsv(documents)}
          className="flex items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm transition cursor-pointer"
        >
          <Download className="w-4 h-4 text-indigo-600" />
          税務調査用インデックスCSV出力
        </button>
      </div>

      {/* 法定検索パネル（取引年月日・金額・取引先の3要件複合検索） */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 pb-2 border-b border-slate-100">
          <span className="flex items-center gap-1.5 text-indigo-700">
            <Filter className="w-4 h-4" />
            電帳法 法定検索フィルター（複数条件の組み合わせ対応）
          </span>
          <button
            onClick={() => {
              setSearchCounterparty('');
              setDateFrom('');
              setDateTo('');
              setAmountMin('');
              setAmountMax('');
              setStatusFilter('active');
            }}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            条件リセット
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          {/* 取引先検索 */}
          <div>
            <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              取引先名称（部分一致）
            </label>
            <input
              type="text"
              placeholder="例: アマゾン, セブン"
              value={searchCounterparty}
              onChange={(e) => setSearchCounterparty(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          {/* 取引年月日 範囲 */}
          <div className="md:col-span-1">
            <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              取引年月日（期間指定）
            </label>
            <div className="flex items-center gap-1">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-slate-400">〜</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 取引金額 範囲 */}
          <div className="md:col-span-1">
            <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-slate-400" />
              取引金額（範囲指定: 円）
            </label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                placeholder="最小"
                value={amountMin}
                onChange={(e) => setAmountMin(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-slate-400">〜</span>
              <input
                type="number"
                placeholder="最大"
                value={amountMax}
                onChange={(e) => setAmountMax(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 状態 */}
          <div>
            <label className="block font-bold text-slate-600 mb-1">書類ステータス</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="active">有効な書類のみ</option>
              <option value="all">全件（取消済を含む）</option>
              <option value="voided">取消済のみ</option>
            </select>
          </div>
        </div>
      </div>

      {/* ドキュメント一覧テーブル */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600">
            検索結果: {filteredDocs.length} 件
          </span>
          <span className="text-xs text-slate-400">
            行をクリックして詳細・監査ログ・原本プレビューを確認できます
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3.5">取引年月日</th>
                <th className="p-3.5">取引先名称</th>
                <th className="p-3.5 text-right">取引金額(税込)</th>
                <th className="p-3.5">書類種別</th>
                <th className="p-3.5">インボイスT番号</th>
                <th className="p-3.5">改ざん防止ハッシュ (SHA-256)</th>
                <th className="p-3.5">仕訳リンク</th>
                <th className="p-3.5">状態</th>
                <th className="p-3.5 text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    条件に一致する電帳法書類は見つかりませんでした。
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className="hover:bg-slate-50 transition cursor-pointer"
                  >
                    <td className="p-3.5 font-mono font-medium">{doc.issueDate}</td>
                    <td className="p-3.5 font-semibold text-slate-800">{doc.counterparty}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                      ¥{doc.amount.toLocaleString()}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                        {doc.docType === 'receipt' ? '領収書' : '請求書'}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-500">
                      {doc.invoiceNumber || <span className="text-slate-300">-</span>}
                    </td>
                    <td className="p-3.5 font-mono text-[10px] text-slate-400 max-w-xs truncate">
                      {doc.sha256}
                    </td>
                    <td className="p-3.5">
                      {doc.journalEntryId ? (
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-bold">
                          連携済
                        </span>
                      ) : (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-[10px] font-bold">
                          未連携
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          doc.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800 line-through'
                        }`}
                      >
                        {doc.status === 'active' ? '適格' : '取消済'}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDoc(doc);
                        }}
                        className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 詳細 ＆ 監査ログモーダル */}
      {selectedDoc && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">電帳法書類 詳細・真実性確認</h3>
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* プレビュー表示 */}
            {selectedDoc.dataUrl && (
              <div className="rounded-xl overflow-hidden max-h-56 bg-slate-100 flex items-center justify-center border border-slate-200">
                <img
                  src={selectedDoc.dataUrl}
                  alt={selectedDoc.fileName}
                  className="max-h-56 object-contain"
                />
              </div>
            )}

            {/* 法定3項目 */}
            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">取引年月日:</span>
                <span className="font-bold font-mono text-slate-800 text-sm">
                  {selectedDoc.issueDate}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">取引先名称:</span>
                <span className="font-bold text-slate-800 text-sm">{selectedDoc.counterparty}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">金額(税込):</span>
                <span className="font-bold font-mono text-slate-900 text-sm">
                  ¥{selectedDoc.amount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 暗号ハッシュ値 */}
            <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100 text-xs font-mono space-y-1">
              <div className="text-indigo-800 font-sans font-bold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
                SHA-256 改ざん検知ハッシュ値
              </div>
              <div className="text-indigo-950 break-all select-all text-[11px]">
                {selectedDoc.sha256}
              </div>
            </div>

            {/* 監査ログタイムライン（電帳法: 訂正・削除履歴の確保） */}
            <div>
              <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
                <History className="w-4 h-4 text-slate-500" />
                訂正・削除・登録履歴（監査証跡）
              </div>
              <div className="space-y-2 border-l-2 border-slate-200 pl-3 text-xs">
                {selectedDoc.auditLogs.map((log, idx) => (
                  <div key={idx} className="relative">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400 text-[10px]">
                        {new Date(log.timestamp).toLocaleString('ja-JP')}
                      </span>
                      <span className="font-semibold text-slate-700">{log.user}</span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded uppercase font-bold">
                        {log.action}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{log.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* アクションボタン */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              {selectedDoc.status === 'active' ? (
                <button
                  onClick={() => setShowVoidModal(true)}
                  className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  誤登録書類の無効化（取消処理）
                </button>
              ) : (
                <span className="text-xs text-rose-600 font-bold">
                  ※この書類は無効化処理されています
                </span>
              )}

              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 取消・無効化モーダル（理由記録） */}
      {showVoidModal && selectedDoc && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="text-rose-600 font-bold text-base flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              書類の無効化（電帳法・監査記録）
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              電帳法の改ざん防止要件に基づき、ファイルを物理削除せずステータスを「取消」として監査ログに理由を残します。
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                取消・無効化の理由
              </label>
              <textarea
                rows={3}
                placeholder="例: 重複して撮影・アップロードしてしまったため、金額誤りのため など"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowVoidModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600 font-bold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                onClick={handleVoid}
                disabled={!voidReason.trim()}
                className="px-4 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer disabled:opacity-50"
              >
                無効化を実行・記録
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
