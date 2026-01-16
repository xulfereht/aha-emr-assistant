import { useAppStore } from './useAppStore';
import { useProfileStore } from './useProfileStore';
import { usePatientStore } from './usePatientStore';
import { useSessionStore } from './useSessionStore';
import { useUsageStore } from './useUsageStore';
import { useAnalyticsStore } from './useAnalyticsStore';

export const resetAllStores = () => {
  useAppStore.getState().reset();
  usePatientStore.getState().reset();
  // Call the new 'soft' reset for the session store to avoid clearing patient context unnecessarily.
  useSessionStore.getState().reset();
  // Profile store is not reset as it's user-wide data
};

export { useAppStore, useProfileStore, usePatientStore, useSessionStore, useUsageStore, useAnalyticsStore };