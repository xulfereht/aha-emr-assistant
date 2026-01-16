import { create } from 'zustand';
import type { DailyStats, AiFeature, AnalyticsEvent } from '../types';
import * as db from '../utils/db';

interface AnalyticsStore {
    stats: DailyStats | null;
    isLoading: boolean;
    loadStatsForDate: (date: Date) => Promise<void>;
    trackEvent: (feature: AiFeature, patientId?: number | null) => Promise<void>;
}

const getDateString = (date: Date) => date.toISOString().split('T')[0];

const emptyStats = (date: Date): DailyStats => ({
    date: getDateString(date),
    newPatients: 0,
    sessionsCreated: 0,
    totalAiFeaturesUsed: 0,
    featureCounts: {},
});

export const useAnalyticsStore = create<AnalyticsStore>((set) => ({
    stats: null,
    isLoading: true,
    loadStatsForDate: async (date) => {
        set({ isLoading: true });
        const dateString = getDateString(date);
        try {
            const events = await db.getAnalyticsEventsForDate(dateString);
            const newStats = emptyStats(date);

            for (const event of events) {
                if (event.feature === 'PATIENT_REGISTERED') {
                    newStats.newPatients++;
                } else if (event.feature === 'SESSION_CREATED') {
                    newStats.sessionsCreated++;
                } else {
                    newStats.totalAiFeaturesUsed++;
                    newStats.featureCounts[event.feature] = (newStats.featureCounts[event.feature] || 0) + 1;
                }
            }
            set({ stats: newStats, isLoading: false });
        } catch (error) {
            console.error('Failed to load analytics stats:', error);
            set({ stats: emptyStats(date), isLoading: false });
        }
    },
    trackEvent: async (feature, patientId = null) => {
        const event: Omit<AnalyticsEvent, 'id'> = {
            date: getDateString(new Date()),
            timestamp: Date.now(),
            feature,
            patientId,
        };
        try {
            await db.addAnalyticsEvent(event);
        } catch (error) {
            console.error(`Failed to track event ${feature}:`, error);
        }
    },
}));
