import React, { useState, useEffect, useMemo } from 'react';
import { NavTab, Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { AiReceiptView } from './components/AiReceiptView';
import { DenchoStorageView } from './components/DenchoStorageView';
import { JournalView } from './components/JournalView';
import { CsvImportView } from './components/CsvImportView';
import { SalaryIncomeView } from './components/SalaryIncomeView';
import { TaxReturnView } from './components/TaxReturnView';
import { SettingsView } from './components/SettingsView';
import { StorageService } from './services/storage';
import { calculateTaxes } from './services/taxCalculator';
import { AppSettings, DenchoDocument, JournalEntry, SalaryIncome } from './types';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(() => StorageService.getSettings());
  const [entries, setEntries] = useState<JournalEntry[]>(() => StorageService.getEntries());
  const [documents, setDocuments] = useState<DenchoDocument[]>(() => StorageService.getDocuments());
  const [salaryIncomes, setSalaryIncomes] = useState<SalaryIncome[]>(() =>
    StorageService.getSalaryIncomes()
  );

  // 税額計算のリアルタイム再計算
  const taxResult = useMemo(() => {
    return calculateTaxes(entries, salaryIncomes, settings);
  }, [entries, salaryIncomes, settings]);

  // 仕訳・書類・給与・設定更新ハンドラ
  const refreshEntries = () => setEntries(StorageService.getEntries());
  const refreshDocuments = () => setDocuments(StorageService.getDocuments());
  const refreshSalary = () => setSalaryIncomes(StorageService.getSalaryIncomes());
  const refreshSettings = (updated: AppSettings) => setSettings(updated);

  const [settingsVersion, setSettingsVersion] = useState(0);
  const handleDataReset = () => {
    setSettings(StorageService.getSettings());
    refreshEntries();
    refreshDocuments();
    refreshSalary();
    setSettingsVersion((v) => v + 1);
    setCurrentTab('dashboard');
  };

  const handleEntryAdded = (newEntry: JournalEntry, newDoc: DenchoDocument) => {
    refreshEntries();
    refreshDocuments();
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* 左サイドバー */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        taxYear={settings.taxYear}
      />

      {/* メインコンテンツエリア */}
      <main className="flex-1 overflow-y-auto">
        {currentTab === 'dashboard' && (
          <Dashboard
            taxResult={taxResult}
            entries={entries}
            documents={documents}
            salaryIncomes={salaryIncomes}
            settings={settings}
            onNavigate={setCurrentTab}
          />
        )}

        {currentTab === 'ai_receipt' && (
          <AiReceiptView settings={settings} onEntryAdded={handleEntryAdded} />
        )}

        {currentTab === 'dencho' && (
          <DenchoStorageView documents={documents} onDocumentUpdated={refreshDocuments} />
        )}

        {currentTab === 'journal' && (
          <JournalView entries={entries} onEntriesUpdated={refreshEntries} />
        )}

        {currentTab === 'csv_import' && (
          <CsvImportView
            onImportComplete={() => {
              refreshEntries();
            }}
          />
        )}

        {currentTab === 'salary' && (
          <SalaryIncomeView
            salaryIncomes={salaryIncomes}
            taxResult={taxResult}
            onSalaryUpdated={refreshSalary}
          />
        )}

        {currentTab === 'tax_return' && (
          <TaxReturnView
            entries={entries}
            salaryIncomes={salaryIncomes}
            taxResult={taxResult}
            settings={settings}
            onSettingsUpdated={() => setSettings(StorageService.getSettings())}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsView
            key={settingsVersion}
            settings={settings}
            onSettingsSaved={refreshSettings}
            onDataReset={handleDataReset}
          />
        )}
      </main>
    </div>
  );
};

export default App;
