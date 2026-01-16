

import type { SessionData, Patient, UserProfile, AnalyticsEvent } from '../types';

const DB_NAME = 'MedicalScribeDB';
const PATIENT_STORE_NAME = 'patients';
const SESSION_STORE_NAME = 'sessions';
const SETTINGS_STORE_NAME = 'settings';
const ANALYTICS_STORE_NAME = 'analyticsEvents';
const DB_VERSION = 7; 

let db: IDBDatabase | null = null;

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(db);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      const transaction = (event.target as IDBOpenDBRequest).transaction;

      if (!dbInstance.objectStoreNames.contains(PATIENT_STORE_NAME)) {
        dbInstance.createObjectStore(PATIENT_STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }

      if (!dbInstance.objectStoreNames.contains(SESSION_STORE_NAME)) {
        const sessionStore = dbInstance.createObjectStore(SESSION_STORE_NAME, { keyPath: 'id' });
        sessionStore.createIndex('patientId', 'patientId', { unique: false });
      } else if (transaction) {
          const sessionStore = transaction.objectStore(SESSION_STORE_NAME);
          if (!sessionStore.indexNames.contains('patientId')) {
              sessionStore.createIndex('patientId', 'patientId', { unique: false });
          }
      }
      
      if (!dbInstance.objectStoreNames.contains(SETTINGS_STORE_NAME)) {
        dbInstance.createObjectStore(SETTINGS_STORE_NAME, { keyPath: 'id' });
      }

      if (!dbInstance.objectStoreNames.contains(ANALYTICS_STORE_NAME)) {
        const store = dbInstance.createObjectStore(ANALYTICS_STORE_NAME, { keyPath: 'id', autoIncrement: true });
        store.createIndex('date', 'date', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      db = (event.target as IDBOpenDBRequest).result;
      resolve(db);
    };

    request.onerror = (event) => {
      console.error('IndexedDB error:', (event.target as IDBOpenDBRequest).error);
      reject('IndexedDB error');
    };
  });
};

// --- User Profile Functions ---
export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SETTINGS_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(SETTINGS_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.put(profile);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

export const getUserProfile = async (): Promise<UserProfile | undefined> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SETTINGS_STORE_NAME, 'readonly');
    const store = transaction.objectStore(SETTINGS_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.get('userProfile');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};


// --- Patient Data Functions ---

export const addPatient = async (patient: Omit<Patient, 'id'>): Promise<number> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(PATIENT_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(PATIENT_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.add(patient);
        request.onsuccess = () => resolve(request.result as number);
        request.onerror = () => reject(request.error);
    });
};

export const getPatient = async (id: number): Promise<Patient | undefined> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(PATIENT_STORE_NAME, 'readonly');
    const store = transaction.objectStore(PATIENT_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

export const getAllPatients = async (): Promise<Patient[]> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(PATIENT_STORE_NAME, 'readonly');
    const store = transaction.objectStore(PATIENT_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result.sort((a, b) => a.name.localeCompare(b.name)));
        request.onerror = () => reject(request.error);
    });
};

export const checkPatientExists = async (name: string, dob: string): Promise<boolean> => {
    const allPatients = await getAllPatients();
    const normalizedName = name.trim();
    const normalizedDob = dob.trim();
    return allPatients.some(p => p.name.trim() === normalizedName && p.dob.trim() === normalizedDob);
};


export const updatePatient = async (patient: Patient): Promise<void> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(PATIENT_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(PATIENT_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.put(patient);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

export const deletePatient = async (id: number): Promise<void> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(PATIENT_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(PATIENT_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};


// --- Session Data Functions ---

export const saveSession = async (session: SessionData): Promise<void> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SESSION_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(SESSION_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.put(session);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

export const getSession = async (id: number): Promise<SessionData | undefined> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SESSION_STORE_NAME, 'readonly');
    const store = transaction.objectStore(SESSION_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

export const getSessionsForPatient = async (patientId: number): Promise<SessionData[]> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SESSION_STORE_NAME, 'readonly');
    const store = transaction.objectStore(SESSION_STORE_NAME);
    const index = store.index('patientId');
    return new Promise((resolve, reject) => {
        const request = index.getAll(patientId);
        request.onsuccess = () => resolve(request.result.sort((a,b) => b.id - a.id));
        request.onerror = () => reject(request.error);
    });
};

export const getAllSessions = async (): Promise<SessionData[]> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SESSION_STORE_NAME, 'readonly');
    const store = transaction.objectStore(SESSION_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

export const deleteSession = async (id: number): Promise<void> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(SESSION_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(SESSION_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

// --- Analytics Event Functions ---
export const addAnalyticsEvent = async (event: Omit<AnalyticsEvent, 'id'>): Promise<number> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(ANALYTICS_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(ANALYTICS_STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.add(event);
        request.onsuccess = () => resolve(request.result as number);
        request.onerror = () => reject(request.error);
    });
};

export const getAnalyticsEventsForDate = async (date: string): Promise<AnalyticsEvent[]> => {
    const dbInstance = await openDB();
    const transaction = dbInstance.transaction(ANALYTICS_STORE_NAME, 'readonly');
    const store = transaction.objectStore(ANALYTICS_STORE_NAME);
    const index = store.index('date');
    return new Promise((resolve, reject) => {
        const request = index.getAll(date);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};