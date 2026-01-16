import React, { useState, useEffect, useMemo } from 'react';
import { useSessionStore, useAppStore } from '../stores';
import * as db from '../utils/db';
import type { SessionData, Patient } from '../types';
import { SearchIcon, FolderIcon, DownloadIcon, TrashIcon, SpinnerIcon } from './icons';

interface SessionWithPatientInfo extends SessionData {
    patientName: string;
    patientChartNumber?: string;
}

const SessionExplorer: React.FC = () => {
    const { loadSession, deleteSession, exportSession } = useSessionStore();
    const { setError } = useAppStore();
    const [allSessions, setAllSessions] = useState<SessionWithPatientInfo[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const loadAllData = async () => {
        setIsLoading(true);
        try {
            const sessions = await db.getAllSessions();
            const patients = await db.getAllPatients();
            const patientMap = new Map<number, Patient>(patients.map(p => [p.id, p]));

            const mergedData: SessionWithPatientInfo[] = sessions
                .map(session => {
                    const patient = patientMap.get(session.patientId);
                    return {
                        ...session,
                        patientName: patient?.name || '알 수 없는 환자',
                        patientChartNumber: patient?.chartNumber,
                    };
                })
                .sort((a, b) => b.id - a.id);

            setAllSessions(mergedData);
        } catch (error) {
            console.error("Failed to load sessions for explorer", error);
            setError("전체 기록을 불러오는 데 실패했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadAllData();
    }, []);

    const filteredSessions = useMemo(() => {
        if (!searchQuery.trim()) {
            return allSessions;
        }
        const lowercasedQuery = searchQuery.toLowerCase();
        return allSessions.filter(session => {
            const sessionDate = new Date(session.id).toLocaleString('ko-KR');
            return (
                session.patientName.toLowerCase().includes(lowercasedQuery) ||
                sessionDate.includes(lowercasedQuery) ||
                (session.patientChartNumber && session.patientChartNumber.toLowerCase().includes(lowercasedQuery))
            );
        });
    }, [allSessions, searchQuery]);
    
    const handleDelete = async (sessionId: number) => {
        if (!window.confirm('정말로 이 진료 기록을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            return;
        }
        await deleteSession(sessionId);
        // Optimistically remove from state
        setAllSessions(prev => prev.filter(s => s.id !== sessionId));
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-foreground">전체 진료 기록</h1>
                <p className="text-muted-foreground mt-1">모든 환자의 진료 기록을 검색하고 관리합니다.</p>
            </div>

            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <SearchIcon className="w-5 h-5 text-muted-foreground" />
                </div>
                <input
                    type="text"
                    placeholder="환자 이름, 차트번호, 또는 날짜(YYYY-MM-DD)로 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label="환자 이름, 차트번호, 또는 날짜로 검색"
                />
            </div>

            <div className="min-h-[400px]">
                {isLoading ? (
                    <div className="flex justify-center items-center h-64"><SpinnerIcon className="w-8 h-8 animate-spin text-primary" /></div>
                ) : filteredSessions.length > 0 ? (
                    <ul className="space-y-3">
                        {filteredSessions.map(session => (
                            <li key={session.id} className="bg-surface border border-border rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-shadow hover:shadow-md">
                                <div className="flex-grow">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="font-bold text-foreground">{session.patientName}</p>
                                        {session.patientChartNumber && <span className="text-xs font-mono bg-accent text-accent-foreground px-2 py-0.5 rounded-full">{session.patientChartNumber}</span>}
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">{new Date(session.id).toLocaleString()}</p>
                                    <p className="text-sm text-foreground mt-2 line-clamp-2">{session.summary || '요약 정보 없음'}</p>
                                </div>
                                <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                                    <button
                                        onClick={() => exportSession(session.id)}
                                        className="p-2 text-muted-foreground hover:bg-accent hover:text-foreground rounded-md transition-colors"
                                        aria-label="세션 내보내기" title="세션 내보내기"
                                    >
                                        <DownloadIcon className="w-5 h-5" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(session.id)}
                                        className="p-2 text-muted-foreground hover:bg-destructive-subtle hover:text-destructive-strong rounded-md transition-colors"
                                        aria-label="세션 삭제" title="세션 삭제"
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                    <button
                                        onClick={() => loadSession(session)}
                                        className="px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-md hover:bg-primary/90 transition-colors"
                                    >
                                        불러오기
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                     <div className="text-center py-12">
                        <FolderIcon className="w-16 h-16 mx-auto text-border" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            {searchQuery ? '검색 결과가 없습니다.' : '저장된 진료 기록이 없습니다.'}
                        </h3>
                        <p className="mt-1 text-muted-foreground">
                            {searchQuery ? '다른 검색어로 시도해보세요.' : '환자 대시보드에서 진료를 시작하세요.'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SessionExplorer;
