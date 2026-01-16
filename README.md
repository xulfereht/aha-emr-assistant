# AHA EMR Assistant

한의사를 위한 AI 기반 EMR 어시스턴트입니다. 
제작: [AIMO](https://aimo.liveklass.com/)

환자 관리부터 AI 진료 가이드라인 생성, 음성/이미지 기반 차팅, 심층 분석 리포트, 최종 EMR 및 환자 안내문 생성까지, 진료의 전 과정을 보조하여 업무 부담을 줄이고 진료의 질을 높입니다.

## 🚀 시작하기

이 프로젝트는 Vite + React + TypeScript로 구축되었습니다.

### 1. 환경 설정

프로젝트 루트에 `.env` 파일을 생성하고 다음과 같이 Gemini API 키를 입력하세요:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

API 키는 [Google AI Studio](https://aistudio.google.com/app/apikey)에서 발급받을 수 있습니다.

### 2. 의존성 설치

```bash
npm install
```

### 3. 로컬 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속하세요.

## 🤖 AI 코딩 어시스턴트 활용 (Antigravity / Claude Code)

이 프로젝트는 안티그래비티(Antigravity)나 클로드코드(Claude Code)와 같은 AI 에이전트를 사용하여 쉽게 수정하고 확장할 수 있도록 설계되었습니다.

1.  이 레포지토리를 다운로드(Clone)합니다.
2.  에디터에서 해당 폴더를 엽니다.
3.  AI 어시스턴트에게 다음과 같은 요청을 해보세요:
    *   "새로운 한의학 변증 로직을 추가해줘"
    *   "환자 안내문 디자인을 더 현대적으로 바꿔줘"
    *   "새로운 분석 리포트 섹션을 추가해줘"

## 🛡️ 보안 및 개인정보

*   이 앱은 로컬 브라우저의 IndexedDB를 사용하여 데이터를 저장합니다. 서버로 데이터가 전송되지 않습니다 (AI 분석 요청 시 제외).
*   AI 분석 시 전송되는 데이터에 개인식별정보가 포함되지 않도록 주의하세요 (기본적으로 샘플링된 데이터를 사용하거나 익명화하여 사용하는 것을 권장합니다).

## 📄 라이선스

이 프로젝트는 오픈 소스로 제공됩니다. 자유롭게 수정하고 배포하세요.
