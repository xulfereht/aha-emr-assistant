import React from 'react';
import { useUsageStore, useProfileStore, useAppStore } from '../stores';
import { DAILY_LIMIT, TOTAL_LIMIT, TRIAL_DAYS } from '../stores/useUsageStore';
import { InformationCircleIcon } from './icons';

const UsageIndicator: React.FC = () => {
    const { trialStartDate, totalRequests, dailyRequests } = useUsageStore();
    const { userProfile } = useProfileStore();
    const { openProfileModal } = useAppStore();

    if (userProfile.apiKeys.gemini.trim()) {
        return null; // Don't show for users with their own key
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const dailyUsed = dailyRequests[todayStr] || 0;
    const dailyRemaining = DAILY_LIMIT - dailyUsed;
    const totalRemaining = TOTAL_LIMIT - totalRequests;

    let daysRemaining = TRIAL_DAYS;
    if (trialStartDate) {
        const trialEndDate = trialStartDate + TRIAL_DAYS * 24 * 60 * 60 * 1000;
        const remainingMillis = trialEndDate - Date.now();
        daysRemaining = Math.max(0, Math.ceil(remainingMillis / (1000 * 60 * 60 * 24)));
    }

    let text: string;
    let colorClass = 'text-muted-foreground';
    let title = "무료 체험 API 사용량입니다. 클릭하여 개인 API 키를 등록하세요.";

    if (daysRemaining <= 0) {
        text = '무료 체험 만료';
        colorClass = 'text-destructive-strong';
    } else if (totalRemaining <= 0) {
        text = '무료 체험 사용량 소진';
        colorClass = 'text-destructive-strong';
    } else if (dailyRemaining <= 0) {
        text = '오늘 사용량 소진';
        colorClass = 'text-warning-strong';
        title = `오늘 무료 사용량을 모두 소진했습니다. 내일 다시 시도하거나, 개인 API 키를 등록하여 계속 사용하세요.`
    } else {
        text = `무료 사용량: ${dailyRemaining}회 남음`;
        title = `오늘 ${dailyRemaining}회, 체험 기간 동안 총 ${totalRemaining}회 남았습니다. 클릭하여 개인 API 키를 등록하세요.`
        if (totalRemaining < TOTAL_LIMIT * 0.2 || dailyRemaining < DAILY_LIMIT * 0.2) {
            colorClass = 'text-warning-strong';
        }
    }

    return (
        <button
            onClick={openProfileModal}
            className={`flex items-center gap-1.5 text-xs font-semibold transition-colors hover:text-foreground ${colorClass}`}
            title={title}
            aria-label={title}
        >
            <InformationCircleIcon className="w-4 h-4" />
            <span>{text}</span>
        </button>
    );
};

export default UsageIndicator;
