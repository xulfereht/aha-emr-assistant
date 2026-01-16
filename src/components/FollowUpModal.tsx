import React, { useState, useCallback, useMemo, useEffect } from 'react';
import type { SoapNote, SessionData } from '../types';
import { useSessionStore, usePatientStore, useProfileStore } from '../stores';
import { generateFollowUpNote } from '../services/geminiService';
import { SpinnerIcon, WandIcon } from './icons';
import EmrChartDisplay from './EmrChartDisplay';

interface FollowUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  lastSession: SessionData;
}

const FollowUpModal: React.FC<FollowUpModalProps> = ({ isOpen, onClose, lastSession }) => {
  const { selectedPatient } = usePatientStore();
  const { userProfile } = useProfileStore();
  const { saveFollowUpNote } = useSessionStore();
  
  const [sessionDate, setSessionDate] = useState(new Date());
  const [progressMemo, setProgressMemo] = useState('');
  const [planMemo, setPlanMemo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [newSoapNote, setNewSoapNote] = useState<SoapNote | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      setSessionDate(new Date());
      setProgressMemo('');
      setPlanMemo('');
      setNewSoapNote(null);
      setIsLoading(false);
    }
  }, [isOpen]);

  const handleGenerateNote = useCallback(async () => {
    if (!selectedPatient || !lastSession.soapNote || (!progressMemo.trim() && !planMemo.trim())) return;
    setIsLoading(true);
    setNewSoapNote(null);
    try {
        const controller = new AbortController();
        const generatedNote = await generateFollowUpNote(lastSession.soapNote, progressMemo, planMemo, selectedPatient, userProfile, controller.signal);
        setNewSoapNote(generatedNote);
    } catch (e) {
        alert("AI 노트 생성에 실패했습니다.");
    } finally {
        setIsLoading(false);
    }
  }, [selectedPatient, lastSession.soapNote, progressMemo, planMemo, userProfile]);

  const handleSave = () => {
    let noteToSave = newSoapNote;
    if (!noteToSave && (progressMemo.trim() || planMemo.trim())) {
        if (!lastSession.soapNote) return; 
        
        const manualNote: SoapNote = JSON.parse(JSON.stringify(lastSession.soapNote));
        
        if (progressMemo.trim()) {
            manualNote.subjective.hpi = progressMemo.trim();
        }
        
        if (planMemo.trim()) {
            manualNote.plan = { ...manualNote.plan, treatment: planMemo.trim() };
        }
        noteToSave = manualNote;
    }

    if (!noteToSave) return;

    const combinedMemo = `[재진 경과]\n${progressMemo}\n\n[치료 계획]\n${planMemo}`;
    saveFollowUpNote(noteToSave, combinedMemo, sessionDate.getTime());
    onClose();
  };
  
  const handleLoadPreviousPlan = () => {
      if (lastSession.soapNote?.plan) {
          const prevPlanText = Object.values(lastSession.soapNote.plan).filter(Boolean).join('\n');
          setPlanMemo(prev => prev ? `${prev}\n${prevPlanText}` : prevPlanText);
      }
  };
  
  const canLoadPreviousPlan = useMemo(() => {
    // FIX: Add a type check for 'val' to ensure it's a string before calling .trim()
    // This resolves a TypeScript error where 'val' could be of an unknown type.
    return lastSession.soapNote?.plan && Object.values(lastSession.soapNote.plan).some(val => val && typeof val === 'string' && val.trim());
  }, [lastSession.soapNote?.plan]);

  if (!isOpen || !selectedPatient) return null;
  
  const canSave = newSoapNote !== null || progressMemo.trim().length > 0 || planMemo.trim().length > 0;

  return (
    <div 
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 pb-20 fade-enter-active"
        onClick={onClose} role="dialog" aria-modal="true"
    >
        <div className="bg-surface rounded-2xl shadow-xl w-full max-w-5xl h-[90vh] flex flex-col modal-enter-active" onClick={e => e.stopPropagation()}>
            <header className="p-6 border-b border-border">
                <h2 className="text-2xl font-bold text-foreground">재진 기록 (간편)</h2>
                <p className="text-muted-foreground mt-1">{selectedPatient.name}님의 경과와 오늘의 치료 계획을 입력하세요.</p>
            </header>
            
            <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-6 p-6 overflow-y-auto">
                <div className="space-y-6">
                    <div>
                        <label htmlFor="sessionDate" className="block text-lg font-semibold text-foreground mb-2">진료일</label>
                        <input
                            type="date"
                            id="sessionDate"
                            value={sessionDate.toISOString().split('T')[0]}
                            onChange={e => setSessionDate(new Date(e.target.value + 'T00:00:00'))}
                            className="w-full p-2 border border-input bg-background rounded-md"
                        />
                    </div>
                    <div>
                        <label className="block text-lg font-semibold text-foreground mb-2">재진 경과 기록 (S)</label>
                        <textarea value={progressMemo} onChange={e => setProgressMemo(e.target.value)} rows={8} className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" placeholder="지난 치료 이후 환자의 경과, 변화, 새로운 불편 사항 등을 자유롭게 기록하세요." />
                    </div>
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-lg font-semibold text-foreground">치료 계획 (P)</label>
                            <button onClick={handleLoadPreviousPlan} disabled={!canLoadPreviousPlan} className="text-xs font-semibold text-primary hover:underline disabled:opacity-50">이전 계획 가져오기</button>
                        </div>
                        <textarea value={planMemo} onChange={e => setPlanMemo(e.target.value)} rows={8} className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" placeholder="오늘 시행한 치료와 향후 계획을 입력하세요." />
                    </div>
                    <button onClick={handleGenerateNote} disabled={isLoading || (!progressMemo.trim() && !planMemo.trim())} className="w-full flex items-center justify-center px-4 py-3 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90 disabled:bg-muted">
                        {isLoading ? <><SpinnerIcon className="w-5 h-5 mr-2 animate-spin" /> 생성 중...</> : <><WandIcon className="w-5 h-5 mr-2" /> AI로 초안 생성 및 정제</>}
                    </button>
                </div>
                
                <div className="bg-accent/50 p-4 rounded-lg border border-border">
                    <h3 className="text-lg font-semibold text-foreground mb-2">S.O.A.P. 노트 미리보기</h3>
                    {newSoapNote ? (
                        <div className="overflow-y-auto max-h-[calc(80vh-200px)]">
                            <EmrChartDisplay patientInfo={selectedPatient} soapNote={newSoapNote} sessionType="재진" />
                        </div>
                    ) : (
                        <div className="text-center text-muted-foreground flex items-center justify-center h-full">
                            {isLoading ? 'AI가 노트를 생성 중입니다...' : 'AI로 노트 초안을 생성하면 여기에 표시됩니다.'}
                        </div>
                    )}
                </div>
            </div>
            
            <footer className="p-6 border-t border-border flex justify-end items-center gap-3">
                <button onClick={onClose} className="px-4 py-2 bg-background text-foreground font-bold rounded-lg border border-border hover:bg-accent">취소</button>
                <button onClick={handleSave} disabled={!canSave} className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50">저장</button>
            </footer>
        </div>
    </div>
  );
};

export default FollowUpModal;