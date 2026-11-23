import React, { useState } from 'react';
import {
  Settings,
  Save,
  Key,
  ShieldCheck,
  Building,
  FileCheck,
  Download,
  AlertCircle,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { AppSettings, TaxReturnStyle } from '../types';
import { StorageService } from '../services/storage';

interface SettingsViewProps {
  settings: AppSettings;
  onSettingsSaved: (updated: AppSettings) => void;
  onDataReset: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onSettingsSaved, onDataReset }) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [showDocModal, setShowDocModal] = useState<boolean>(false);

  const handleReset = () => {
    const ok = window.confirm(
      '仕訳・電帳法書類・給与所得・設定・CSVルールをすべて削除します。\nこの操作は元に戻せません。よろしいですか？'
    );
    if (!ok) return;
    StorageService.resetAll();
    onDataReset();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    StorageService.saveSettings(formData);
    onSettingsSaved(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // 国税庁様式準拠の事務処理規程テキストダウンロード
  const handleDownloadDenchoRule = () => {
    const text = `電子取引データの訂正及び削除の防止に関する事務処理規程

（目的）
第１条　この規程は、電子計算機を使用して作成する国税関係帳簿書類の保存方法等の特例に関する法律（以下「法」という。）第７条に規定する電子取引に関して、正当な理由がない訂正及び削除の防止に関する事務処理を適正に行うことを目的とする。

（適用範囲）
第２条　この規程は、${formData.businessName || '自事業所'}（事業主：${formData.taxpayerName || '納税者'}）におけるすべての電子取引において受領し、又は交付した取引情報に係る電磁的記録の保存に適用する。

（管理責任者等）
第３条　電子取引に関する管理責任者は、${formData.taxpayerName || '事業主'}とする。
２　管理責任者は、電子取引データの真実性及び検索機能の確保並びに適正な保存に努めるものとする。

（取引データの保存）
第４条　取引先から受領し、又は取引先に交付した電子取引データ（PDF・電子領収書・電子請求書等）は、受領後遅滞なく確定申告支援クライアント（TaxPilot）に登録し、ファイル名、取引年月日、金額、取引先名称を記録するとともに、SHA-256暗号化ハッシュ値を付与して保管する。

（訂正及び削除の防止）
第５条　保存した電子取引データは、原則として訂正又は削除を行ってはならない。
２　やむを得ず電子取引データを訂正又は無効化する必要が生じた場合は、管理責任者の承認を得た上で、その理由及び経緯を記録した監査ログ（訂正・削除履歴）を保持しなければならない。

（検索機能の確保）
第６条　電子取引データは、取引年月日、取引金額、取引先名称の各項目で検索できる状態を維持し、税務職員による質問検査権に基づく提示要件に対応する。

付　則
この規程は、${formData.taxYear}年1月1日より施行する。
`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `電子取引データの訂正及び削除の防止に関する事務処理規程_${formData.taxpayerName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="px-6 py-6 lg:px-8 max-w-4xl mx-auto space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Settings className="w-5 h-5 text-slate-600" />
          設定
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          事業者情報、申告区分、AI解析方法、電帳法の事務処理規程、保存データを管理します。
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-sm">
          <FileCheck className="w-5 h-5 text-emerald-600" />
          <span className="font-bold">設定を正常に保存しました！</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. 事業所・納税者情報 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm border-b border-slate-100 pb-2">
            <Building className="w-4 h-4 text-emerald-600" />
            事業者・納税者情報
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">氏名（納税者名）</label>
              <input
                type="text"
                value={formData.taxpayerName}
                onChange={(e) => setFormData({ ...formData, taxpayerName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">屋号・事業所名</label>
              <input
                type="text"
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">業種・事業内容</label>
              <input
                type="text"
                value={formData.businessType}
                onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">所轄税務署</label>
              <input
                type="text"
                value={formData.taxOffice}
                onChange={(e) => setFormData({ ...formData, taxOffice: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">納税地住所</label>
              <input
                type="text"
                value={formData.taxpayerAddress}
                onChange={(e) => setFormData({ ...formData, taxpayerAddress: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. 申告区分・年度 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm border-b border-slate-100 pb-2">
            <FileCheck className="w-4 h-4 text-emerald-600" />
            申告区分 ＆ 対象年度
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">申告対象年度</label>
              <select
                value={formData.taxYear}
                onChange={(e) => setFormData({ ...formData, taxYear: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
              >
                <option value={2026}>令和8年分 (2026年)</option>
                <option value={2025}>令和7年分 (2025年)</option>
                <option value={2024}>令和6年分 (2024年)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">青色申告特別控除 / 白色申告</label>
              <select
                value={formData.taxReturnStyle}
                onChange={(e) =>
                  setFormData({ ...formData, taxReturnStyle: e.target.value as TaxReturnStyle })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
              >
                <option value="blue_65">
                  青色申告 65万円控除（複式簿記 ＋ e-Tax提出 / 電子帳簿保存）
                </option>
                <option value="blue_55">青色申告 55万円控除（複式簿記 ＋ 書面提出）</option>
                <option value="blue_10">青色申告 10万円控除（簡易簿記）</option>
                <option value="white">白色申告（収支内訳書作成）</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. AI解析エンジン */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm border-b border-slate-100 pb-2">
            <Key className="w-4 h-4 text-emerald-600" />
            AIレシート取込の解析方法
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              {
                id: 'claude_code' as const,
                title: 'Claude Code（おすすめ）',
                desc: 'このPCにログイン済みの Claude Code を裏で動かして解析します。APIキー不要（Claude のサブスク枠を使用）。',
              },
              {
                id: 'api' as const,
                title: 'Claude API',
                desc: 'Anthropic API キーで直接解析します（従量課金）。',
              },
            ].map((opt) => {
              const active = formData.aiEngine === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`p-3 rounded-xl border cursor-pointer transition ${
                    active ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <input
                      type="radio"
                      name="aiEngine"
                      checked={active}
                      onChange={() => setFormData({ ...formData, aiEngine: opt.id })}
                      className="accent-emerald-600"
                    />
                    {opt.title}
                  </div>
                  <p className="mt-1 text-slate-500 leading-relaxed">{opt.desc}</p>
                </label>
              );
            })}
          </div>

          {formData.aiEngine === 'api' && (
            <div className="text-xs space-y-2">
              <div className="flex items-center justify-between">
                <label className="block font-bold text-slate-600">Anthropic API Key</label>
                <a
                  href="https://platform.claude.com/settings/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1"
                >
                  APIキーを発行 <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <input
                type="password"
                placeholder="sk-ant-..."
                autoComplete="off"
                value={formData.claudeApiKey}
                onChange={(e) => setFormData({ ...formData, claudeApiKey: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 leading-relaxed">
                空欄の場合は環境変数
                <code className="mx-1 px-1 bg-slate-100 rounded">ANTHROPIC_API_KEY</code>
                を使用します。キーはこのPC内にのみ保存されます。
              </p>
            </div>
          )}
        </div>

        {/* 4. 電子帳簿保存法 事務処理規程 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              電子帳簿保存法 事務処理規程（国税庁様式）
            </div>
            <button
              type="button"
              onClick={handleDownloadDenchoRule}
              className="flex items-center gap-1 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              規程テキストを保存
            </button>
          </div>

          <div className="text-xs text-slate-600 leading-relaxed space-y-2">
            <p>
              電子取引データ（メール添付PDFやWebサイトからダウンロードした領収書・請求書等）の保存にあたり、
              <strong>「訂正及び削除の防止に関する事務処理規程」</strong>
              を作成・備え付けておくことで、高価なタイムスタンプ付与要件に代えて法定要件をクリアできます。
            </p>
            <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-[11px] text-indigo-900">
              ✔ 本クライアントは暗号学的改ざん検知（SHA-256）と訂正削除履歴（監査ログ）を自動生成しています。
              上のボタンから規程ファイルをダウンロードし、事業所で保管してください。
            </div>
          </div>
        </div>

        {/* 保存ボタン */}
        <div className="flex justify-end sticky bottom-4">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            設定を保存する
          </button>
        </div>
      </form>

      {/* 5. データ初期化 */}
      <div className="bg-white p-6 rounded-2xl border border-rose-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
            <Trash2 className="w-4 h-4" />
            保存データの初期化
          </div>
          <p className="text-xs text-slate-500 mt-1">
            仕訳・電帳法書類・給与所得・設定・CSVルールをすべて削除して初期状態に戻します。元に戻せません。
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="px-4 py-2 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-sm font-bold rounded-xl cursor-pointer"
        >
          すべて初期化
        </button>
      </div>
    </div>
  );
};
