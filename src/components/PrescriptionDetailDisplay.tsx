import React, { useMemo, useState } from 'react';
import type { PrescriptionDetails, PrescriptionAnalysis } from '../types';
import { useSessionStore, useAppStore } from '../stores';
import { AppState } from '../types';
import { CopyIcon, WandIcon, SpinnerIcon, LightBulbIcon } from './icons';
import { copyPrescriptionToEmrFormat } from '../utils/emrCopy';

declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

interface PrescriptionDetailDisplayProps {
    prescriptionDetails: PrescriptionDetails;
    clinicianNote: string;
    prescriptionAnalysis: PrescriptionAnalysis | null | undefined;
    sessionDate?: number | null;
}

const vectorLabels: Record<keyof PrescriptionAnalysis['clusters'][0]['vectorScores'], string> = {
    reinforcing: '보강',
    activating: '순환',
    clearing: '청열',
    resolving: '거습',
    astringing: '수렴',
};

const RadarChart: React.FC<{ scores: Record<string, number>, size?: number }> = ({ scores, size = 150 }) => {
    const center = size / 2;
    const radius = center * 0.65;
    const keys = Object.keys(vectorLabels) as (keyof typeof vectorLabels)[];
    const angleSlice = (Math.PI * 2) / keys.length;

    const points = keys.map((key, i) => {
        const angle = angleSlice * i - Math.PI / 2;
        const value = scores[key] || 0;
        const x = center + radius * (value / 10) * Math.cos(angle);
        const y = center + radius * (value / 10) * Math.sin(angle);
        return `${x},${y}`;
    }).join(' ');

    const axes = keys.map((key, i) => {
        const angle = angleSlice * i - Math.PI / 2;
        return {
            line: { x1: center, y1: center, x2: center + radius * Math.cos(angle), y2: center + radius * Math.sin(angle) },
            label: { x: center + (radius + 18) * Math.cos(angle), y: center + (radius + 18) * Math.sin(angle), text: vectorLabels[key] }
        };
    });

    const gridLevels = [0.5, 1];
    const grids = gridLevels.map(level => keys.map((_, i) => {
        const angle = angleSlice * i - Math.PI / 2;
        return `${center + radius * level * Math.cos(angle)},${center + radius * level * Math.sin(angle)}`;
    }).join(' '));

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {grids.map((gridPoints, i) => <polygon key={i} points={gridPoints} fill="none" stroke="hsl(var(--border))" strokeWidth="0.5" />)}
            {axes.map((axis, i) => <line key={i} {...axis.line} stroke="hsl(var(--border))" strokeWidth="0.5" />)}
            {axes.map((axis, i) => (
                <text key={i} x={axis.label.x} y={axis.label.y} fontSize="11" textAnchor="middle" alignmentBaseline="middle" fill="hsl(var(--muted-foreground))" fontWeight="500">
                    {axis.label.text}
                </text>
            ))}
            <polygon points={points} fill="hsla(var(--primary), 0.3)" stroke="hsl(var(--primary-strong))" strokeWidth="1.5" />
        </svg>
    );
};


const AiAnalysisPanel: React.FC<{ analysis: PrescriptionAnalysis | null | undefined; details: PrescriptionDetails }> = ({ analysis, details }) => {
    const { generateAndSavePrescriptionAnalysis } = useSessionStore();
    const { appState } = useAppStore();
    const isLoading = appState === AppState.ANALYZING_PRESCRIPTION;

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center text-center h-full p-4 bg-accent/50 rounded-lg border border-border">
                <SpinnerIcon className="w-8 h-8 text-primary animate-spin" />
                <p className="mt-3 font-semibold">AI 처방 분석 중...</p>
                <p className="mt-1 text-sm text-muted-foreground">잠시만 기다려주세요.</p>
            </div>
        );
    }
    
    if (!analysis) {
        return (
            <div className="flex flex-col items-center justify-center text-center h-full p-4 bg-accent/50 rounded-lg border border-border">
                <h3 className="text-lg font-semibold text-foreground">AI 처방 분석</h3>
                <p className="mt-2 text-sm text-muted-foreground">이 처방에 대한 AI 분석이 아직 없습니다.</p>
                <button 
                    onClick={generateAndSavePrescriptionAnalysis}
                    className="mt-4 flex items-center justify-center px-4 py-2 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90"
                >
                    <WandIcon className="w-5 h-5 mr-2" />
                    분석 생성하기
                </button>
            </div>
        );
    }
    
    const herbDosageMap = new Map(details.composition.map(h => [h.name.split(' ')[0].trim(), h.dosage]));

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-bold text-foreground mb-3">처방 벡터 분석</h3>
                <div className="space-y-4">
                    {analysis.clusters.map((cluster, index) => (
                        <div key={index} className="bg-background p-4 rounded-lg border border-border shadow-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                                <div className="flex justify-center items-center">
                                    <RadarChart scores={cluster.vectorScores} />
                                </div>
                                <div>
                                    <h4 className="font-bold text-foreground leading-tight mb-2">{cluster.groupName}</h4>
                                    <p className="text-sm text-muted-foreground mb-3">{cluster.description}</p>
                                    <div className="flex flex-wrap gap-2">
                                        {cluster.herbs.map(herbName => {
                                            const herbBaseName = herbName.split(' ')[0].trim();
                                            return(
                                                <div key={herbName} className="bg-accent text-accent-foreground text-sm font-medium px-2.5 py-1 rounded-full">
                                                    {herbName} <span className="text-muted-foreground/80 font-mono text-xs">({herbDosageMap.get(herbBaseName) || 'N/A'})</span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            {analysis.contrastingSuggestions && analysis.contrastingSuggestions.length > 0 && (
                 <div className="space-y-4 pt-4">
                     <h3 className="text-lg font-bold text-foreground">처방 확장 아이디어</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {analysis.contrastingSuggestions.map((suggestion, index) => (
                            <div key={index} className="bg-secondary-subtle border border-secondary-border p-4 rounded-lg text-secondary-strong flex flex-col">
                                <p className="font-semibold flex items-start gap-2 mb-2">
                                    <LightBulbIcon className="w-5 h-5 mt-0.5 flex-shrink-0 text-secondary-strong/80"/>
                                    <span>{suggestion.direction}</span>
                                </p>
                                <p className="text-sm flex-grow">
                                    → <strong>{suggestion.prescriptionName}</strong>: {suggestion.rationale}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
};


const PrescriptionDetailDisplay: React.FC<PrescriptionDetailDisplayProps> = ({ prescriptionDetails, clinicianNote, prescriptionAnalysis, sessionDate }) => {
    const [isCopied, setIsCopied] = useState(false);
    
    const clinicianNoteHtml = useMemo(() => {
        return window.marked?.parse(clinicianNote || '', { breaks: true }) || '';
    }, [clinicianNote]);

    const handleCopyForEmr = () => {
        copyPrescriptionToEmrFormat(prescriptionDetails, clinicianNote, sessionDate || Date.now())
        .then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        })
        .catch(() => alert('복사에 실패했습니다.'));
    };

    const formattedDate = sessionDate ? new Date(sessionDate).toLocaleDateString('ko-KR') : '날짜 정보 없음';


    return (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Left Panel: AI Analysis */}
            <div className="lg:col-span-2 lg:sticky lg:top-24 h-fit">
                <h2 className="text-2xl font-bold text-foreground mb-4">AI 처방 분석</h2>
                <AiAnalysisPanel analysis={prescriptionAnalysis} details={prescriptionDetails} />
            </div>

            {/* Right Panel: Clinician Note */}
            <div className="lg:col-span-3 space-y-6">
                 <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                    <h2 className="text-2xl font-bold text-foreground">의료인용 진료처방 노트</h2>
                    <button
                        onClick={handleCopyForEmr}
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
                <div className="p-6 bg-surface rounded-lg border border-border shadow-md min-h-[50vh]">
                    <div className="space-y-6">
                        <div className="pb-4 border-b border-border">
                            <h3 className="text-lg font-bold text-primary">{prescriptionDetails.name}</h3>
                            <p className="text-sm text-muted-foreground">진료일: {formattedDate}</p>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">처방 의도</h4>
                            <p className="text-foreground whitespace-pre-wrap">{prescriptionDetails.intent}</p>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">처방 구성</h4>
                            <div className="overflow-x-auto border border-border rounded-md">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-accent/50">
                                        <tr>
                                            <th className="px-4 py-2 font-medium">약재 (Herb)</th>
                                            <th className="px-4 py-2 text-right font-medium">용량 (g)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {prescriptionDetails.composition.map((herb, index) => (
                                            <tr key={index} className="border-t border-border">
                                                <td className="px-4 py-2">{herb.name}</td>
                                                <td className="px-4 py-2 text-right">{herb.dosage}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        
                        {clinicianNote && (
                            <div>
                                <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">임상 노트</h4>
                                <div className="prose-custom max-w-none" dangerouslySetInnerHTML={{ __html: clinicianNoteHtml }} />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrescriptionDetailDisplay;