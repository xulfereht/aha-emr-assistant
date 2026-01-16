import React from 'react';
import { AhaLogo, UsersIcon, UserPlusIcon, ChartBarIcon, FolderIcon } from './icons';
import { useAppStore, usePatientStore } from '../stores';
import { AppView } from '../types';
import GlobalPatientSearch from './GlobalPatientSearch';

const Sidebar: React.FC = () => {
    const { openPatientFormModal, setView } = useAppStore();
    const { unselectPatient } = usePatientStore();

    const navItems = [
        { label: '환자 대시보드', icon: UsersIcon, action: unselectPatient },
        { label: '새 환자 등록', icon: UserPlusIcon, action: () => openPatientFormModal() },
        { label: '전체 기록 보기', icon: FolderIcon, action: () => setView(AppView.SESSION_EXPLORER) },
        { label: '사용량 모니터링', icon: ChartBarIcon, action: () => setView(AppView.ANALYTICS) },
    ];

    return (
        <aside className="flex flex-col w-64 bg-accent/50 border-r border-border p-4 space-y-6 no-print">
            <button
                onClick={unselectPatient}
                aria-label="대시보드로 이동"
                className="flex justify-center items-center p-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring rounded-md"
            >
                <AhaLogo className="h-8 w-auto" />
            </button>

            <div className="px-1">
                <GlobalPatientSearch />
            </div>

            <nav className="flex flex-col space-y-2 flex-grow">
                {navItems.map(item => (
                    <button
                        key={item.label}
                        onClick={item.action}
                        className="flex items-center gap-3 px-3 py-2.5 text-foreground font-semibold rounded-md hover:bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
                        aria-label={item.label}
                    >
                        <item.icon className="w-6 h-6 text-muted-foreground" />
                        <span>{item.label}</span>
                    </button>
                ))}
            </nav>
        </aside>
    );
};

export default Sidebar;