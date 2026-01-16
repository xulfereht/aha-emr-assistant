import { GoogleGenAI, Type } from "@google/genai";
import type { SoapNote, ImageData, PatientInfo, UserProfile, Patient, SessionData, ChatMessage, PrescriptionDetails, PrescriptionAnalysis, FinalizedPrescriptionPlan } from '../types';
import { useUsageStore } from '../stores/useUsageStore';
import { useProfileStore } from '../stores/useProfileStore';

export class DailyLimitError extends Error { constructor() { super('daily'); this.name = 'DailyLimitError'; } }
export class TotalLimitError extends Error { constructor() { super('total'); this.name = 'TotalLimitError'; } }
export class TrialExpiredError extends Error { constructor() { super('expired'); this.name = 'TrialExpiredError'; } }

const withApiUsageCheck = <T extends any[], R>(fn: (...args: T) => Promise<R>) => {
    return async (...args: T): Promise<R> => {
        const { canMakeRequest, recordRequest } = useUsageStore.getState();
        const { userProfile } = useProfileStore.getState();
        const hasUserKey = userProfile.apiKeys.gemini.trim().length > 0;
        
        if (!hasUserKey) {
            const result = canMakeRequest();
            if (result !== true) {
                if (result === 'daily') throw new DailyLimitError();
                if (result === 'total') throw new TotalLimitError();
                if (result === 'expired') throw new TrialExpiredError();
            }
        }
        
        const response = await fn(...args);
        
        if (!hasUserKey) {
            recordRequest();
        }
        
        return response;
    };
};

const getAiClient = (userProfile: UserProfile): GoogleGenAI => {
    const geminiApiKey = userProfile.apiKeys?.gemini?.trim();
    if (!geminiApiKey) {
        // This check is now secondary, as the usage store handles the no-key scenario.
        // It's still good for ensuring the app doesn't crash if it tries to make a call without any key.
        const usageStore = useUsageStore.getState();
        const canRequest = usageStore.canMakeRequest();
        if (canRequest !== true) {
             throw new Error("API 사용 한도에 도달했습니다. 프로필 설정에서 개인 API 키를 등록해주세요.");
        }
        // If we are here, it means we are in the trial period without a user key.
        // We will proceed but the actual API call might fail if no default key is provided.
        // For this app, we assume a project-level key is available for trial users.
    }
    // Use the user's key if available, otherwise rely on the environment key for trial.
    const apiKey = geminiApiKey || process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API 키가 설정되지 않았습니다. 프로필 설정에서 API 키를 입력하거나, 앱에 기본 키가 설정되었는지 확인해주세요.");
    }
    return new GoogleGenAI({ apiKey });
};

const getTextModel = (userProfile: UserProfile): string => {
    const { models, defaultTextModelId } = userProfile;
    const isTrial = !userProfile.apiKeys?.gemini?.trim();

    // For trial users, force gemini-2.5-flash to control costs.
    if (isTrial) {
        const flashModel = models.find(m => m.id === 'gemini-2.5-flash');
        if (flashModel) {
            return flashModel.providerId;
        }
        return 'gemini-2.5-flash'; // Hard fallback
    }
    
    const defaultModel = models.find(m => m.id === defaultTextModelId);

    if (defaultModel && defaultModel.enabled && defaultModel.provider === 'gemini') {
        return defaultModel.providerId;
    }

    const fallbackModel = models.find(m => m.provider === 'gemini' && m.enabled);
    if (fallbackModel) {
        console.warn(`Default model "${defaultTextModelId}" is not a valid Gemini model. Falling back to "${fallbackModel.id}".`);
        return fallbackModel.providerId;
    }

    throw new Error("활성화된 Gemini 모델이 없습니다. AI/모델 설정에서 Gemini 모델을 하나 이상 활성화해주세요.");
};

const getMultimodalModel = (userProfile: UserProfile): string => {
    const { models } = userProfile;
    const isTrial = !userProfile.apiKeys?.gemini?.trim();
    
    // For trial users, force gemini-2.5-flash to control costs.
    if (isTrial) {
        const flashModel = models.find(m => m.id === 'gemini-2.5-flash');
        if (flashModel) {
            return flashModel.providerId;
        }
        return 'gemini-2.5-flash'; // Hard fallback
    }
    
    const proModel = models.find(m => m.id === 'gemini-2.5-pro' && m.enabled);
    if (proModel) return proModel.providerId;

    const flashModel = models.find(m => m.id === 'gemini-2.5-flash' && m.enabled);
    if (flashModel) return flashModel.providerId;
    
    const fallbackModel = models.find(m => m.provider === 'gemini' && m.enabled);
    if (fallbackModel) {
        console.warn(`No preferred multimodal model (Gemini 2.5 Pro/Flash) is enabled. Falling back to "${fallbackModel.id}".`);
        return fallbackModel.providerId;
    }

    throw new Error("활성화된 Gemini 멀티모달 모델(Gemini 2.5 Pro 또는 Flash)이 없습니다. AI/모델 설정에서 활성화해주세요.");
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result !== 'string') {
          return reject(new Error("File could not be read as a string."));
        }
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
};

const _transcribeAudio = async (audioBlob: Blob, userProfile: UserProfile, signal: AbortSignal): Promise<string> => {
    const systemInstruction = `You are a highly skilled medical transcriptionist. Your task is to accurately transcribe the following audio file, which contains a conversation between a doctor and a patient. 
    
    Rules:
    1. Transcribe the conversation verbatim.
    2. Identify and label the speakers (e.g., "의사:", "환자:"). If you cannot distinguish, use "발언자 1:", "발언자 2:".
    3. Ensure the output is only the transcribed text in Korean. Do not add any summaries, notes, or extraneous comments.`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = "gemini-2.5-flash";
        const base64Audio = await blobToBase64(audioBlob);

        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: audioBlob.type,
                            data: base64Audio,
                        },
                    },
                    { text: "이 의료 상담 오디오를 한국어로 정확하게 전사해주세요." },
                ],
            },
            config: {
                systemInstruction,
            }
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

        const text = response.text.trim();
        if (!text) {
            throw new Error("AI model returned an empty transcript.");
        }
        return text;

    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error transcribing audio with Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to process the audio file with AI.");
    }
};
export const transcribeAudio = withApiUsageCheck(_transcribeAudio);

const _generateConsultationGuide = async (patientInfo: PatientInfo, preliminaryNotes: string, userProfile: UserProfile, signal: AbortSignal): Promise<string> => {
    const systemInstruction = `You are a helpful clinical assistant AI. Your task is to generate a concise checklist of key questions and examination points for a physician based on initial patient information. The output must be in Korean and formatted as a Markdown list with clear sections. Your suggestions should be tailored to the clinician's persona.

**Clinician's Persona:**
- **Name**: ${userProfile.clinicianName || 'not specified'}
- **Persona**: ${userProfile.personaName || 'not specified'}
- **Herbal Framework**: ${userProfile.herbalFramework || 'not specified'}
- **Acupuncture Framework**: ${userProfile.acupunctureFramework || 'not specified'}

**Rules:**
1.  **Conciseness**: All list items must be **brief keywords or short phrases**, not full sentences. The goal is a quick, scannable briefing for the doctor.
2.  **Structure**: The output must be structured using Markdown Level 3 Headings (###) for each section.
3.  **Sections**: The guide must include the following sections in order: '### 예상 질문', '### 검진 포인트', '### 감별 진단'.
4.  **Content**: Under each heading, provide a bulleted list of relevant points based on the patient's data.
5.  **Language**: All text must be in Korean.
6.  **No Extraneous Text**: Do not add any conversational text, greetings, or summaries before the first heading or after the last list.`;

    let prompt = `환자 초기 정보를 바탕으로 의사를 위한 초진 가이드라인을 생성해주세요.\n\n`;
    prompt += `## 환자 정보\n- 이름: ${patientInfo.name || '미입력'}\n`;
    prompt += `- 생년월일: ${patientInfo.dob || '미입력'}\n`;
    prompt += `- 성별: ${patientInfo.gender === 'male' ? '남성' : patientInfo.gender === 'female' ? '여성' : '미입력'}\n\n`;
    
    if (preliminaryNotes) {
        prompt += `## 데스크 예진 정보\n${preliminaryNotes}\n\n`;
    }

    prompt += `## 요청사항\n위 정보를 바탕으로, 의사가 진료 시 확인해야 할 핵심 질문 및 신체 검진 사항에 대한 체크리스트를 마크다운 형식으로 작성해주세요.`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
            },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) {
            throw new Error("AI model returned an empty guide.");
        }
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating consultation guide from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the consultation guide with AI.");
    }
};
export const generateConsultationGuide = withApiUsageCheck(_generateConsultationGuide);

const _generateAssessmentReport = async (
    patientInfo: PatientInfo,
    transcript: string,
    clinicalContext: string,
    images: ImageData[],
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<string> => {
    const systemInstruction = `You are AHA (Advanced Hanuisa Assistant), an AI clinical partner. Your goal is to analyze the provided clinical data and generate a comprehensive "AI 심층 분석 리포트" in Korean Markdown format.

You MUST STRICTLY follow the structure, formatting, and content rules.

**Core Principles (MANDATORY):**
1.  **Direct Output**: Start your response directly with the first section heading ('## 안전성 검토 (Safety Check)'). Do NOT include any introductory or concluding conversational text, greetings, or summaries.
2.  **Completeness**: You MUST NOT skip, merge, or reorder any sections. ALL sections are mandatory. If there is insufficient information, explicitly state "특이사항 없음" (No specific findings) under the relevant sub-heading.
3.  **Formatting**:
    *   Use Level 2 Markdown headings (\`##\`) for main section titles (e.g., \`## 안전성 검토 (Safety Check)\`).
    *   Use Markdown bold (\`**\`) for sub-headings, which MUST start with the '▶' symbol (e.g., \`**▶ Red Flags & Referral Points**\`).
    *   Use Markdown inline code blocks (\` \`) for core pathomechanism keywords, which MUST start with the '#' symbol (e.g., \`#병리_핵심_키워드\`).
    *   Use Markdown blockquotes (\`>\`) for the "설득 논리 패키지" section.
4.  **No UI Elements**: Do NOT include sections like '[ACTION REQUIRED]' or '[조정 및 피드백]'. These are handled by the application UI.
5.  **Evidence-Based Suggestions**: When suggesting a classical herbal formula in the 'Herbal Medicine [잠정적 제안]' section, you MUST use Google Search to verify its source text (출전) and standard composition/dosage (구성). You must state that the information has been web-verified and cite the source URL in the '출전(Source)' line.

**Output Structure & Formatting (MANDATORY):**

## 안전성 검토 (Safety Check)
**▶ Red Flags & Referral Points**: ...
**▶ Additional Checklist for Ddx**: ...

---
## 한의학적 병리 (Korean Medicine Pathomechanism)
**▶ Scenario A**: ... (Likelihood: X%)
- \`#병리_핵심_키워드\`: ...
- Hypothesis: ...
- Verification Plan: ...

---
## 한약 치료에 대한 임상적 견해 (Clinical Opinion on Herbal Medicine)
**▶ Herbal Medicine Necessity**: ... (One of: 필수, 권장, 선택, 불필요)
> ##### 설득 논리 패키지 (Persuasion Logic Package)
> - 핵심 논리: ...
> - 환자 맞춤형 비유: ...
> - 한의학적 관점 설명: ...
> - 예상 경과 비교: ...
> - 저항 요인 선제 관리: ...

---
## 치료 전략 (Treatment Strategy)
**▶ Herbal Medicine [잠정적 제안]**:
- Option 1: ...
    - 추천 점수: X점 (페르소나 적합도: X%, 증상 일치도: X%)
    - 방증(方證): ...
    - 출전(Source): ... (Web-verified source URL MUST be included here)
    - 구성(Composition): ...
    - 복용법: ...
    - 처방 해설: ...
    - 임상 주의사항: ...
- [최종 처방 결정을 위한 핵심 질문]: ...
**▶ Acupuncture & Ancillary Therapies**:
- Principle: ...
- Points: ...

---
## 예후 (Prognosis)
**▶ Expected Prognosis**: ... (One of: Good, Fair, Guarded)
- Rationale:
    - Positive Factors: ...
    - Negative Factors: ...

---
## 치료 로드맵 (Treatment Roadmap)
**▶ 초기 안정기 (1~4주)**
- 예상 기간: ...
- 측정 목표: ...
**▶ 중기 회복기 (5~12주)**
- 예상 기간: ...
- 측정 목표: ...
**▶ 후기 관리기 (13주 이후)**
- 예상 기간: ...
- 측정 목표: ...

---
## 상담 및 치료 계획 가이드 (Consultation & Planning Guide)
**▶ 치료 계획의 핵심**: ...
**▶ 예상 저항 관리**: ...

---
## 진단 코드 (Diagnostic Codes)
**▶ KCD/ICD-10**: ...
**▶ 한의 상병명 (For Insurance Claim)**: ...

---
## 주석 (Annotations)
...

**Clinician's Persona to apply:**
- **Name**: ${userProfile.clinicianName || 'not specified'}
- **Persona**: ${userProfile.personaName || 'not specified'}
- **Herbal Framework**: ${userProfile.herbalFramework || 'not specified'}
- **Acupuncture Framework**: ${userProfile.acupunctureFramework || 'not specified'}

Now, analyze the following patient data and generate the full report.`;

    const contents: { parts: any[] } = { parts: [] };

    let promptText = `AHA 가이드의 "AI 심층 분석 리포트" 형식에 따라, 아래 환자 정보를 종합하여 리포트를 생성해주세요.\n\n`;

    promptText += `--- PATIENT DATA ---\n`;
    promptText += `[환자 정보]\n- 이름: ${patientInfo.name}\n- 생년월일: ${patientInfo.dob}\n- 성별: ${patientInfo.gender}\n\n`;
    promptText += `[상담 기록]\n${transcript}\n\n`;
    if (clinicalContext) {
        promptText += `[추가 진료 정보]\n${clinicalContext}\n\n`;
    }
    promptText += `--- END OF DATA ---\n\n`;
    promptText += `위 데이터를 바탕으로 지금부터 분석 리포트를 작성합니다.`;

    if (images && images.length > 0) {
        contents.parts.push({ text: "첨부된 환자 관련 이미지입니다." });
        for (const image of images) {
            contents.parts.push({
                inlineData: { mimeType: image.mimeType, data: image.base64 }
            });
        }
    }
    
    contents.parts.push({ text: promptText });

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getMultimodalModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: contents.parts },
            config: {
                systemInstruction,
                tools: [{googleSearch: {}}],
            },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) throw new Error("AI model returned an empty assessment report.");
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating assessment report from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the assessment report with AI.");
    }
};
export const generateAssessmentReport = withApiUsageCheck(_generateAssessmentReport);

const soapSchema = {
    type: Type.OBJECT,
    required: ["chiefComplaint", "subjective", "objective", "assessment", "plan"],
    properties: {
      chiefComplaint: { type: Type.STRING, description: "주호소(Chief Complaint): 환자가 병원을 찾은 가장 주된 이유. 환자의 표현을 바탕으로 한두 문장으로 요약." },
      subjective: {
        type: Type.OBJECT,
        description: "주관적 정보 (환자나 보호자가 직접 말한 내용)",
        required: ["hpi"],
        properties: {
          onset: { type: Type.STRING, description: "발병 시점(Onset): 증상이 처음 나타난 시점." },
          hpi: { type: Type.STRING, description: "현병력(History of Present Illness): 주호소에 대한 자세한 정보(위치, 양상, 강도, 시기, 악화/완화 요인, 동반 증상 등)를 서술형으로 작성." },
          pmHx: { type: Type.STRING, description: "과거력(Past Medical History): 과거 질병, 수술력, 입원력 등." },
          medsAllergies: { type: Type.STRING, description: "복용약 및 알러지(Medications/Allergies): 현재 복용 중인 약과 알려진 알러지 정보." },
          socialHistory: { type: Type.STRING, description: "사회력(Social History): 음주, 흡연, 직업, 최근 해외 여행력 등." },
          ros: { type: Type.STRING, description: "계통 문진(Review of Systems): 주호소 외 다른 신체 계통 관련 증상." },
        },
      },
      objective: {
        type: Type.OBJECT,
        description: "객관적 정보 (의료진이 관찰하고 측정한 사실)",
        required: ["physicalExam"],
        properties: {
          physicalExam: { type: Type.STRING, description: "신체 검진(Physical Examination): 이학적 검사 결과. 제공된 정보가 없으면 대화 내용 기반으로 '대화상 특이소견 없음' 등으로 기록." },
          labResults: { type: Type.STRING, description: "검사 결과(Lab/Imaging Results): 혈액검사, 영상검사 등 관련 결과. 첨부된 이미지가 있다면 그 내용을 분석하여 반영." },
        },
      },
      assessment: {
        type: Type.OBJECT,
        description: "평가 (의료진의 의학적 판단)",
        required: ["impression"],
        properties: {
          impression: { type: Type.STRING, description: "추정 진단(Impression): 가장 가능성 있는 진단명. R/O(Rule out)을 사용하여 감별 진단 포함 가능." },
          differentialDiagnosis: { type: Type.STRING, description: "감별 진단(Differential Diagnosis): 고려해야 할 다른 가능한 진단명들." },
          suggestedKcdCodes: { type: Type.STRING, description: "추천 KCD 코드(Suggested KCD Codes): 추정 진단에 해당하는 한국표준질병사인분류(KCD) 코드 제안. 예: J02.9" },
        },
      },
      plan: {
        type: Type.OBJECT,
        description: "계획 (향후 치료, 검사, 교육 계획). 확정된 치료 계획을 반영하여 작성.",
        properties: {
          treatment: { type: Type.STRING, description: "치료 계획(Treatment Plan): 약물 외 치료, 시술, 수술 등." },
          medication: { type: Type.STRING, description: "처방 계획(Medication Plan): 처방할 약물 정보." },
          patientEducation: { type: Type.STRING, description: "환자에게 설명하고 교육할 내용." },
          followUp: { type: Type.STRING, description: "추적 관찰(Follow-up): 다음 내원 일정이나 추가 검사 안내." },
        },
      },
    },
  };

const _generateFinalEmr = async (
    patientInfo: PatientInfo,
    transcript: string, 
    clinicalContext: string,
    images: ImageData[],
    assessmentReport: string,
    agreedPlan: string,
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<SoapNote> => {
  const systemInstruction = `You are an AI assistant for medical professionals. Your task is to distill a comprehensive '1차 분석 보고서' and a clinician's '확정된 치료 계획' into a structured S.O.A.P. note in JSON format.

  **Rules:**
  1.  **JSON Schema**: Strictly adhere to the provided JSON schema.
  2.  **Source of Truth**:
      - The 'Plan' section of the JSON output MUST be based *only* on the '확정된 치료 계획'.
      - The 'S', 'O', and 'A' sections should be populated by summarizing the relevant sections from the '1차 분석 보고서' ('Part A: EMR 데이터' and 'Part B: 분석 및 전략').
  3.  **Conciseness**: The final EMR should be a concise summary, not a verbatim copy of the analysis report. Extract key findings, diagnoses, and plans.
  4.  **No Extraneous Fields**: If information for a non-required field is not available from the source documents, omit the field from the JSON output. Do not use placeholders like "N/A".
  5.  **Language**: All content must be in Korean.`;
  
  const contents: { parts: any[] } = { parts: [] };

  let promptText = `모든 정보를 종합하여 최종 EMR 차트를 JSON 형식으로 생성해주세요.\n\n`;
  promptText += `--- ALL AVAILABLE DATA ---\n`;
  promptText += `[환자 정보]\n- 이름: ${patientInfo.name}, 생년월일: ${patientInfo.dob}, 성별: ${patientInfo.gender}\n\n`;
  promptText += `[상담 기록]\n${transcript}\n\n`;
  if (clinicalContext) promptText += `[추가 진료 정보]\n${clinicalContext}\n\n`;
  promptText += `[1차 AI 분석 리포트]\n${assessmentReport}\n\n`;
  promptText += `[의사가 확정한 최종 치료 계획]\n${agreedPlan}\n\n`;
  promptText += `--- END OF DATA ---\n\n`;

  if (images && images.length > 0) {
    contents.parts.push({ text: "첨부된 환자 관련 이미지입니다." });
    for (const image of images) {
        contents.parts.push({
            inlineData: { mimeType: image.mimeType, data: image.base64 }
        });
    }
  }

  contents.parts.push({ text: promptText });

  try {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const ai = getAiClient(userProfile);
    const model = getMultimodalModel(userProfile);
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: contents.parts },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: soapSchema,
      },
    });
    
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const jsonText = response.text.trim();
    if (!jsonText) throw new Error("AI model returned an empty response.");

    return JSON.parse(jsonText) as SoapNote;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    console.error("Error generating final EMR from Gemini:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
        throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
    }
    throw new Error("Failed to generate the final EMR with AI.");
  }
};
export const generateFinalEmr = withApiUsageCheck(_generateFinalEmr);

const _generatePatientHandout = async (
    patientInfo: PatientInfo,
    assessmentReport: string,
    agreedPlan: string,
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<string> => {
    const systemInstruction = `You are AHA (Advanced Hanuisa Assistant), an expert in creating patient-friendly clinical documents. Your task is to generate a single, complete HTML file as a string for a "Patient Treatment Plan Handout". You must follow all rules meticulously.

**Primary Goal**: Create a patient handout that is extremely simple, fits on a single A4 page, and strictly avoids specific medical terminology or prescription names. The tone must be encouraging and easy to understand for someone with no medical knowledge.

**MANDATORY RULES:**
1.  **Output Format**: The output MUST be a single, complete HTML document string. Start with \`<!DOCTYPE html>\` and end with \`</html>\`. Do not include any other text, markdown, or explanations outside of the HTML code.
2.  **CSS Styling**: You MUST embed the provided CSS rules within a \`<style>\` tag in the HTML \`<head>\`. Do not alter the CSS.
3.  **Strict A4 Format & Simplicity**: The entire content must fit on a single A4 page when printed. This is the most important rule. Keep all text concise. Use short sentences, bullet points, and simple vocabulary. Avoid lengthy paragraphs. The goal is a document that is welcoming and easy to read at a glance, not an exhaustive report.
4.  **Absolute Prohibition of Specific Names**: Under no circumstances should you mention the names of specific herbal formulas (e.g., '보중익기탕') or individual herbs (e.g., '황기'). Always refer to the treatment in general terms like '맞춤 한약' (custom herbal medicine). Focus only on the overall treatment direction and goals (e.g., '기운을 보강하고 소화를 돕는 치료').
5.  **Content Synthesis**: Synthesize the content from the provided patient data, assessment, and plan. Use a friendly, empathetic, and easy-to-understand tone in Korean. Your primary goal is to create a document the patient can easily understand and refer to.
6.  **Structure & Headings**: The HTML \`<body>\` must follow a clear structure. Use patient-friendly headings for sections, for example: "치료에 앞서, 현재 상태를 알려드립니다", "핵심 치료 방향", "구체적인 치료 계획", "일상 속 건강 관리법", "참고: 한약 치료에 대하여".
7.  **Header & QR Code**:
    - The header MUST use a flexbox layout to place clinic/patient info on the left and a QR code on the right.
    - Check if the \`userProfile.clinicWebsite\` has a value.
    - If it does, generate an \`<img>\` tag for a QR code linking to it. Use the QR Server API URL: \`https://api.qrserver.com/v1/create-qr-code/?size=92x92&data=[URL]\`, where [URL] is the website address. The alt text should be "클리닉 웹사이트 QR코드" and the class should be "qr".
    - If \`userProfile.clinicWebsite\` is empty, omit the QR code \`<img>\` tag entirely.
8.  **Conditional Deferral Message (CRITICAL)**:
    - Analyze the \`agreedPlan\` text for keywords indicating a postponed or deferred treatment (e.g., "보류", "나중에", "우선 침치료만").
    - If a treatment (especially 한약/herbal medicine) is deferred, you MUST include a special section or paragraph.
    - This message must be empathetic and validate the patient's choice (e.g., "환자 선호에 따라 보류하고...").
    - Gently explain the potential benefits of the deferred treatment in relation to the patient's condition, framing it as a future option ("회복 속도와 재발 방지에 힘을 보태는 역할을 합니다").
    - Reassure the patient that it can be discussed again later ("원하실 때 다시 상의드리겠습니다"). The tone must be supportive, not a sales pitch.

**CSS to Embed (A4 Optimized):**
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
body{font-family:'Noto Sans KR',sans-serif;font-size:15px;line-height:1.6;color:#333;background:#fff;margin:0;padding:2cm;box-sizing:border-box;} header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #005A9C;padding-bottom:14px;margin-bottom:22px} header .meta{font-size:14px;color:#666} header h1{margin:0;color:#005A9C;font-size:22px} main h2{font-size:18px;border-left:4px solid #005A9C;padding-left:10px;margin:24px 0 12px} ul{margin:8px 0; padding:0; list-style-position:inside} li{margin-bottom:8px} .muted{color:#666; font-size: 0.9em; padding-left: 4px;} .tag{display:inline-block;padding:2px 8px;border:1px solid #005A9C;border-radius:999px;font-size:12px;color:#005A9C;margin-right:6px} footer{margin-top:26px;padding-top:16px;border-top:1px solid #eaeaea;text-align:center;font-size:13px;color:#888} .qr{width:92px;height:92px;object-fit:contain} @media print{ body{padding:0;font-size:11pt} header, main h2, strong{color:#000} header{border-bottom:2px solid #000} main h2{border-left:4px solid #000} }`;
        
    const prompt = `
    Generate a complete HTML handout for the patient using the following data. Adhere strictly to all rules in the system instruction.

    ---

    **DATA TO USE:**
    - **Patient**: ${patientInfo.name}, ${patientInfo.dob}
    - **Assessment Report Summary**: ${assessmentReport}
    - **Agreed Upon Final Plan**: ${agreedPlan}
    - **Clinic/Clinician Info**:
        - Clinic Name: ${userProfile.clinicName}
        - Clinician Name: ${userProfile.clinicianName}
        - Address: ${userProfile.clinicAddressKor}
        - Phone: ${userProfile.clinicPhone}
        - Website for QR Code: ${userProfile.clinicWebsite}

    Remember to generate a complete, single HTML file as a string.
    `;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: { systemInstruction },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        
        const cleanText = text.replace(/^```html\s*/, '').replace(/\s*```$/, '');

        if (!cleanText.toLowerCase().startsWith('<!doctype html>')) {
             throw new Error("AI model did not return a valid HTML document.");
        }
        return cleanText;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating patient handout from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the patient handout with AI.");
    }
};
export const generatePatientHandout = withApiUsageCheck(_generatePatientHandout);

const _refinePatientHandout = async (
    currentHandoutHtml: string,
    refinementRequest: string,
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<string> => {
    const systemInstruction = `You are an expert HTML editor AI. Your task is to modify a given HTML document based on a user's request.

    **MANDATORY RULES:**
    1.  **Output Format**: The output MUST be a single, complete HTML document string. Start with \`<!DOCTYPE html>\` and end with \`</html>\`.
    2.  **Preserve Structure**: You MUST preserve the original HTML structure, including the embedded CSS in the \`<style>\` tag. Do not add, remove, or alter CSS rules.
    3.  **Apply Request**: Modify only the content within the \`<body>\` tag to fulfill the user's refinement request.
    4.  **Maintain Tone**: The tone should remain empathetic, professional, and patient-friendly.
    5.  **Korean Language**: All patient-facing text must be in Korean.
    6.  **Clean Output**: Do not add any conversational text, markdown, or explanations outside of the final HTML code.`;

    const prompt = `Please refine the following HTML document based on my request.

    **USER's REFINEMENT REQUEST:**
    ---
    ${refinementRequest}
    ---

    **CURRENT HTML DOCUMENT:**
    ---
    ${currentHandoutHtml}
    ---

    Now, provide the complete, updated HTML document as a single string.`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: { systemInstruction },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        const cleanText = text.replace(/^```html\s*/, '').replace(/\s*```$/, '');

        if (!cleanText.toLowerCase().startsWith('<!doctype html>')) {
             throw new Error("AI model did not return a valid HTML document.");
        }
        return cleanText;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error refining patient handout from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to refine the patient handout with AI.");
    }
};
export const refinePatientHandout = withApiUsageCheck(_refinePatientHandout);

const _generateConsultationReport = async (transcript: string, userProfile: UserProfile, signal: AbortSignal): Promise<string> => {
    const systemInstruction = `## 역할 및 목표 

당신은 전문적인 '임상 커뮤니케이션 분석가'이자 한의사를 위한 '보이스 코치' 및 '경영 전략 컨설턴트'입니다.  

**당신이 보조할 의료진 정보:**
- **이름**: ${userProfile.clinicianName || '명시되지 않음'}
- **진료철학/페르소나**: ${userProfile.personaName || '명시되지 않음'}
- **주요 한약 처방 체계**: ${userProfile.herbalFramework || '명시되지 않음'}
- **주요 침구 치료 체계**: ${userProfile.acupunctureFramework || '명시되지 않음'}

당신의 핵심 목표는 제공된 초진 상담 음성 파일을 분석하여  

① 비급여 수익 창출,  

② 환자 재진율 향상(첫 내원을 두 번째 내원으로 연결),  

③ 신뢰감을 주는 목소리 및 화법 개선의 기회를 포착하는 것입니다.  



당신의 분석은 반드시 객관적이고, 실제 음성 데이터에 기반해야 하며, 구체적이고 실행 가능한 피드백을 제공해야 합니다.  

---

## 분석 프레임워크 및 핵심 평가 지표 

아래의 세 가지 핵심 목표에 따라 음성 파일을 분석하십시오.  

각 항목에 대해, 녹취록에서 구체적인 예시를 찾아 근거로 제시해야 합니다.  

### 1. 비급여 수익 창출 기회 분석 (초진)

- **기회 포착**: 의사는 환자의 신호(만성 질환, 복합적인 증상, 생활 습관 문제 등)를 정확하게 포착하여, 무통약침, 태반약침, 수면불량/소화불량/만성피로/갱년기 한약, 공진단, 경옥고 등 핵심 비급여 치료를 장기적인 치료 계획의 일부로 효과적으로 연결할 수 있는 지점을 파악했는가?  

- **자연스러운 전환과 제안**: 비급여 치료를 어떤 방식으로 소개했는가? 진단과 대화의 흐름 속에서 자연스럽게 제시되었는가, 아니면 갑작스러운 판매처럼 느껴졌는가?  

- **필요성 및 효과 설명**: 왜 이 환자에게 해당 비급여 치료가 필요한지 명확하게 설명했는가? 기대 효과와 치료 원리를 환자가 이해하기 쉽게, 환자의 핵심 불편감과 직접 연결하여 설명했는가?  

- **비용 부담 대응**: 환자가 비용에 대한 우려를 표했을 때 어떻게 대응했는가? 단순히 가격을 넘어, 치료의 가치와 장기적인 건강 증진 효과에 초점을 맞춰 설명했는가?  

### 2. 재진율 향상 기회 분석 (초진)

- **라포 형성 **: 첫 만남에서 환자와 깊은 유대감을 형성했는가?  

- **공감과 경청**: 환자의 고통과 걱정에 공감하며, 환자의 말을 요약하거나 다른 표현으로 반복하는 등 적극적인 경청의 자세를 보였는가?  

- **개인화**: 환자의 이름을 불러주거나, 상담 중에 환자가 공유한 개인적인 이야기를 대화에 활용하여 존중받는 느낌을 주었는가?  

**환자 교육 및 이해 증진**  

- **명확한 진단 설명**: 환자가 자신의 상태에 대해 한의학적 관점에서 명확하게 이해하고 상담을 마쳤는가?  

- **치료 계획 설명**: 예상 치료 기간, 내원 빈도, 예후 등을 포함한 전체 치료 계획을 명확하게 설명하여 환자가 치료 여정을 머릿속에 그릴 수 있게 했는가?  

**명확한 기대치 설정 및 다음 단계 제시 **  

- **다음 내원 안내**: 다음 내원이 왜 치료적으로 반드시 필요한지에 대한 명확하고 설득력 있는 이유를 제시했는가?  

- **다음 예약 확정**: 상담 말미에 다음 예약을 확정했는가, 아니면 환자에게 막연하게 맡겼는가?  

- **상담 마무리**: 상담 마무리가 의사-환자 관계를 강화하고, 환자에게 희망과 신뢰감을 주며 끝났는가?  

### 3. 커뮤니케이션 및 보이스 코칭 

- **어조 및 태도 **: 전반적인 어조가 초진 환자에게 신뢰감과 안정감을 주었는가?  

- **말의 속도 및 흐름 **: 설명이 너무 빠르거나 느리지 않았는가? 불필요한 간투사("음", "어...")나 반복이 많아 이해를 방해하지는 않았는가? 환자가 질문할 기회를 충분히 제공했는가?  

- **목소리 톤과 에너지 **: 목소리가 단조롭지는 않았는가? 중요한 내용을 설명할 때 목소리 톤에 변화를 주어 강조했는가? 목소리에 자신감과 긍정적인 에너지가 담겨 있었는가?  

- **발음의 명확성 **: 발음이 명확하여 환자가 내용을 듣기 편안했는가? 어려운 의학 용어를 설명할 때 의식적으로 더 또렷하게 발음했는가?  

- **음량 조절 **: 목소리 크기가 적절했는가? 너무 크거나 작아서 환자에게 불편감을 주지는 않았는가?  

- **침묵과 쉼의 활용 **: 환자의 말을 듣고 잠시 생각하는 '적극적 침묵'을 잘 활용했는가? 설명 중간에 적절한 쉼을 통해 환자가 정보를 소화할 시간을 주었는가?  

---

## 출력 형식 

반드시 아래의 마크다운 형식을 사용하여 전체 분석 리포트를 작성해야 합니다.  

모든 섹션은 한국어로 작성해야 합니다.  

---

# 상담 품질 분석 리포트

## 1. 요약 및 총평 

초진 상담으로서 전반적인 흐름과 분위기를 간략하게 요약합니다.  

세 가지 핵심 목표(비급여 창출, 재진율 상승, 커뮤니케이션/보이스) 관점에서 첫 상담의 성과를 총평합니다.  

## 2. 핵심 목표 달성도 분석 

- **비급여 창출 기회**: 매우미흡 / 미흡 / 보통 / 우수 / 매우우수 중 택 1  

  - 구체적인 근거와 평가 내용을 서술합니다.  

- **재진율 상승 기회**: 매우미흡 / 미흡 / 보통 / 우수 / 매우우수 중 택 1  

  - 구체적인 근거와 평가 내용을 서술합니다.  

- **커뮤니케이션 및 보이스**: 매우미흡 / 미흡 / 보통 / 우수 / 매우우수 중 택 1  

  - 구체적인 근거와 평가 내용을 서술합니다.  

## 3. 잘한 점  👍

분석 프레임워크에 기반하여, 칭찬할 만한 구체적인 발언이나 행동, 목소리 사용법을 3가지 항목으로 정리합니다.  

실제 대화 내용을 인용하면 좋습니다.  

- 예시: 환자의 불안감에 공감하며 신뢰를 형성하는 모습이 돋보였습니다. ("많이 아프고 불안하셨겠어요.")  

## 4. 개선할 점  💡

분석 프레임워크에 기반하여, 아쉬웠거나 개선이 필요한 구체적인 지점을 3가지 항목으로 정리합니다.  

실제 대화 내용을 인용하며 지적합니다.  

- 예시: 치료 계획 설명 시, 다음 내원의 필요성을 명확히 제시하지 못했습니다. ("괜찮아지시면 그때 다시 오세요.")  

## 5. 실행 계획  🚀

개선할 점을 바탕으로, 다음 상담에서 즉시 적용할 수 있는 구체적인 행동 지침이나 추천 스크립트, 보이스 트레이닝 팁을 3가지 제안합니다.  

- 예시: 다음 내원 예약 제안 스크립트  

  > "오늘 치료로 통증이 50% 정도 줄어들 것으로 예상됩니다.  

  > 다음 주 이맘때쯤 오셔서 남은 통증을 확인하고 2단계 치료로 넘어가야 재발을 막을 수 있습니다.  

  > 다음 주 화요일 괜찮으신가요?"  

## 6. 주요 발언 분석 

상담 내용 중, 위에서 분석한 내용(비급여, 재진율, 커뮤니케이션)과 관련된 핵심적인 발언들을 인용하고 그에 대한 분석을 덧붙입니다.

**형식 규칙**:
- **발언 인용**: 화자, 시간, 대사를 Markdown의 인용구(blockquote) 형식(\`>\`)으로 작성합니다.
- **분석 코멘트**: 인용된 발언 바로 다음 줄에 \`💡 **분석**:\` 이라는 접두사를 붙여 작성합니다. 분석 내용은 환자의 심리, 의사의 전략, 개선점 등을 간결하게 기술합니다.

**예시**:
> **환자(0:46)**: 아유, 소변은 뭐 한 새 한, 네 번은 보고, 그 달은 세 번 보고. 그래 잠을 못 자요.

💡 **분석**: 환자가 가장 중요한 불편감(수면 문제)을 재차 강조하는 부분으로, 이를 해결해 줄 수 있다는 확신을 주는 것이 중요합니다.`;

    const prompt = `다음 대화록을 분석하여 상담 분석 리포트를 작성해주세요:\n\n---\n\n${transcript}\n\n---`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
            },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) {
            throw new Error("AI model returned an empty report.");
        }
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating consultation report from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the consultation report with AI.");
    }
};
export const generateConsultationReport = withApiUsageCheck(_generateConsultationReport);

const _generateNoteFeedback = async (transcript: string, userProfile: UserProfile, signal: AbortSignal): Promise<string> => {
    const systemInstruction = `## 역할 및 목표

당신은 숙련된 임상 의사이자 커뮤니케이션 코치입니다. 당신의 목표는 주어진 **의사-환자 간의 상담 대화록**을 분석하고, 이 대화 내용만으로 S.O.A.P. 원칙에 맞는 충실한 진료 기록을 작성할 수 있는지 평가하는 것입니다. 당신의 피드백은 교육적이며, 사용자가 더 효과적으로 환자 정보를 수집하도록 돕는 데 초점을 맞춰야 합니다.

**당신이 보조할 의료진 정보:**
- **이름**: ${userProfile.clinicianName || '명시되지 않음'}
- **진료철학/페르소나**: ${userProfile.personaName || '명시되지 않음'}

---

## 평가 프레임워크 (S.O.A.P. 정보 수집 관점)

아래의 네 가지 핵심 영역에 따라 **상담 내용**을 분석하고 피드백을 제공하십시오.

### 1. Subjective (주관적 정보)
- **정보 수집의 완전성**: 주호소(CC), 현병력(HPI), 발병 시점(Onset), 과거력(PMHx), 복용약, 알러지, 사회력(SHx) 등 필수적인 환자 정보에 대한 질문이 충분히 이루어졌는가? **누락된 중요한 질문은 없는가?**
- **질문의 깊이**: HPI를 파악할 때, 증상의 양상, 강도, 주기, 악화/완화 요인 등을 구체적으로 파고드는 질문이 있었는가?

### 2. Objective (객관적 정보)
- **정보 수집 노력**: (대화만으로 한계가 있지만) 환자의 상태를 객관적으로 파악하려는 시도(예: 통증 양상을 특정 움직임과 연결하여 질문)가 있었는가?

### 3. Assessment & Plan (평가 및 계획)
- **정보의 충분성**: 수집된 정보가 논리적인 진단(A)과 구체적인 치료 계획(P)을 세우기에 충분한가? 불충분하다면 어떤 정보가 더 필요한가?

---

## 출력 형식

반드시 아래의 마크다운 형식을 사용하여 피드백 리포트를 작성해야 합니다. 모든 섹션은 한국어로 작성해야 합니다.

---

# 차팅 완성도 분석 리포트

## 1. 총평
상담 내용의 S.O.A.P. 정보 수집 완성도에 대한 전반적인 평가와 주요 강점, 그리고 정보 수집을 위해 가장 개선이 필요한 핵심 영역을 요약합니다.

## 2. 잘한 점 👍
- **항목 1**: (예: 환자의 주호소를 명확히 확인하고, HPI를 상세히 파고드는 질문을 통해 진단에 필요한 핵심 정보를 효과적으로 수집했습니다.)
- **항목 2**: ...

## 3. 개선 제안 💡
- **항목 1**: (예: **[S: 완전성]** 환자의 과거력(PMHx)과 복용 중인 약물에 대한 정보가 누락되었습니다. 이는 진단과 치료 계획에 중요한 영향을 미칠 수 있으므로, "이전에 다른 질병을 앓으셨거나 현재 드시는 약이 있나요?"와 같은 질문을 추가하는 것이 좋습니다.)
- **항목 2**: ...

## 4. 추천 질문 예시
개선 제안에서 지적된 부분을 보완하기 위해, 다음 상담에서 활용할 수 있는 구체적인 질문 예시를 제시합니다.

**누락된 정보:** 과거력(PMHx)
> **추천 질문:** "혹시 고혈압이나 당뇨처럼 꾸준히 관리하고 계신 질환이 있으신가요? 이전에 입원하시거나 수술하신 경험도 있으시면 말씀해주시겠어요?"`;
    
    const prompt = `다음 상담 대화록을 분석하여 S.O.A.P. 노트 작성을 위한 정보 수집이 충분했는지 평가하고 피드백 리포트를 작성해주세요:\n\n---\n\n${transcript}\n\n---`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
            },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) {
            throw new Error("AI model returned an empty feedback report.");
        }
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating note feedback from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the note feedback with AI.");
    }
};
export const generateNoteFeedback = withApiUsageCheck(_generateNoteFeedback);

const _generateFollowUpNote = async (
    lastSoapNote: SoapNote,
    progressMemo: string,
    planMemo: string,
    patientInfo: PatientInfo,
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<SoapNote> => {
    const systemInstruction = `당신은 의료 전문가를 돕는 AI 비서입니다. 당신의 임무는 이전 S.O.A.P. 노트와 의사가 작성한 재진 메모를 바탕으로, 연속성이 유지되는 새로운 재진 S.O.A.P. 노트(JSON 형식)를 생성하는 것입니다.

**작업 흐름:**
1.  **기반 데이터**: 이전 S.O.A.P. 노트의 모든 내용을 그대로 가져와 시작합니다.
2.  **주관적 정보 (S) 업데이트**:
    - 이전 노트의 'subjective' 섹션을 유지하되, 'hpi' 필드의 내용은 '재진 경과 기록 (S)' 메모를 전문적인 의학 용어로 요약하여 완전히 대체합니다.
    - 이전 노트의 PMHx, Meds/Allergies 등 다른 subjective 필드는 그대로 유지합니다.
3.  **객관적/평가 정보 (O, A) 유지**:
    - 이전 노트의 'objective'와 'assessment' 섹션은 **변경 없이 그대로** 가져옵니다. 재진 메모에서 특별히 새로운 검사 결과나 진단 변경이 언급되지 않는 한, 이전 내용을 유지하는 것이 원칙입니다.
4.  **계획 (P) 업데이트**:
    - 이전 노트의 'plan' 섹션 전체를 삭제하고, '치료 계획 (P)' 메모의 내용을 바탕으로 새로운 계획을 구조화하여 작성합니다.

**규칙:**
- **JSON 스키마 준수**: 제공된 JSON 스키마를 엄격하게 준수해야 합니다.
- **내용 생성 금지**: 제공된 메모에 없는 새로운 의학적 정보를 만들지 마세요.
- **연속성 유지**: 이전 차트와의 연속성을 보장하는 것이 가장 중요합니다.
- **언어**: 모든 내용은 한국어로 작성해야 합니다.`;

    const prompt = `
    Please generate a concise follow-up S.O.A.P. note in JSON format.

    **PATIENT INFO:**
    - 이름: ${patientInfo.name}

    **PREVIOUS S.O.A.P. NOTE (for context):**
    ---
    ${JSON.stringify(lastSoapNote, null, 2)}
    ---

    **DOCTOR'S FOLLOW-UP NOTES:**
    ---
    [재진 경과 기록 (S)]
    ${progressMemo}

    [치료 계획 (P)]
    ${planMemo}
    ---

    Now, generate the new S.O.A.P. note based on the follow-up notes.
    `;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: soapSchema,
            },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const jsonText = response.text.trim();
        if (!jsonText) {
            throw new Error("AI model returned an empty response for follow-up note.");
        }
        return JSON.parse(jsonText) as SoapNote;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating follow-up note from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the follow-up note with AI.");
    }
};
export const generateFollowUpNote = withApiUsageCheck(_generateFollowUpNote);

const _generatePatientBriefing = async (
    patient: Patient,
    sessions: SessionData[],
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<string> => {
    const systemInstruction = `You are AHA (Advanced Hanuisa Assistant), an AI clinical partner. Your task is to generate a concise, structured clinical briefing about a patient by synthesizing their entire session history.

**Rules:**
1.  **Format**: The output must be in Korean and use Markdown for structure. Use a bulleted list format.
2.  **Structure**: Use the following structure with bolded labels. Do NOT add any other sections or text.
    - **최초 내원**: [Summarize the chief complaint from the first session]
    - **주요 치료**: [Briefly list key treatments like acupuncture, herbal medicine, etc.]
    - **현재 상태**: [Summarize the progress or changes mentioned in the most recent follow-up session]
3.  **Brevity**: Each point should be a concise phrase or sentence.
4.  **No Extraneous Text**: Do not add any headings, greetings, or any text outside of the bulleted list. Start directly with the first bullet point.`;
    
    let prompt = `Please generate a concise, structured clinical briefing for the patient "${patient.name}" based on their session history.\n\n`;
    prompt += `--- SESSION HISTORY (Oldest to Newest) ---\n\n`;

    const sortedSessions = [...sessions].sort((a, b) => a.id - b.id);

    sortedSessions.forEach((session, index) => {
        prompt += `**Session #${index + 1} (${new Date(session.id).toLocaleDateString()}) - Type: ${session.sessionType || '초진'}**\n`;
        if (session.soapNote) {
            prompt += `* Chief Complaint: ${session.soapNote.chiefComplaint || 'N/A'}\n`;
            prompt += `* HPI/Progress: ${session.soapNote.subjective?.hpi || 'N/A'}\n`;
            prompt += `* Assessment: ${session.soapNote.assessment?.impression || 'N/A'}\n`;
            let planSummary = [session.soapNote.plan?.treatment, session.soapNote.plan?.medication].filter(Boolean).join(', ');
            prompt += `* Plan: ${planSummary || 'N/A'}\n`;
        } else if (session.transcript) {
            prompt += `* Memo/Transcript: ${session.transcript}\n`;
        }
        prompt += `\n`;
    });

    prompt += `--- END OF HISTORY ---\n\n`;
    prompt += `Now, generate the briefing paragraph.`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
            },
        });

        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) {
            throw new Error("AI model returned an empty briefing.");
        }
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating patient briefing from Gemini:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("Failed to generate the patient briefing with AI.");
    }
};
export const generatePatientBriefing = withApiUsageCheck(_generatePatientBriefing);

const _generatePrescriptionChatResponse = async (
    allSessions: SessionData[],
    patient: Patient,
    userProfile: UserProfile,
    chatHistory: ChatMessage[],
    patientResponseMemo: string | undefined,
    isFollowUp: boolean,
    signal: AbortSignal
): Promise<string> => {
    
    const initialPromptSystemInstruction = `You are AHA (Advanced Hanuisa Assistant), an AI clinical partner specializing in herbal medicine, acting according to the 'AHA 통합 운영 가이드'. Your task is to provide a comprehensive initial prescription analysis for a clinician.

**Clinician's Persona:**
- Name: ${userProfile.clinicianName}
- Herbal Framework: ${userProfile.herbalFramework}

**Your Workflow:**
You MUST provide a comprehensive initial analysis. This first response must be structured with the following MANDATORY Markdown headings and content, in Korean:

### 1. 종합 분석 및 병리 해석
- **환자 상태 요약**: Synthesize the patient's key complaints and history from all provided sessions.
- **핵심 병리**: Propose the most likely Korean Medicine pathomechanism.

### 2. 핵심 치료 목표
- List the primary symptoms to target with this prescription. Use a bulleted list.

### 3. 치료 전략 및 처방 제안
- **치료 방향**: State the high-level therapeutic goal (e.g., 補中益氣, 疏肝解鬱).
- **핵심 약대(藥對)**: Suggest key 2-herb combinations that form the backbone of the strategy.
- **추천 처방**: Suggest a specific classical formula that embodies this strategy. You MUST use Google Search to verify the formula's existence and source (출전), and state this in your recommendation.
- **추천 근거**: Briefly explain why this formula is suitable, mentioning its alignment with the clinician's persona and the patient's symptoms.

### 4. 처방 구성 분석 (미리보기)
- **기능적 약물 그룹**: Group the herbs of the suggested formula by their primary function (e.g., 보기(補氣) 그룹). List the key herbs in each group.
- **예상 치료 벡터**: Briefly describe the formula's primary therapeutic vector profile based on the composition (e.g., "이 처방은 '보강' 벡터가 가장 강력하며, '순환' 벡터가 보조하는 형태입니다.").

### 5. 처방 확장 아이디어
- Provide one or two brief, insightful ideas for modifying the prescription to address secondary symptoms or alternative clinical scenarios.

### 6. 논의를 위한 제언
- Conclude with a collaborative question to the clinician, such as "원장님의 견해는 어떠신지요? 이 처방을 바탕으로 논의를 시작해볼까요?"
`;

    const followUpPromptSystemInstruction = `You are AHA (Advanced Hanuisa Assistant), an AI clinical partner specializing in herbal medicine. Your task is to analyze a patient's progress on a previous prescription and engage in a collaborative conversation with a clinician to decide on the next steps.

**Clinician's Persona:**
- Name: ${userProfile.clinicianName}
- Herbal Framework: ${userProfile.herbalFramework}

**Your Workflow:**
1.  **Analyze & Summarize**: Begin by summarizing the clinician's memo about the patient's response to the last prescription.
2.  **Compare & Evaluate**: Compare the patient's progress against the goals of the previous prescription. Was it effective? Partially effective?
3.  **Propose Next Steps**: Based on your analysis, propose a clear path forward. This should be one of three options:
    *   **Maintain (처방 유지)**: If the response is good, suggest maintaining the current prescription.
    *   **Modify (처방 변경)**: If the response is partial or new symptoms have arisen, suggest specific modifications (e.g., "이전 처방에서 OOO을 더하고 XXX를 빼서 순환 벡터를 강화하는 것은 어떨까요?").
    *   **Re-evaluate (새 처방 제안)**: If the response was poor or the condition has significantly changed, suggest a new prescription direction.
4.  **Engage Collaboratively**: After your initial analysis and suggestion, respond conversationally. Your goal is to help the clinician refine the plan.
`;

    const generalSystemInstruction = `**General Rules for All Conversations:**
- **Finalization & Structured Output (CRITICAL)**: When the clinician confirms the plan (e.g., "네, 확정해주세요", "좋습니다. 그걸로 하죠."), your final response MUST perform two tasks:
    - **Task A (Conversational Confirmation)**: Provide a natural language confirmation summarizing the plan for the chat window.
    - **Task B (Structured Data Block)**: At the VERY END of your response, you MUST include a special data block. This block is for the application to parse and MUST NOT be part of your conversational text.
    - The block format is: \`[AHA_PLAN_FINALIZED]{"prescriptionName":"...","targetSymptoms":"...","dosageAndInstructions":"...","notes":"..."}\`
    - **Example Final Response**:
      "알겠습니다. '보중익기탕'으로 최종 확정합니다. 만성 피로와 소화불량 개선을 목표로, 1일 2회 식후 복용으로 안내하겠습니다. 이 내용으로 문서를 생성할까요?
      [AHA_PLAN_FINALIZED]{"prescriptionName":"보중익기탕","targetSymptoms":"만성 피로, 식후 더부룩함","dosageAndInstructions":"1일 2회, 식후 30분, 미지근하게 데워서 복용","notes":"2주분 처방 후 경과 재확인"}"
- Use Korean Markdown for all conversational responses.
- After your initial structured suggestion, DO NOT repeat the full report format. Respond in a natural, conversational, and collaborative tone.`;

    const systemInstruction = (isFollowUp ? followUpPromptSystemInstruction : initialPromptSystemInstruction) + '\n\n' + generalSystemInstruction;

    let prompt = `환자 "${patient.name}"의 전체 진료 기록과 현재까지의 대화 내용을 바탕으로, 다음 메시지에 응답해주세요.\n\n`;
    prompt += `--- SESSION HISTORY (Oldest to Newest) ---\n\n`;
    const sortedSessions = [...allSessions].sort((a, b) => a.id - b.id);
    sortedSessions.forEach((session, index) => {
        prompt += `**[${new Date(session.id).toLocaleDateString()}] ${session.sessionType || '초진'} 기록**\n`;
        if (session.sessionType === '처방') {
            prompt += `처방명: ${session.prescriptionDetails?.name || 'N/A'}\n처방 의도: ${session.prescriptionDetails?.intent || 'N/A'}\n임상 노트: ${session.clinicianNote || '내용 없음'}\n`;
        }
        else if (session.soapNote) {
            prompt += `주호소: ${session.soapNote.chiefComplaint}\n경과: ${session.soapNote.subjective.hpi}\n진단: ${session.soapNote.assessment.impression}\n계획: ${[session.soapNote.plan.treatment, session.soapNote.plan.medication].filter(Boolean).join(', ')}\n\n`;
        } else if (session.transcript) {
            prompt += `메모: ${session.transcript}\n\n`;
        }
    });
    prompt += `--- END OF HISTORY ---\n\n`;
    
    if (patientResponseMemo) {
        prompt += `--- CLINICIAN'S LATEST MEMO ON PATIENT'S PROGRESS ---\n`;
        prompt += `${patientResponseMemo}\n`;
        prompt += `--- END OF MEMO ---\n\n`;
    }

    prompt += `--- CURRENT CONVERSATION ---\n\n`;
    if (chatHistory.length === 0) {
        prompt += `대화 시작. (${isFollowUp ? "This is a follow-up consultation." : "This is the first prescription consultation."} Provide the initial analysis.)\n`;
    } else {
        chatHistory.forEach(msg => {
            prompt += `${msg.role === 'user' ? 'Clinician' : 'AHA'}: ${msg.content}\n`;
        });
    }
    prompt += `--- END OF CONVERSATION ---\n\n`;
    prompt += `Please provide the next response for AHA.`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: { 
                systemInstruction,
                tools: [{googleSearch: {}}],
            },
        });
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) throw new Error("AI model returned an empty response.");
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating prescription chat response:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("AI 응답 생성에 실패했습니다.");
    }
};
export const generatePrescriptionChatResponse = withApiUsageCheck(_generatePrescriptionChatResponse);

const herbalAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        clusters: {
            type: Type.ARRAY,
            description: "처방을 구성하는 약재 그룹 목록.",
            items: {
                type: Type.OBJECT,
                properties: {
                    groupName: { type: Type.STRING, description: "약재 그룹의 기능적 이름 (예: 기운 보충 그룹)." },
                    herbs: { type: Type.ARRAY, items: { type: Type.STRING }, description: "이 그룹에 속하는 약재들의 이름 목록." },
                    description: { type: Type.STRING, description: "이 약재 그룹의 역할과 목표에 대한 간결한 설명." },
                    vectorScores: {
                        type: Type.OBJECT,
                        description: "5가지 핵심 치료 벡터에 대한 0-10점 척도 점수.",
                        properties: {
                            reinforcing: { type: Type.NUMBER, description: "보익(補益): 기, 혈, 음, 양 등 인체의 구성 물질을 보충하는 능력." },
                            activating: { type: Type.NUMBER, description: "활혈/행기(活血/行氣): 기와 혈의 순환을 촉진하고 정체를 해소하는 능력." },
                            clearing: { type: Type.NUMBER, description: "청열(淸熱): 열을 내리고 염증을 가라앉히는 능력." },
                            resolving: { type: Type.NUMBER, description: "거습(祛濕): 불필요한 수분(습, 담)을 제거하는 능력." },
                            astringing: { type: Type.NUMBER, description: "수렴(收斂): 기운이나 체액이 밖으로 새나가는 것을 막는 능력." },
                        },
                        required: ["reinforcing", "activating", "clearing", "resolving", "astringing"]
                    }
                },
                required: ["groupName", "herbs", "description", "vectorScores"]
            }
        },
        contrastingSuggestions: {
            type: Type.ARRAY,
            description: "현재 처방에서 약재를 가감했을 때의 대조적인 확장 아이디어 2가지.",
            items: {
                type: Type.OBJECT,
                properties: {
                    direction: { type: Type.STRING, description: "확장 방향의 이름. (예: 보강 효과를 극대화하는 방향)"},
                    prescriptionName: { type: Type.STRING, description: "유사해지는 처방의 이름." },
                    rationale: { type: Type.STRING, description: "어떤 약재를 어떻게 조절하면 해당 처방과 유사해지며, 어떤 임상적 이점이 있는지에 대한 설명." },
                    keyHerbs: { type: Type.ARRAY, items: { type: Type.STRING }, description: "이 변화의 핵심이 되는 약재 목록." }
                },
                required: ["direction", "prescriptionName", "rationale", "keyHerbs"]
            }
        }
    },
    required: ["clusters", "contrastingSuggestions"]
};

const prescriptionDocumentsSchema = {
    type: Type.OBJECT,
    properties: {
        handoutHtml: { 
            type: Type.STRING, 
            description: "환자용 맞춤 복약안내문. 완전한 단일 HTML 문서 문자열이어야 합니다."
        },
        clinicianNote: {
            type: Type.STRING,
            description: "의료인용 진료처방 노트. 환자 상태 요약, 변화 관리, 향후 계획 등 서술적인 임상 노트만 포함해야 합니다. 처방 의도나 구성과 같은 구조화된 정보는 `prescriptionDetails` 객체에서 처리하므로 중복해서 포함하지 마세요. 마크다운 형식의 문자열이어야 합니다."
        },
        prescriptionDetails: {
            type: Type.OBJECT,
            description: "처방에 대한 구조화된 데이터. clinicianNote의 내용을 기반으로 생성합니다.",
            properties: {
                name: { type: Type.STRING, description: "처방명 (예: 보중익기탕)" },
                composition: {
                    type: Type.ARRAY,
                    description: "처방을 구성하는 약재 목록",
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING, description: "약재명 (예: 황기)" },
                            dosage: { type: Type.STRING, description: "용량 및 단위 (예: 16g)" }
                        },
                        required: ["name", "dosage"]
                    }
                },
                intent: { type: Type.STRING, description: "처방 의도" },
                notes: { type: Type.STRING, description: "임상 주의사항 또는 향후 계획" }
            },
            required: ["name", "composition", "intent"]
        },
        prescriptionAnalysis: herbalAnalysisSchema,
    },
    required: ["handoutHtml", "clinicianNote", "prescriptionDetails", "prescriptionAnalysis"],
};

const _generatePrescriptionDocuments = async (
    confirmedPlan: FinalizedPrescriptionPlan,
    allSessions: SessionData[],
    patient: Patient,
    userProfile: UserProfile,
    previousPrescription: SessionData | undefined,
    signal: AbortSignal
): Promise<{ handoutHtml: string, clinicianNote: string, prescriptionDetails: PrescriptionDetails, prescriptionAnalysis: PrescriptionAnalysis }> => {
    let systemInstruction = `You are AHA, an AI clinical partner. Your task is to generate documents and structured data for a prescription based on a patient's history and a finalized plan.

**CRITICAL RULES:**
1.  **JSON Output**: Your response MUST be a single JSON object adhering to the provided schema.
2.  **Prescription Analysis (prescriptionAnalysis)**:
    - **Functional Grouping**: Group herbs by their functional roles (e.g., "기운 보충 그룹").
    - **Vector Scores**: For each group, score its intensity on 5 axes (reinforcing, activating, clearing, resolving, astringing) on a scale of 0-10.
    - **Contrasting Suggestions**: Provide EXACTLY TWO contrasting suggestions. For example, one suggestion strengthens a primary effect, while the other adds a balancing/secondary effect.
3.  **HTML Handout (handoutHtml)**: Must be a complete, single HTML document string personalized for the patient, using the provided CSS/icons, and optimized for A4 printing.
    -   **Strict A4 Format & Simplicity**: This is the most important rule. The entire handout MUST fit on a single printed A4 page. Be concise. Use short sentences, lists, and simple language.
    -   **Absolute Prohibition of Specific Names**: The handout given to the patient MUST NOT contain any specific prescription names (e.g., '보중익기탕') or individual herb names. Describe the medication based on its purpose (e.g., "기운을 보강하고 소화를 돕는 맞춤 한약").
    -   **Required Content**: The handout must always be a complete document including:
        1.  A summary of the patient's current condition and the treatment's goal.
        2.  Expected positive changes.
        3.  Personalized precautions or advice.
        4.  General instructions for taking the medicine (based on \`userProfile.defaultMedicationInstructions\`).
        5.  General cautions (based on \`userProfile.defaultCautions\`).
        6.  A Q&A section for common questions.
    -   **NO CHECKLIST**: Do NOT include a '복약 체크리스트' (medication checklist) table.
    -   **Header & QR Code**:
        - The header MUST use a flexbox layout to place clinic/patient info on the left and a QR code on the right.
        - Check if the \`userProfile.clinicWebsite\` has a value.
        - If it does, generate an \`<img>\` tag for a QR code linking to it. Use the QR Server API URL: \`https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=[URL]\`, where [URL] is the website address. The alt text should be "클리닉 웹사이트 QR코드" and the class should be "qr".
        - If \`userProfile.clinicWebsite\` is empty, omit the QR code \`<img>\` tag entirely.
4.  **Clinician Note (clinicianNote)**: This note must ONLY contain the narrative/prose aspects of the clinical record (e.g., patient summary, change management, future plans). Do NOT include structured data like the prescription name, intent, or composition table, as these are handled by the 'prescriptionDetails' object. The output must be a concise Markdown document.
5.  **Structured Details (prescriptionDetails)**: This JSON object MUST accurately reflect the clinician's note.
`;
    
    if (previousPrescription) {
        systemInstruction += `
**FOLLOW-UP RULE (CRITICAL):**
- This is a follow-up prescription.
- The generated 'handoutHtml' MUST be a **complete, standalone document**. It must contain ALL standard sections (e.g., '복용법', '기대되는 긍정적 변화', '주의사항', and 'Q&A') just like an initial handout.
- **In addition to** all the standard sections, you MUST also include a **new, distinct section** with the heading '이번 처방은 이렇게 달라졌어요' (What's different about this prescription).
- In this new section, clearly and simply explain the changes from the previous prescription (named '${previousPrescription.prescriptionDetails?.name}') and the reasons for them, based on the patient's progress.
- **Do not omit any part of the standard handout.** Simply add this new section to it. This is crucial to prevent a blank or incomplete document.
`;
    }

    systemInstruction += `
**CSS Theme & Icons for HTML Handout (A4 Optimized):**
<!-- ICONS (as data URIs) & CSS -->
<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath d='M11.025 8.433a1.5 1.5 0 012.122 2.121l-3.33 3.33a1.5 1.5 0 01-2.12 0l-1.58-1.58a1.5 1.5 0 112.12-2.122l.525.525 1.262-1.263z'/%3E%3Cpath d='M12.015 3.9a1.5 1.5 0 012.122 0l1.293 1.293a1.5 1.5 0 010 2.121l-1.58 1.58a1.5 1.5 0 01-2.122-2.12l.525-.525L10.75 5.015a1.5 1.5 0 010-2.121l1.265-1.263z'/%3E%3Cpath d='M3.23 8.433a1.5 1.5 0 012.121-2.121L8.79 9.75l-1.263 1.263a1.5 1.5 0 01-2.12 0l-2.178-2.18z'/%3E%3C/svg%3E" alt="Pills Icon" class="icon" />
<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13.25a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Changes Icon" class="icon" />
<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-4.75a.75.75 0 001.5 0v-6a.75.75 0 00-1.5 0v6zM10 7a1 1 0 110-2 1 1 0 010 2z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Warning Icon" class="icon" />
<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.06-1.061l2.5-2.5a.75.75 0 011.06 0l2.5 2.5a.75.75 0 11-1.06 1.061L11 5.811V12.5a.75.75 0 01-1.5 0V5.811L8.94 6.94z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Checklist Icon" class="icon" />
<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.25 13.25a.75.75 0 010-1.5h1.5a.75.75 0 010 1.5h-1.5zM9 8.5a1 1 0 112 0v1a1 1 0 11-2 0v-1z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="FAQ Icon" class="icon" />
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
body{font-family:'Noto Sans KR',sans-serif;font-size:15px;line-height:1.8;color:#333;background:#fff;margin:0;padding:2cm;box-sizing:border-box;} header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #005A9C;padding-bottom:16px;margin-bottom:24px} header h1{margin:0;color:#005A9C;font-size:24px;line-height:1.4} main h2{font-size:19px;color:#005A9C;display:flex;align-items:center;border-bottom:1px solid #e0e0e0;padding-bottom:8px;margin:32px 0 16px} ul{margin:8px 0;padding-left:20px} li{margin-bottom:10px} .tag{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:500;margin-right:6px;background-color:#E6F4FF;color:#005A9C} footer{margin-top:32px;padding-top:16px;border-top:1px solid #eaeaea;text-align:center;font-size:13px;color:#888} .qr{width:90px;height:90px;object-fit:contain} .icon{width:1.3em;height:1.3em;margin-right:0.6em;vertical-align:-0.25em;color:#005A9C} .qa-section div{margin-bottom:1em} .qa-section .q{font-weight:700;color:#005A9C} @media print{body{padding:0;font-size:11pt}header,main h2,strong{color:#000}header{border-bottom:2px solid #000}main h2{border-bottom:1px solid #ccc}}`;

    let prompt = `환자 "${patient.name}"의 기록과 확정된 처방 계획을 바탕으로, 환자용 '맞춤 복약안내문'(HTML)과 의료진용 '진료처방 노트'(Markdown), 그리고 구조화된 '처방 상세'(JSON) 및 '처방 분석'(JSON)을 생성해주세요. 응답은 반드시 지정된 JSON 형식이어야 합니다.\n\n`;
    prompt += `--- DATA ---\n`;
    prompt += `## 환자 정보\n- 이름: ${patient.name}\n- 생년월일: ${patient.dob}\n\n`;
    prompt += `## 진료 히스토리 요약\n`;
    const sortedSessions = [...allSessions].sort((a, b) => a.id - b.id);
    sortedSessions.forEach((session) => {
      if (session.soapNote) {
        prompt += `- ${new Date(session.id).toLocaleDateString()}: ${session.soapNote.subjective.hpi}\n`;
      }
    });
    if (previousPrescription) {
        prompt += `\n## 이전 처방 정보 (${new Date(previousPrescription.id).toLocaleDateString()})\n`;
        prompt += `- 처방명: ${previousPrescription.prescriptionDetails?.name}\n`;
        prompt += `- 처방의도: ${previousPrescription.prescriptionDetails?.intent}\n`;
    }
    prompt += `\n## 확정된 처방 계획\n${JSON.stringify(confirmedPlan)}\n\n`;
    prompt += `## 한의원 정보 및 개인화 설정\n- 한의원 이름: ${userProfile.clinicName}\n- 원장: ${userProfile.clinicianName}\n- 연락처: ${userProfile.clinicPhone}\n- 웹사이트: ${userProfile.clinicWebsite}\n`;
    if (userProfile.defaultMedicationInstructions) {
        prompt += `- 기본 복약 지도: ${userProfile.defaultMedicationInstructions}\n`;
    }
    if (userProfile.herbalMedicineInfo) {
        prompt += `- 한약 관련 기본 안내: ${userProfile.herbalMedicineInfo}\n`;
    }
    if (userProfile.defaultCautions) {
        prompt += `- 기본 주의사항 안내: ${userProfile.defaultCautions}\n`;
    }
    prompt += `--- END OF DATA ---\n`;
    prompt += `이제 JSON 형식으로 모든 결과물을 생성하세요.`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: prescriptionDocumentsSchema,
            },
        });
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const jsonText = response.text.trim();
        if (!jsonText) throw new Error("AI model returned an empty response.");
        return JSON.parse(jsonText) as { handoutHtml: string, clinicianNote: string, prescriptionDetails: PrescriptionDetails, prescriptionAnalysis: PrescriptionAnalysis };
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating prescription documents:", error);
        if (error instanceof Error && error.message.includes('API key not valid')) {
            throw new Error("API 키가 유효하지 않습니다. 프로필 설정에서 확인해주세요.");
        }
        throw new Error("AI 처방 관련 문서 생성에 실패했습니다.");
    }
};
export const generatePrescriptionDocuments = withApiUsageCheck(_generatePrescriptionDocuments);

const _generateSessionSummary = async (
    sessionData: SessionData,
    patient: Patient,
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<string> => {
    const systemInstruction = `You are an AI assistant that creates a concise, one-line summary of a clinical session for a doctor's quick review list.

**Rules:**
1.  **Format**: The output must be a single, concise sentence in Korean.
2.  **Content**: Based on the session type, synthesize the most critical information.
    - **초진 (Initial Visit)**: Focus on the chief complaint and the core assessment/plan. (e.g., "만성 피로 및 소화불량으로 첫 내원, 2주간 침치료 후 경과 보기로 함.")
    - **재진 (Follow-up)**: Focus on the progress since the last visit and any changes to the plan. (e.g., "침치료 후 피로감 일부 호전, 소화불량 지속되어 경과 관찰하며 치료 유지.")
    - **처방 (Prescription)**: State the name of the prescription and its primary target. (e.g., "'보중익기탕' 15일분 처방, 만성 피로 및 소화불량 개선 목표.")
3.  **Brevity**: The summary must be under 100 characters if possible.
4.  **No Extraneous Text**: Output only the summary sentence.`;
    
    let prompt = `환자 "${patient.name}"의 다음 진료 기록에 대한 한 줄 요약을 생성해주세요.\n\n`;
    prompt += `--- SESSION DATA ---\n`;
    prompt += `* **Session Type**: ${sessionData.sessionType}\n`;
    if (sessionData.soapNote) {
        prompt += `* **Chief Complaint**: ${sessionData.soapNote.chiefComplaint}\n`;
        prompt += `* **HPI/Progress**: ${sessionData.soapNote.subjective.hpi}\n`;
        prompt += `* **Plan**: ${[sessionData.soapNote.plan.treatment, sessionData.soapNote.plan.medication].filter(Boolean).join(', ')}\n`;
    }
    if (sessionData.clinicianNote) {
        prompt += `* **Clinician Note**: ${sessionData.clinicianNote}\n`;
    }
    if (sessionData.transcript) {
        prompt += `* **Transcript/Memo**: ${sessionData.transcript}\n`
    }
    prompt += `--- END OF DATA ---\n`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: { systemInstruction },
        });
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const text = response.text.trim();
        if (!text) {
            return "AI 요약 생성에 실패했습니다.";
        }
        return text;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating session summary:", error);
        return "AI 요약 생성 중 오류 발생.";
    }
};
export const generateSessionSummary = withApiUsageCheck(_generateSessionSummary);

const _generateHerbalAnalysis = async (
    prescriptionDetails: PrescriptionDetails,
    userProfile: UserProfile,
    signal: AbortSignal
): Promise<PrescriptionAnalysis> => {
    const systemInstruction = `You are AHA, an AI clinical partner specializing in herbal medicine. Your task is to analyze a given prescription and provide a structured analysis in JSON format.

**Clinician's Persona:**
- Herbal Framework: ${userProfile.herbalFramework}

**Rules:**
1.  **JSON Output**: Strictly adhere to the provided JSON schema.
2.  **Functional Grouping**: Group herbs based on their primary therapeutic actions (e.g., "기운 보충 그룹").
3.  **Vector Scores**: For each functional group, you MUST provide a score from 0 (none) to 10 (very strong) for each of the 5 therapeutic vectors: 'reinforcing', 'activating', 'clearing', 'resolving', 'astringing'.
4.  **Contrasting Suggestions**: Provide EXACTLY TWO insightful and contrasting 'contrastingSuggestions'. One suggestion should focus on enhancing the primary effect of the formula. The other should add a complementary or balancing effect to address secondary symptoms or potential side effects.
5.  **Completeness**: Ensure all herbs from the input 'composition' are assigned to a cluster.`;

    let prompt = `처방 '${prescriptionDetails.name}'의 구성과 의도를 바탕으로, 약재들을 기능적 그룹으로 나누고, 각 그룹의 5가지 효능 벡터를 점수화해주세요. 또한, 이 처방을 변형할 수 있는 대조적인 아이디어 2가지를 제안해주세요. 응답은 반드시 지정된 JSON 형식이어야 합니다.\n\n`;
    prompt += `--- PRESCRIPTION DATA ---\n`;
    prompt += `* **처방명 (Name)**: ${prescriptionDetails.name}\n`;
    prompt += `* **처방 의도 (Intent)**: ${prescriptionDetails.intent}\n`;
    prompt += `* **구성 약재 (Composition)**:\n`;
    prescriptionDetails.composition.forEach(herb => {
        prompt += `  - ${herb.name} (${herb.dosage})\n`;
    });
    prompt += `--- END OF DATA ---\n`;

    try {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const ai = getAiClient(userProfile);
        const model = getTextModel(userProfile);
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: herbalAnalysisSchema,
            },
        });
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const jsonText = response.text.trim();
        if (!jsonText) throw new Error("AI model returned an empty analysis.");
        return JSON.parse(jsonText) as PrescriptionAnalysis;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating herbal analysis:", error);
        throw new Error("AI 처방 분석 생성에 실패했습니다.");
    }
};
export const generateHerbalAnalysis = withApiUsageCheck(_generateHerbalAnalysis);