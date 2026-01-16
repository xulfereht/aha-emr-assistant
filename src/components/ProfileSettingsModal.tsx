import React, { useState, useEffect } from 'react';
import { useProfileStore, useAppStore } from '../stores';
import { UserProfile, AIModel, ModelProvider, ModelTier } from '../types';
import { ChevronDownIcon, ChevronUpIcon, InformationCircleIcon } from './icons';
import { useTheme } from '../hooks/useTheme';

type Tab = 'personal' | 'clinic' | 'guidance' | 'api';

const TabButton: React.FC<{ label: string; name: Tab; activeTab: Tab; onClick: (tab: Tab) => void }> = ({ label, name, activeTab, onClick }) => (
  <button
    type="button"
    onClick={() => onClick(name)}
    className={`px-4 py-2 font-semibold text-sm rounded-md focus:outline-none transition-colors ${
      activeTab === name ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
    }`}
  >
    {label}
  </button>
);

const InputField: React.FC<{ label: string; name: keyof UserProfile; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string, type?: string }> = ({ label, name, value, onChange, placeholder, type = 'text' }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-foreground mb-1">{label}</label>
        <input type={type} id={name} name={name} value={value} onChange={onChange} placeholder={placeholder} className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" />
    </div>
);

const TextareaField: React.FC<{ label: string; name: keyof UserProfile; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; rows: number, helpText?: string }> = ({ label, name, value, onChange, rows, helpText }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-foreground mb-1">{label}</label>
        <textarea id={name} name={name} value={value} onChange={onChange} rows={rows} className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring" />
        {helpText && <p className="text-xs text-muted-foreground mt-1">{helpText}</p>}
    </div>
);

const APIKeyInput: React.FC<{ provider: ModelProvider; label: string; value: string; onChange: (provider: ModelProvider, value: string) => void; }> = ({ provider, label, value, onChange }) => (
    <div>
        <label htmlFor={`${provider}-api-key`} className="block text-sm font-medium text-foreground mb-1">{label}</label>
        <input
            type="password"
            id={`${provider}-api-key`}
            value={value}
            onChange={(e) => onChange(provider, e.target.value)}
            className="w-full p-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring font-mono"
            placeholder="API 키를 입력하세요"
        />
    </div>
);

const tierColors: Record<ModelTier, string> = {
    '성능': 'bg-destructive-subtle text-destructive-strong border border-destructive-border',
    '균형': 'bg-success-subtle text-success-strong border border-success-border',
    '경제': 'bg-primary-subtle text-primary-strong border border-primary-border',
};

const ApiGuide: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border border-border rounded-lg bg-background">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="w-full flex justify-between items-center p-3 bg-accent/50 hover:bg-accent transition-colors"
              aria-expanded={isOpen}
            >
              <h4 className="font-semibold text-foreground flex items-center gap-2"><InformationCircleIcon className="w-5 h-5 text-info"/>API 키 발급 방법 안내</h4>
              {isOpen ? <ChevronUpIcon className="w-5 h-5" /> : <ChevronDownIcon className="w-5 h-5" />}
            </button>
            {isOpen && (
              <div className="p-4 border-t border-border space-y-3 text-sm text-foreground">
                <p>각 서비스에서 API 키를 발급받아 아래에 입력해주세요. 링크를 클릭하면 해당 페이지로 이동합니다.</p>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Google Gemini:</strong> <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80">Google AI Studio에서 키 생성</a></li>
                  <li><strong>OpenAI (GPT):</strong> <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80">OpenAI Platform에서 키 생성</a></li>
                  <li><strong>Anthropic (Claude):</strong> <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80">Anthropic Console에서 키 생성</a></li>
                </ul>
              </div>
            )}
        </div>
    );
};

const ThemeSelector: React.FC = () => {
    const { themeId, setTheme, themes } = useTheme();
  
    return (
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-3">테마 설정</h3>
        <div className="p-2 bg-accent/50 rounded-md border border-border space-y-2">
          {themes.map(theme => (
            <label key={theme.id} className="flex items-center gap-4 p-3 rounded-md hover:bg-background cursor-pointer transition-colors border-2 border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary-subtle">
              <input
                type="radio"
                name="theme"
                value={theme.id}
                checked={themeId === theme.id}
                onChange={() => setTheme(theme.id)}
                className="w-4 h-4 text-primary bg-background border-muted focus:ring-primary focus:ring-2"
              />
              <div className="flex items-center gap-2">
                <div title="Primary" className="w-5 h-5 rounded-full ring-1 ring-inset ring-border" style={{ backgroundColor: `hsl(${theme.colors['--primary']})` }}></div>
                <div title="Background" className="w-5 h-5 rounded-full ring-1 ring-inset ring-border" style={{ backgroundColor: `hsl(${theme.colors['--background']})`}}></div>
                <div title="Surface" className="w-5 h-5 rounded-full ring-1 ring-inset ring-border" style={{ backgroundColor: `hsl(${theme.colors['--surface']})`}}></div>
              </div>
              <span className="font-semibold text-foreground">{theme.name}</span>
            </label>
          ))}
        </div>
      </div>
    );
  };

const ProfileSettingsModal: React.FC = () => {
  const { userProfile, saveProfile } = useProfileStore();
  const { isProfileModalOpen, closeProfileModal, apiLimitMessageVisible, apiLimitReason } = useAppStore();

  const [formData, setFormData] = useState(userProfile);
  const [activeTab, setActiveTab] = useState<Tab>('personal');

  useEffect(() => {
    if (isProfileModalOpen) {
        setFormData(userProfile);
        if (apiLimitMessageVisible) {
            setActiveTab('api');
        }
    }
  }, [userProfile, isProfileModalOpen, apiLimitMessageVisible]);

  if (!isProfileModalOpen) return null;

  const getApiLimitMessage = () => {
    switch (apiLimitReason) {
      case 'daily':
        return '일일 무료 사용량을 초과했습니다. 내일 다시 시도해주세요.';
      case 'total':
        return '무료 체험 전체 사용량을 모두 소진했습니다.';
      case 'expired':
        return '7일간의 무료 체험 기간이 만료되었습니다.';
      default:
        return 'API 사용량 한도에 도달했습니다.';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleApiKeyChange = (provider: ModelProvider, value: string) => {
    setFormData(prev => ({
      ...prev,
      apiKeys: {
        ...prev.apiKeys,
        [provider]: value,
      },
    }));
  };

  const handleModelToggle = (modelId: string) => {
    setFormData(prev => {
      const newModels = prev.models.map(m =>
        m.id === modelId ? { ...m, enabled: !m.enabled } : m
      );
      // If the default model is disabled, reset to a sensible default
      const isDefaultDisabled = newModels.find(m => m.id === prev.defaultTextModelId)?.enabled === false;
      return {
        ...prev,
        models: newModels,
        defaultTextModelId: isDefaultDisabled ? 'gemini-2.5-flash' : prev.defaultTextModelId,
      };
    });
  };

  const handleSetDefaultModel = (modelId: string) => {
    setFormData(prev => ({ ...prev, defaultTextModelId: modelId }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfile(formData);
    closeProfileModal();
  };
  
  return (
    <div 
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 pb-20 fade-enter-active"
        onClick={closeProfileModal}
        role="dialog" aria-modal="true" aria-labelledby="profile-settings-title"
    >
        <div 
            className="bg-surface rounded-2xl shadow-xl w-full max-w-4xl flex flex-col modal-enter-active"
            onClick={(e) => e.stopPropagation()}
        >
            <form onSubmit={handleSubmit}>
                <header className="p-6 border-b border-border">
                    <h2 id="profile-settings-title" className="text-2xl font-bold text-foreground">프로필 및 AI 페르소나 설정</h2>
                    <p className="text-muted-foreground mt-1">AI가 생성하는 모든 문서와 분석에 이 정보가 활용됩니다.</p>
                </header>

                <div className="p-6 border-b border-border">
                    <div className="flex flex-wrap gap-2 p-1 bg-accent rounded-lg">
                        <TabButton label="기본 정보" name="personal" activeTab={activeTab} onClick={setActiveTab} />
                        <TabButton label="클리닉 정보" name="clinic" activeTab={activeTab} onClick={setActiveTab} />
                        <TabButton label="복약 지도" name="guidance" activeTab={activeTab} onClick={setActiveTab} />
                        <TabButton label="AI/모델 설정" name="api" activeTab={activeTab} onClick={setActiveTab} />
                    </div>
                </div>

                <div className="p-6 space-y-4 max-h-[50vh] overflow-y-auto">
                    {apiLimitMessageVisible && (
                        <div className="p-3 bg-destructive-subtle border border-destructive-border rounded-md text-sm text-destructive-strong mb-4">
                            <p className="font-semibold">{getApiLimitMessage()}</p>
                            <p>계속해서 모든 기능을 사용하시려면 개인 API 키를 등록해주세요.</p>
                        </div>
                    )}
                    {activeTab === 'personal' && (
                        <div className="space-y-4">
                            <InputField label="의료인 이름" name="clinicianName" value={formData.clinicianName} onChange={handleChange} />
                            <InputField label="의료인 영문 이름" name="englishClinicianName" value={formData.englishClinicianName} onChange={handleChange} />
                            <InputField label="면허 번호" name="licenseNumber" value={formData.licenseNumber} onChange={handleChange} />
                            <InputField label="AI 페르소나 이름" name="personaName" value={formData.personaName} onChange={handleChange} placeholder="예: 최연승 원장" />
                            <InputField label="한약 처방 프레임워크" name="herbalFramework" value={formData.herbalFramework} onChange={handleChange} placeholder="예: 상한론 금궤요략 기반 고방" />
                            <InputField label="침구 치료 프레임워크" name="acupunctureFramework" value={formData.acupunctureFramework} onChange={handleChange} placeholder="예: 경락유주에 따른 주치, 아시혈" />
                        </div>
                    )}
                    {activeTab === 'clinic' && (
                        <div className="space-y-4">
                            <InputField label="클리닉 이름" name="clinicName" value={formData.clinicName} onChange={handleChange} />
                            <InputField label="클리닉 영문 이름" name="englishClinicName" value={formData.englishClinicName} onChange={handleChange} />
                            <InputField label="클리닉 주소" name="clinicAddressKor" value={formData.clinicAddressKor} onChange={handleChange} />
                            <InputField label="클리닉 영문 주소" name="clinicAddressEng" value={formData.clinicAddressEng} onChange={handleChange} />
                            <InputField label="클리닉 전화번호" name="clinicPhone" value={formData.clinicPhone} onChange={handleChange} />
                            <InputField label="클리닉 웹사이트 (QR코드 생성용)" name="clinicWebsite" value={formData.clinicWebsite} onChange={handleChange} />
                        </div>
                    )}
                    {activeTab === 'guidance' && (
                        <div className="space-y-4">
                            <TextareaField label="기본 복약 지도" name="defaultMedicationInstructions" value={formData.defaultMedicationInstructions || ''} onChange={handleChange} rows={3} helpText="처방 기록 시 AI가 이 내용을 바탕으로 복약 안내문을 작성합니다." />
                            <TextareaField label="한약 관련 기본 안내" name="herbalMedicineInfo" value={formData.herbalMedicineInfo || ''} onChange={handleChange} rows={4} helpText="환자 안내문에 공통적으로 포함될 한약 관련 정보를 입력합니다." />
                            <TextareaField label="기본 주의사항 안내" name="defaultCautions" value={formData.defaultCautions || ''} onChange={handleChange} rows={3} helpText="환자 안내문 주의사항 섹션에 기본으로 포함될 내용입니다." />
                        </div>
                    )}
                    {activeTab === 'api' && (
                        <div className="space-y-6">
                             <div>
                                <h3 className="text-lg font-semibold text-foreground mb-3">API 키 관리</h3>
                                <div className="space-y-4 p-4 bg-accent/50 rounded-md border border-border">
                                    <ApiGuide />
                                    <div>
                                        <APIKeyInput provider="gemini" label="Google Gemini API Key *" value={formData.apiKeys.gemini} onChange={handleApiKeyChange} />
                                        <p className="text-xs text-muted-foreground mt-1">* 음성 녹음 및 이미지 분석 등 핵심 기능을 사용하려면 Gemini API 키가 반드시 필요합니다.</p>
                                    </div>
                                    <APIKeyInput provider="openai" label="OpenAI API Key" value={formData.apiKeys.openai} onChange={handleApiKeyChange} />
                                    <APIKeyInput provider="anthropic" label="Anthropic API Key" value={formData.apiKeys.anthropic} onChange={handleApiKeyChange} />
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">API 키는 로컬 컴퓨터에만 저장되며 외부로 전송되지 않습니다.</p>
                             </div>
                             <div>
                                <h3 className="text-lg font-semibold text-foreground mb-3">모델 설정</h3>
                                <div className="p-3 bg-info-subtle border border-info-border rounded-md text-sm text-info-strong mb-4">
                                  <p><strong>모델 선택 가이드:</strong> 성능이 좋은 모델은 결과의 질이 높지만 비용과 속도가 느릴 수 있습니다. 경제적인 모델은 간단한 작업에 적합합니다.</p>
                                </div>
                                <div className="border border-border rounded-md overflow-hidden">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-accent/50">
                                            <tr>
                                                <th className="px-4 py-2 w-1/5">Provider</th>
                                                <th className="px-4 py-2 w-2/5">Model</th>
                                                <th className="px-4 py-2 w-1/5">등급</th>
                                                <th className="px-4 py-2 text-center">활성화</th>
                                                <th className="px-4 py-2 text-center">기본</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {formData.models.map((model) => (
                                            <tr key={model.id} className="border-t border-border">
                                                <td className="px-4 py-3 capitalize">{model.provider}</td>
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-foreground">{model.name}</p>
                                                    <p className="text-xs text-muted-foreground">{model.description}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${tierColors[model.tier]}`}>{model.tier}</span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <label className="relative inline-flex items-center cursor-pointer">
                                                        <input type="checkbox" checked={model.enabled} onChange={() => handleModelToggle(model.id)} className="sr-only peer" />
                                                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-primary-border dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                                                    </label>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <input
                                                        type="radio"
                                                        name="default-model"
                                                        checked={formData.defaultTextModelId === model.id}
                                                        disabled={!model.enabled}
                                                        onChange={() => handleSetDefaultModel(model.id)}
                                                        className="w-4 h-4 text-primary bg-gray-100 border-gray-300 focus:ring-primary disabled:opacity-50"
                                                    />
                                                </td>
                                            </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">기본 모델은 텍스트 기반 작업(문서 생성, 분석 등)에 사용됩니다. 음성/이미지 인식에는 최적화된 Gemini 모델이 사용됩니다.</p>
                             </div>
                             <ThemeSelector />
                        </div>
                    )}
                </div>

                <footer className="p-6 bg-accent/30 border-t border-border flex justify-end items-center gap-3">
                    <button type="button" onClick={closeProfileModal} className="px-4 py-2 bg-background text-foreground font-bold rounded-lg border border-border hover:bg-accent">취소</button>
                    <button type="submit" className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90">저장</button>
                </footer>
            </form>
        </div>
    </div>
  );
};

export default ProfileSettingsModal;