import React, { useState, useEffect } from 'react';
import { useSessionStore, usePatientStore } from '../stores';
import { useAppStore } from '../stores';
import { AppState } from '../types';

interface PastRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PastRecordModal: React.FC<PastRecordModalProps> = ({ isOpen, onClose }) => {
  const { selectedPatient } = usePatientStore();
  const { savePastRecord } = useSessionStore();
  const { appState } = useAppStore();

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [recordType, setRecordType] = useState<'초진' | '재진' | '처방'>('초진');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDate(new Date().toISOString().split('T')[0]);
      setRecordType('초진');
      setContent('');
    }
  }, [isOpen]);

  const handleSave = async () => {
    if (!content.trim()) {
      alert('기록 내용을 입력해주세요.');
      return;
    }
    const recordDate = new Date(date + 'T00:00:00');
    await savePastRecord(recordDate.getTime(), recordType, content);
    onClose();
  };

  if (!isOpen || !selectedPatient) return null;

  const isSaving = appState === AppState.SAVING;
  const isPrescription = recordType === '처방';

  return (
    <div 
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 pb-20 fade-enter-active"
        onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="past-record-title"
    >
        <div className="bg-surface rounded-2xl shadow-xl w-full max-w-2xl flex flex-col modal-enter-active" onClick={e => e.stopPropagation()}>
            <header className="p-6 border-b border-border">
                <h2 id="past-record-title" className="text-2xl font-bold text-foreground">과거 기록 수동 추가</h2>
                <p className="text-muted-foreground mt-1">{selectedPatient.name}님의 이전 진료 기록을 직접 입력합니다.</p>
            </header>
            
            <div className="p-6 space-y-4 flex-grow overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="recordDate" className="block text-sm font-medium text-foreground mb-1">진료일</label>
                        <input
                            type="date"
                            id="recordDate"
                            value={date}
                            onChange={e => setDate(e.target.value)}
                            className="w-full p-2 border border-input bg-background rounded-md"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-foreground mb-1">기록 종류</label>
                        <div className="flex gap-2">
                            <button onClick={() => setRecordType('초진')} className={`w-full p-2 border rounded-md font-semibold transition-colors ${recordType === '초진' ? 'bg-primary text-primary-foreground border-primary-border' : 'bg-background hover:bg-accent border-input'}`}>초진</button>
                            <button onClick={() => setRecordType('재진')} className={`w-full p-2 border rounded-md font-semibold transition-colors ${recordType === '재진' ? 'bg-primary text-primary-foreground border-primary-border' : 'bg-background hover:bg-accent border-input'}`}>재진</button>
                            <button onClick={() => setRecordType('처방')} className={`w-full p-2 border rounded-md font-semibold transition-colors ${recordType === '처방' ? 'bg-secondary text-secondary-foreground border-secondary-border' : 'bg-background hover:bg-accent border-input'}`}>처방</button>
                        </div>
                    </div>
                </div>
                 <div>
                    <label htmlFor="recordContent" className="block text-sm font-medium text-foreground mb-1">
                        {isPrescription ? '의료인용 진료처방 노트' : '진료 기록 내용'}
                    </label>
                    <textarea 
                        id="recordContent"
                        value={content} 
                        onChange={e => setContent(e.target.value)} 
                        rows={12} 
                        className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" 
                        placeholder={isPrescription ? "이곳에 과거 처방에 대한 임상 노트, 처방 의도, 구성 등을 붙여넣으세요. AI 분석 없이 그대로 저장됩니다." : "이곳에 과거 진료 기록을 붙여넣으세요. 이 내용은 AI 분석 없이 그대로 저장됩니다."} 
                    />
                </div>
            </div>
            
            <footer className="p-6 border-t border-border flex justify-end items-center gap-3">
                <button onClick={onClose} className="px-4 py-2 bg-background text-foreground font-bold rounded-lg border border-border hover:bg-accent">취소</button>
                <button onClick={handleSave} disabled={isSaving || !content.trim()} className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50">
                    {isSaving ? '저장 중...' : '기록 저장'}
                </button>
            </footer>
        </div>
    </div>
  );
};

export default PastRecordModal;