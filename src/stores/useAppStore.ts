import { create } from 'zustand';
import { AppState, AppView, Notification } from '../types';

type ApiLimitReason = 'daily' | 'total' | 'expired';

interface AppStoreState {
  appState: AppState;
  view: AppView;
  error: string | null;
  loadingMessage: string | null;
  notifications: Notification[];
  isProfileModalOpen: boolean;
  isPatientFormModalOpen: boolean;
  // FIX: Add state for prescription modal
  isPrescriptionModalOpen: boolean;
  initialPatientNameToAdd: string;
  abortController: AbortController | null;
  apiLimitReason: ApiLimitReason | null;
  apiLimitMessageVisible: boolean;
  setAppState: (state: AppState) => void;
  setView: (view: AppView) => void;
  setError: (error: string | null) => void;
  setLoadingMessage: (message: string | null) => void;
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: number) => void;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  openPatientFormModal: (name?: string) => void;
  closePatientFormModal: () => void;
  // FIX: Add methods for prescription modal
  openPrescriptionModal: () => void;
  closePrescriptionModal: () => void;
  setAbortController: (controller: AbortController | null) => void;
  cancelCurrentTask: () => void;
  showApiLimitModal: (reason: ApiLimitReason) => void;
  reset: () => void;
}

const initialState = {
    appState: AppState.IDLE,
    view: AppView.DASHBOARD,
    error: null,
    loadingMessage: null,
    notifications: [],
    isProfileModalOpen: false,
    isPatientFormModalOpen: false,
    // FIX: Add initial state for prescription modal
    isPrescriptionModalOpen: false,
    initialPatientNameToAdd: '',
    abortController: null,
    apiLimitReason: null,
    apiLimitMessageVisible: false,
};

export const useAppStore = create<AppStoreState>((set, get) => ({
  ...initialState,
  setAppState: (appState) => set({ appState, error: appState === AppState.ERROR ? undefined : null }),
  setView: (view) => set({ view }),
  setError: (error) => set({ error, appState: error ? AppState.ERROR : AppState.IDLE, loadingMessage: null }),
  setLoadingMessage: (loadingMessage) => set({ loadingMessage }),
  addNotification: (notification) => set((state) => ({
    notifications: [...state.notifications, { ...notification, id: Date.now() }],
  })),
  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter((n) => n.id !== id),
  })),
  openProfileModal: () => set({ isProfileModalOpen: true, apiLimitMessageVisible: false, apiLimitReason: null }),
  closeProfileModal: () => set({ isProfileModalOpen: false, apiLimitMessageVisible: false, apiLimitReason: null }),
  openPatientFormModal: (name = '') => set({ isPatientFormModalOpen: true, initialPatientNameToAdd: name }),
  closePatientFormModal: () => set({ isPatientFormModalOpen: false, initialPatientNameToAdd: '' }),
  // FIX: Add implementation for prescription modal methods
  openPrescriptionModal: () => set({ isPrescriptionModalOpen: true }),
  closePrescriptionModal: () => set({ isPrescriptionModalOpen: false }),
  setAbortController: (controller) => set({ abortController: controller }),
  cancelCurrentTask: () => {
    const { abortController, addNotification } = get();
    if (abortController) {
      abortController.abort();
      set({ abortController: null, loadingMessage: null, appState: AppState.IDLE });
      addNotification({
        type: 'info',
        message: 'AI 작업이 취소되었습니다.',
      });
    }
  },
  showApiLimitModal: (reason) => set({ isProfileModalOpen: true, apiLimitMessageVisible: true, apiLimitReason: reason }),
  reset: () => set(initialState),
}));