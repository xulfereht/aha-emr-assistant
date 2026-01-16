import React, { useEffect } from 'react';
import { useAppStore, useProfileStore, useUsageStore } from './stores';
import { AppView } from './types';
import { Header } from './components/Header';
import PatientDashboard from './components/PatientDashboard';
import PatientDetailView from './components/PatientDetailView';
import { SessionWorkflow } from './components/SessionWorkflow';
import ProfileSettingsModal from './components/ProfileSettingsModal';
import PatientFormModal from './components/PatientFormModal';
import Sidebar from './components/Sidebar';
import StatusBar from './components/StatusBar';
import NotificationSystem from './components/NotificationSystem';
import ThemeManager from './components/ThemeManager';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import SessionExplorer from './components/SessionExplorer';

const App: React.FC = () => {
  const { view } = useAppStore();
  const { loadProfile } = useProfileStore();
  const { loadUsage } = useUsageStore();

  useEffect(() => {
    loadProfile();
    loadUsage();
  }, [loadProfile, loadUsage]);
  
  const renderContent = () => {
    switch (view) {
      case AppView.DASHBOARD:
        return <PatientDashboard />;
      case AppView.PATIENT_CHART:
        return <PatientDetailView />;
      case AppView.SESSION_WORKFLOW:
        return <SessionWorkflow />;
      case AppView.ANALYTICS:
        return <AnalyticsDashboard />;
      case AppView.SESSION_EXPLORER:
        return <SessionExplorer />;
      default:
        return <div className="text-center p-8">로딩 중...</div>;
    }
  };

  return (
    <ThemeManager>
        <div className="flex h-screen bg-background text-foreground font-sans">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
            <Header />
            <main className="flex-1 overflow-y-auto p-4 md:p-8">
                <div className="max-w-screen-xl mx-auto">
                    <div className="bg-surface rounded-2xl shadow-lg border border-border p-6 md:p-8">
                    {renderContent()}
                    </div>
                </div>
                <footer id="app-footer" className="text-center text-muted-foreground mt-8 text-sm no-print">
                    <p>&copy; {new Date().getFullYear()} AHA EMR Assistant. All rights reserved.</p>
                    <p className="mt-1">
                        Powered by <a href="https://aimo.liveklass.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">AIMO</a>
                    </p>
                    <p className="mt-1">본 서비스는 문서화 보조 도구이며, 임상 의사결정을 대체할 수 없습니다.</p>
                </footer>
            </main>
        </div>
        
        <ProfileSettingsModal />
        <PatientFormModal />
        <StatusBar />
        <NotificationSystem />
        </div>
    </ThemeManager>
  );
};

export default App;