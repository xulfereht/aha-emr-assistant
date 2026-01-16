import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useSessionStore, usePatientStore, useAppStore } from '../stores';
import type { ChatMessage, SessionData } from '../types';
import { SpinnerIcon, WandIcon, ChevronDownIcon } from './icons';


declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

const ChatMessageBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
    const isModel = message.role === 'model';
    const contentHtml = useMemo(() => window.marked.parse(message.content, { breaks: true }), [message.content]);

    return (
        <div className={`flex w-full ${isModel ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-xl p-3 rounded-lg shadow-sm ${isModel ? 'bg-background border border-border' : 'bg-primary-subtle text-primary-strong'}`}>
                <div className="prose-custom text-sm" dangerouslySetInnerHTML={{ __html: contentHtml }} />
            </div>
        </div>
    );
};

interface PreviousPrescriptionCardProps {
    session: SessionData;
    isExpanded: boolean;
    onToggle: () => void;
}

const PreviousPrescriptionCard: React.FC<PreviousPrescriptionCardProps> = ({ session, isExpanded, onToggle }) => {
    if (!session.prescriptionDetails) return null;

    const clinicianNoteHtml = useMemo(() => {
        if (!session.clinicianNote) return null;
        return window.marked?.parse(session.clinicianNote, { breaks: true });
    }, [session.clinicianNote]);

    return (
        <li className="bg-background rounded-md border border-border text-sm transition-shadow hover:shadow-sm">
            <button onClick={onToggle} className="w-full flex justify-between items-center p-3 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-ring rounded-md">
                <div>
                    <p className="font-semibold text-foreground">
                        {session.prescriptionDetails.name} 
                        <span className="text-xs font-normal text-muted-foreground ml-2">
                            {new Date(session.id).toLocaleDateString()}
                        </span>
                    </p>
                    <p className="text-muted-foreground mt-1">{session.prescriptionDetails.intent}</p>
                </div>
                <ChevronDownIcon className={`w-5 h-5 text-muted-foreground transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
            {isExpanded && (
                <div className="p-4 border-t border-border space-y-4 animate-fade-in">
                    <div>
                        <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">처방 구성</h5>
                        <div className="overflow-x-auto border border-border rounded-md">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-accent/50">
                                    <tr>
                                        <th className="px-3 py-1.5 font-medium">약재</th>
                                        <th className="px-3 py-1.5 text-right font-medium">용량</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {session.prescriptionDetails.composition.map((herb, index) => (
                                        <tr key={index} className="border-t border-border">
                                            <td className="px-3 py-1.5">{herb.name}</td>
                                            <td className="px-3 py-1.5 text-right">{herb.dosage}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {clinicianNoteHtml && (
                         <div>
                            <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">임상 노트</h5>
                            <div className="prose-custom max-w-none text-sm p-3 bg-accent/20 rounded-md" dangerouslySetInnerHTML={{ __html: clinicianNoteHtml }} />
                        </div>
                    )}
                </div>
            )}
        </li>
    );
};

export const PrescriptionStep: React.FC = () => {
    const { selectedPatient } = usePatientStore();
    const { appState } = useAppStore();
    const { 
        patientSessions,
        currentSessionId,
        prescriptionChatHistory, 
        isPrescriptionChatLoading,
        finalizablePrescriptionPlan,
        startPrescriptionChat, 
        sendPrescriptionChatMessage,
        confirmAndGeneratePrescriptionDocs,
    } = useSessionStore();
    
    const [patientResponseMemo, setPatientResponseMemo] = useState('');
    const [userInput, setUserInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [expandedPrescriptionId, setExpandedPrescriptionId] = useState<number | null>(null);
    
    const patientBriefingHtml = useMemo(() => {
        if (!selectedPatient?.briefing || !window.marked) return '';
        return window.marked.parse(selectedPatient.briefing, { breaks: true });
    }, [selectedPatient?.briefing]);

    const previousPrescriptions = useMemo(() => 
        patientSessions.filter(s => currentSessionId && s.id < currentSessionId && s.sessionType === '처방' && s.prescriptionDetails)
    , [patientSessions, currentSessionId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [prescriptionChatHistory, isPrescriptionChatLoading]);
    
    const handleStartDiscussion = useCallback(() => {
        startPrescriptionChat(patientResponseMemo);
    }, [startPrescriptionChat, patientResponseMemo]);
    
    const handleSendMessage = useCallback(() => {
        if (!userInput.trim()) return;
        sendPrescriptionChatMessage(userInput);
        setUserInput('');
    }, [userInput, sendPrescriptionChatMessage]);

    if (!selectedPatient) {
        return <div className="text-center text-muted-foreground p-8">환자 정보가 로드되지 않았습니다.</div>;
    }
  
    const isGeneratingFinalDocs = appState === 'ANALYZING_FINAL';
  
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-[70vh]">
            {/* Left Column: Context */}
            <div className="lg:col-span-1 h-full overflow-y-auto pr-4 border-r border-border space-y-4">
                 <h3 className="text-xl font-bold text-foreground">환자 히스토리</h3>
                 {patientBriefingHtml && (
                    <div className="p-3 bg-accent/50 rounded-md">
                        <h4 className="font-semibold text-foreground mb-2">AI 환자 브리핑</h4>
                        <div className="prose-custom text-sm" dangerouslySetInnerHTML={{ __html: patientBriefingHtml }} />
                    </div>
                 )}
                 <div>
                    <h4 className="font-semibold text-foreground mb-2">이전 처방 기록</h4>
                    {previousPrescriptions.length > 0 ? (
                        <ul className="space-y-2">
                            {previousPrescriptions.map(s => 
                                <PreviousPrescriptionCard 
                                    key={s.id} 
                                    session={s} 
                                    isExpanded={expandedPrescriptionId === s.id}
                                    onToggle={() => setExpandedPrescriptionId(prev => prev === s.id ? null : s.id)}
                                />
                            )}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground p-3 bg-background rounded-md">이전 처방 기록이 없습니다.</p>
                    )}
                 </div>
            </div>

            {/* Right Column: Chat */}
            <div className="lg:col-span-2 h-full flex flex-col">
                <h3 className="text-xl font-bold text-foreground mb-4 flex-shrink-0">AI 처방 논의</h3>
                {prescriptionChatHistory.length === 0 && isPrescriptionChatLoading ? (
                    <div className="flex-grow flex flex-col justify-center items-center text-center p-4 bg-accent/50 rounded-lg border border-border">
                        <SpinnerIcon className="w-10 h-10 text-primary animate-spin" />
                        <p className="mt-4 text-lg font-semibold text-foreground">AI 1차 처방 제안 준비 중</p>
                        <p className="mt-2 text-muted-foreground">환자의 전체 기록을 바탕으로 최적의 처방을 분석하고 있습니다...</p>
                    </div>
                ) : prescriptionChatHistory.length === 0 && !isPrescriptionChatLoading ? (
                    <div className="flex-grow flex flex-col justify-center items-center text-center p-4 bg-accent/50 rounded-lg border border-border space-y-4">
                        <div className="w-full max-w-md">
                          <p className="font-semibold text-foreground mb-2 text-left text-sm">환자 최근 반응 및 경과 (선택)</p>
                          <textarea 
                              value={patientResponseMemo} 
                              onChange={e => setPatientResponseMemo(e.target.value)} 
                              rows={4} 
                              className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" 
                              placeholder="재처방인 경우, 이전 처방에 대한 환자의 반응이나 현재 상태 변화를 입력하세요."
                          />
                        </div>
                        <button onClick={handleStartDiscussion} className="w-full max-w-md mt-4 flex items-center justify-center px-4 py-3 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90">
                            <WandIcon className="w-5 h-5 mr-2"/>AI 1차 처방 제안받기
                        </button>
                    </div>
                ) : (
                    <div className="flex-grow flex flex-col overflow-hidden">
                        <div className="flex-grow space-y-4 overflow-y-auto p-4 bg-accent/50 rounded-lg border border-border">
                            {prescriptionChatHistory.map((msg, idx) => <ChatMessageBubble key={idx} message={msg} />)}
                            {isPrescriptionChatLoading && <div className="flex justify-start w-full"><div className="p-3 rounded-lg bg-background border border-border"><SpinnerIcon className="w-6 h-6 animate-spin text-primary"/></div></div>}
                            <div ref={messagesEndRef} />
                        </div>

                        <div className="mt-4 flex flex-col gap-2 flex-shrink-0">
                            {finalizablePrescriptionPlan && (
                                <button onClick={confirmAndGeneratePrescriptionDocs} disabled={isGeneratingFinalDocs} className="w-full flex items-center justify-center px-4 py-3 bg-success text-success-foreground font-bold rounded-lg hover:bg-success/90 disabled:bg-muted">
                                    {isGeneratingFinalDocs ? <><SpinnerIcon className="w-5 h-5 mr-2 animate-spin"/> 생성 중...</> : <><WandIcon className="w-5 h-5 mr-2" /> 처방 확정 및 문서 생성</>}
                                </button>
                            )}
                            <div className="flex gap-2">
                                <input 
                                    type="text"
                                    value={userInput}
                                    onChange={e => setUserInput(e.target.value)}
                                    onKeyPress={e => e.key === 'Enter' && !isPrescriptionChatLoading && handleSendMessage()}
                                    placeholder={finalizablePrescriptionPlan ? "추가 수정 요청..." : "AI에게 메시지 보내기..."}
                                    className="flex-grow p-3 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                                    disabled={isPrescriptionChatLoading || isGeneratingFinalDocs}
                                />
                                <button onClick={handleSendMessage} disabled={isPrescriptionChatLoading || isGeneratingFinalDocs || !userInput.trim()} className="px-6 py-3 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 disabled:bg-muted">
                                    전송
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};