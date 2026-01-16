
import React from 'react';
import type { PatientInfo } from '../types';
import { UserCircleIcon, ChevronLeftIcon } from './icons';

interface PatientContextHeaderProps {
  patientInfo: PatientInfo;
  onBack?: () => void;
}

export const PatientContextHeader: React.FC<PatientContextHeaderProps> = ({ patientInfo, onBack }) => {
  if (!patientInfo.name) return null;

  return (
    <div className="bg-accent/50 border-b border-t border-border p-3 mb-6 -mx-8 -mt-6">
        <div className="container mx-auto">
            <div className="flex items-center space-x-3">
                {onBack && (
                    <button 
                        onClick={onBack} 
                        className="p-1 rounded-full text-muted hover:bg-background hover:text-foreground transition-colors" 
                        aria-label="환자 차트로 돌아가기"
                    >
                        <ChevronLeftIcon className="w-6 h-6" />
                    </button>
                )}
                <UserCircleIcon className="w-8 h-8 text-muted flex-shrink-0" />
                <div>
                <p className="font-bold text-foreground text-lg leading-tight">
                    {patientInfo.name}
                    {patientInfo.chartNumber && <span className="text-base text-muted-foreground ml-2 font-mono">({patientInfo.chartNumber})</span>}
                </p>
                <p className="text-sm text-muted-foreground leading-tight">
                    {patientInfo.dob} ({patientInfo.gender === 'male' ? '남성' : '여성'})
                </p>
                </div>
            </div>
        </div>
    </div>
  );
};
