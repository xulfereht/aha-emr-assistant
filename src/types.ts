

export interface ImageData {
  base64: string;
  mimeType: string;
}

// Patient demographic information used in forms
export interface PatientInfo {
    name: string;
    chartNumber?: string;
    dob: string;
    gender: 'male' | 'female' | '';
}

export type ModelProvider = 'gemini' | 'openai' | 'anthropic';
export type ModelTier = '성능' | '균형' | '경제';

export interface AIModel {
  id: string; // e.g., 'gemini-2.5-pro'
  provider: ModelProvider;
  providerId: string; // The actual model ID for the API call, e.g., 'gemini-2.5-pro'
  name: string; // User-facing name, e.g., 'Gemini 2.5 Pro'
  enabled: boolean;
  tier: ModelTier;
  description: string;
}

// User profile information based on AHA guide
export interface UserProfile {
  id: 'userProfile'; // a fixed key
  personaName: string;
  herbalFramework: string;
  acupunctureFramework: string;
  clinicName: string;
  englishClinicName: string;
  clinicianName: string;
  englishClinicianName: string;
  clinicAddressKor: string;
  clinicAddressEng: string;
  clinicPhone: string;
  clinicWebsite: string;
  licenseNumber: string;
  defaultMedicationInstructions?: string;
  herbalMedicineInfo?: string;
  defaultCautions?: string;
  // Deprecated fields for migration
  apiKey?: string;
  selectedModel?: 'gemini-2.5-flash' | 'gemini-2.5-pro';
  // New fields for multi-provider support
  apiKeys: {
    gemini: string;
    openai: string;
    anthropic: string;
  };
  models: AIModel[];
  defaultTextModelId: string;
}


// Patient record stored in the database
export interface Patient extends PatientInfo {
  id: number;
  briefing?: string;
}


export interface SoapNote {
  chiefComplaint: string;
  subjective: {
    onset?: string;
    hpi: string;
    pmHx?: string;
    medsAllergies?: string;
    socialHistory?: string;
    ros?: string;
  };
  objective: {
    physicalExam: string;
    labResults?: string;
  };
  assessment: {
    impression: string;
    differentialDiagnosis?: string;
    suggestedKcdCodes?: string;
  };
  plan: {
    treatment?: string;
    medication?: string;
    patientEducation?: string;
    followUp?: string;
  };
}

export enum AppState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  TRANSCRIBING = 'TRANSCRIBING',
  ANALYZING_ASSESSMENT = 'ANALYZING_ASSESSMENT',
  ANALYZING_FINAL = 'ANALYZING_FINAL',
  ANALYZING_REPORT = 'ANALYZING_REPORT',
  ANALYZING_FEEDBACK = 'ANALYZING_FEEDBACK',
  GENERATING_GUIDE = 'GENERATING_GUIDE',
  SAVING = 'SAVING',
  DONE = 'DONE',
  ERROR = 'ERROR',
  ANALYZING_PRESCRIPTION = 'ANALYZING_PRESCRIPTION',
}

export type ReportGenerationStatus = 'idle' | 'loading' | 'success' | 'error';


export enum AppView {
  DASHBOARD = 'DASHBOARD',
  PATIENT_CHART = 'PATIENT_CHART',
  SESSION_WORKFLOW = 'SESSION_WORKFLOW',
  ANALYTICS = 'ANALYTICS',
  SESSION_EXPLORER = 'SESSION_EXPLORER',
}

export type AppStep = 'patientInfo' | 'scribing' | 'assessment' | 'results' | 'prescriptionResult';

export type InputSource = 'none' | 'audio' | 'text' | 'hybrid';

export interface Herb {
  name: string;
  dosage: string;
}

export interface PrescriptionDetails {
  name: string;
  composition: Herb[];
  intent: string;
  notes?: string;
}

export interface HerbalCluster {
  groupName: string;
  herbs: string[];
  description: string;
  vectorScores: {
    reinforcing: number; // 보익
    activating: number;  // 활혈/행기
    clearing: number;    // 청열
    resolving: number;   // 거습
    astringing: number;  // 수렴
  };
}

export interface AlternativeSuggestion {
    direction: string;
    prescriptionName: string;
    rationale: string;
    keyHerbs: string[];
}

export interface PrescriptionAnalysis {
  clusters: HerbalCluster[];
  contrastingSuggestions?: AlternativeSuggestion[];
}

export interface SessionData {
  id: number;
  patientId: number;
  name: string;
  version: number;
  preliminaryNotes: string;
  consultationGuide?: string | null;
  audioBase64: string;
  audioMimeType: string;
  transcript: string;
  clinicalContext: string;
  images?: ImageData[];
  assessmentReport?: string | null;
  agreedPlan?: string;
  patientHandout?: string | null;
  soapNote: SoapNote | null;
  consultationReport: string | null;
  noteFeedback?: string | null;
  isSoapNoteManuallyEdited: boolean;
  inputSource?: InputSource;
  sessionType?: '초진' | '재진' | '처방';
  prescriptionHandout?: string | null;
  clinicianNote?: string | null;
  prescriptionDetails?: PrescriptionDetails | null;
  prescriptionAnalysis?: PrescriptionAnalysis | null;
  summary?: string | null;
  prescriptionChatHistory?: ChatMessage[];
  finalizablePrescriptionPlan?: FinalizedPrescriptionPlan | null;
  isPrescriptionFollowUp?: boolean;
}

export interface SessionListItem {
  id: number;
  name: string;
  lastModified: number;
}

export interface Notification {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
  sessionId?: number;
  targetStep?: AppStep;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface FinalizedPrescriptionPlan {
  prescriptionName: string;
  targetSymptoms: string;
  dosageAndInstructions: string;
  notes: string;
}

export type AiFeature = 
  | 'PATIENT_REGISTERED'
  | 'SESSION_CREATED'
  | 'CONSULTATION_GUIDE'
  | 'TRANSCRIPTION'
  | 'ASSESSMENT_REPORT'
  | 'FINAL_EMR'
  | 'PATIENT_HANDOUT'
  | 'REFINE_HANDOUT'
  | 'CONSULTATION_REPORT'
  | 'NOTE_FEEDBACK'
  | 'FOLLOW_UP_NOTE'
  | 'PATIENT_BRIEFING'
  | 'PRESCRIPTION_CHAT'
  | 'PRESCRIPTION_DOCS'
  | 'HERBAL_ANALYSIS'
  | 'SESSION_SUMMARY';

export interface AnalyticsEvent {
    id?: number;
    date: string; // YYYY-MM-DD
    timestamp: number;
    feature: AiFeature;
    patientId: number | null;
}

export interface DailyStats {
    date: string;
    newPatients: number;
    sessionsCreated: number;
    totalAiFeaturesUsed: number;
    featureCounts: { [key in AiFeature]?: number };
}