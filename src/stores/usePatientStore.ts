import { create } from 'zustand';
import type { Patient, PatientInfo } from '../types';
import { AppState, AppView } from '../types';
import * as db from '../utils/db';
import { samplePatientInfo, sampleSessionData, sampleFollowUpSessionData, samplePrescriptionSessionData, sampleFollowUpPrescriptionSessionData } from '../utils/sampleData';
import { useSessionStore } from './useSessionStore';
import { useAppStore } from './useAppStore';
import { useProfileStore } from './useProfileStore';
import { downloadJsonFile } from '../utils/fileUtils';
import * as geminiService from '../services/geminiService';
import { DailyLimitError, TotalLimitError, TrialExpiredError } from '../services/geminiService';
import { useAnalyticsStore } from './useAnalyticsStore';

interface PatientStoreState {
  patients: Patient[];
  selectedPatient: Patient | null;
  loadPatients: () => Promise<void>;
  selectPatient: (patient: Patient) => Promise<void>;
  unselectPatient: () => void;
  addPatientAndStartSession: (info: PatientInfo, preliminaryNotes: string) => Promise<void>;
  addPatientOnly: (info: PatientInfo) => Promise<void>;
  deletePatient: (patientId: number) => Promise<void>;
  updatePatientBriefing: (patient: Patient) => Promise<void>;
  loadSampleData: () => Promise<void>;
  exportAllData: () => Promise<void>;
  importAllData: (file: File) => Promise<void>;
  reset: () => void;
}

const initialState = {
    patients: [],
    selectedPatient: null,
};

export const usePatientStore = create<PatientStoreState>((set, get) => ({
  ...initialState,
  loadPatients: async () => {
    const allPatients = await db.getAllPatients();
    set({ patients: allPatients });
  },
  selectPatient: async (patient: Patient) => {
    set({ selectedPatient: patient });
    await useSessionStore.getState().loadPatientSessions(patient.id);
    useAppStore.getState().setView(AppView.PATIENT_CHART);
  },
  unselectPatient: () => {
    set({ selectedPatient: null });
    useSessionStore.getState().reset();
    useAppStore.getState().setView(AppView.DASHBOARD);
  },
  addPatientAndStartSession: async (patientInfo, preliminaryNotes) => {
    const { setView, setAppState, setError, closePatientFormModal, showApiLimitModal, addNotification } = useAppStore.getState();
    const { startNewSession } = useSessionStore.getState();
    
    const exists = await db.checkPatientExists(patientInfo.name, patientInfo.dob);
    if (exists) {
        addNotification({ type: 'error', message: '동일한 이름과 생년월일을 가진 환자가 이미 존재합니다.' });
        return;
    }

    setAppState(AppState.GENERATING_GUIDE);
    try {
        const patientId = await db.addPatient(patientInfo);
        useAnalyticsStore.getState().trackEvent('PATIENT_REGISTERED', patientId);
        const newPatient = await db.getPatient(patientId);
        if(!newPatient) throw new Error("Patient creation failed");

        set({ selectedPatient: newPatient });
        closePatientFormModal();
        
        await startNewSession(newPatient, preliminaryNotes);

        get().loadPatients();
    } catch (err) {
        if (err instanceof DailyLimitError) {
          showApiLimitModal('daily');
        } else if (err instanceof TotalLimitError) {
          showApiLimitModal('total');
        } else if (err instanceof TrialExpiredError) {
          showApiLimitModal('expired');
        } else {
            console.error('Error adding patient and starting session:', err);
            const message = '환자 등록 또는 세션 시작에 실패했습니다.';
            setError(message);
            addNotification({ type: 'error', message });
        }
    } finally {
        if (useAppStore.getState().appState === AppState.GENERATING_GUIDE) {
            setAppState(AppState.IDLE);
        }
    }
  },
  addPatientOnly: async (patientInfo: PatientInfo) => {
    const { setError, closePatientFormModal, addNotification } = useAppStore.getState();
    const exists = await db.checkPatientExists(patientInfo.name, patientInfo.dob);
    if (exists) {
        addNotification({ type: 'error', message: '동일한 이름과 생년월일을 가진 환자가 이미 존재합니다.' });
        return;
    }
    try {
        const patientId = await db.addPatient(patientInfo);
        useAnalyticsStore.getState().trackEvent('PATIENT_REGISTERED', patientId);
        closePatientFormModal();
        await get().loadPatients();
        addNotification({ type: 'success', message: `'${patientInfo.name}' 환자가 등록되었습니다.` });
    } catch (err) {
        console.error('Patient registration error:', err);
        const message = '환자 등록에 실패했습니다.';
        setError(message);
        addNotification({ type: 'error', message });
    }
  },
  deletePatient: async (patientId: number) => {
    if (!window.confirm("정말로 이 환자를 삭제하시겠습니까? 환자와 관련된 모든 진료 기록이 영구적으로 삭제됩니다.")) {
        return;
    }
    try {
        const sessionsToDelete = await db.getSessionsForPatient(patientId);
        for (const session of sessionsToDelete) {
            await db.deleteSession(session.id);
        }
        await db.deletePatient(patientId);
        useAppStore.getState().addNotification({ type: 'info', message: '환자 정보가 삭제되었습니다.' });
        get().unselectPatient();
        await get().loadPatients();
    } catch (err) {
        console.error("Failed to delete patient:", err);
        const message = "환자 정보 삭제에 실패했습니다.";
        useAppStore.getState().setError(message);
        useAppStore.getState().addNotification({ type: 'error', message });
    }
  },
  updatePatientBriefing: async (patient: Patient) => {
    const { setAbortController, setLoadingMessage, addNotification, setError, showApiLimitModal } = useAppStore.getState();
    const { userProfile } = useProfileStore.getState();
    const { patientSessions } = useSessionStore.getState();

    if (patientSessions.length === 0) {
      addNotification({ type: 'info', message: '브리핑을 생성할 진료 기록이 없습니다.' });
      return;
    }

    const controller = new AbortController();
    setAbortController(controller);
    setLoadingMessage('AI 환자 브리핑을 업데이트 중입니다...');

    try {
      const briefing = await geminiService.generatePatientBriefing(patient, patientSessions, userProfile, controller.signal);
      useAnalyticsStore.getState().trackEvent('PATIENT_BRIEFING', patient.id);
      
      const updatedPatient = { ...patient, briefing };
      await db.updatePatient(updatedPatient);
      set({ selectedPatient: updatedPatient });
      addNotification({ type: 'success', message: `'${patient.name}'님의 브리핑이 업데이트되었습니다.` });

    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        console.log('Briefing generation cancelled.');
      } else if (err instanceof DailyLimitError) {
        showApiLimitModal('daily');
      } else if (err instanceof TotalLimitError) {
        showApiLimitModal('total');
      } else if (err instanceof TrialExpiredError) {
        showApiLimitModal('expired');
      } else {
        console.error("Failed to update patient briefing:", err);
        const message = err instanceof Error ? err.message : '환자 브리핑 업데이트에 실패했습니다.';
        setError(message);
        addNotification({ type: 'error', message });
      }
    } finally {
      if (useAppStore.getState().abortController === controller) {
        setAbortController(null);
        setLoadingMessage(null);
      }
    }
  },
  loadSampleData: async () => {
    const { setAppState, setError } = useAppStore.getState();
    setAppState(AppState.SAVING);
    try {
      const allPatients = await db.getAllPatients();
      let samplePatient = allPatients.find(p => p.chartNumber === 'SAMPLE-001');

      if (!samplePatient) {
        const patientId = await db.addPatient(samplePatientInfo);
        const createdPatient = await db.getPatient(patientId);
        if (!createdPatient) throw new Error("Sample patient could not be created.");
        samplePatient = createdPatient;
      }
      
      const existingSessions = await db.getSessionsForPatient(samplePatient.id);

      if (existingSessions.length < 4) {
          for(const session of existingSessions) await db.deleteSession(session.id);
          
          const now = Date.now();
          const day = 86400000;
          const initialSession = { ...sampleSessionData, patientId: samplePatient.id, id: now - day * 21, name: `${samplePatientInfo.name}님 (${new Date(now - day * 21).toLocaleDateString()})` };
          const followUpSession = { ...sampleFollowUpSessionData, patientId: samplePatient.id, id: now - day * 14, name: `${samplePatientInfo.name}님 (${new Date(now - day * 14).toLocaleDateString()})` };
          const prescriptionSession = { ...samplePrescriptionSessionData, patientId: samplePatient.id, id: now - day * 7, name: `${samplePatientInfo.name}님 (${new Date(now - day * 7).toLocaleDateString()})` };
          const followUpPrescriptionSession = { ...sampleFollowUpPrescriptionSessionData, patientId: samplePatient.id, id: now, name: `${samplePatientInfo.name}님 (${new Date(now).toLocaleDateString()})` };
          
          await db.saveSession(initialSession);
          await db.saveSession(followUpSession);
          await db.saveSession(prescriptionSession);
          await db.saveSession(followUpPrescriptionSession);
      }
      
      await get().loadPatients();
      if (samplePatient) {
        await get().selectPatient(samplePatient);
      }
    } catch (err) {
      console.error("Failed to load sample data:", err);
      setError("샘플 데이터를 불러오는 데 실패했습니다.");
    } finally {
        setAppState(AppState.IDLE);
    }
  },
  exportAllData: async () => {
    try {
      const patients = await db.getAllPatients();
      const sessions = await db.getAllSessions();
      const dataToExport = {
        patients,
        sessions,
        sourceApp: "AHA EMR Assistant",
        version: "1.0",
        exportDate: new Date().toISOString(),
      };
      downloadJsonFile(dataToExport, `aha-emr-backup-${new Date().toISOString().split('T')[0]}.json`);
    } catch (err) {
      console.error("Failed to export data:", err);
      useAppStore.getState().setError("데이터 내보내기에 실패했습니다.");
    }
  },
  importAllData: async (file: File) => {
    const { setError, addNotification } = useAppStore.getState();
    if (!file.type.includes('json')) {
      const message = "올바른 JSON 파일을 선택해주세요.";
      setError(message);
      addNotification({ type: 'error', message });
      return;
    }
    
    const jsonString = await file.text();
    try {
      const data = JSON.parse(jsonString);
      if (!data.patients || !data.sessions) {
        throw new Error("가져오기 파일의 형식이 올바르지 않습니다. 'patients'와 'sessions' 배열이 필요합니다.");
      }

      const oldPatientIdToNewIdMap = new Map<number, number>();
      const allCurrentPatients = await db.getAllPatients();

      let newPatientCount = 0;

      for (const importedPatient of data.patients) {
        const existingPatient = allCurrentPatients.find(p => p.name === importedPatient.name && p.dob === importedPatient.dob);

        if (existingPatient) {
          oldPatientIdToNewIdMap.set(importedPatient.id, existingPatient.id);
        } else {
          const { id, ...newPatientData } = importedPatient;
          const newPatientId = await db.addPatient(newPatientData);
          oldPatientIdToNewIdMap.set(id, newPatientId);
          newPatientCount++;
        }
      }

      let importedSessionCount = 0;
      for (const importedSession of data.sessions) {
        const newPatientId = oldPatientIdToNewIdMap.get(importedSession.patientId);
        if (newPatientId === undefined) {
          console.warn(`Skipping session ${importedSession.id} for unmappable patient ${importedSession.patientId}`);
          continue;
        }

        const existingSession = await db.getSession(importedSession.id);
        if (existingSession) {
          continue; // Skip duplicate session
        }

        const newSession = { ...importedSession, patientId: newPatientId };
        await db.saveSession(newSession);
        importedSessionCount++;
      }

      const message = `${newPatientCount}명의 신규 환자 정보와 ${importedSessionCount}개의 진료 기록을 성공적으로 가져왔습니다.`;
      addNotification({ type: 'success', message });
      await get().loadPatients();
    } catch (err) {
      console.error("Failed to import data:", err);
      const message = err instanceof Error ? err.message : "데이터 가져오기에 실패했습니다. 파일 형식을 확인해주세요.";
      setError(message);
      addNotification({ type: 'error', message });
    }
  },
  reset: () => set(initialState),
}));