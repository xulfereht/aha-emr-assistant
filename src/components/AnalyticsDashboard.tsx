declare const Chart: any;

import React, { useState, useEffect, useRef } from 'react';
import { useAnalyticsStore } from '../stores/useAnalyticsStore';
import { AiFeature } from '../types';
import { SpinnerIcon, UsersIcon, DocumentTextIcon, WandIcon, ChartBarIcon } from './icons';

const featureLabels: Record<AiFeature, string> = {
    PATIENT_REGISTERED: '환자 등록',
    SESSION_CREATED: '진료 기록 생성',
    CONSULTATION_GUIDE: '진료 가이드 생성',
    TRANSCRIPTION: '음성 인식',
    ASSESSMENT_REPORT: '심층 분석 리포트',
    FINAL_EMR: '최종 EMR 생성',
    PATIENT_HANDOUT: '환자 안내문 생성',
    REFINE_HANDOUT: '안내문 수정',
    CONSULTATION_REPORT: '상담 품질 분석',
    NOTE_FEEDBACK: '차팅 완성도 분석',
    FOLLOW_UP_NOTE: '재진 노트 생성',
    PATIENT_BRIEFING: '환자 브리핑',
    PRESCRIPTION_CHAT: '처방 AI 채팅',
    PRESCRIPTION_DOCS: '처방 문서 생성',
    HERBAL_ANALYSIS: '처방 구성 분석',
    SESSION_SUMMARY: '진료 기록 요약',
};

const StatCard: React.FC<{ icon: React.FC<{className?: string}>, title: string, value: number | string, description: string }> = ({ icon: Icon, title, value, description }) => (
    <div className="bg-surface border border-border rounded-lg p-6">
        <div className="flex items-center gap-4">
            <div className="p-3 bg-accent rounded-full">
                <Icon className="w-6 h-6 text-foreground" />
            </div>
            <div>
                <p className="text-sm font-medium text-muted-foreground">{title}</p>
                <p className="text-3xl font-bold text-foreground">{value}</p>
            </div>
        </div>
        <p className="text-xs text-muted-foreground mt-3">{description}</p>
    </div>
);

const AnalyticsDashboard: React.FC = () => {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const { stats, isLoading, loadStatsForDate } = useAnalyticsStore();
    const chartCanvasRef = useRef<HTMLCanvasElement>(null);
    const chartInstanceRef = useRef<any>(null);

    useEffect(() => {
        loadStatsForDate(selectedDate);
    }, [selectedDate, loadStatsForDate]);
    
    // FIX: Provide a default value of 0 for sort comparison to handle potential undefined values from `featureCounts`.
    // This resolves TypeScript errors related to arithmetic operations on potentially non-numeric types.
    const sortedFeatures = stats ? (Object.entries(stats.featureCounts).sort(([, a], [, b]) => (b || 0) - (a || 0)).slice(0, 10) as [AiFeature, number][]) : [];

    useEffect(() => {
        if (!chartCanvasRef.current) return;
        
        const ctx = chartCanvasRef.current.getContext('2d');
        if (!ctx) return;

        if (chartInstanceRef.current) {
            chartInstanceRef.current.destroy();
        }
        
        if (!stats || sortedFeatures.length === 0) {
            chartInstanceRef.current = null;
            return;
        }

        const computedStyle = getComputedStyle(document.documentElement);
        const primaryColor = `hsl(${computedStyle.getPropertyValue('--primary').trim()})`;
        const foregroundColor = `hsl(${computedStyle.getPropertyValue('--foreground').trim()})`;
        const mutedForegroundColor = `hsl(${computedStyle.getPropertyValue('--muted-foreground').trim()})`;
        const borderColor = `hsl(${computedStyle.getPropertyValue('--border').trim()})`;
        const surfaceColor = `hsl(${computedStyle.getPropertyValue('--surface').trim()})`;

        chartInstanceRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: sortedFeatures.map(([feature]) => featureLabels[feature] || feature),
                datasets: [{
                    label: '사용 횟수',
                    data: sortedFeatures.map(([, count]) => count),
                    backgroundColor: primaryColor,
                    borderColor: primaryColor,
                    borderWidth: 1,
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: surfaceColor,
                        titleColor: foregroundColor,
                        bodyColor: foregroundColor,
                        borderColor: borderColor,
                        borderWidth: 1,
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { color: mutedForegroundColor, precision: 0 },
                        grid: { color: borderColor },
                    },
                    y: {
                        ticks: { color: foregroundColor },
                        grid: { display: false },
                    }
                }
            }
        });

        return () => {
            if (chartInstanceRef.current) {
                chartInstanceRef.current.destroy();
                chartInstanceRef.current = null;
            }
        };
    }, [stats, sortedFeatures]);

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedDate(new Date(e.target.value + 'T00:00:00'));
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">사용량 모니터링</h1>
                    <p className="text-muted-foreground mt-1">일자별 앱 사용 현황을 확인합니다.</p>
                </div>
                <input
                    type="date"
                    value={selectedDate.toISOString().split('T')[0]}
                    onChange={handleDateChange}
                    className="w-full sm:w-auto p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                />
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64"><SpinnerIcon className="w-8 h-8 animate-spin text-primary" /></div>
            ) : !stats ? (
                <div className="text-center py-12 text-muted-foreground">데이터를 불러올 수 없습니다.</div>
            ) : (
                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard icon={UsersIcon} title="신규 환자 등록" value={stats.newPatients} description={`${stats.date} 등록된 환자 수`} />
                        <StatCard icon={DocumentTextIcon} title="진료 기록 생성" value={stats.sessionsCreated} description={`${stats.date} 생성된 진료 기록 수`} />
                        <StatCard icon={WandIcon} title="AI 기능 사용" value={stats.totalAiFeaturesUsed} description={`${stats.date} AI 기능 총 사용 횟수`} />
                    </div>
                    
                    <div>
                        <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2"><ChartBarIcon className="w-5 h-5"/>AI 기능 사용 상세 내역 (상위 10개)</h2>
                        <div className="bg-surface border border-border rounded-lg p-4" style={{ height: '400px' }}>
                            {sortedFeatures.length > 0 ? (
                                <canvas ref={chartCanvasRef}></canvas>
                            ) : (
                                <div className="flex items-center justify-center h-full text-center text-muted-foreground">
                                    <p>선택한 날짜에 사용된 AI 기능이 없습니다.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AnalyticsDashboard;
