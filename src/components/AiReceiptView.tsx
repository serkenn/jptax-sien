import React, { useState } from 'react';
import {
  UploadCloud,
  Sparkles,
  FileText,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { AppSettings, DenchoDocument, JournalEntry } from '../types';
import { calculateSha256, StorageService } from '../services/storage';
import {
  AiReceiptParseResult,
  AiReceiptService,
  STANDARD_EXPENSE_ACCOUNTS,
  isClaudeAvailable,
} from '../services/aiService';

interface AiReceiptViewProps {
  settings: AppSettings;
  onEntryAdded: (entry: JournalEntry, doc: DenchoDocument) => void;
}

export const AiReceiptView: React.FC<AiReceiptViewProps> = ({ settings, onEntryAdded }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [sha256Hash, setSha256Hash] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AiReceiptParseResult | null>(null);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string>('');
  const claudeReady = isClaudeAvailable();

  // 編集フォーム状態
  const [formDate, setFormDate] = useState<string>('');
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formCounterparty, setFormCounterparty] = useState<string>('');
  const [formInvoiceNumber, setFormInvoiceNumber] = useState<string>('');
  const [formAccount, setFormAccount] = useState<string>('消耗品費');
  const [formCreditAccount, setFormCreditAccount] = useState<string>('普通預金');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formApportionment, setFormApportionment] = useState<number>(100);

  // ファイルドロップまたは選択時のハンドラ
  const handleFileChange = async (file: File) => {
    resetForm();
    setSelectedFile(file);

    // FileReaderでプレビュー＆Base64生成
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setFilePreview(base64);

      // 電帳法: SHA-256ハッシュ値を即時算出
      const arrayBuffer = await file.arrayBuffer();
      const hash = await calculateSha256(arrayBuffer);
      setSha256Hash(hash);

      // AI解析を開始
      startAiAnalysis(base64, file.type, file.name);
    };
    reader.readAsDataURL(file);
  };

  const startAiAnalysis = async (base64: string, mimeType: string, fileName: string) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setAnalysisError('');

    try {
      const result = await AiReceiptService.analyzeReceipt(
        base64,
        mimeType,
        fileName,
        settings.claudeApiKey,
        settings.aiEngine
      );
      setAnalysisResult(result);

      // フォームに反映
      setFormDate(result.date);
      setFormAmount(result.amount);
      setFormCounterparty(result.counterparty);
      setFormInvoiceNumber(result.invoiceNumber || '');
      setFormAccount(result.account);
      setFormDescription(result.description);
    } catch (err) {
      console.error('AI解析エラー:', err);
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setSha256Hash('');
    setAnalysisResult(null);
    setAnalysisError('');
    setSavedSuccess(false);
    setFormDate('');
    setFormAmount(0);
    setFormCounterparty('');
    setFormInvoiceNumber('');
    setFormAccount('消耗品費');
    setFormDescription('');
    setFormApportionment(100);
  };

  const canSave =
    !!selectedFile && !savedSuccess && !isAnalyzing && formAmount > 0 && !!formDate && !!formCounterparty.trim();

  // 仕訳＆電帳法への保存
  const handleSave = () => {
    if (!canSave || !selectedFile) return;

    const entryId = `entry-ai-${Date.now()}`;
    const docId = `doc-ai-${Date.now()}`;
    const nowIso = new Date().toISOString();

    // 1. 電帳法ドキュメント作成
    const newDoc: DenchoDocument = {
      id: docId,
      fileId: `file-${Date.now()}`,
      fileName: selectedFile.name,
      fileType: selectedFile.type,
      fileSize: selectedFile.size,
      dataUrl: filePreview || undefined,
      sha256: sha256Hash,
      issueDate: formDate,
      amount: formAmount,
      counterparty: formCounterparty,
      docType: 'receipt',
      status: 'active',
      journalEntryId: entryId,
      invoiceNumber: formInvoiceNumber || undefined,
      suggestedAccount: formAccount,
      notes: `AI自動仕訳により登録 (${formDescription})`,
      auditLogs: [
        {
          timestamp: nowIso,
          action: 'created',
          note: `レシート画像アップロード・SHA-256検知済: ${sha256Hash.substring(0, 16)}...`,
          user: settings.taxpayerName || '納税者',
        },
        {
          timestamp: nowIso,
          action: 'verified',
          note: `AI仕訳自動承認・仕訳ID(${entryId})に紐付け完了`,
          user: 'TaxPilot AI',
        },
      ],
    };

    // 2. 仕訳エントリ作成
    const newEntry: JournalEntry = {
      id: entryId,
      date: formDate,
      category: 'expense',
      debitAccount: formAccount,
      creditAccount: formCreditAccount,
      amount: formAmount,
      taxCategory: analysisResult?.taxCategory || 'taxable_10',
      description: formDescription || `${formCounterparty}での支払い`,
      counterparty: formCounterparty,
      documentId: docId,
      apportionmentRatio: formApportionment < 100 ? formApportionment : undefined,
      source: 'ai_receipt',
      createdAt: nowIso,
    };

    // 保存実行
    StorageService.addDocument(newDoc);
    StorageService.addEntry(newEntry);
    onEntryAdded(newEntry, newDoc);

    setSavedSuccess(true);
  };

  return (
    <div className="px-6 py-6 lg:px-8 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-500" />
            AIレシート取込
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            レシート・領収書（画像 / PDF）を読み込むと、Claude が日付・金額・取引先・勘定科目を読み取ります。内容を確認してから登録してください。
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
            claudeReady
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          {!claudeReady
            ? 'ブラウザ版のためAI解析は無効'
            : settings.aiEngine === 'api'
            ? 'Claude API で解析'
            : 'Claude Code で解析'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* 左側: ファイルドロップ＆プレビュー */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileChange(e.dataTransfer.files[0]);
              }
            }}
            className={`border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-white rounded-2xl ${filePreview ? 'p-4' : 'p-10'} text-center cursor-pointer transition shadow-sm`}
          >
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              id="receipt-file-input"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
            />
            <label htmlFor="receipt-file-input" className="cursor-pointer block">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
                <UploadCloud className="w-8 h-8" />
              </div>
              <p className="font-bold text-slate-700 text-sm">
                ここにレシート・領収書をドラッグ＆ドロップ
              </p>
              <p className="text-xs text-slate-400 mt-1">または クリックしてファイルを選択 (JPG, PNG, PDF)</p>
            </label>
          </div>

          {/* プレビュー表示 */}
          {filePreview && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                <span className="font-semibold flex items-center gap-1">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  {selectedFile?.name} ({(selectedFile ? selectedFile.size / 1024 : 0).toFixed(1)} KB)
                </span>
                <span className="text-emerald-600 font-bold">読込完了</span>
              </div>

              {/* 画像プレビュー */}
              <div className="max-h-72 overflow-hidden rounded-xl bg-slate-100 flex items-center justify-center border border-slate-200">
                {selectedFile?.type.includes('pdf') ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    <FileText className="w-12 h-12 mx-auto text-slate-400 mb-2" />
                    PDF ドキュメント
                  </div>
                ) : (
                  <img src={filePreview} alt="Receipt preview" className="object-contain max-h-72 w-full" />
                )}
              </div>

              {/* 電帳法 SHA-256 改ざん防止ハッシュ */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs font-mono space-y-1">
                <div className="text-slate-400 font-sans font-medium flex items-center gap-1 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  電帳法 改ざん防止ハッシュ (SHA-256)
                </div>
                <div className="text-slate-700 break-all select-all text-[11px] leading-tight">
                  {sha256Hash}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 右側: AI解析結果 ＆ 仕訳入力フォーム */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 text-base mb-4 flex items-center justify-between">
              <span>仕訳・電帳法情報 登録フォーム</span>
              {isAnalyzing && (
                <span className="text-xs text-emerald-600 flex items-center gap-1 font-semibold animate-pulse">
                  <Sparkles className="w-3.5 h-3.5" /> 解析中（10〜30秒）...
                </span>
              )}
            </h3>

            {analysisError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">AI解析に失敗しました。手入力で登録できます。</div>
                  <div className="text-rose-700 break-all">{analysisError}</div>
                  {filePreview && selectedFile && (
                    <button
                      type="button"
                      onClick={() => startAiAnalysis(filePreview, selectedFile.type, selectedFile.name)}
                      className="mt-1 inline-flex items-center gap-1 font-bold text-rose-700 hover:text-rose-900"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> 再解析
                    </button>
                  )}
                </div>
              </div>
            )}

            {savedSuccess && (
              <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="flex-1">
                  <div className="font-bold">電帳法ストレージと仕訳帳に登録しました</div>
                  <div className="text-xs text-emerald-600">税額試算に反映済みです。</div>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="shrink-0 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
                >
                  次のレシート
                </button>
              </div>
            )}

            {analysisResult && (
              <div className="mb-4 p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs space-y-1">
                <div className="font-bold text-emerald-800 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  AIの推論根拠（確信度: {Math.round(analysisResult.confidence * 100)}%）
                </div>
                <p className="text-emerald-700 leading-relaxed">{analysisResult.reasoning}</p>
              </div>
            )}

            <div className="space-y-4">
              {/* 取引年月日 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  取引年月日 <span className="text-rose-500">*電帳法必須</span>
                </label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* 取引先名称 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  取引先（店舗・発行元） <span className="text-rose-500">*電帳法必須</span>
                </label>
                <input
                  type="text"
                  placeholder="例: セブン-イレブン, アマゾンジャパン"
                  value={formCounterparty}
                  onChange={(e) => setFormCounterparty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* 金額 */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    支払総額（税込） <span className="text-rose-500">*電帳法必須</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-sm text-slate-400">¥</span>
                    <input
                      type="number"
                      value={formAmount || ''}
                      onChange={(e) => setFormAmount(Number(e.target.value))}
                      className="w-full pl-7 pr-3 py-2 text-sm border border-slate-300 rounded-lg font-bold font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    適格請求書 T番号 (インボイス)
                  </label>
                  <input
                    type="text"
                    placeholder="T1234567890123"
                    value={formInvoiceNumber}
                    onChange={(e) => setFormInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* 勘定科目（借方・経費） */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    借方勘定科目（経費）
                  </label>
                  <select
                    value={formAccount}
                    onChange={(e) => setFormAccount(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium"
                  >
                    {STANDARD_EXPENSE_ACCOUNTS.map((acc) => (
                      <option key={acc} value={acc}>
                        {acc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    貸方科目（支払元）
                  </label>
                  <select
                    value={formCreditAccount}
                    onChange={(e) => setFormCreditAccount(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium"
                  >
                    <option value="普通預金">普通預金（事業用口座）</option>
                    <option value="現金">現金（事業用現金）</option>
                    <option value="事業主借">事業主借（個人用カード・個人立替）</option>
                    <option value="クレジットカード">未払金（クレジットカード）</option>
                  </select>
                </div>
              </div>

              {/* 摘要・取引内容 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">摘要（取引内容）</label>
                <input
                  type="text"
                  placeholder="例: 開発用PC周辺機器の購入"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* 家事按分比率 */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-600">
                    家事按分比率（事業割合）
                  </label>
                  <span className="text-xs font-bold text-emerald-600">{formApportionment}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={formApportionment}
                  onChange={(e) => setFormApportionment(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>私用兼用 (按分適用)</span>
                  <span>100% (全額事業用)</span>
                </div>
              </div>

              {/* 保存ボタン */}
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className={`w-full py-3 px-4 rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer ${
                  !canSave
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" />
                電帳法保存 ＆ 仕訳帳に登録する
              </button>
              {!canSave && selectedFile && !savedSuccess && !isAnalyzing && (
                <p className="text-[11px] text-slate-400 text-center -mt-2">
                  取引年月日・取引先・金額を入力すると登録できます
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
