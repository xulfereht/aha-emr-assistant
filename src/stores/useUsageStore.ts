import { create } from 'zustand';

const USAGE_STORAGE_KEY = 'aha-emr-usage';
export const DAILY_LIMIT = 30;
export const TOTAL_LIMIT = 60;
export const TRIAL_DAYS = 7;

interface UsageData {
  trialStartDate: number | null;
  totalRequests: number;
  dailyRequests: { [date: string]: number };
}

interface UsageStoreState extends UsageData {
  loadUsage: () => void;
  canMakeRequest: () => true | 'daily' | 'total' | 'expired';
  recordRequest: () => void;
}

const getTodayString = () => new Date().toISOString().split('T')[0];

export const useUsageStore = create<UsageStoreState>((set, get) => ({
  trialStartDate: null,
  totalRequests: 0,
  dailyRequests: {},

  loadUsage: () => {
    try {
      const storedData = localStorage.getItem(USAGE_STORAGE_KEY);
      if (storedData) {
        const parsed: UsageData = JSON.parse(storedData);
        set(parsed);
      }
    } catch (error) {
      console.error("Failed to load usage data from localStorage", error);
    }
  },

  canMakeRequest: () => {
     const { trialStartDate, totalRequests, dailyRequests } = get();
     const now = Date.now();
     const todayStr = getTodayString();

     if (trialStartDate) {
         const trialEndDate = trialStartDate + TRIAL_DAYS * 24 * 60 * 60 * 1000;
         if (now > trialEndDate) {
             return 'expired';
         }
     }
     
     if (totalRequests >= TOTAL_LIMIT) {
         return 'total';
     }

     if ((dailyRequests[todayStr] || 0) >= DAILY_LIMIT) {
         return 'daily';
     }

     return true;
  },

  recordRequest: () => {
     const { trialStartDate, totalRequests, dailyRequests } = get();
     const todayStr = getTodayString();
     
     const newDailyRequests = { ...dailyRequests, [todayStr]: (dailyRequests[todayStr] || 0) + 1 };
     const newTotalRequests = totalRequests + 1;
     const newTrialStartDate = trialStartDate || Date.now();

     const newState: UsageData = {
         trialStartDate: newTrialStartDate,
         totalRequests: newTotalRequests,
         dailyRequests: newDailyRequests,
     };
     
     set(newState);

     try {
         localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(newState));
     } catch (error) {
         console.error("Failed to save usage data to localStorage", error);
     }
  },
}));