import React, { useState, useEffect } from 'react';
import type { SoapNote, PatientInfo } from '../types';
import { useSessionStore } from '../stores';
import { CopyIcon, PencilSquareIcon, SaveIcon } from './icons';
import { copySoapNoteToEmrFormat } from '../utils/emrCopy';

interface EmrChartDisplayProps {
  patientInfo: PatientInfo;
  soapNote: SoapNote;
  onCopyToEmr?: () => void;
  sessionType?: '초진' | '재진' | '처방' | '기록';
  sessionId?: number | null;
}

const fieldTitles: Record<string, string> = {
    onset: "발병 시점",
    hpi: "현병력",
    pmHx: "과거력",
    medsAllergies: "복용약/알러지",
    socialHistory: "사회력",
    ros: "계통 문진",
    physicalExam: "신체 검진",
    labResults: "검사 결과",
    impression: "추정 진단",
    differentialDiagnosis: "감별 진단",
    suggestedKcdCodes: "추천 KCD 코드",
    treatment: "치료 계획",
    medication: "처방 계획",
    patientEducation: "교육 계획",
    followUp: "추적 관찰"
};

const Section: React.FC<{title: string; children: React.ReactNode; className?: string}> = ({ title, children, className }) => (
    <div className={`py-4 ${className}`}>
        <h3 className="text-sm font-bold text-primary-strong bg-primary-subtle px-3 py-1 rounded-full inline-block mb-3">{title}</h3>
        <div className="space-y-3 pl-2">{children}</div>
    </div>
);

const EditableField: React.FC<{ label: string; value?: string; onChange: (value: string) => void; isMain?: boolean; isEditing: boolean; rows?: number }> = ({ label, value, onChange, isMain, isEditing, rows = 3 }) => {
    if (!isEditing && (!value || !value.trim())) return null;

    return (
        <div>
            <dt className={`text-xs font-semibold text-muted-foreground mb-0.5 ${isMain ? 'text-base' : ''}`}>{label}</dt>
            {isEditing ? (
                <textarea
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    rows={rows}
                    className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring text-base leading-relaxed"
                />
            ) : (
                <dd className={`text-base text-foreground whitespace-pre-wrap leading-relaxed ${isMain ? 'text-lg font-semibold' : ''}`}>{value}</dd>
            )}
        </div>
    );
};

const EmrChartDisplay: React.FC<EmrChartDisplayProps> = ({ patientInfo, soapNote, sessionType, sessionId }) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedNote, setEditedNote] = useState<SoapNote>(soapNote);

  const { autoSaveSession } = useSessionStore();

  useEffect(() => {
    setEditedNote(soapNote);
  }, [soapNote, isEditing]);

  const handleCopy = () => {
    const noteToCopy = isEditing ? editedNote : soapNote;
    copySoapNoteToEmrFormat(noteToCopy)
      .then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      })
      .catch(err => {
        console.error("Copy failed:", err);
        alert("EMR 복사에 실패했습니다.");
      });
  };
  
  const handleSave = () => {
    autoSaveSession({ soapNote: editedNote, isSoapNoteManuallyEdited: true });
    setIsEditing(false);
    alert('차트가 수정되었습니다.');
  };

  const handleNoteChange = (sectionKey: keyof Omit<SoapNote, 'chiefComplaint'>, fieldKey: string, value: string) => {
    setEditedNote(prev => {
        const newNote = JSON.parse(JSON.stringify(prev)); // Deep copy
        if (!newNote[sectionKey]) {
            newNote[sectionKey] = {};
        }
        newNote[sectionKey][fieldKey] = value;
        return newNote;
    });
  };

  const handleChiefComplaintChange = (value: string) => {
    setEditedNote(prev => ({ ...prev, chiefComplaint: value }));
  };

  const getChartTitle = () => {
    switch (sessionType) {
        case '초진': return 'EMR 초진 차트';
        case '재진': return 'EMR 재진 차트';
        case '기록': return '과거 진료 기록';
        default: return 'EMR 차트';
    }
  };

  const chartTitle = getChartTitle();
  const noteForDisplay = isEditing ? editedNote : soapNote;
  const { chiefComplaint, subjective, objective, assessment, plan } = noteForDisplay || {};
  const isPlanEmpty = !plan || Object.values(plan).every(val => !val || typeof val !== 'string' || !val.trim());

  return (
    <div className="space-y-4 printable-area">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b-2 border-border pb-3 mb-4">
            <h2 className="text-2xl font-bold text-foreground">{chartTitle}{isEditing && <span className="text-primary ml-2">(수정 중)</span>}</h2>
            <div className="flex items-center gap-2">
                {sessionId && (
                    isEditing ? (
                        <button
                            onClick={handleSave}
                            className="flex items-center justify-center w-full sm:w-auto px-4 py-2 text-sm font-semibold rounded-lg transition-colors bg-success text-success-foreground hover:bg-success/90"
                        >
                            <SaveIcon className="w-4 h-4 mr-2" /> 저장
                        </button>
                    ) : (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="flex items-center justify-center w-full sm:w-auto px-4 py-2 text-sm font-semibold rounded-lg transition-colors bg-secondary text-secondary-foreground hover:bg-secondary/90"
                        >
                            <PencilSquareIcon className="w-4 h-4 mr-2" /> 수정
                        </button>
                    )
                )}
                <button
                    onClick={handleCopy}
                    disabled={isCopied}
                    className={`flex items-center justify-center w-full sm:w-auto px-4 py-2 text-sm font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring ${
                        isCopied
                            ? 'bg-success text-success-foreground'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90'
                    }`}
                >
                    <CopyIcon className="w-4 h-4 mr-2" />
                    {isCopied ? '복사 완료!' : 'EMR 양식으로 복사'}
                </button>
            </div>
        </div>
      <div className="p-6 bg-surface rounded-lg border border-border shadow-md">
        {/* Patient Info Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4 border-b-2 border-foreground/50">
            <div><span className="font-semibold text-muted-foreground">환자명:</span> {patientInfo.name}</div>
            <div><span className="font-semibold text-muted-foreground">생년월일:</span> {patientInfo.dob}</div>
            <div><span className="font-semibold text-muted-foreground">성별:</span> {patientInfo.gender === 'male' ? '남성' : '여성'}</div>
            <div><span className="font-semibold text-muted-foreground">차트생성일:</span> {new Date().toLocaleDateString()}</div>
        </div>
        
        <div className="divide-y divide-border">
            <Section title="S: Subjective">
                <EditableField label="주호소 (Chief Complaint)" value={chiefComplaint} onChange={handleChiefComplaintChange} isMain isEditing={isEditing} rows={2} />
                <EditableField label={fieldTitles.onset} value={subjective?.onset} onChange={v => handleNoteChange('subjective', 'onset', v)} isEditing={isEditing} rows={1} />
                <EditableField label={fieldTitles.hpi} value={subjective?.hpi} onChange={v => handleNoteChange('subjective', 'hpi', v)} isEditing={isEditing} rows={6} />
                <EditableField label={fieldTitles.pmHx} value={subjective?.pmHx} onChange={v => handleNoteChange('subjective', 'pmHx', v)} isEditing={isEditing} />
                <EditableField label={fieldTitles.medsAllergies} value={subjective?.medsAllergies} onChange={v => handleNoteChange('subjective', 'medsAllergies', v)} isEditing={isEditing} />
                <EditableField label={fieldTitles.socialHistory} value={subjective?.socialHistory} onChange={v => handleNoteChange('subjective', 'socialHistory', v)} isEditing={isEditing} />
                <EditableField label={fieldTitles.ros} value={subjective?.ros} onChange={v => handleNoteChange('subjective', 'ros', v)} isEditing={isEditing} />
            </Section>
            
            <Section title="O: Objective">
                <EditableField label={fieldTitles.physicalExam} value={objective?.physicalExam} onChange={v => handleNoteChange('objective', 'physicalExam', v)} isEditing={isEditing} />
                <EditableField label={fieldTitles.labResults} value={objective?.labResults} onChange={v => handleNoteChange('objective', 'labResults', v)} isEditing={isEditing} />
            </Section>

            <Section title="A: Assessment">
                <EditableField label={fieldTitles.impression} value={assessment?.impression} onChange={v => handleNoteChange('assessment', 'impression', v)} isMain isEditing={isEditing} rows={2} />
                <EditableField label={fieldTitles.differentialDiagnosis} value={assessment?.differentialDiagnosis} onChange={v => handleNoteChange('assessment', 'differentialDiagnosis', v)} isEditing={isEditing} />
                <EditableField label={fieldTitles.suggestedKcdCodes} value={assessment?.suggestedKcdCodes} onChange={v => handleNoteChange('assessment', 'suggestedKcdCodes', v)} isEditing={isEditing} rows={1} />
            </Section>

            <Section title="P: Plan" className="border-b-0 pb-0">
                {(isPlanEmpty && !isEditing) ? (
                     <p className="text-muted-foreground italic px-1">의료진이 직접 작성할 계획입니다.</p>
                ) : (
                    <>
                        <EditableField label={fieldTitles.treatment} value={plan?.treatment} onChange={v => handleNoteChange('plan', 'treatment', v)} isEditing={isEditing} />
                        <EditableField label={fieldTitles.medication} value={plan?.medication} onChange={v => handleNoteChange('plan', 'medication', v)} isEditing={isEditing} />
                        <EditableField label={fieldTitles.patientEducation} value={plan?.patientEducation} onChange={v => handleNoteChange('plan', 'patientEducation', v)} isEditing={isEditing} />
                        <EditableField label={fieldTitles.followUp} value={plan?.followUp} onChange={v => handleNoteChange('plan', 'followUp', v)} isEditing={isEditing} rows={1} />
                    </>
                )}
            </Section>
        </div>
      </div>
    </div>
  );
};

export default EmrChartDisplay;