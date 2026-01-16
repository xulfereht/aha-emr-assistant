import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore, useSessionStore } from '../stores';
import { AppState } from '../types';
import EmrChartDisplay from './EmrChartDisplay';
import PatientHandoutDisplay from './PatientHandoutDisplay';
import ConsultationReportDisplay from './ConsultationReportDisplay';
import NoteFeedbackDisplay from './NoteFeedbackDisplay';
import { useProfileStore } from '../stores/useProfileStore';
import { DocumentMagnifyingGlassIcon, LightBulbIcon, ChartBarIcon, DocumentTextIcon, SpinnerIcon, WandIcon } from './icons';


type Tab = 'emr' | 'handout' | 'consultationReport' | 'noteFeedback';

const ResultsDisplay: React.FC = () => {
    const { appState } = useAppStore();
    const { 
        sessionType, patientInfo, soapNote, patientHandout, consultationReport, noteFeedback,
        autoSaveSession, generateConsultationReport, generateNoteFeedback,
        currentSessionId,
        refineHandout, isRefiningHandout, refineHandoutError
    } = useSessionStore();

    const [activeTab, setActiveTab] = useState<Tab>('emr');
    
    useEffect(() => {
        if (appState === AppState.ANALYZING_REPORT) setActiveTab('consultationReport');
        else if (appState === AppState.ANALYZING_FEEDBACK) setActiveTab('noteFeedback');
    }, [appState]);

    const handleRefineHandout = async (request: string) => {
        await refineHandout(request, 'patient');
    };

    const isReportLoading = appState === AppState.ANALYZING_REPORT;
    const isFeedbackLoading = appState === AppState.ANALYZING_FEEDBACK;

    if (!soapNote) {
        return (
            <div className="text-center py-12 text-muted-foreground">
                <p>이전 단계에서 최종 EMR 생성을 완료하면 결과가 여기에 표시됩니다.</p>
            </div>
        );
    }
    
    const tabs: { id: Tab; label: string; icon: React.FC<{className?: string}>, content: React.ReactNode; isVisible: boolean; action?: () => void; isLoading?: boolean; }[] = [
        { id: 'emr', label: 'EMR 차트', icon: DocumentTextIcon, content: <EmrChartDisplay sessionId={currentSessionId} patientInfo={patientInfo!} soapNote={soapNote} sessionType={sessionType!} />, isVisible: !!soapNote },
        { id: 'handout', label: '환자 안내문', icon: DocumentTextIcon, content: <PatientHandoutDisplay handout={patientHandout} onSave={autoSaveSession} onRefine={handleRefineHandout} isRefining={isRefiningHandout} error={refineHandoutError} handoutType="patient" />, isVisible: !!patientHandout },
        { id: 'consultationReport', label: '상담 품질 분석', icon: ChartBarIcon, content: <ConsultationReportDisplay report={consultationReport} isLoading={isReportLoading} />, isVisible: sessionType === '초진', action: generateConsultationReport, isLoading: isReportLoading },
        { id: 'noteFeedback', label: '차팅 완성도 분석', icon: LightBulbIcon, content: <NoteFeedbackDisplay feedback={noteFeedback} isLoading={isFeedbackLoading} />, isVisible: sessionType === '초진', action: generateNoteFeedback, isLoading: isFeedbackLoading },
    ];

    return (
        <div className="space-y-6">
            <div className="border-b border-border flex items-center justify-between">
                <div className="flex space-x-1" role="tablist" aria-orientation="horizontal">
                    {tabs.filter(t => t.isVisible).map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-4 py-3 font-semibold border-b-2 transition-colors focus:outline-none ${
                                activeTab === tab.id 
                                ? 'border-primary text-primary' 
                                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                            }`}
                            role="tab"
                            aria-selected={activeTab === tab.id}
                        >
                            <tab.icon className="w-5 h-5" />
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    {tabs.filter(t => t.isVisible && t.action).map(tab => {
                        let showButton = false;
                        if (tab.id === 'consultationReport' && !consultationReport) {
                            showButton = true;
                        } else if (tab.id === 'noteFeedback' && !noteFeedback) {
                            showButton = true;
                        }

                        if (showButton) {
                            return (
                                <button
                                    key={`action-${tab.id}`}
                                    onClick={() => tab.action && tab.action()}
                                    disabled={tab.isLoading}
                                    className="flex items-center gap-2 px-3 py-2 text-sm font-semibold bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 disabled:bg-muted"
                                >
                                    {tab.isLoading ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : <WandIcon className="w-4 h-4" />}
                                    {tab.label} 생성
                                </button>
                            )
                        }
                        return null;
                    })}
                </div>
            </div>
            
            <div className="min-h-[60vh]">
                {tabs.map(tab => (
                    <div key={tab.id} className={activeTab === tab.id ? 'block' : 'hidden'} role="tabpanel">
                        {tab.content}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ResultsDisplay;