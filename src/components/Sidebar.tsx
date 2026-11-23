import React from 'react';
import {
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  BookOpen,
  FileSpreadsheet,
  Briefcase,
  FileText,
  Settings,
  Scale,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'ai_receipt'
  | 'dencho'
  | 'journal'
  | 'csv_import'
  | 'salary'
  | 'tax_return'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  taxYear: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, taxYear }) => {
  const menuItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'dashboard',
      label: 'ダッシュボード',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      id: 'ai_receipt',
      label: 'AIレシート取込',
      icon: <Sparkles className="w-5 h-5 text-emerald-500" />,
    },
    {
      id: 'dencho',
      label: '電帳法書類',
      icon: <ShieldCheck className="w-5 h-5 text-indigo-500" />,
    },
    {
      id: 'journal',
      label: '仕訳帳',
      icon: <BookOpen className="w-5 h-5" />,
    },
    {
      id: 'csv_import',
      label: 'CSV取込',
      icon: <FileSpreadsheet className="w-5 h-5" />,
    },
    {
      id: 'salary',
      label: '給与所得',
      icon: <Briefcase className="w-5 h-5 text-amber-500" />,
    },
    {
      id: 'tax_return',
      label: '決算書・申告書',
      icon: <Scale className="w-5 h-5 text-blue-500" />,
      badge: 'e-Tax',
    },
    {
      id: 'settings',
      label: '設定',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  return (
    <aside className="w-56 bg-white border-r border-slate-200 flex flex-col h-screen select-none shrink-0">
      {/* アプリロゴヘッダー */}
      <div className="p-5 border-b border-slate-100 flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
          <FileText className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-slate-800 text-lg leading-tight tracking-tight">TaxPilot</h1>
          <p className="text-xs text-slate-400 font-medium">確定申告支援クライアント</p>
        </div>
      </div>

      {/* 年度バッジ */}
      <div className="px-5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-500 font-medium">対象年度</span>
        <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
          {taxYear}年分（R{taxYear - 2018}）
        </span>
      </div>

      {/* メニューリスト */}
      <nav className="p-3 flex-1 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className={isActive ? 'text-emerald-600' : 'text-slate-400'}>{item.icon}</span>
                <span className="whitespace-nowrap">{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                    isActive
                      ? 'bg-emerald-200 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* フッター情報 */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-400 space-y-1">
        <div className="flex items-center justify-between font-medium text-slate-500">
          <span>電子帳簿保存法</span>
          <span className="text-emerald-600 flex items-center gap-1 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            準拠モード稼働中
          </span>
        </div>
        <p className="text-[11px] leading-relaxed">スキャナ保存・電子取引データ真実性確保</p>
      </div>
    </aside>
  );
};
