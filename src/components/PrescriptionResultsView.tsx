import React, { useState } from 'react';
import { useSessionStore } from '../stores';
import PrescriptionDetailDisplay from './PrescriptionDetailDisplay';
import PatientHandoutDisplay from './PatientHandoutDisplay';
import { DocumentTextIcon, PencilSquareIcon } from './icons';

type Tab = 'record' | 'handout';

const PrescriptionResultsView: React.FC = () => {
    const {
        currentSessionId,
        clinicianNote,
        prescriptionDetails,
        prescriptionAnalysis,
        prescriptionHandout,
        autoSaveSession,
        refineHandout,
        isRefiningHandout,
        refineHandoutError,
    } = useSessionStore();
    const [activeTab, setActiveTab] = useState<Tab>('record');
    
    if (!prescriptionDetails || !clinicianNote) {
        return <div className="text-center p-8 text-muted-foreground">처방 기록을 불러오는 중이거나, 기록이 없습니다.</div>;
    }

    const handleRefineHandout = async (request: string) => {
        await refineHandout(request, 'prescription');
    }

    return (
        <div className="space-y-6">
            <div id="results-tabs" className="border-b border-border flex space-x-1 no-print" role="tablist">
                <button
                    onClick={() => setActiveTab('record')}
                    className={`flex items-center gap-2 px-4 py-3 font-semibold border-b-2 transition-colors focus:outline-none ${activeTab === 'record' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                    role="tab"
                    aria-selected={activeTab === 'record'}
                >
                    <DocumentTextIcon className="w-5 h-5" />
                    의료인용 기록
                </button>
                <button
                    onClick={() => setActiveTab('handout')}
                    className={`flex items-center gap-2 px-4 py-3 font-semibold border-b-2 transition-colors ${activeTab === 'handout' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                    role="tab"
                    aria-selected={activeTab === 'handout'}
                >
                    <PencilSquareIcon className="w-5 h-5" />
                    환자용 안내문
                </button>
            </div>

            <div className="min-h-[60vh]">
                <div className={activeTab === 'record' ? 'block' : 'hidden'} role="tabpanel">
                    <PrescriptionDetailDisplay 
                        prescriptionDetails={prescriptionDetails}
                        clinicianNote={clinicianNote}
                        prescriptionAnalysis={prescriptionAnalysis}
                        sessionDate={currentSessionId}
                    />
                </div>
                <div className={activeTab === 'handout' ? 'block' : 'hidden'} role="tabpanel">
                    <PatientHandoutDisplay
                        handout={prescriptionHandout}
                        handoutType="prescription"
                        onSave={autoSaveSession}
                        onRefine={handleRefineHandout}
                        isRefining={isRefiningHandout}
                        error={refineHandoutError}
                    />
                </div>
            </div>
        </div>
    );
};

export default PrescriptionResultsView;