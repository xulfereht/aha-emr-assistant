import React from 'react';
import { SaveIcon, RefreshIcon, UserCircleIcon } from './icons';
import { AppView } from '../types';
import { useAppStore, usePatientStore, useSessionStore } from '../stores';

export const Header: React.FC = () => {
  const { view, openPatientFormModal, openProfileModal } = useAppStore();
  const { unselectPatient } = usePatientStore.getState();
  const { saveCurrentSession, soapNote, transcript, audioBlob, images } = useSessionStore();
  
  const isDashboard = view === AppView.DASHBOARD;
  
  const canSave = view === AppView.SESSION_WORKFLOW && (
    (soapNote && Object.keys(soapNote.plan || {}).length > 0) || 
    (transcript && transcript.trim().length > 0) || 
    audioBlob !== null || 
    (images && images.length > 0)
  );

  const handleNewSessionClick = () => {
    if (isDashboard) {
      openPatientFormModal();
    } else {
      unselectPatient();
    }
  };
  
  return (
    <header id="app-header" className="bg-surface/80 backdrop-blur-lg border-b border-border sticky top-0 z-20 flex-shrink-0 no-print">
      <div className="container mx-auto px-4 md:px-8 py-3 flex justify-between items-center gap-4">
        {/* Left Section */}
        <div>
           <h1 className="text-xl font-bold text-foreground">
              {isDashboard ? '환자 대시보드' : '진료 기록'}
           </h1>
        </div>

        {/* Right Section: Action Buttons */}
        <div className="flex items-center space-x-2 md:space-x-3">
            {view === AppView.SESSION_WORKFLOW && (
                <button 
                    onClick={saveCurrentSession}
                    disabled={!canSave}
                    className="flex items-center px-3 py-2 bg-background text-foreground text-sm font-semibold rounded-md border border-border hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label="Save current session"
                >
                    <SaveIcon className="w-4 h-4 mr-2" />
                    <span className="hidden md:inline">현재 기록 저장</span>
                </button>
            )}
             <button 
                onClick={handleNewSessionClick} 
                className="flex items-center px-3 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-md hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                aria-label={isDashboard ? 'Register new patient' : 'Start new session'}
            >
                <RefreshIcon className="w-4 h-4 mr-2" />
                <span className="hidden md:inline">{isDashboard ? '새 환자 등록' : '새 진료 시작'}</span>
            </button>
            <div className="w-px h-6 bg-border mx-1 hidden sm:block"></div>
            <button
                onClick={openProfileModal}
                className="p-2 rounded-full text-muted-foreground hover:bg-accent hover:text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                aria-label="프로필 설정 열기"
            >
                <UserCircleIcon className="w-6 h-6" />
            </button>
        </div>
      </div>
    </header>
  );
};
