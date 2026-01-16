import React, { useState, useEffect } from 'react';
import type { PatientInfo } from '../types';
import { useAppStore, usePatientStore } from '../stores';
import { SpinnerIcon, UserPlusIcon } from './icons';

const emptyPatientInfo: PatientInfo = { name: '', chartNumber: '', dob: '', gender: '' };

const PatientFormModal: React.FC = () => {
  const { isPatientFormModalOpen, closePatientFormModal, initialPatientNameToAdd, appState } = useAppStore();
  const { addPatientOnly, addPatientAndStartSession } = usePatientStore();
  
  const [patientInfo, setPatientInfo] = useState<PatientInfo>({ ...emptyPatientInfo, name: initialPatientNameToAdd });
  const [preliminaryNotes, setPreliminaryNotes] = useState<string>('');
  const [errors, setErrors] = useState<{name?: string, dob?: string}>({});
  
  const isBusy = appState === 'GENERATING_GUIDE';

  useEffect(() => {
    if (isPatientFormModalOpen) {
        setPatientInfo({ ...emptyPatientInfo, name: initialPatientNameToAdd || '' });
        setPreliminaryNotes('');
        setErrors({});
    }
  }, [isPatientFormModalOpen, initialPatientNameToAdd]);

  const validateForm = (): boolean => {
      const newErrors: {name?: string, dob?: string} = {};
      if (!patientInfo.name.trim()) newErrors.name = "환자 이름은 필수 항목입니다.";
      if (!patientInfo.dob.trim()) newErrors.dob = "생년월일은 필수 항목입니다.";
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(patientInfo.dob)) newErrors.dob = "YYYY-MM-DD 형식으로 입력해주세요.";

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
  };

  const handleRegisterOnly = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!validateForm()) return;
      await addPatientOnly(patientInfo);
  };
  
  const handleRegisterAndStart = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!validateForm()) return;
      await addPatientAndStartSession(patientInfo, preliminaryNotes);
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setPatientInfo(prev => ({ ...prev, [name]: value }));
  };
  
  const handleDobChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = `${value.slice(0, 4)}-${value.slice(4)}`;
    if (value.length > 7) value = `${value.slice(0, 7)}-${value.slice(7, 9)}`;
    if (value.length > 10) value = value.slice(0, 10);
    setPatientInfo(prev => ({ ...prev, dob: value }));
  };

  const setGender = (gender: 'male' | 'female') => {
    setPatientInfo(prev => ({ ...prev, gender }));
  };

  if (!isPatientFormModalOpen) return null;
  
  return (
    <div 
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 pb-20 fade-enter-active"
        onClick={closePatientFormModal}
        role="dialog" aria-modal="true" aria-labelledby="patient-form-title"
    >
      <div 
        className="bg-surface rounded-2xl shadow-xl w-full max-w-lg flex flex-col modal-enter-active"
        onClick={(e) => e.stopPropagation()}
      >
        <form>
          <header className="p-6 border-b border-border">
            <h2 id="patient-form-title" className="text-2xl font-bold text-foreground">새 환자 등록</h2>
            <p className="text-muted-foreground mt-1">환자의 기본 정보와 데스크 예진 내용을 입력하세요.</p>
          </header>
          
          <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div>
                  <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">환자 이름 *</label>
                  <input type="text" id="name" name="name" value={patientInfo.name} onChange={handleChange} required className={`w-full p-2 border ${errors.name ? 'border-destructive' : 'border-input'} bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring`} />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                  <div>
                      <label htmlFor="dob" className="block text-sm font-medium text-foreground mb-1">생년월일 *</label>
                      <input type="text" id="dob" name="dob" value={patientInfo.dob} onChange={handleDobChange} required placeholder="YYYY-MM-DD" className={`w-full p-2 border ${errors.dob ? 'border-destructive' : 'border-input'} bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring`} />
                      {errors.dob && <p className="text-xs text-destructive mt-1">{errors.dob}</p>}
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-foreground mb-1">성별</label>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setGender('male')} className={`w-full p-2 border rounded-md font-semibold transition-colors ${patientInfo.gender === 'male' ? 'bg-primary text-primary-foreground border-primary-border' : 'bg-background hover:bg-accent border-input'}`}>남성</button>
                        <button type="button" onClick={() => setGender('female')} className={`w-full p-2 border rounded-md font-semibold transition-colors ${patientInfo.gender === 'female' ? 'bg-primary text-primary-foreground border-primary-border' : 'bg-background hover:bg-accent border-input'}`}>여성</button>
                      </div>
                  </div>
              </div>
              <div>
                  <label htmlFor="chartNumber" className="block text-sm font-medium text-foreground mb-1">차트번호 (선택)</label>
                  <input type="text" id="chartNumber" name="chartNumber" value={patientInfo.chartNumber || ''} onChange={handleChange} className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                  <label htmlFor="preliminaryNotes" className="block text-sm font-medium text-foreground mb-1">데스크 예진 (선택)</label>
                  <textarea id="preliminaryNotes" name="preliminaryNotes" value={preliminaryNotes} onChange={(e) => setPreliminaryNotes(e.target.value)} rows={4} className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" placeholder="환자의 주호소, 내원 계기 등 간단한 메모를 입력하세요. AI 초진 가이드라인 생성에 사용됩니다." />
              </div>
          </div>

          <footer className="p-6 border-t border-border flex flex-col sm:flex-row justify-end items-center gap-3">
              <button type="button" onClick={closePatientFormModal} className="w-full sm:w-auto px-4 py-2 bg-background text-foreground font-bold rounded-lg border border-border hover:bg-accent">취소</button>
              <button onClick={handleRegisterOnly} type="submit" disabled={isBusy} className="w-full sm:w-auto px-4 py-2 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50">등록만 하기</button>
              <button onClick={handleRegisterAndStart} type="submit" disabled={isBusy} className="w-full sm:w-auto flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50">
                  {isBusy ? <SpinnerIcon className="w-5 h-5 animate-spin"/> : <UserPlusIcon className="w-5 h-5 mr-2"/>}
                  {isBusy ? '진료 준비 중...' : '등록 후 진료 시작'}
              </button>
          </footer>
        </form>
      </div>
    </div>
  );
};

export default PatientFormModal;