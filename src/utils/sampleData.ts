import type { Patient, SessionData, ImageData, PrescriptionDetails, PrescriptionAnalysis } from '../types';

// A simple 1x1 red pixel PNG to act as a placeholder for a tongue image.
export const sampleTongueImage: ImageData = {
  base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  mimeType: 'image/png',
};

export const samplePatientInfo: Omit<Patient, 'id'> = {
  name: '홍길동 (샘플)',
  chartNumber: 'SAMPLE-001',
  dob: '1985-03-15',
  gender: 'male',
  briefing: `* **최초 내원**: 만성 피로와 소화불량으로 내원. 스트레스로 인한 증상으로 추정.
* **주요 치료**: 침치료, 한약(보중익기탕, 보중익기탕 가 평위산) 처방.
* **현재 상태**: 1차 한약 복용 후 피로감은 개선되었으나, 식후 더부룩함이 남아 소화기능 개선을 위한 2차 처방 진행.`
};

export const sampleSessionData: Omit<SessionData, 'id' | 'patientId' | 'name'> = {
  version: 5,
  sessionType: '초진',
  summary: "만성 피로와 소화불량으로 첫 내원, 스트레스로 인한 비기허증 진단. 2주간 침치료 후 경과 보기로 함.",
  preliminaryNotes: "최근 1달간 지속되는 만성 피로와 소화불량으로 내원함. 업무 스트레스가 심하고, 밤에 잠을 자주 깬다고 호소함.",
  consultationGuide: `### 예상 질문
- 피로감 양상 (오전/오후, 특정 활동 후)
- 소화불량 증상 (더부룩함, 속쓰림, 가스)
- 스트레스 요인 및 대처 방식
- 수면 패턴 (입면 시간, 각성 횟수, 꿈)
- 식습관 및 최근 변화

### 검진 포인트
- 설진 (설태, 설질)
- 복진 (심하부, 중완, 천추)
- 맥진 (좌우 촌관척)
- 정신 상태 및 안색 관찰

### 감별 진단
- 신경성 소화불량
- 만성피로증후군
- 수면장애
- 불안장애`,
  audioBase64: '',
  audioMimeType: '',
  transcript: `의사: 홍길동님, 안녕하세요. 어디가 불편해서 오셨나요?
환자: 네, 원장님. 한 달 정도 된 것 같은데, 너무 피곤하고 기운이 없어요. 아침에 일어나는 게 정말 힘들고, 오후만 되면 완전히 방전되는 느낌입니다.
의사: 피로감 말구요, 다른 불편한 점은 없으셨어요?
환자: 소화도 잘 안돼요. 밥 먹고 나면 속이 더부룩하고 가스가 차는 것 같고요. 입맛도 별로 없어요.
의사: 최근에 스트레스 받는 일이라도 있으셨나요?
환자: 네, 사실 회사에서 새로 맡은 프로젝트 때문에 압박이 좀 심해요. 거의 매일 야근하고 주말에도 일할 때가 많거든요.
의사: 잠은 잘 주무시고요?
환자: 아니요. 잠들기는 하는데, 새벽에 한두 번씩 꼭 깨요. 꿈도 많이 꾸는 편이고, 자고 일어나도 개운하지가 않아요.`,
  clinicalContext: "설진: 설담홍 태백니 치흔 / 복진: 심하비경, 중완 압통 / 맥진: 현삭",
  images: [sampleTongueImage],
  assessmentReport: `## 안전성 검토 (Safety Check)
**▶ Red Flags & Referral Points**: 특이사항 없음
**▶ Additional Checklist for Ddx**: 갑상선 기능 저하증, 우울증 등 기질적 원인 배제 필요성 확인

---
## 한의학적 병리 (Korean Medicine Pathomechanism)
**▶ Scenario A**: 간기울결(肝氣鬱結)로 인한 비위기허(脾胃氣虛) (Likelihood: 80%)
- \`#병리_핵심_키워드\`: \`#스트레스\` \`#피로\` \`#소화불량\` \`#불면\`
- Hypothesis: 과도한 업무 스트레스로 간의 소설 기능이 실조되어 기의 순환이 막히고, 이로 인해 비위의 운화 기능이 저하되어 기혈 생성 부족으로 인한 피로 및 소화기 증상이 발현된 것으로 보임.
- Verification Plan: 복진 시 심하비 및 중완 압통 재확인, 수면 및 감정 상태에 대한 추가 문진.

---
## 한약 치료에 대한 임상적 견해 (Clinical Opinion on Herbal Medicine)
**▶ Herbal Medicine Necessity**: 권장
> ##### 설득 논리 패키지 (Persuasion Logic Package)
> - **핵심 논리**: 현재 증상은 단순히 쉬기만 해서 해결될 문제가 아니라, 스트레스로 인해 우리 몸의 에너지 순환 시스템(간)과 소화 흡수 시스템(비위)의 균형이 깨진 상태입니다. 한약 치료는 이 불균형을 바로잡아 몸이 스스로 회복할 힘을 길러주는 역할을 합니다.
> - **환자 맞춤형 비유**: "우리 몸을 자동차라고 생각해보세요. 스트레스는 계속 가속 페달을 밟는 것과 같아서 엔진(간)은 과열되고, 연료 공급(비위)은 불규칙해진 상태입니다. 지금 필요한 것은 단순히 시동을 끄는 것(휴식)뿐만 아니라, 엔진을 식히고 연료 라인을 점검하는 근본적인 정비(한약 치료)입니다."
> - **한의학적 관점 설명**: 스트레스로 인해 울체된 '기'를 풀어주고(소간해울), 소화 기능을 담당하는 '비위'의 기운을 북돋아(건비익기), 기혈 생성을 원활하게 하여 피로를 개선하고 소화 기능을 회복시키는 치료가 필요합니다.
> - **예상 경과 비교**: 침치료만 진행 시 증상 완화는 가능하나, 스트레스 상황이 지속되면 재발하기 쉽습니다. 한약 치료를 병행하면 몸의 기반을 튼튼히 하여 스트레스에 대한 저항력을 높이고 치료 효과를 더 오래 유지할 수 있습니다.
> - **저항 요인 선제 관리**: 한약 비용이나 복용의 번거로움이 걱정되실 수 있습니다. 우선 2주분으로 시작하여 몸의 변화를 느껴보시고, 복용하기 편한 형태로 처방해드릴 수 있으니 걱정 마십시오.

---
## 치료 전략 (Treatment Strategy)
**▶ Herbal Medicine [잠정적 제안]**:
- Option 1: 귀비탕(歸脾湯) 가감
    - 추천 점수: 90점 (페르소나 적합도: 90%, 증상 일치도: 90%)
    - 방증(方證): 심비기혈양허(心脾氣血兩虛)로 인한 사려과다, 불면, 건망, 식소체권 등
    - 출전(Source): 제생방(濟生方)
    - 구성(Composition): 백출, 복신, 황기, 용안육, 산조인 각 4g, 인삼, 목향 각 2g, 감초 1g, 생강 3편, 대조 2매
    - 복용법: 1일 2회, 식후 30분
    - 처방 해설: 인삼, 황기, 백출 등으로 비위 기운을 보하고, 용안육, 산조인 등으로 마음을 안정시켜 수면의 질을 개선합니다.
    - 임상 주의사항: 소화불량이 심하므로 초기에는 소도지제를 가미하는 것을 고려.
- **[최종 처방 결정을 위한 핵심 질문]**: "혹시 가슴이 답답하거나 한숨을 자주 쉬는 경향이 있으신가요?" (시호, 작약 등 소간 약재 추가 고려)
**▶ Acupuncture & Ancillary Therapies**:
- Principle: 소간이기(疏肝理氣), 건비화위(健脾和胃)
- Points: 태충, 합곡 (사관), 족삼리, 중완, 내관

---
## 예후 (Prognosis)
**▶ Expected Prognosis**: Good
- Rationale:
    - Positive Factors: 젊은 나이, 명확한 발병 원인(스트레스), 기질적 질환의 가능성 낮음.
    - Negative Factors: 스트레스 요인이 단기간에 해소되기 어려움.

---
## 치료 로드맵 (Treatment Roadmap)
**▶ 초기 안정기 (1~4주)**
- 예상 기간: 2주
- 측정 목표: 수면의 질 개선 (중간 각성 횟수 감소), 식후 더부룩함 50% 이상 감소.
**▶ 중기 회복기 (5~12주)**
- 예상 기간: 4주
- 측정 목표: 주관적 피로감(VAS) 3 이하로 감소, 아침 기상 시 개운함 회복.
**▶ 후기 관리기 (13주 이후)**
- 예상 기간: 필요 시
- 측정 목표: 생활 관리만으로 양호한 컨디션 유지.

---
## 진단 코드 (Diagnostic Codes)
**▶ KCD/ICD-10**: F43.8 (스트레스에 대한 기타 반응), K30 (소화불량), G47.0 (불면증)
**▶ 한의 상병명 (For Insurance Claim)**: 비기허증(脾氣虛證), 간기울결(肝氣鬱結)

---
## 주석 (Annotations)
환자의 직업 및 생활 패턴을 고려할 때, 치료와 함께 스트레스 관리 교육 병행이 필수적임.`,
  agreedPlan: "주 2회 침치료를 우선 진행하기로 함. 2주 후 경과를 확인하고, 환자의 선호에 따라 보류한 한약 치료에 대해 재논의하기로 결정함.",
  soapNote: {
    chiefComplaint: "약 1개월간 지속된 심한 피로감과 소화불량",
    subjective: {
      onset: "약 1개월 전",
      hpi: "환자는 약 1개월 전부터 아침 기상이 힘들고 오후에 심해지는 피로감을 호소함. 식후 더부룩함, 가스 등 소화불량 증상 동반. 회사 프로젝트로 인한 과도한 업무 스트레스가 있으며, 야근이 잦음. 수면 중 1-2회 각성하며, 수면의 질이 낮고 비개운감을 느낌.",
      pmHx: "특이사항 없음",
      medsAllergies: "현재 복용 중인 약 및 알려진 알러지 없음",
      socialHistory: "음주, 흡연력 없음. 사무직.",
      ros: "입맛 저하 외 특이사항 없음"
    },
    objective: {
      physicalExam: "대화 상 특이소견 없음. 설진 시 설담홍, 태백니, 치흔 관찰됨. 복진 시 심하비경 및 중완부 압통 호소. 맥현삭.",
      labResults: "첨부된 설진 사진 외 특이사항 없음."
    },
    assessment: {
      impression: "R/O 비기허증(脾氣虛證) 겸 간기울결(肝氣鬱結)",
      differentialDiagnosis: "신경성 소화불량, 만성피로증후군",
      suggestedKcdCodes: "K30, G47.0, F43.8"
    },
    plan: {
      treatment: "주 2회 내원하여 침구 치료 시행 (태충, 합곡, 족삼리, 중완, 내관)",
      medication: "한약 치료는 환자 선호에 따라 우선 보류함. 2주 후 경과 관찰하여 재논의 예정.",
      patientEducation: "규칙적인 식습관 유지, 저녁 식사 후 30분 가벼운 산책, 취침 1시간 전 스마트폰 사용 자제 등 스트레스 관리 및 수면 위생 교육",
      followUp: "2주 후 내원하여 경과 관찰 예정"
    }
  },
  patientHandout: `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>홍길동 (샘플)님께 드리는 치료 계획 안내</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
        body{font-family:'Noto Sans KR',sans-serif;font-size:15px;line-height:1.6;color:#333;background:#fff;margin:0;padding:2cm;box-sizing:border-box;} header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #005A9C;padding-bottom:14px;margin-bottom:22px} header .meta{font-size:14px;color:#666} header h1{margin:0;color:#005A9C;font-size:22px} main h2{font-size:18px;border-left:4px solid #005A9C;padding-left:10px;margin:24px 0 12px} ul{margin:8px 0; padding-left:20px; list-style-position:outside} li{margin-bottom:8px} .muted{color:#666; font-size: 0.9em; padding-left: 4px;} .tag{display:inline-block;padding:2px 8px;border:1px solid #005A9C;border-radius:999px;font-size:12px;color:#005A9C;margin-right:6px} footer{margin-top:26px;padding-top:16px;border-top:1px solid #eaeaea;text-align:center;font-size:13px;color:#888} .qr{width:92px;height:92px;object-fit:contain} @media print{ body{padding:0;font-size:11pt} header, main h2, strong{color:#000} header{border-bottom:2px solid #000} main h2{border-left:4px solid #000} }
    </style>
</head>
<body>
    <header>
        <div>
            <h1>홍길동 (샘플)님께 드리는<br>치료 계획 안내</h1>
            <p class="meta">작성일: 2024년 05월 01일 | AHA 한의원</p>
        </div>
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=92x92&data=https://www.example.com" alt="클리닉 웹사이트 QR코드" class="qr">
    </header>
    <main>
        <h2>현재 상태 요약</h2>
        <p>홍길동 (샘플)님, 최근 한 달간 <span class="tag">만성 피로</span>와 <span class="tag">소화불량</span>으로 많이 힘드셨지요. 업무 스트레스로 인해 수면의 질도 떨어져 일상에 어려움이 많으셨을 것 같습니다. 오늘 진료 결과를 바탕으로 앞으로의 치료 계획을 안내해 드립니다.</p>

        <h2>핵심 치료 방향</h2>
        <p>이번 주기에는 <strong>침치료를 주축</strong>으로 몸의 순환과 긴장 균형을 먼저 바로잡겠습니다. 한약 치료는 <strong>환자분의 선호에 따라 우선 보류</strong>하고, 경과를 보며 다시 논의하기로 했습니다.</p>

        <h2>구체적인 치료 계획</h2>
        <ul>
            <li><strong>내원 주기:</strong> <strong>주 2회 침치료</strong>를 위해 내원해주시고, 2주 후에 전반적인 경과를 다시 확인하겠습니다.</li>
            <li><strong>치료 목표:</strong> <span class="tag">피로감 감소</span> <span class="tag">아침 컨디션 개선</span> <span class="tag">식후 더부룩함 완화</span></li>
        </ul>

        <h2>일상 속 건강 관리법</h2>
        <ul>
            <li><strong>수면 관리</strong>: 취침 전 1시간은 스마트폰이나 PC 화면을 멀리하고, 가능한 매일 같은 시간에 잠자리에 들고 일어나는 습관을 들여보세요.</li>
            <li><strong>식사 관리</strong>: 과식이나 야식을 피하고, 따뜻하고 기름기 적은 음식 위주로 규칙적인 식사를 하는 것이 중요합니다.</li>
        </ul>

        <h2>참고: 한약 치료에 대하여</h2>
        <p>이번에 선호에 따라 한약 치료를 보류하신 점, 충분히 이해합니다. 다만 현재의 피로감과 소화불량은 한의학적으로 볼 때 '에너지를 만드는 공장(비위 기능)'이 지쳐 생긴 패턴과 가깝습니다. 침치료가 몸의 순환을 돕는다면, 한약은 이 공장 자체의 기초 체력을 보강하여 <strong>회복 속도를 높이고 좋은 컨디션이 오래 유지되도록</strong> 돕는 역할을 합니다. 추후 경과를 보면서, 필요하다고 느끼실 때 언제든 편하게 다시 상의해주시면 좋겠습니다.</p>
    </main>
    <footer>
        <p>AHA 한의원 | 원장 김한의사</p>
        <p>서울시 강남구 테헤란로 123, 4층 | Tel: 02-1234-5678</p>
    </footer>
</body>
</html>`,
  consultationReport: `# 상담 품질 분석 리포트

## 1. 요약 및 총평
환자의 주호소인 피로와 소화불량의 원인을 스트레스와 유기적으로 연결하며 신뢰 관계를 형성하는 좋은 상담이었습니다. 다만, 치료 계획 제시에 있어 환자의 참여를 유도하고 다음 내원의 필요성을 명확히 하는 부분에서 약간의 아쉬움이 있었습니다.

## 2. 핵심 목표 달성도 분석
- **비급여 창출 기회**: 보통
  - 스트레스와 만성 피로라는 점에서 한약 치료의 필요성을 연결할 좋은 기회가 있었으나, 구체적인 제안까지는 이어지지 않았습니다.
- **재진율 상승 기회**: 우수
  - 환자의 말을 경청하고 공감하며 라포를 잘 형성했습니다. 환자가 자신의 상태를 이해하도록 돕는 설명이 돋보였습니다.
- **커뮤니케이션 및 보이스**: 매우우수
  - 차분하고 안정적인 어조로 환자에게 신뢰감을 주었으며, 질문과 설명의 속도가 적절하여 환자가 편안하게 대화에 참여할 수 있었습니다.

## 3. 잘한 점 👍
1.  **원인 규명**: 환자의 피로와 소화불량을 스트레스와 명확하게 연결하여 설명함으로써, 환자가 자신의 상태를 납득하고 치료의 필요성에 공감하게 만들었습니다.
2.  **적극적 경청**: "밤에 한두 번씩 깨고, 자고 일어나도 개운하지 않으시군요." 와 같이 환자의 말을 요약하며 되짚어주는 모습을 통해 환자가 존중받는 느낌을 받게 했습니다.
3.  **개방형 질문**: "다른 불편한 점은 없으셨어요?" 와 같은 개방형 질문을 통해 환자가 스스로 증상을 더 이야기할 수 있도록 유도했습니다.

## 4. 개선할 점 💡
1.  **치료 필요성 강조 부족**: 상담 말미에 치료의 필요성과 계획에 대해 더 구체적으로 설명하고 환자의 동의를 구하는 과정이 있었다면 더 좋았을 것입니다.
2.  **다음 내원 안내 미흡**: 다음 내원에 대한 구체적인 이유와 시기를 제시하지 않아, 치료의 연속성이 환자의 판단에 맡겨질 우려가 있습니다.
3.  **비급여 치료 제안 부재**: 만성피로와 수면 문제 개선을 위한 한약 치료의 장점을 설명하고 자연스럽게 제안할 기회를 놓친 점이 아쉽습니다.

## 5. 실행 계획 🚀
1.  **치료 계획 설명 강화**: "오늘 진단 결과, 스트레스로 인한 불균형을 바로잡는 것이 중요해 보입니다. 이를 위해 침 치료와 함께 한약 치료를 병행하는 것이 효과적일 것 같은데, 어떻게 생각하세요?" 와 같이 환자의 의견을 물으며 치료 계획을 설명합니다.
2.  **명확한 다음 내원 안내**: "오늘 침 치료로 몸의 순환을 도왔습니다. 이 효과를 이어가고 다음 단계 치료를 위해 늦어도 3-4일 뒤에는 다시 오시는 것이 좋습니다. 혹시 이번 주 중에 편한 시간이 있으신가요?"
3.  **한약 치료 제안 스크립트**: "피로감과 수면 문제를 근본적으로 개선하려면, 몸의 부족한 기혈을 보충하고 스트레스에 대한 저항력을 키워주는 한약 치료가 큰 도움이 될 수 있습니다. 2주 정도 집중적으로 치료해보시는 것을 권해드립니다."`,
  noteFeedback: `# 차팅 완성도 분석 리포트

## 1. 총평
환자의 주관적 호소(S)를 파악하기 위한 핵심 질문이 잘 이루어졌습니다. 특히 현병력(HPI)을 구체화하는 질문들이 돋보였습니다. 다만, 과거력이나 사회력 등 S.O.A.P.의 다른 구성 요소를 완성하기 위한 정보 수집은 추가적으로 이루어지면 더 좋을 것 같습니다.

## 2. 잘한 점 👍
- **HPI 구체화**: 피로감의 시점(아침/오후), 소화불량의 양상(더부룩함, 가스), 수면의 질(중간 각성) 등 주호소를 구체적으로 파악하는 질문을 통해 진단에 필요한 핵심 정보를 효과적으로 수집했습니다.
- **원인 탐색**: "최근에 스트레스 받는 일이라도 있으셨나요?" 와 같은 질문을 통해 증상의 잠재적 원인인 사회심리적 요인을 확인했습니다.

## 3. 개선 제안 💡
- **[S: 완전성] 과거력(PMHx) 및 복용약 정보 확인**: 현재 증상과 관련될 수 있는 과거 질병이나 현재 복용 중인 약물(건강기능식품 포함)에 대한 질문이 누락되었습니다. 이는 진단과 처방의 안전성에 중요한 영향을 미칠 수 있습니다.
- **[S: 완전성] 사회력(SHx) 구체화**: 직업 외에 음주, 흡연, 식습관 등 좀 더 구체적인 사회력에 대한 질문이 추가되면 환자의 상태를 더 종합적으로 파악하는 데 도움이 됩니다.

## 4. 추천 질문 예시
**누락된 정보:** 과거력(PMHx) 및 복용약
> **추천 질문:** "혹시 이전에 크게 앓으셨거나, 현재 고혈압이나 당뇨처럼 꾸준히 드시는 약이 있으신가요? 영양제 같은 것도 괜찮으니 말씀해주세요."

**누락된 정보:** 사회력(SHx)
> **추천 질문:** "식사는 규칙적으로 하시는 편인가요? 혹시 커피나 술은 얼마나 자주 드시는지도 여쭤봐도 될까요?"`,
  isSoapNoteManuallyEdited: false,
  inputSource: 'hybrid',
  prescriptionHandout: null,
  clinicianNote: null,
  prescriptionDetails: null,
  prescriptionAnalysis: null,
};

export const sampleFollowUpSessionData: Omit<SessionData, 'id' | 'patientId' | 'name'> = {
  version: 5,
  sessionType: '재진',
  summary: "침치료 후 피로감 일부 호전, 소화불량은 지속. 동일 처방으로 치료 유지하며 경과 관찰.",
  transcript: `지난 주 치료 후 피로감은 약간 나아진 것 같으나, 소화불량은 여전함. 특히 저녁 식사 후 더부룩함이 심하다고 호소.`,
  soapNote: {
    chiefComplaint: "만성 피로 및 소화불량 경과 관찰",
    subjective: {
      hpi: "1주 전 초진 후 피로감 약간 개선됨. 소화불량 증상(식후 더부룩함)은 이전 대비 30% 정도 완화되었으나 여전히 남아있음. 수면의 질은 비슷하다고 함.",
    },
    objective: {
      physicalExam: "복진 시 중완 압통 감소됨.",
    },
    assessment: {
      impression: "비기허(脾氣虛) 및 간기울결(肝氣鬱結) 상태 지속 중, 호전 경과 보임.",
    },
    plan: {
      treatment: "금일 동일 처방으로 침치료 시행.",
      patientEducation: "저녁 식사량을 조금 줄여볼 것을 권유함.",
      followUp: "1주일 후 내원하여 경과 재확인.",
    },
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
  isSoapNoteManuallyEdited: false,
  inputSource: 'text',
  prescriptionHandout: null,
  clinicianNote: null,
  prescriptionDetails: null,
  prescriptionAnalysis: null,
};

export const samplePrescriptionSessionData: Omit<SessionData, 'id' | 'patientId' | 'name'> = {
    version: 5,
    sessionType: '처방',
    summary: "'보중익기탕' 15일분 처방. 만성 피로 및 소화불량 개선 목표.",
    agreedPlan: "처방명: 보중익기탕. 목표: 만성 피로 및 소화불량 개선. 복용법: 1일 2회, 15일분.",
    clinicianNote: `- **환자 상태 요약**: 지속적인 피로와 소화불량으로 간기울결 겸 비기허로 변증. 수차례 침치료로 일부 호전 있었으나 근본적인 체력 개선을 위해 한약 치료 시작 결정.
- **핵심 변화 관리**:
    - **기대되는 긍정적 변화**: 복용 1주차부터 아침 기상 시 개운함 증가, 식후 더부룩함 감소 예상.
    - **함께 관리할 관찰 포인트**: 소화 기능이 약하므로 초기 복용 시 위장 불편감 발생 여부 확인 필요.
- **향후 계획**: 15일분 복용 후 내원하여 경과 재평가 및 처방 조정.`,
    finalizablePrescriptionPlan: {
      prescriptionName: "보중익기탕",
      targetSymptoms: "만성 피로, 식후 더부룩함, 기력 저하",
      dosageAndInstructions: "1일 2회, 식후 30분, 미지근하게 데워서 복용 (15일분)",
      notes: "소화 기능이 약하므로 초기 복용 시 위장 불편감 발생 여부 확인 필요. 15일분 복용 후 내원하여 경과 재평가 및 처방 조정."
    },
    prescriptionChatHistory: [
      {
        role: 'model',
        content: `### 1. 종합 분석 및 병리 해석
- **환자 상태 요약**: 홍길동님은 약 1개월간의 만성 피로와 소화불량을 주소로 내원하셨습니다. 업무 스트레스가 심하며, 수면의 질 또한 낮은 상태입니다. 설진, 복진, 맥진을 종합할 때 스트레스로 인한 간기울결(肝氣鬱結)이 비위기허(脾胃氣虛)를 유발한 것으로 보입니다.
- **핵심 병리**: **간울비허(肝鬱脾虛)**

### 2. 핵심 치료 목표
- 기력 증진 및 만성 피로감 개선
- 식후 더부룩함 및 소화불량 완화
- 스트레스 저항력 강화 및 수면의 질 개선

### 3. 치료 전략 및 처방 제안
- **치료 방향**: **보중익기(補中益氣)**, **소간해울(疏肝解鬱)**
- **핵심 약대(藥對)**: 황기-인삼 (보기), 시호-승마 (승양)
- **추천 처방**: **보중익기탕 (補中益氣湯)**
- **추천 근거**: '보중익기탕'은 비위의 기운을 강력하게 보충하고(보기건비), 승마와 시호를 통해 울체된 기운을 소통시키고 끌어올려(승양거함) 환자의 핵심 증상인 피로와 소화불량에 모두 효과적입니다. (출전: 비위론, Web-verified)

### 4. 처방 구성 분석 (미리보기)
- **보기(補氣) 그룹**: 황기, 인삼, 백출, 감초
- **소간(疏肝)/승양(升陽) 그룹**: 시호, 승마
- **예상 치료 벡터**: 이 처방은 '보강' 벡터가 가장 강력하며, '순환' 벡터가 보조하는 형태입니다.

### 5. 논의를 위한 제언
원장님의 견해는 어떠신지요? 이 처방을 바탕으로 논의를 시작해볼까요?`
      },
      { role: 'user', content: '네, 좋습니다. 환자분께 잘 맞을 것 같네요. 보중익기탕으로 확정해주세요.' },
      {
        role: 'model',
        content: `알겠습니다. '보중익기탕'으로 최종 확정합니다. 만성 피로와 식후 더부룩함 개선을 목표로, 1일 2회 식후 복용으로 안내하겠습니다. 이 내용으로 문서를 생성할까요?
[AHA_PLAN_FINALIZED]{"prescriptionName":"보중익기탕","targetSymptoms":"만성 피로, 식후 더부룩함, 기력 저하","dosageAndInstructions":"1일 2회, 식후 30분, 미지근하게 데워서 복용 (15일분)","notes":"소화 기능이 약하므로 초기 복용 시 위장 불편감 발생 여부 확인 필요. 15일분 복용 후 내원하여 경과 재평가 및 처방 조정."}`
      }
    ],
    prescriptionHandout: `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>홍길동 (샘플)님께 드리는 맞춤 복약안내문</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
        body{font-family:'Noto Sans KR',sans-serif;font-size:15px;line-height:1.8;color:#333;background:#fff;margin:0;padding:2cm;box-sizing:border-box;} header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #005A9C;padding-bottom:16px;margin-bottom:24px} header h1{margin:0;color:#005A9C;font-size:24px;line-height:1.4} main h2{font-size:19px;color:#005A9C;display:flex;align-items:center;border-bottom:1px solid #e0e0e0;padding-bottom:8px;margin:32px 0 16px} ul{margin:8px 0;padding-left:20px} li{margin-bottom:10px} .tag{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:500;margin-right:6px;background-color:#E6F4FF;color:#005A9C} footer{margin-top:32px;padding-top:16px;border-top:1px solid #eaeaea;text-align:center;font-size:13px;color:#888} .qr{width:90px;height:90px;object-fit:contain} .icon{width:1.3em;height:1.3em;margin-right:0.6em;vertical-align:-0.25em;color:#005A9C} .qa-section div{margin-bottom:1em} .qa-section .q{font-weight:700;color:#005A9C} @media print{body{padding:0;font-size:11pt}header,main h2,strong{color:#000}header{border-bottom:2px solid #000}main h2{border-bottom:1px solid #ccc}}
    </style>
</head>
<body>
    <header>
        <div>
            <h1>홍길동 (샘플)님을 위한<br>맞춤 복약안내문</h1>
        </div>
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=https://www.example.com" alt="클리닉 웹사이트 QR코드" class="qr">
    </header>
    <main>
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath d='M11.025 8.433a1.5 1.5 0 012.122 2.121l-3.33 3.33a1.5 1.5 0 01-2.12 0l-1.58-1.58a1.5 1.5 0 112.12-2.122l.525.525 1.262-1.263z'/%3E%3Cpath d='M12.015 3.9a1.5 1.5 0 012.122 0l1.293 1.293a1.5 1.5 0 010 2.121l-1.58 1.58a1.5 1.5 0 01-2.122-2.12l.525-.525L10.75 5.015a1.5 1.5 0 010-2.121l1.265-1.263z'/%3E%3Cpath d='M3.23 8.433a1.5 1.5 0 012.121-2.121L8.79 9.75l-1.263 1.263a1.5 1.5 0 01-2.12 0l-2.178-2.18z'/%3E%3C/svg%3E" alt="Pills Icon" class="icon" />
            ‘맞춤 한약’ 복용법
        </h2>
        <p>홍길동 (샘플)님, 그동안 지치고 소화도 안 되어 힘드셨죠. 몸의 기운을 북돋아 스스로 회복할 힘을 길러드리기 위해 <strong>기운을 보강하고 소화를 돕는 맞춤 한약</strong>을 15일분 처방해드렸습니다.</p>
        <ul>
            <li><strong>횟수 및 시간</strong>: 하루 2회, 아침과 저녁 식후 30분에 복용하세요.</li>
            <li><strong>온도</strong>: 따뜻하게 데워서 복용하시면 흡수에 더욱 좋습니다.</li>
            <li><strong>보관</strong>: 직사광선을 피해 서늘한 곳에 보관해주세요.</li>
        </ul>
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13.25a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Changes Icon" class="icon" />
            기대되는 긍정적 변화
        </h2>
        <ul>
            <li><span class="tag">피로 개선</span> 아침에 일어날 때 조금 더 가뿐하고, 오후의 피로감이 줄어들 거예요.</li>
            <li><span class="tag">소화 개선</span> 식사 후 속이 더부룩하던 증상이 완화되고 편안함을 느끼실 수 있습니다.</li>
        </ul>
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-4.75a.75.75 0 001.5 0v-6a.75.75 0 00-1.5 0v6zM10 7a1 1 0 110-2 1 1 0 010 2z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Warning Icon" class="icon" />
            주의사항
        </h2>
        <ul>
            <li><span class="tag">처방 맞춤 안내</span> 기운을 보강하는 약의 특성상, 복용 초기에 몸이 적응하면서 약간의 열감을 느끼거나 잠이 더 올 수 있습니다. 이는 자연스러운 과정이니 걱정하지 않으셔도 됩니다.</li>
            <li>복용 중 불편감이 있거나 궁금한 점이 있으면 언제든 연락주세요. 다른 약이나 영양제를 복용할 경우, 사전에 알려주시는 것이 좋습니다.</li>
        </ul>
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.25 13.25a.75.75 0 010-1.5h1.5a.75.75 0 010 1.5h-1.5zM9 8.5a1 1 0 112 0v1a1 1 0 11-2 0v-1z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="FAQ Icon" class="icon" />
            궁금한 점 (Q&A)
        </h2>
        <div class="qa-section">
            <div>
                <p class="q">Q. 약 먹는 것을 깜빡하면 어떻게 하나요?</p>
                <p>A. 생각난 즉시 복용하세요. 다음 복용 시간과 너무 가깝다면(3-4시간 이내) 해당 약은 건너뛰고 다음 시간에 맞춰 복용하세요. 임의로 2배로 드시지 마세요.</p>
            </div>
        </div>
    </main>
    <footer>
        <p>AHA 한의원 | 원장 김한의사</p>
        <p>서울시 강남구 테헤란로 123, 4층 | Tel: 02-1234-5678</p>
    </footer>
</body>
</html>`,
    prescriptionDetails: {
      name: '보중익기탕',
      intent: '보중익기탕을 통해 중초 기운을 보하고 비위 기능을 강화하여 기혈 생성의 근원을 돕는다. 승마, 시호를 통해 울체된 기운을 소통시켜 스트레스로 인한 증상을 완화한다.',
      notes: '소화 기능이 약하므로 초기 복용 시 위장 불편감 발생 여부 확인 필요. 15일분 복용 후 내원하여 경과 재평가 및 처방 조정.',
      composition: [
        { name: '황기 (黃芪)', dosage: '16g' },
        { name: '인삼 (人蔘)', dosage: '12g' },
        { name: '백출 (白朮)', dosage: '12g' },
        { name: '감초 (甘草)', dosage: '4g' },
        { name: '당귀 (當歸)', dosage: '8g' },
        { name: '진피 (陳皮)', dosage: '8g' },
        { name: '승마 (升麻)', dosage: '4g' },
        { name: '시호 (柴胡)', dosage: '4g' },
      ]
    },
    prescriptionAnalysis: {
        clusters: [
            {
                groupName: "보기승양(補氣升陽) 그룹",
                herbs: ["황기", "인삼", "승마", "시호"],
                description: "처방의 핵심 그룹으로, 황기와 인삼으로 인체의 근본 에너지(원기)를 강력하게 보충하고, 승마와 시호가 그 기운을 위로 끌어올려 만성적인 피로감과 무기력감을 개선합니다.",
                vectorScores: { reinforcing: 9, activating: 5, clearing: 1, resolving: 2, astringing: 1 }
            },
            {
                groupName: "건비화위(健脾和胃) 그룹",
                herbs: ["백출", "진피", "감초"],
                description: "소화 흡수를 담당하는 비위(脾胃)의 기능을 강화합니다. 백출은 소화기를 튼튼하게 하고, 진피는 기운 순환을 도와 더부룩함을 해소하며, 감초는 약성을 조화롭게 합니다.",
                vectorScores: { reinforcing: 6, activating: 4, clearing: 1, resolving: 5, astringing: 2 }
            },
            {
                groupName: "보혈(補血) 그룹",
                herbs: ["당귀"],
                description: "기운(氣)의 원활한 작용을 위해 혈액(血)을 보충합니다. '기'와 '혈'은 상호보완적이므로, 당귀를 통해 전반적인 회복을 돕습니다.",
                vectorScores: { reinforcing: 7, activating: 5, clearing: 0, resolving: 0, astringing: 0 }
            }
        ],
        contrastingSuggestions: [
            {
                direction: "보기(補氣) 효능을 극대화하는 방향",
                prescriptionName: "승양익위탕(升陽益胃湯)에 가까워짐",
                rationale: "만약 환자가 습(濕)으로 인한 증상(몸이 무거움, 설사 경향)을 더 호소한다면, '시호', '황기'의 용량을 늘리고 '반하', '복령' 등을 추가하여 습을 제거하고 기운을 끌어올리는 효능을 강화할 수 있습니다.",
                keyHerbs: ["시호", "황기", "반하", "복령"]
            },
            {
                direction: "스트레스 완화 및 청열(淸熱) 효능을 보강하는 방향",
                prescriptionName: "시호청간탕(柴胡淸肝湯)의 의미 가미",
                rationale: "환자의 스트레스와 수면 문제가 두드러질 경우, '시호'와 함께 '치자', '황금' 등을 추가하여 간의 열을 식히고 심리적 안정을 돕는 방향으로 조절할 수 있습니다. 이는 신경과민으로 인한 소모를 줄여줍니다.",
                keyHerbs: ["시호", "치자", "황금"]
            }
        ]
    },
    transcript: '[처방] 보중익기탕 15일분',
    soapNote: null,
    preliminaryNotes: '',
    consultationGuide: null,
    audioBase64: '',
    audioMimeType: '',
    clinicalContext: '',
    images: [],
    assessmentReport: null,
    patientHandout: null,
    consultationReport: null,
    noteFeedback: null,
    isSoapNoteManuallyEdited: false,
    inputSource: 'text',
};

export const sampleFollowUpPrescriptionSessionData: Omit<SessionData, 'id' | 'patientId' | 'name'> = {
    version: 5,
    sessionType: '처방',
    isPrescriptionFollowUp: true,
    summary: "'보중익기탕 가 평위산' 15일분 처방. 피로감은 호전, 소화불량 개선 목표.",
    agreedPlan: "처방명: 보중익기탕 가 평위산\n목표 증상: 식후 더부룩함 개선\n복용법: 1일 2회, 식후 30분 (15일분)",
    clinicianNote: `- **환자 상태 요약**: 1차 한약 복용 후 피로감은 VAS 7 -> 3으로 현저히 개선되었으나, 식후 더부룩함은 여전히 남아있어 불편감 호소. 설태가 이전보다 두꺼워진 백태 양상.
- **핵심 변화 관리**:
    - **처방 변경**: 기존 보중익기탕의 골격은 유지하되, 소화불량 개선을 위해 습(濕)을 제거하고 위장 운동을 돕는 '평위산'을 합방함.
    - **기대되는 긍정적 변화**: 복용 1주차부터 식후 더부룩함이 뚜렷하게 감소하고, 속이 편안해지는 것을 느낄 수 있음.
- **향후 계획**: 15일분 복용 후 내원하여 소화 상태를 최종 점검하고 치료 종결 여부 결정.`,
    finalizablePrescriptionPlan: {
        prescriptionName: "보중익기탕 가 평위산",
        targetSymptoms: "식후 더부룩함, 소화불량",
        dosageAndInstructions: "1일 2회, 식후 30분, 미지근하게 데워서 복용 (15일분)",
        notes: "피로감은 개선되었으나 소화불량이 남은 상태이므로, 비위 기능 회복에 집중. 15일분 복용 후 치료 종결 고려."
    },
    prescriptionChatHistory: [
        {
          role: 'model',
          content: `홍길동님의 경과를 살펴보니, '보중익기탕' 복용 후 피로감은 VAS 7에서 3으로 크게 호전되었으나 식후 더부룩함이 남아있군요. 이는 기운은 보충되었으나 위장 내 습체(濕滯)가 아직 해결되지 않았기 때문으로 보입니다. 기존 처방에 소화기 습체를 제거하고 위장 운동을 돕는 **평위산(平胃散)**을 합방하여 **'보중익기탕 가 평위산'**으로 변경하는 것은 어떨까요?`
        },
        { role: 'user', content: `좋은 판단입니다. 소화기 증상 개선에 집중해야겠네요. '보중익기탕 가 평위산'으로 진행합시다.` },
        {
          role: 'model',
          content: `네, '보중익기탕 가 평위산'으로 확정합니다. 남은 소화 불편감 개선을 목표로 15일분 처방을 준비하겠습니다.
[AHA_PLAN_FINALIZED]{"prescriptionName":"보중익기탕 가 평위산","targetSymptoms":"식후 더부룩함, 소화불량","dosageAndInstructions":"1일 2회, 식후 30분, 미지근하게 데워서 복용 (15일분)","notes":"피로감은 개선되었으나 소화불량이 남은 상태이므로, 비위 기능 회복에 집중. 15일분 복용 후 치료 종결 고려."}`
        }
    ],
    prescriptionHandout: `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>홍길동 (샘플)님께 드리는 2차 맞춤 복약안내문</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
        body{font-family:'Noto Sans KR',sans-serif;font-size:15px;line-height:1.8;color:#333;background:#fff;margin:0;padding:2cm;box-sizing:border-box;} header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #005A9C;padding-bottom:16px;margin-bottom:24px} header h1{margin:0;color:#005A9C;font-size:24px;line-height:1.4} main h2{font-size:19px;color:#005A9C;display:flex;align-items:center;border-bottom:1px solid #e0e0e0;padding-bottom:8px;margin:32px 0 16px} ul{margin:8px 0;padding-left:20px} li{margin-bottom:10px} .tag{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:500;margin-right:6px;background-color:#E6F4FF;color:#005A9C} footer{margin-top:32px;padding-top:16px;border-top:1px solid #eaeaea;text-align:center;font-size:13px;color:#888} .qr{width:90px;height:90px;object-fit:contain} .icon{width:1.3em;height:1.3em;margin-right:0.6em;vertical-align:-0.25em;color:#005A9C} .qa-section div{margin-bottom:1em} .qa-section .q{font-weight:700;color:#005A9C} @media print{body{padding:0;font-size:11pt}header,main h2,strong{color:#000}header{border-bottom:2px solid #000}main h2{border-bottom:1px solid #ccc}}
    </style>
</head>
<body>
    <header>
        <div>
            <h1>홍길동 (샘플)님을 위한<br>2차 맞춤 복약안내문</h1>
        </div>
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=https://www.example.com" alt="클리닉 웹사이트 QR코드" class="qr">
    </header>
    <main>
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13.25a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Changes Icon" class="icon" />
            이번 처방은 이렇게 달라졌어요
        </h2>
        <p>홍길동님, 지난번 한약 복용 후 피로감이 많이 좋아지셨다니 정말 다행입니다. 다만 아직 남아있는 <span class="tag">소화불량</span>과 <span class="tag">더부룩함</span>을 좀 더 효과적으로 개선하기 위해 이번에는 처방을 약간 조정했습니다. 기존에 기운을 보강하던 약은 그대로 유지하면서, <strong>소화기 자체의 운동성을 돕고 불필요한 노폐물을 제거하는 약재들을 추가</strong>했습니다. 이번 처방을 통해 속이 한결 편안해지실 거예요.</p>
        
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath d='M11.025 8.433a1.5 1.5 0 012.122 2.121l-3.33 3.33a1.5 1.5 0 01-2.12 0l-1.58-1.58a1.5 1.5 0 112.12-2.122l.525.525 1.262-1.263z'/%3E%3Cpath d='M12.015 3.9a1.5 1.5 0 012.122 0l1.293 1.293a1.5 1.5 0 010 2.121l-1.58 1.58a1.5 1.5 0 01-2.122-2.12l.525-.525L10.75 5.015a1.5 1.5 0 010-2.121l1.265-1.263z'/%3E%3Cpath d='M3.23 8.433a1.5 1.5 0 012.121-2.121L8.79 9.75l-1.263 1.263a1.5 1.5 0 01-2.12 0l-2.178-2.18z'/%3E%3C/svg%3E" alt="Pills Icon" class="icon" />
            ‘맞춤 한약’ 복용법
        </h2>
        <p>이번에 처방해드린 한약은 <strong>남아있는 소화기 증상을 개선</strong>하는 데 초점을 맞추고 있습니다. 아래 안내에 따라 잘 복용해주세요. (15일분)</p>
        <ul>
            <li><strong>횟수 및 시간</strong>: 하루 2회, 아침과 저녁 식후 30분에 복용하세요.</li>
            <li><strong>온도</strong>: 따뜻하게 데워서 복용하시면 흡수에 더욱 좋습니다.</li>
            <li><strong>보관</strong>: 직사광선을 피해 서늘한 곳에 보관해주세요.</li>
        </ul>
        
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13.25a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Changes Icon" class="icon" />
            기대되는 긍정적 변화
        </h2>
        <ul>
            <li><span class="tag">소화 개선</span> 식사 후 속이 더부룩하고 불편하던 증상이 눈에 띄게 완화될 것입니다.</li>
            <li><span class="tag">컨디션 유지</span> 이전 치료로 회복된 기력을 안정적으로 유지하는 데 도움이 됩니다.</li>
        </ul>

        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-4.75a.75.75 0 001.5 0v-6a.75.75 0 00-1.5 0v6zM10 7a1 1 0 110-2 1 1 0 010 2z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="Warning Icon" class="icon" />
            주의사항
        </h2>
        <ul>
            <li><span class="tag">처방 맞춤 안내</span> 소화기를 돕는 약재가 추가되었으므로, 복용 후 속이 편안해지는 것을 느끼실 수 있습니다. 만약 드물게 설사나 복통이 나타나면 복용을 중단하고 연락주세요.</li>
            <li>복용 중 불편감이 있거나 궁금한 점이 있으면 언제든 연락주세요. 다른 약이나 영양제를 복용할 경우, 사전에 알려주시는 것이 좋습니다.</li>
        </ul>
        
        <h2>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor'%3E%3Cpath fill-rule='evenodd' d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.25 13.25a.75.75 0 010-1.5h1.5a.75.75 0 010 1.5h-1.5zM9 8.5a1 1 0 112 0v1a1 1 0 11-2 0v-1z' clip-rule='evenodd' /%3E%3C/svg%3E" alt="FAQ Icon" class="icon" />
            궁금한 점 (Q&A)
        </h2>
        <div class="qa-section">
            <div>
                <p class="q">Q. 약 먹는 것을 깜빡하면 어떻게 하나요?</p>
                <p>A. 생각난 즉시 복용하세요. 다음 복용 시간과 너무 가깝다면(3-4시간 이내) 해당 약은 건너뛰고 다음 시간에 맞춰 복용하세요. 임의로 2배로 드시지 마세요.</p>
            </div>
             <div>
                <p class="q">Q. 증상이 좋아지면 약을 중단해도 되나요?</p>
                <p>A. 처방된 약은 끝까지 복용하여 몸의 균형을 안정시키는 것이 중요합니다. 임의로 중단하지 마시고, 다음 내원 시 상담해주세요.</p>
            </div>
        </div>
    </main>
    <footer>
        <p>AHA 한의원 | 원장 김한의사</p>
        <p>서울시 강남구 테헤란로 123, 4층 | Tel: 02-1234-5678</p>
    </footer>
</body>
</html>`,
    prescriptionDetails: {
      name: '보중익기탕 가 평위산',
      intent: '기존 보중익기탕으로 기허(氣虛)와 기함(氣陷)을 개선한 기반 위에, 평위산을 합방하여 비위(脾胃)의 습체(濕滯)를 제거하고 운화기능을 회복시켜 식후 비만(痞滿) 증상을 해소하는 것을 목표로 한다.',
      notes: '피로감은 개선되었으나 소화불량이 남은 상태이므로, 비위 기능 회복에 집중. 15일분 복용 후 치료 종결 고려.',
      composition: [
        { name: '황기 (黃芪)', dosage: '16g' },
        { name: '인삼 (人蔘)', dosage: '12g' },
        { name: '백출 (白朮)', dosage: '12g' },
        { name: '감초 (甘草)', dosage: '4g' },
        { name: '당귀 (當歸)', dosage: '8g' },
        { name: '진피 (陳皮)', dosage: '8g' },
        { name: '승마 (升麻)', dosage: '4g' },
        { name: '시호 (柴胡)', dosage: '4g' },
        { name: '창출 (蒼朮)', dosage: '12g' },
        { name: '후박 (厚朴)', dosage: '8g' },
      ]
    },
    prescriptionAnalysis: {
        clusters: [
            {
                groupName: "보기승양(補氣升陽) 그룹",
                herbs: ["황기", "인삼", "승마", "시호"],
                description: "1차 처방의 핵심 골격으로, 인체의 근본 에너지(원기)를 보충하고 기운을 위로 끌어올려 만성적인 피로감을 개선하는 역할을 유지합니다.",
                vectorScores: { reinforcing: 9, activating: 5, clearing: 1, resolving: 2, astringing: 1 }
            },
            {
                groupName: "건비조습(健脾燥濕) 그룹",
                herbs: ["창출", "후박", "진피", "백출"],
                description: "이번 처방의 핵심 변화점으로, 평위산(平胃散)의 주약을 가미하여 위장에 정체된 불필요한 수분(습체)을 강력하게 제거하고, 소화기 운동성을 촉진하여 식후 더부룩함을 해소합니다.",
                vectorScores: { reinforcing: 4, activating: 6, clearing: 1, resolving: 9, astringing: 2 }
            },
            {
                groupName: "보혈화간(補血和肝) 그룹",
                herbs: ["당귀", "감초"],
                description: "보충된 기운이 원활히 작용하도록 혈액(血)을 보충하고, 모든 약재의 효능을 조화롭게 하여 전반적인 안정성을 높입니다.",
                vectorScores: { reinforcing: 6, activating: 4, clearing: 0, resolving: 1, astringing: 1 }
            }
        ],
        contrastingSuggestions: [
            {
                direction: "소화불량 개선에 더욱 집중하는 방향",
                prescriptionName: "향사평위산(香砂平胃散)의 의미 가미",
                rationale: "만약 가스가 많이 차고 복통이 동반된다면, '사인', '목향'을 추가하여 기운 순환을 더욱 강력하게 촉진하고 위장의 통증을 완화하는 방향으로 강화할 수 있습니다.",
                keyHerbs: ["사인", "목향"]
            },
            {
                direction: "장기적인 비위 기능 회복에 집중하는 방향",
                prescriptionName: "이공산(異功散)의 의미 가미",
                rationale: "소화불량이 만성화되어 있다면, '복령'을 추가하여 습(濕)을 제거하는 동시에 비위 기능을 안정적으로 보강하는 효능을 더해 장기적인 회복을 도모할 수 있습니다.",
                keyHerbs: ["복령"]
            }
        ]
    },
    transcript: '[2차 처방] 보중익기탕 가 평위산 15일분',
    soapNote: null,
    preliminaryNotes: '',
    consultationGuide: null,
    audioBase64: '',
    audioMimeType: '',
    clinicalContext: '',
    images: [],
    assessmentReport: null,
    patientHandout: null,
    consultationReport: null,
    noteFeedback: null,
    isSoapNoteManuallyEdited: false,
    inputSource: 'text',
};