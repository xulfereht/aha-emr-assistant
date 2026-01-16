
import { create } from 'zustand';
import type { UserProfile, AIModel } from '../types';
import * as db from '../utils/db';

const defaultModels: AIModel[] = [
  // Anthropic
  { id: 'claude-sonnet-4.0', provider: 'anthropic', providerId: 'claude-sonnet-4-0', name: 'Claude Sonnet 4.0', enabled: true, tier: '성능', description: '차세대 Sonnet 모델. 뛰어난 성능과 속도를 제공합니다.' },
  { id: 'claude-opus-4.1', provider: 'anthropic', providerId: 'claude-opus-4-1', name: 'Claude Opus 4.1', enabled: true, tier: '성능', description: '최고 수준의 이해력과 성능을 갖춘 플래그십 모델입니다.' },
  { id: 'claude-3.7-sonnet', provider: 'anthropic', providerId: 'claude-3-7-sonnet-latest', name: 'Claude 3.7 Sonnet', enabled: true, tier: '성능', description: '최신 Sonnet 모델로, 향상된 성능을 제공합니다.' },
  { id: 'claude-3.5-sonnet', provider: 'anthropic', providerId: 'claude-3-5-sonnet-latest', name: 'Claude 3.5 Sonnet', enabled: true, tier: '성능', description: 'Anthropic의 최신, 가장 지능적인 모델로, 업계 최고의 성능을 제공합니다.' },
  { id: 'claude-3.5-haiku', provider: 'anthropic', providerId: 'claude-3-5-haiku-latest', name: 'Claude 3.5 Haiku', enabled: true, tier: '경제', description: '가장 빠르고 경제적인 3.5세대 모델입니다.' },

  // OpenAI
  { id: 'gpt-5', provider: 'openai', providerId: 'gpt-5', name: 'GPT-5', enabled: true, tier: '성능', description: 'OpenAI의 차세대 플래그십 모델입니다.' },
  { id: 'gpt-5-mini', provider: 'openai', providerId: 'gpt-5-mini', name: 'GPT-5 mini', enabled: true, tier: '균형', description: 'GPT-5의 균형 잡힌 버전입니다.' },
  { id: 'gpt-5-nano', provider: 'openai', providerId: 'gpt-5-nano', name: 'GPT-5 nano', enabled: true, tier: '경제', description: 'GPT-5의 가장 빠르고 경제적인 버전입니다.' },
  { id: 'gpt-4.1', provider: 'openai', providerId: 'gpt-4.1', name: 'GPT-4.1', enabled: true, tier: '성능', description: 'GPT-4의 개선된 버전입니다.' },
  { id: 'gpt-4.1-mini', provider: 'openai', providerId: 'gpt-4.1-mini', name: 'GPT-4.1 mini', enabled: true, tier: '균형', description: 'GPT-4.1의 균형 잡힌 버전입니다.' },
  { id: 'gpt-4.1-nano', provider: 'openai', providerId: 'gpt-4.1-nano', name: 'GPT-4.1 nano', enabled: true, tier: '경제', description: 'GPT-4.1의 가장 빠르고 경제적인 버전입니다.' },
  { id: 'gpt-4o', provider: 'openai', providerId: 'gpt-4o', name: 'GPT-4o', enabled: true, tier: '성능', description: 'OpenAI의 최신 플래그십 모델. 멀티모달 기능을 갖춘 최고 성능.' },
  { id: 'gpt-4o-mini', provider: 'openai', providerId: 'gpt-4o-mini', name: 'GPT-4o mini', enabled: true, tier: '균형', description: 'GPT-4o의 비용 효율적이고 빠른 버전으로, 균형 잡힌 성능을 제공합니다.' },
  { id: 'o4-mini', provider: 'openai', providerId: 'o4-mini', name: 'o4-mini', enabled: true, tier: '균형', description: '최적화된 소형 모델입니다.' },
  { id: 'o3', provider: 'openai', providerId: 'o3', name: 'o3', enabled: true, tier: '경제', description: '초경량, 고속 모델입니다.' },

  // Gemini
  { id: 'gemini-2.5-pro', provider: 'gemini', providerId: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', enabled: true, tier: '성능', description: '가장 복잡한 작업을 위한 최고 품질의 모델입니다.' },
  { id: 'gemini-2.5-flash', provider: 'gemini', providerId: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', enabled: true, tier: '균형', description: '대부분의 작업에 적합한 빠르고 효율적인 모델입니다.' },
  { id: 'gemini-2.5-flash-lite', provider: 'gemini', providerId: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash Lite', enabled: true, tier: '경제', description: '가장 가볍고 빠른 작업을 위한 초고속 경제 모델입니다.' },
  { id: 'gemini-2.0-flash', provider: 'gemini', providerId: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', enabled: true, tier: '균형', description: '이전 세대의 빠르고 효율적인 모델입니다.' },
  { id: 'gemini-2.0-flash-lite', provider: 'gemini', providerId: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite', enabled: true, tier: '경제', description: '이전 세대의 가볍고 빠른 경제 모델입니다.' },
];


const emptyUserProfile: UserProfile = {
  id: 'userProfile',
  personaName: '',
  herbalFramework: '',
  acupunctureFramework: '',
  clinicName: '',
  englishClinicName: '',
  clinicianName: '',
  englishClinicianName: '',
  clinicAddressKor: '',
  clinicAddressEng: '',
  clinicPhone: '',
  clinicWebsite: '',
  licenseNumber: '',
  defaultMedicationInstructions: '1일 2~3회, 식후 30분에 따뜻하게 데워서 복용하세요.',
  herbalMedicineInfo: '한약은 천연물에서 유래한 성분으로 구성되어 있어 비교적 안전하지만, 개인의 체질과 증상에 따라 처방이 달라져야 합니다. 복용 중 불편함이 느껴지면 즉시 복용을 중단하고 연락주세요.',
  defaultCautions: '복용 중 불편감이 있거나 궁금한 점이 있으면 언제든 연락주세요. 다른 약이나 영양제를 복용할 경우, 사전에 알려주시는 것이 좋습니다.',
  apiKeys: {
    gemini: '',
    openai: '',
    anthropic: '',
  },
  models: defaultModels,
  defaultTextModelId: 'gemini-2.5-flash',
};

interface ProfileStoreState {
  userProfile: UserProfile;
  loadProfile: () => Promise<void>;
  saveProfile: (profile: UserProfile) => Promise<void>;
}

export const useProfileStore = create<ProfileStoreState>((set) => ({
  userProfile: emptyUserProfile,
  loadProfile: async () => {
    let profile = await db.getUserProfile();
    
    // Migration logic for old profile structure
    if (profile && profile.apiKey !== undefined && profile.selectedModel !== undefined) {
        console.log("Migrating old user profile to new structure.");
        profile.apiKeys = {
            gemini: profile.apiKey || '',
            openai: '',
            anthropic: '',
        };
        profile.defaultTextModelId = profile.selectedModel || 'gemini-2.5-flash';
        delete profile.apiKey;
        delete profile.selectedModel;
        
        // Ensure models are populated
        if (!profile.models || profile.models.length === 0) {
            profile.models = defaultModels;
        }
    }
    
    if (profile) {
      // Ensure all default models are present in the loaded profile, adding missing ones.
      const loadedModelIds = new Set(profile.models.map(m => m.id));
      const updatedModels = [...profile.models];
      for (const defaultModel of defaultModels) {
          if (!loadedModelIds.has(defaultModel.id)) {
              updatedModels.push(defaultModel);
          }
      }
      profile.models = updatedModels;
      set({ userProfile: { ...emptyUserProfile, ...profile } });
    } else {
      set({ userProfile: emptyUserProfile });
    }
  },
  saveProfile: async (profile) => {
    await db.saveUserProfile(profile);
    set({ userProfile: profile });
    alert("프로필이 저장되었습니다.");
  },
}));
