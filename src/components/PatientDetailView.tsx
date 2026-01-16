import React, { useState, useCallback, useMemo } from 'react';
import type { SessionData } from '../types';
import { usePatientStore, useSessionStore, useAppStore } from '../stores';
import { UserCircleIcon, PencilSquareIcon, TrashIcon, ChevronLeftIcon, RefreshIcon, DocumentTextIcon, SpinnerIcon, DocumentPlusIcon } from './icons';
import FollowUpModal from './FollowUpModal';
import PastRecordModal from './PastRecordModal';

declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

const sessionTypeColors: Record<string, string> = {
    '초진': 'bg-blue-100 text-blue-800 border-blue-200',
    '재진': 'bg-green-100 text-green-800 border-green-200',
    '처방': 'bg-purple-100 text-purple-800 border-purple-200',
    '기록': 'bg-slate-100 text-slate-800 border-slate-200',
};

const PatientDetailView: React.FC = () => {
    const { selectedPatient, unselectPatient, deletePatient, updatePatientBriefing } = usePatientStore();
    const { 
        patientSessions, 
        startNewSession,
        startPrescriptionSession,
        loadSession, 
        deleteSession,
    } = useSessionStore();

    const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
    const [isPastRecordModalOpen, setIsPastRecordModalOpen] = useState(false);
    const [isBriefingLoading, setIsBriefingLoading] = useState(false);
    const [briefingError, setBriefingError] = useState<string | null>(null);

    const patient = selectedPatient;
    const sessions = patientSessions;

    const lastClinicalSession = useMemo(() => 
        sessions.find(s => s.soapNote && (s.sessionType === '초진' || s.sessionType === '재진'))
    , [sessions]);
    
    const hasInitialConsultation = useMemo(() => 
        sessions.some(s => s.sessionType === '초진')
    , [sessions]);
    
    const handleRefreshBriefing = useCallback(async () => {
        if (!patient) return;
        setIsBriefingLoading(true);
        setBriefingError(null);
        await updatePatientBriefing(patient);
        setIsBriefingLoading(false);
    }, [patient, updatePatientBriefing]);

    const briefingHtml = useMemo(() => {
        if (!patient?.briefing || !window.marked) return '';
        return window.marked.parse(patient.briefing, { breaks: true });
    }, [patient?.briefing]);

    const handleStartNewSession = () => {
        if (patient) {
            startNewSession(patient, '');
        }
    }

    const handleDeletePatient = () => {
        if (patient) {
            deletePatient(patient.id);
        }
    }

    const handleDeleteSession = (sessionId: number) => {
        if (window.confirm('정말로 이 진료 기록을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            deleteSession(sessionId);
        }
    };
    
    const renderActionButtons = () => {
        if (!hasInitialConsultation) {
            return (
                <button
                    onClick={handleStartNewSession}
                    className="w-full flex items-center justify-center p-4 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors text-lg"
                >
                    <PencilSquareIcon className="w-6 h-6 mr-3" />
                    초진 기록 시작
                </button>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                    onClick={() => setIsFollowUpModalOpen(true)}
                    disabled={!lastClinicalSession}
                    className="w-full flex items-center justify-center p-4 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:bg-muted disabled:cursor-not-allowed"
                >
                    <PencilSquareIcon className="w-5 h-5 mr-2" />
                    재진 기록 (간편)
                </button>
                <button
                    onClick={startPrescriptionSession}
                    className="w-full flex items-center justify-center p-4 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90 transition-colors"
                >
                    <DocumentTextIcon className="w-5 h-5 mr-2" />
                    처방 기록
                </button>
                <button
                    onClick={handleStartNewSession}
                    title="환자의 다른 증상에 대해 새로운 상세 진료를 시작합니다."
                    className="w-full flex items-center justify-center p-4 bg-background border border-border text-foreground font-bold rounded-lg hover:bg-accent transition-colors"
                >
                    <RefreshIcon className="w-5 h-5 mr-2" />
                    새 진료 (상세)
                </button>
            </div>
        );
    };

    if (!patient) return (
        <div className="text-center py-12 text-muted-foreground">환자 정보를 불러오는 중...</div>
    );

    return (
        <div className="space-y-8">
             <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <UserCircleIcon className="w-12 h-12 text-muted flex-shrink-0" />
                    <div>
                        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                            {patient.name}
                            {patient.chartNumber && <span className="text-xl font-mono text-muted-foreground">({patient.chartNumber})</span>}
                        </h1>
                        <p className="text-muted-foreground mt-1">{patient.dob} ({patient.gender === 'male' ? '남성' : '여성'})</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                        onClick={handleDeletePatient}
                        className="flex items-center px-3 py-2 bg-destructive-subtle text-destructive-strong text-sm font-semibold rounded-md hover:bg-destructive-subtle/80 transition-colors"
                    >
                        <TrashIcon className="w-4 h-4 mr-2" />
                        환자 삭제
                    </button>
                    <button
                        onClick={unselectPatient}
                        className="flex items-center px-3 py-2 bg-background border border-border text-foreground text-sm font-semibold rounded-md hover:bg-accent transition-colors"
                    >
                        <ChevronLeftIcon className="w-4 h-4 mr-2" />
                        목록으로
                    </button>
                </div>
            </div>

            <div className="p-4 bg-accent/50 rounded-lg border border-border">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-foreground">AI 환자 브리핑</h3>
                    <button 
                        onClick={handleRefreshBriefing}
                        disabled={isBriefingLoading}
                        className="p-1.5 rounded-full hover:bg-background text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                        {isBriefingLoading ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : <RefreshIcon className="w-4 h-4" />}
                    </button>
                </div>
                {briefingError && <p className="text-sm text-destructive">{briefingError}</p>}
                {patient.briefing ? (
                    <div className="prose-custom text-sm" dangerouslySetInnerHTML={{ __html: briefingHtml }} />
                ) : (
                    <p className="text-sm text-muted-foreground">이 환자에 대한 AI 브리핑이 아직 생성되지 않았습니다. 첫 진료 기록을 완료하면 자동으로 생성됩니다.</p>
                )}
            </div>
            
            <div>
                <h2 className="text-xl font-bold text-foreground mb-4">진료 시작</h2>
                {renderActionButtons()}
            </div>

            <div>
                 <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-foreground">진료 기록</h2>
                    <button
                        onClick={() => setIsPastRecordModalOpen(true)}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold bg-background text-foreground rounded-md border border-border hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                    >
                        <DocumentPlusIcon className="w-4 h-4" />
                        과거 기록 추가
                    </button>
                </div>
                {sessions.length > 0 ? (
                    <ul className="space-y-3">
                        {sessions.map(session => {
                            const sessionType = session.sessionType || '기록';
                            const typeColor = sessionTypeColors[sessionType] || sessionTypeColors['기록'];
                            return (
                                <li key={session.id} className="bg-surface border border-border rounded-lg transition-shadow hover:shadow-md">
                                    <div className="flex items-start justify-between p-4">
                                        <button 
                                            onClick={() => loadSession(session)} 
                                            className="flex-grow text-left focus:outline-none group pr-4"
                                            aria-label={`View session from ${new Date(session.id).toLocaleString()}`}
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
                                                <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${typeColor}`}>{sessionType}</span>
                                                <p className="font-semibold text-muted-foreground group-hover:text-primary transition-colors mt-1 sm:mt-0">{new Date(session.id).toLocaleString()}</p>
                                            </div>
                                            <p className="text-base text-foreground mt-2">{session.summary || '요약 정보 없음'}</p>
                                        </button>
                                        <div className="flex-shrink-0">
                                            <button
                                                onClick={() => handleDeleteSession(session.id)}
                                                className="p-2 text-muted-foreground hover:bg-destructive-subtle hover:text-destructive-strong rounded-full transition-colors"
                                                aria-label={`Delete session from ${new Date(session.id).toLocaleString()}`}
                                            >
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="text-center py-8 text-muted-foreground">이 환자에 대한 진료 기록이 없습니다.</div>
                )}
            </div>
            
            {lastClinicalSession && (
                <FollowUpModal
                    isOpen={isFollowUpModalOpen}
                    onClose={() => setIsFollowUpModalOpen(false)}
                    lastSession={lastClinicalSession}
                />
            )}
            
            <PastRecordModal
                isOpen={isPastRecordModalOpen}
                onClose={() => setIsPastRecordModalOpen(false)}
            />
        </div>
    );
};

export default PatientDetailView;