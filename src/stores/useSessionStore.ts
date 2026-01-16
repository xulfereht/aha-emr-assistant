import { create } from 'zustand';
import type { SessionData, AppStep, SoapNote, ImageData, Patient, UserProfile, InputSource, PrescriptionDetails, PrescriptionAnalysis, ChatMessage, FinalizedPrescriptionPlan } from '../types';
import { AppState, AppView } from '../types';
import * as db from '../utils/db';
import { blobToBase64, base64ToBlob, downloadJsonFile } from '../utils/fileUtils';
import * as geminiService from '../services/geminiService';
import { useAppStore } from './useAppStore';
import { usePatientStore } from './usePatientStore';
import { useProfileStore } from './useProfileStore';
import { useAnalyticsStore } from './useAnalyticsStore';
import { debounce } from '../utils/debounce';

const emptySoapNote: SoapNote = {
  chiefComplaint: '',
  subjective: { hpi: '' },
  objective: { physicalExam: '' },
  assessment: { impression: '' },
  plan: {},
};

type SessionState = Omit<SessionData, 'id' | 'patientId' | 'version'> & {
  currentSessionId: number | null;
  currentPatientId: number | null;
  patientInfo: Omit<Patient, 'id'> | null;
  patientSessions: SessionData[];
  currentStep: AppStep;
  completedSteps: { [key in AppStep]?: boolean };
  audioBlob: Blob | null;
  prescriptionChatHistory: ChatMessage[];
  isPrescriptionChatLoading: boolean;
  finalizablePrescriptionPlan: FinalizedPrescriptionPlan | null;
  isPrescriptionFollowUp: boolean;
  isRefiningHandout: boolean;
  refineHandoutError: string | null;
};

interface SessionActions {
    loadPatientSessions: (patientId: number) => Promise<void>;
    startNewSession: (patient: Patient, preliminaryNotes: string) => Promise<void>;
    startPrescriptionSession: () => Promise<void>;
    loadSession: (session: SessionData) => Promise<void>;
    saveCurrentSession: () => Promise<void>;
    autoSaveSession: (updates?: Partial<SessionData>) => Promise<void>;
    deleteSession: (sessionId: number) => Promise<void>;
    exportSession: (sessionId: number) => Promise<void>;
    updateCurrentSession: (updates: Partial<SessionState>) => void;
    resetCurrentSession: () => void;
    reset: () => void;
    setStep: (step: AppStep) => void;
    processAudio: (audioData: Blob, duration: number) => Promise<void>;
    generateAssessment: () => Promise<void>;
    generateFinalEmr: () => Promise<void>;
    generateConsultationReport: () => Promise<void>;
    generateNoteFeedback: () => Promise<void>;
    generateAndSavePrescriptionAnalysis: () => Promise<void>;
    saveFollowUpNote: (note: SoapNote, memo: string, date: number) => Promise<void>;
    savePastRecord: (date: number, recordType: '초진' | '재진' | '처방', content: string) => Promise<void>;
    startPrescriptionChat: (memo: string) => Promise<void>;
    sendPrescriptionChatMessage: (message: string) => Promise<void>;
    confirmAndGeneratePrescriptionDocs: () => Promise<void>;
    clearPrescriptionPlan: () => void;
    refineHandout: (request: string, handoutType: 'patient' | 'prescription') => Promise<void>;
}

const initialState: SessionState = {
  name: '',
  currentSessionId: null,
  currentPatientId: null,
  patientInfo: null,
  patientSessions: [],
  currentStep: 'patientInfo',
  completedSteps: {},
  preliminaryNotes: '',
  consultationGuide: null,
  audioBase64: '',
  audioMimeType: '',
  audioBlob: null,
  transcript: '',
  clinicalContext: '',
  images: [],
  assessmentReport: null,
  agreedPlan: '',
  patientHandout: null,
  soapNote: JSON.parse(JSON.stringify(emptySoapNote)),
  consultationReport: null,
  noteFeedback: null,
  isSoapNoteManuallyEdited: false,
  inputSource: 'none',
  sessionType: '초진',
  prescriptionHandout: null,
  clinicianNote: null,
  prescriptionDetails: null,
  prescriptionAnalysis: null,
  summary: null,
  prescriptionChatHistory: [],
  isPrescriptionChatLoading: false,
  finalizablePrescriptionPlan: null,
  isPrescriptionFollowUp: false,
  isRefiningHandout: false,
  refineHandoutError: null,
};

const {
    currentSessionId,
    currentPatientId,
    patientInfo,
    patientSessions,
    currentStep,
    completedSteps,
    audioBlob,
    isPrescriptionChatLoading,
    isRefiningHandout,
    refineHandoutError,
    ...initialSessionData
} = initialState;

const debouncedAutoSave = debounce((get: () => SessionState & SessionActions) => {
    const state = get();
    if (state.currentPatientId && state.currentSessionId) {
        state.autoSaveSession();
    }
}, 1500);

export const useSessionStore = create<SessionState & SessionActions>((set, get) => ({
    ...initialState,

    loadPatientSessions: async (patientId) => {
        const sessions = await db.getSessionsForPatient(patientId);
        set({ patientSessions: sessions, currentPatientId: patientId });
    },

    resetCurrentSession: () => set(state => ({
        ...initialState,
        patientSessions: state.patientSessions,
        currentPatientId: state.currentPatientId,
        patientInfo: state.patientInfo,
    })),
    
    reset: () => set(initialState),

    startNewSession: async (patient, preliminaryNotes) => {
        get().resetCurrentSession();
        const { setAppState, setError, setView, setLoadingMessage, addNotification, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();

        set({
            currentPatientId: patient.id,
            patientInfo: { name: patient.name, chartNumber: patient.chartNumber, dob: patient.dob, gender: patient.gender },
            preliminaryNotes,
            completedSteps: { patientInfo: true },
            currentStep: 'scribing',
        });
        setView(AppView.SESSION_WORKFLOW);
        setLoadingMessage('AI가 진료 가이드라인을 생성하고 있습니다...');
        setAppState(AppState.GENERATING_GUIDE);

        const controller = new AbortController();
        setAbortController(controller);

        try {
            const guide = await geminiService.generateConsultationGuide(patient, preliminaryNotes, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('CONSULTATION_GUIDE', patient.id);
            set({ consultationGuide: guide });
            await get().autoSaveSession({ patientId: patient.id, consultationGuide: guide, preliminaryNotes: preliminaryNotes, sessionType: '초진' });
            useAnalyticsStore.getState().trackEvent('SESSION_CREATED', patient.id);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Consultation guide generation cancelled');
            } else {
                const message = err instanceof Error ? err.message : 'AI 진료 가이드라인 생성에 실패했습니다.';
                setError(message);
                addNotification({ type: 'error', message });
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                if (useAppStore.getState().appState === AppState.GENERATING_GUIDE) {
                    setAppState(AppState.IDLE);
                }
            }
        }
    },
    
    startPrescriptionSession: async () => {
        const { selectedPatient } = usePatientStore.getState();
        if (!selectedPatient) return;
        const { setView } = useAppStore.getState();
    
        // Reset the current session state to a clean slate for a prescription workflow.
        get().resetCurrentSession();
    
        // Create a temporary session ID immediately.
        // This ID will be used as a reference point for filtering past sessions
        // and will be persisted when the first chat message is sent.
        const tempSessionId = Date.now();
    
        // Set up a transient (unsaved) session in the store.
        set({
            currentSessionId: tempSessionId,
            patientInfo: { name: selectedPatient.name, chartNumber: selectedPatient.chartNumber, dob: selectedPatient.dob, gender: selectedPatient.gender },
            currentPatientId: selectedPatient.id,
            sessionType: '처방',
            currentStep: 'scribing', // The step that renders PrescriptionStep
            completedSteps: { patientInfo: true },
        });
    
        // Navigate to the session workflow view.
        setView(AppView.SESSION_WORKFLOW);
    },

    loadSession: async (session) => {
        const { setAppState, setError, setView } = useAppStore.getState();
        
        try {
            const patient = await db.getPatient(session.patientId);
            if (!patient) throw new Error("Patient not found");
            
            let audioBlob = null;
            if (session.audioBase64 && session.audioMimeType) {
                audioBlob = base64ToBlob(session.audioBase64, session.audioMimeType);
            }

            let targetStep: AppStep = 'scribing';
            const completed: { [key in AppStep]?: boolean } = { patientInfo: true };
            
            if (session.sessionType === '처방' && session.prescriptionDetails) {
                targetStep = 'prescriptionResult';
                completed.scribing = true;
                completed.prescriptionResult = true;
            } else if (session.isSoapNoteManuallyEdited) {
                targetStep = 'results';
                completed.scribing = true;
                completed.assessment = true;
            } else if (session.soapNote && Object.keys(session.soapNote.plan || {}).length > 0) {
                targetStep = 'results';
                completed.scribing = true;
                completed.assessment = true;
            } else if (session.assessmentReport) {
                targetStep = 'assessment';
                completed.scribing = true;
            }

            set(state => ({
                ...initialState,
                patientSessions: state.patientSessions,
                ...session,
                currentSessionId: session.id,
                currentPatientId: session.patientId,
                patientInfo: { name: patient.name, chartNumber: patient.chartNumber, dob: patient.dob, gender: patient.gender },
                audioBlob,
                currentStep: targetStep,
                completedSteps: completed,
                prescriptionChatHistory: session.prescriptionChatHistory || [],
                finalizablePrescriptionPlan: session.prescriptionDetails ? null : (session.finalizablePrescriptionPlan || null),
                isPrescriptionFollowUp: session.isPrescriptionFollowUp || false,
            }));
            setView(AppView.SESSION_WORKFLOW);
            setAppState(AppState.IDLE);

        } catch(err) {
            console.error("Failed to load session:", err);
            setError("세션 파일을 불러오는 데 실패했습니다.");
            usePatientStore.getState().unselectPatient();
        }
    },
    
    saveCurrentSession: async () => {
        await get().autoSaveSession();
        useAppStore.getState().addNotification({
            type: 'success',
            message: '세션이 성공적으로 저장되었습니다.',
            sessionId: get().currentSessionId,
        });
    },

    autoSaveSession: async (updates = {}) => {
        const state = get();
        if (!state.currentPatientId) return;

        let sessionId = state.currentSessionId;
        if (!sessionId) {
            sessionId = Date.now();
            set({ currentSessionId: sessionId });
        }

        try {
            const audioBase64 = state.audioBlob ? await blobToBase64(state.audioBlob) : state.audioBase64;
            
            const sessionData: SessionData = {
                id: sessionId,
                patientId: state.currentPatientId,
                name: state.name || `${state.patientInfo?.name}님 (${new Date(sessionId).toLocaleDateString()})`,
                version: 5,
                preliminaryNotes: state.preliminaryNotes,
                consultationGuide: state.consultationGuide,
                audioBase64,
                audioMimeType: state.audioBlob?.type || state.audioMimeType,
                transcript: state.transcript,
                clinicalContext: state.clinicalContext,
                images: state.images,
                assessmentReport: state.assessmentReport,
                agreedPlan: state.agreedPlan,
                patientHandout: state.patientHandout,
                prescriptionHandout: state.prescriptionHandout,
                clinicianNote: state.clinicianNote,
                prescriptionDetails: state.prescriptionDetails,
                prescriptionAnalysis: state.prescriptionAnalysis,
                soapNote: state.soapNote,
                consultationReport: state.consultationReport,
                noteFeedback: state.noteFeedback,
                isSoapNoteManuallyEdited: state.isSoapNoteManuallyEdited,
                inputSource: state.inputSource,
                sessionType: state.sessionType,
                summary: state.summary,
                prescriptionChatHistory: state.prescriptionChatHistory,
                finalizablePrescriptionPlan: state.finalizablePrescriptionPlan,
                isPrescriptionFollowUp: state.isPrescriptionFollowUp,
                ...updates,
            };

            await db.saveSession(sessionData);

            // Update the in-memory list of sessions to prevent stale data
            set(currentState => {
                const index = currentState.patientSessions.findIndex(s => s.id === sessionData.id);
                const newPatientSessions = [...currentState.patientSessions];

                if (index !== -1) {
                    // Update existing session
                    newPatientSessions[index] = sessionData;
                    return { patientSessions: newPatientSessions };
                } else {
                    // Add new session and re-sort
                    newPatientSessions.push(sessionData);
                    newPatientSessions.sort((a, b) => b.id - a.id);
                    return { patientSessions: newPatientSessions };
                }
            });

        } catch (e) {
            console.error("Auto-save failed:", e);
        }
    },
    
    deleteSession: async (sessionId: number) => {
        const patientId = get().currentPatientId;
        await db.deleteSession(sessionId);
        if (patientId) {
            await get().loadPatientSessions(patientId);
        }
        useAppStore.getState().addNotification({
            type: 'info',
            message: '진료 기록이 삭제되었습니다.',
        });
    },
    
    exportSession: async (sessionId: number) => {
        const { addNotification } = useAppStore.getState();
        try {
            const sessionData = await db.getSession(sessionId);
            if (sessionData) {
                downloadJsonFile(sessionData, `aha-emr-session-${sessionData.id}.json`);
            } else {
                addNotification({ type: 'error', message: '세션을 찾을 수 없습니다.' });
            }
        } catch (err) {
            console.error("Failed to export session:", err);
            addNotification({ type: 'error', message: '세션 내보내기에 실패했습니다.' });
        }
    },

    updateCurrentSession: (updates) => {
        set(updates);
        debouncedAutoSave(get);
    },

    setStep: (step) => set({ currentStep: step }),

    processAudio: async (audioData, duration) => {
        const { setAppState, setError, setLoadingMessage, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();

        if (duration > 1 && audioData.size < 1024) {
            setError("녹음된 내용에 소리가 없습니다. 마이크가 음소거되었는지 확인 후 다시 시도해주세요.");
            return;
        }

        get().updateCurrentSession({ audioBlob: audioData });
        setAppState(AppState.TRANSCRIBING);
        setLoadingMessage('음성을 텍스트로 변환하는 중입니다...');
        const controller = new AbortController();
        setAbortController(controller);

        try {
            const transcribedText = await geminiService.transcribeAudio(audioData, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('TRANSCRIPTION', get().currentPatientId);
            const state = get();
            const newTranscript = state.transcript ? `${state.transcript}\n\n${transcribedText}`.trim() : transcribedText;
            const newInputSource = state.inputSource === 'text' ? 'hybrid' : 'audio';
            
            get().updateCurrentSession({
                transcript: newTranscript,
                inputSource: newInputSource,
            });
            
        } catch (err) {
             if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Transcription cancelled');
            } else {
                console.error('Audio processing error:', err);
                setError(err instanceof Error ? err.message : '오디오 파일 처리 중 오류가 발생했습니다.');
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.IDLE);
            }
        }
    },

    generateAssessment: async () => {
        const { setAppState, setError, setLoadingMessage, addNotification, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();
        
        if (!state.transcript.trim() && (state.images || []).length === 0) {
            setError('분석할 내용이 없습니다. 상담 내용을 입력하거나 이미지를 추가해주세요.');
            return;
        }
        if (!state.patientInfo) {
            setError('환자 정보가 없습니다.');
            return;
        }

        const controller = new AbortController();
        setAbortController(controller);
        setLoadingMessage('AI가 심층 분석 리포트를 작성하고 있습니다...');
        setAppState(AppState.ANALYZING_ASSESSMENT);

        try {
            const fullContext = state.preliminaryNotes ? `[데스크 예진 정보]\n${state.preliminaryNotes}\n\n[추가 진료 정보]\n${state.clinicalContext}` : state.clinicalContext;
            const report = await geminiService.generateAssessmentReport(state.patientInfo, state.transcript, fullContext, state.images || [], userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('ASSESSMENT_REPORT', state.currentPatientId);
            set({
                assessmentReport: report,
                agreedPlan: '',
                completedSteps: { ...state.completedSteps, scribing: true },
                currentStep: 'assessment',
            });
            
            await get().autoSaveSession({ assessmentReport: report });
            
            addNotification({
                type: 'success',
                message: `'${state.patientInfo?.name}'님의 AI 분석 리포트가 생성되었습니다.`,
                sessionId: get().currentSessionId!,
                targetStep: 'assessment',
            });
            
        } catch (err) {
             if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Assessment generation cancelled');
            } else {
                const errorMessage = err instanceof Error ? err.message : 'AI 분석 리포트 생성에 실패했습니다.';
                setError(errorMessage);
                addNotification({ type: 'error', message: errorMessage });
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.IDLE);
            }
        }
    },
    
    generateFinalEmr: async () => {
        const { setAppState, setError, setLoadingMessage, addNotification, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();
        const { updatePatientBriefing } = usePatientStore.getState();
        const patient = usePatientStore.getState().selectedPatient;

        if (!state.agreedPlan.trim()) {
            setError('환자와 합의된 최종 치료 계획을 입력해주세요.');
            return;
        }
        if (!state.patientInfo || !state.currentPatientId || !patient) {
            setError('환자 정보가 없습니다.');
            return;
        }
        
        const controller = new AbortController();
        setAbortController(controller);
        setLoadingMessage('최종 EMR과 환자 안내문을 생성하고 있습니다...');
        setAppState(AppState.ANALYZING_FINAL);

        try {
            const fullContext = state.preliminaryNotes ? `[데스크 예진 정보]\n${state.preliminaryNotes}\n\n[추가 진료 정보]\n${state.clinicalContext}` : state.clinicalContext;
            
            const [finalNote, handout] = await Promise.all([
                geminiService.generateFinalEmr(state.patientInfo, state.transcript, fullContext, state.images || [], state.assessmentReport || '', state.agreedPlan, userProfile, controller.signal),
                geminiService.generatePatientHandout(state.patientInfo, state.assessmentReport || '', state.agreedPlan, userProfile, controller.signal)
            ]);
            useAnalyticsStore.getState().trackEvent('FINAL_EMR', state.currentPatientId);
            useAnalyticsStore.getState().trackEvent('PATIENT_HANDOUT', state.currentPatientId);

            const sessionDataForSummary: Partial<SessionData> = {
                sessionType: '초진',
                soapNote: finalNote,
            };
            const summary = await geminiService.generateSessionSummary(sessionDataForSummary as SessionData, patient, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('SESSION_SUMMARY', state.currentPatientId);

            set({
                soapNote: finalNote,
                patientHandout: handout,
                summary: summary,
                completedSteps: { ...state.completedSteps, assessment: true },
                currentStep: 'results',
            });
            
            await get().autoSaveSession({ soapNote: finalNote, patientHandout: handout, agreedPlan: state.agreedPlan, summary });
            
            await get().loadPatientSessions(state.currentPatientId);
            await updatePatientBriefing(patient);
            
            addNotification({
                type: 'success',
                message: `'${patient.name}'님의 최종 EMR 및 안내문이 생성되었습니다.`,
                sessionId: get().currentSessionId!,
                targetStep: 'results',
            });

        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Final EMR generation cancelled');
            } else {
                const errorMessage = err instanceof Error ? err.message : '최종 EMR 및 환자 안내문 생성에 실패했습니다.';
                setError(errorMessage);
                addNotification({ type: 'error', message: errorMessage });
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.DONE);
            }
        }
    },
    
    generateConsultationReport: async () => {
        const { setAppState, setError, setLoadingMessage, addNotification, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();

        if (!state.transcript) {
            setError('분석할 스크립트 내용이 없습니다.');
            return;
        }
        
        const controller = new AbortController();
        setAbortController(controller);
        setLoadingMessage('상담 품질 분석 리포트를 생성하고 있습니다...');
        setAppState(AppState.ANALYZING_REPORT);

        try {
            const report = await geminiService.generateConsultationReport(state.transcript, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('CONSULTATION_REPORT', state.currentPatientId);
            set({ consultationReport: report });
            await get().autoSaveSession({ consultationReport: report });
             addNotification({
                type: 'success',
                message: `'${state.patientInfo?.name}'님의 상담 분석 리포트가 생성되었습니다.`,
                sessionId: get().currentSessionId!,
                targetStep: 'results',
            });
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Report generation cancelled');
            } else {
                const errorMessage = err instanceof Error ? err.message : '상담 분석 리포트 생성에 실패했습니다.';
                setError(errorMessage);
                addNotification({ type: 'error', message: errorMessage });
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.DONE);
            }
        }
    },
    
    generateNoteFeedback: async () => {
        const { setAppState, setError, setLoadingMessage, addNotification, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();
        if (!state.transcript) {
            setError('분석할 상담 내용이 없습니다.');
            return;
        }
        
        const controller = new AbortController();
        setAbortController(controller);
        setLoadingMessage('차팅 완성도 분석 리포트를 생성하고 있습니다...');
        setAppState(AppState.ANALYZING_FEEDBACK);

        try {
            const feedback = await geminiService.generateNoteFeedback(state.transcript, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('NOTE_FEEDBACK', state.currentPatientId);
            set({ noteFeedback: feedback });
            await get().autoSaveSession({ noteFeedback: feedback });
             addNotification({
                type: 'success',
                message: `'${state.patientInfo?.name}'님의 차팅 완성도 분석이 완료되었습니다.`,
                sessionId: get().currentSessionId!,
                targetStep: 'results',
            });
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Feedback generation cancelled');
            } else {
                const errorMessage = err instanceof Error ? err.message : '차팅 완성도 분석 생성에 실패했습니다.';
                setError(errorMessage);
                addNotification({ type: 'error', message: errorMessage });
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.DONE);
            }
        }
    },

    saveFollowUpNote: async (note, memo, date) => {
        const { setAppState, setError, setAbortController, setLoadingMessage } = useAppStore.getState();
        const { selectedPatient } = usePatientStore.getState();
        const { userProfile } = useProfileStore.getState();

        if (!selectedPatient) return;
        
        const controller = new AbortController();
        setAbortController(controller);
        setLoadingMessage("재진 기록 저장 중...");
        setAppState(AppState.SAVING);
        try {
            const sessionId = date;
            const sessionData: SessionData = {
                id: sessionId,
                patientId: selectedPatient.id,
                name: `${selectedPatient.name}님 (${new Date(sessionId).toLocaleDateString()})`,
                version: 5,
                sessionType: '재진',
                transcript: memo,
                soapNote: note,
                summary: '', 
                preliminaryNotes: '',
                consultationGuide: null,
                audioBase64: '',
                audioMimeType: '',
                clinicalContext: '',
                images: [],
                assessmentReport: null,
                agreedPlan: '',
                patientHandout: null,
                prescriptionHandout: null,
                consultationReport: null,
                noteFeedback: null,
                isSoapNoteManuallyEdited: false,
                inputSource: 'text',
            };
            const summary = await geminiService.generateSessionSummary(sessionData, selectedPatient, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('SESSION_SUMMARY', selectedPatient.id);
            sessionData.summary = summary;

            await db.saveSession(sessionData);
            useAnalyticsStore.getState().trackEvent('SESSION_CREATED', selectedPatient.id);
            await get().loadPatientSessions(selectedPatient.id);
        } catch (e) {
             if (e instanceof DOMException && e.name === 'AbortError') {
                 console.log('Follow-up note save cancelled');
            } else {
                setError("재진 기록 저장에 실패했습니다.");
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.IDLE);
            }
        }
    },
        
    savePastRecord: async (date, recordType, content) => {
      const { setAppState, setError } = useAppStore.getState();
      const { selectedPatient } = usePatientStore.getState();
  
      if (!selectedPatient) return;
  
      setAppState(AppState.SAVING);
      try {
          const sessionId = date;
          let sessionData: SessionData;
  
          if (recordType === '처방') {
              sessionData = {
                  id: sessionId,
                  patientId: selectedPatient.id,
                  name: `${selectedPatient.name}님 (${new Date(sessionId).toLocaleDateString()}) - 과거 기록`,
                  version: 5,
                  sessionType: '처방',
                  clinicianNote: content,
                  prescriptionDetails: {
                      name: '과거 처방 (수동 입력)',
                      intent: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
                      composition: [],
                      notes: '수동으로 입력된 과거 처방 기록입니다.',
                  },
                  summary: `[수동입력] 처방 - ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
                  soapNote: null,
                  transcript: '',
                  preliminaryNotes: '',
                  consultationGuide: null,
                  audioBase64: '',
                  audioMimeType: '',
                  clinicalContext: '',
                  images: [],
                  assessmentReport: null,
                  agreedPlan: '',
                  patientHandout: null,
                  consultationReport: null,
                  noteFeedback: null,
                  isSoapNoteManuallyEdited: true,
                  inputSource: 'text',
                  prescriptionHandout: null,
                  prescriptionAnalysis: null,
                  prescriptionChatHistory: [],
                  finalizablePrescriptionPlan: null,
                  isPrescriptionFollowUp: false,
              };
          } else { // '초진' or '재진'
              sessionData = {
                  id: sessionId,
                  patientId: selectedPatient.id,
                  name: `${selectedPatient.name}님 (${new Date(sessionId).toLocaleDateString()}) - 과거 기록`,
                  version: 5,
                  sessionType: recordType,
                  transcript: content,
                  summary: `[수동입력] ${recordType} - ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
                  soapNote: {
                      chiefComplaint: `${recordType} (${new Date(sessionId).toLocaleDateString()})`,
                      subjective: { hpi: content },
                      objective: { physicalExam: '과거 기록에서 수동 입력됨' },
                      assessment: { impression: '과거 기록에서 수동 입력됨' },
                      plan: {},
                  },
                  preliminaryNotes: '',
                  consultationGuide: null,
                  audioBase64: '',
                  audioMimeType: '',
                  clinicalContext: '',
                  images: [],
                  assessmentReport: null,
                  agreedPlan: '',
                  patientHandout: null,
                  consultationReport: null,
                  noteFeedback: null,
                  isSoapNoteManuallyEdited: true,
                  inputSource: 'text',
                  clinicianNote: null,
                  prescriptionDetails: null,
                  prescriptionHandout: null,
                  prescriptionAnalysis: null,
                  prescriptionChatHistory: [],
                  finalizablePrescriptionPlan: null,
                  isPrescriptionFollowUp: false,
              };
          }
          await db.saveSession(sessionData);
          useAnalyticsStore.getState().trackEvent('SESSION_CREATED', selectedPatient.id);
          await get().loadPatientSessions(selectedPatient.id);
      } catch (e) {
          setError("과거 기록 저장에 실패했습니다.");
      } finally {
          setAppState(AppState.IDLE);
      }
    },

    generateAndSavePrescriptionAnalysis: async () => {
        const { setAppState, setError, setLoadingMessage, addNotification, setAbortController } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();

        if (!state.currentSessionId || !state.prescriptionDetails) {
            setError('분석할 처방 정보가 없습니다.');
            return;
        }
        
        const controller = new AbortController();
        setAbortController(controller);
        setLoadingMessage('AI가 처방 구성을 분석하고 있습니다...');
        setAppState(AppState.ANALYZING_PRESCRIPTION);
        try {
            const analysis = await geminiService.generateHerbalAnalysis(state.prescriptionDetails, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('HERBAL_ANALYSIS', state.currentPatientId);
            set({ prescriptionAnalysis: analysis });
            await get().autoSaveSession({ prescriptionAnalysis: analysis });
            addNotification({
                type: 'success',
                message: `'${state.prescriptionDetails.name}' 처방 분석이 완료되었습니다.`,
                sessionId: state.currentSessionId,
                targetStep: 'prescriptionResult',
            });
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                 console.log('Analysis generation cancelled');
            } else {
                const errorMessage = err instanceof Error ? err.message : '처방 분석 생성에 실패했습니다.';
                setError(errorMessage);
                addNotification({ type: 'error', message: errorMessage });
            }
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setLoadingMessage(null);
                setAppState(AppState.IDLE);
            }
        }
    },

    startPrescriptionChat: async (memo) => {
        const { setAppState, setError, setLoadingMessage, setAbortController } = useAppStore.getState();
        const { selectedPatient } = usePatientStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();
    
        if (!selectedPatient) {
            setError("처방 논의를 시작할 환자가 선택되지 않았습니다.");
            return;
        }
    
        const sessionId = state.currentSessionId || Date.now();
        if (!state.currentSessionId) {
            set({ currentSessionId: sessionId });
        }
    
        await get().autoSaveSession({
            id: sessionId,
            patientId: selectedPatient.id,
            name: `${selectedPatient.name}님 (${new Date(sessionId).toLocaleDateString()}) - 처방`,
            sessionType: '처방',
            summary: 'AI 처방 논의 대기 중',
        });
        useAnalyticsStore.getState().trackEvent('SESSION_CREATED', selectedPatient.id);
        await get().loadPatientSessions(selectedPatient.id);
    
        const isFollowUp = !!memo.trim() || !!state.patientSessions.some(s => s.id !== sessionId && s.sessionType === '처방' && s.prescriptionDetails);
        set({ isPrescriptionFollowUp: isFollowUp });
    
        const controller = new AbortController();
        setAbortController(controller);
        setAppState(AppState.ANALYZING_PRESCRIPTION);
        setLoadingMessage('AI 1차 처방 제안 준비 중...');
        set({ isPrescriptionChatLoading: true, prescriptionChatHistory: [] });
    
        try {
            const historySessions = get().patientSessions.filter(s => s.id < sessionId);
            const response = await geminiService.generatePrescriptionChatResponse(historySessions, selectedPatient, userProfile, [], memo, isFollowUp, controller.signal);
            useAnalyticsStore.getState().trackEvent('PRESCRIPTION_CHAT', selectedPatient.id);
            const newHistory: ChatMessage[] = [{ role: 'model', content: response }];
            set({ prescriptionChatHistory: newHistory, summary: 'AI 처방 논의 중...' });
            await get().autoSaveSession({ prescriptionChatHistory: newHistory, summary: 'AI 처방 논의 중...' });
        } catch (e) {
            if (e instanceof DOMException && e.name === 'AbortError') return;
            setError(e instanceof Error ? e.message : 'AI 응답 생성 실패');
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setAppState(AppState.IDLE);
                setLoadingMessage(null);
                set({ isPrescriptionChatLoading: false });
            }
        }
    },

    sendPrescriptionChatMessage: async (message) => {
        const { setAppState, setError, setLoadingMessage, setAbortController } = useAppStore.getState();
        const { selectedPatient } = usePatientStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();
    
        if (!message.trim() || !selectedPatient || !state.currentSessionId) return;
    
        const newHistory: ChatMessage[] = [...state.prescriptionChatHistory, { role: 'user', content: message }];
        set({ prescriptionChatHistory: newHistory, isPrescriptionChatLoading: true, finalizablePrescriptionPlan: null });
    
        const controller = new AbortController();
        setAbortController(controller);
        setAppState(AppState.ANALYZING_PRESCRIPTION);
        setLoadingMessage('AI 응답 생성 중...');
    
        try {
            const isFollowUp = state.isPrescriptionFollowUp || false;
            const historySessions = get().patientSessions.filter(s => state.currentSessionId && s.id < state.currentSessionId);
            const responseText = await geminiService.generatePrescriptionChatResponse(historySessions, selectedPatient, userProfile, newHistory, undefined, isFollowUp, controller.signal);
            useAnalyticsStore.getState().trackEvent('PRESCRIPTION_CHAT', selectedPatient.id);
            const finalizationRegex = /\[AHA_PLAN_FINALIZED\]({.*})/;
            const match = responseText.match(finalizationRegex);
    
            if (match && match[1]) {
                const conversationalPart = responseText.replace(finalizationRegex, '').trim();
                const planJson = JSON.parse(match[1]);
                const modelMessage: ChatMessage = { role: 'model', content: conversationalPart };
                const finalHistory: ChatMessage[] = [...newHistory, modelMessage];
                set({
                    prescriptionChatHistory: finalHistory,
                    finalizablePrescriptionPlan: planJson,
                });
                await get().autoSaveSession({ prescriptionChatHistory: finalHistory, finalizablePrescriptionPlan: planJson });

            } else {
                const modelMessage: ChatMessage = { role: 'model', content: responseText };
                const finalHistory: ChatMessage[] = [...newHistory, modelMessage];
                set({ prescriptionChatHistory: finalHistory });
                await get().autoSaveSession({ prescriptionChatHistory: finalHistory });
            }
        } catch (e) {
            if (e instanceof DOMException && e.name === 'AbortError') return;
            setError(e instanceof Error ? e.message : 'AI 응답 생성 실패');
            set({ prescriptionChatHistory: newHistory }); // Revert on error
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setAppState(AppState.IDLE);
                setLoadingMessage(null);
                set({ isPrescriptionChatLoading: false });
            }
        }
    },
    
    clearPrescriptionPlan: () => set({ finalizablePrescriptionPlan: null }),

    confirmAndGeneratePrescriptionDocs: async () => {
        const { setAppState, setError, setLoadingMessage, setAbortController, addNotification } = useAppStore.getState();
        const { selectedPatient, updatePatientBriefing } = usePatientStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();

        if (!state.finalizablePrescriptionPlan || !selectedPatient || !state.currentPatientId) {
            setError("확정할 처방 계획 또는 환자 정보가 없습니다.");
            return;
        }

        const controller = new AbortController();
        setAbortController(controller);
        setAppState(AppState.ANALYZING_FINAL);
        setLoadingMessage('최종 처방 문서 생성 중...');

        try {
            const historySessions = state.patientSessions.filter(s => state.currentSessionId && s.id < state.currentSessionId);
            const previousPrescription = historySessions.find(s => s.sessionType === '처방' && s.prescriptionDetails);
            const docs = await geminiService.generatePrescriptionDocuments(state.finalizablePrescriptionPlan, historySessions, selectedPatient, userProfile, previousPrescription, controller.signal);
            useAnalyticsStore.getState().trackEvent('PRESCRIPTION_DOCS', selectedPatient.id);
            
            const sessionDataForSummary: Partial<SessionData> = {
                sessionType: '처방',
                prescriptionDetails: docs.prescriptionDetails,
                clinicianNote: docs.clinicianNote,
            };

            const summary = await geminiService.generateSessionSummary(sessionDataForSummary as SessionData, selectedPatient, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('SESSION_SUMMARY', selectedPatient.id);

            const updates: Partial<SessionData> = {
                prescriptionHandout: docs.handoutHtml,
                clinicianNote: docs.clinicianNote,
                prescriptionDetails: docs.prescriptionDetails,
                prescriptionAnalysis: docs.prescriptionAnalysis,
                agreedPlan: `처방명: ${docs.prescriptionDetails.name}. 목표: ${docs.prescriptionDetails.intent}`,
                summary: summary,
                finalizablePrescriptionPlan: null, 
            };
            
            set({
                ...updates,
                currentStep: 'prescriptionResult',
                completedSteps: { ...state.completedSteps, scribing: true, prescriptionResult: true },
            });
            await get().autoSaveSession(updates);
            await get().loadPatientSessions(state.currentPatientId);
            await updatePatientBriefing(selectedPatient);

            addNotification({
                type: 'success',
                message: `'${selectedPatient.name}'님의 처방 기록이 생성되었습니다.`,
                sessionId: get().currentSessionId!,
                targetStep: 'prescriptionResult'
            });
            get().setStep('prescriptionResult');

        } catch (e) {
            if (e instanceof DOMException && e.name === 'AbortError') return;
            setError(e instanceof Error ? e.message : 'AI 문서 생성 실패');
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
                setAppState(AppState.IDLE);
                setLoadingMessage(null);
            }
        }
    },
    refineHandout: async (request: string, handoutType: 'patient' | 'prescription') => {
        const { setAbortController, addNotification } = useAppStore.getState();
        const { userProfile } = useProfileStore.getState();
        const state = get();

        const currentHandout = handoutType === 'patient' ? state.patientHandout : state.prescriptionHandout;

        if (!currentHandout || !state.currentSessionId) return;
    
        set({ isRefiningHandout: true, refineHandoutError: null });
        const controller = new AbortController();
        setAbortController(controller);
    
        try {
            const refinedHtml = await geminiService.refinePatientHandout(currentHandout, request, userProfile, controller.signal);
            useAnalyticsStore.getState().trackEvent('REFINE_HANDOUT', state.currentPatientId);
            const updatePayload = handoutType === 'patient' 
                ? { patientHandout: refinedHtml }
                : { prescriptionHandout: refinedHtml };

            set(updatePayload)
            await get().autoSaveSession(updatePayload);
            addNotification({ type: 'success', message: '환자 안내문이 수정되었습니다.' });
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            const errorMessage = err instanceof Error ? err.message : '안내문 수정에 실패했습니다.';
            set({ refineHandoutError: errorMessage });
        } finally {
            if (useAppStore.getState().abortController === controller) {
                setAbortController(null);
            }
            set({ isRefiningHandout: false });
        }
    },
}));