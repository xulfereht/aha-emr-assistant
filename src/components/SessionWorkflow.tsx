import React from 'react';
import { useSessionStore, useAppStore } from '../stores';
import { AppStep, AppView } from '../types';
import { PatientContextHeader } from './PatientContextHeader';
import { Stepper } from './Stepper';
import { ScribingStep } from './ScribingStep';
import { AssessmentStep } from './AssessmentStep';
import ResultsDisplay from './ResultsDisplay';
import PrescriptionResultsView from './PrescriptionResultsView';
import { UserCircleIcon, PencilSquareIcon, DocumentMagnifyingGlassIcon, CheckCircleIcon, DocumentTextIcon } from './icons';

const regularSteps = [
    { id: 'scribing' as AppStep, name: '진료 및 기록', icon: PencilSquareIcon },
    { id: 'assessment' as AppStep, name: 'AI 분석 및 계획', icon: DocumentMagnifyingGlassIcon },
    { id: 'results' as AppStep, name: '최종 결과', icon: CheckCircleIcon },
];

const prescriptionSteps = [
    { id: 'scribing' as AppStep, name: 'AI 처방 논의', icon: PencilSquareIcon },
    { id: 'prescriptionResult' as AppStep, name: '최종 처방 기록', icon: DocumentTextIcon },
];


export const SessionWorkflow: React.FC = () => {
    const { 
        sessionType, currentStep, completedSteps, setStep, patientInfo,
    } = useSessionStore();
    const { setView } = useAppStore();
    
    const handleStepClick = (step: AppStep) => {
        if (completedSteps[step] && currentStep !== step) {
            setStep(step);
        }
    };

    const handleBackToPatientChart = () => {
        setView(AppView.PATIENT_CHART);
    };

    const isPrescriptionFlow = sessionType === '처방';
    const steps = isPrescriptionFlow ? prescriptionSteps : regularSteps;


    const renderCurrentStep = () => {
        switch (currentStep) {
            case 'scribing':
                return <ScribingStep />;
            case 'assessment':
                return <AssessmentStep />;
            case 'results':
                return <ResultsDisplay />;
            case 'prescriptionResult':
                return <PrescriptionResultsView />;
            default:
                return <div>잘못된 접근입니다. 대시보드로 돌아가 다시 시작해주세요.</div>;
        }
    };
    
    if (!patientInfo) {
        return <div className="text-center py-12 text-muted-foreground">환자 정보가 없습니다. 대시보드로 돌아가 환자를 선택해주세요.</div>
    }

    return (
        <div className="space-y-6">
            <PatientContextHeader patientInfo={patientInfo} onBack={handleBackToPatientChart} />
            
            <div id="app-stepper" className="flex justify-center pb-4 no-print">
                <Stepper 
                    currentStep={currentStep} 
                    completedSteps={completedSteps}
                    onStepClick={handleStepClick}
                    steps={steps}
                />
            </div>

            {renderCurrentStep()}
        </>
    );
};