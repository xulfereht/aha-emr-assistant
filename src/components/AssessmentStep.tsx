import React, { useMemo, useState, useEffect } from 'react';
import { useAppStore, useSessionStore } from '../stores';
import { AppState } from '../types';
import { SpinnerIcon, WandIcon, ChevronDownIcon } from './icons';

declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

interface AccordionSectionProps {
  title: string;
  content: string;
  isOpen: boolean;
  onToggle: () => void;
}

const AccordionSection: React.FC<AccordionSectionProps> = ({ title, content, isOpen, onToggle }) => {
  const contentHtml = useMemo(() => {
    if (!isOpen || !content) return '';
    return window.marked.parse(content, { breaks: true });
  }, [isOpen, content]);

  return (
    <div className="border border-border rounded-lg bg-surface">
      <button
        onClick={onToggle}
        className="w-full flex justify-between items-center p-4 text-left font-semibold text-foreground hover:bg-accent/50 transition-colors"
        aria-expanded={isOpen}
      >
        <span>{title}</span>
        <ChevronDownIcon className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="p-4 border-t border-border">
          <div
            className="prose-custom max-w-none"
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />
        </div>
      )}
    </div>
  );
};


const parseReportToSections = (report: string | null): { title: string; content: string }[] => {
    if (!report) return [];
    const sections = report.split(/^-{3,}\s*$/m).filter(s => s.trim() !== '');

    return sections.map(section => {
        const lines = section.trim().split('\n');
        const titleLine = lines[0] || '';
        const title = titleLine.replace(/^[#\s]*/, '').trim();
        const content = lines.slice(1).join('\n').trim();
        return { title, content };
    });
};


export const AssessmentStep: React.FC = () => {
  const { appState } = useAppStore();
  const {
      assessmentReport,
      agreedPlan,
      updateCurrentSession,
      generateFinalEmr
  } = useSessionStore();

  const [loadingMessage, setLoadingMessage] = useState("AI가 상담 내용, 이미지, 소견을 종합하여 분석하고 있습니다...");
  const [finalLoadingMessage, setFinalLoadingMessage] = useState("최종 EMR 차트를 생성하고 있습니다...");
  const [openSection, setOpenSection] = useState<string | null>(null);

  const assessmentLoadingMessages = [
    "AI가 상담 내용, 이미지, 소견을 종합하여 분석하고 있습니다...",
    "한의학적 병리 기전을 도출하고 있습니다...",
    "페르소나에 맞춰 치료 전략을 구상 중입니다...",
    "잠시만 기다려주시면, 심층 분석 리포트가 완성됩니다.",
  ];
  
  const finalAnalysisLoadingMessages = [
    "최종 EMR 차트를 생성하고 있습니다...",
    "환자 맞춤 안내문을 작성 중입니다...",
    "거의 다 됐습니다! 잠시만 기다려주세요.",
  ];

  useEffect(() => {
      let intervalId: number | undefined;
      if (appState === AppState.ANALYZING_ASSESSMENT) {
          let messageIndex = 0;
          setLoadingMessage(assessmentLoadingMessages[0]);
          intervalId = window.setInterval(() => {
              messageIndex = (messageIndex + 1) % assessmentLoadingMessages.length;
              setLoadingMessage(assessmentLoadingMessages[messageIndex]);
          }, 3000);
      }
      return () => {
          if (intervalId) clearInterval(intervalId);
      };
  }, [appState]);

  useEffect(() => {
    let intervalId: number | undefined;
    if (appState === AppState.ANALYZING_FINAL) {
        let messageIndex = 0;
        setFinalLoadingMessage(finalAnalysisLoadingMessages[0]);
        intervalId = window.setInterval(() => {
            messageIndex = (messageIndex + 1) % finalAnalysisLoadingMessages.length;
            setFinalLoadingMessage(finalAnalysisLoadingMessages[messageIndex]);
        }, 3000);
    }
    return () => {
        if (intervalId) clearInterval(intervalId);
    };
}, [appState]);


  const isBusy = [
      AppState.ANALYZING_ASSESSMENT, 
      AppState.ANALYZING_FINAL
  ].includes(appState);

  const sections = useMemo(() => parseReportToSections(assessmentReport), [assessmentReport]);
  
  useEffect(() => {
    // Open the first section by default when a new report is generated
    if (sections.length > 0) {
        setOpenSection(sections[0].title);
    }
  }, [sections]);

  const onAgreedPlanChange = (plan: string) => {
      updateCurrentSession({ agreedPlan: plan });
  };
  
  if (appState === AppState.ANALYZING_FINAL) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-accent/50 min-h-[400px] text-center p-4">
        <SpinnerIcon className="w-10 h-10 text-primary animate-spin" />
        <p className="mt-4 text-lg font-semibold text-foreground">최종 문서 생성 중</p>
        <p className="mt-2 text-muted-foreground">{finalLoadingMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-foreground">AI 심층 분석 리포트</h2>
            {appState === AppState.ANALYZING_ASSESSMENT ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-accent/50 min-h-[400px] text-center p-4">
                    <SpinnerIcon className="w-10 h-10 text-primary animate-spin" />
                    <p className="mt-4 text-lg font-semibold text-foreground">AI 분석 리포트 생성 중</p>
                    <p className="mt-2 text-muted-foreground">{loadingMessage}</p>
                </div>
            ) : sections.length > 0 ? (
                <div className="space-y-3">
                    {sections.map(section => (
                        <AccordionSection
                            key={section.title}
                            title={section.title}
                            content={section.content}
                            isOpen={openSection === section.title}
                            onToggle={() => setOpenSection(openSection === section.title ? null : section.title)}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-accent/50 min-h-[400px] text-center p-4">
                    <p className="text-muted-foreground">이전 단계에서 'AI 분석 실행'을 완료하면 리포트가 여기에 표시됩니다.</p>
                </div>
            )}
        </div>

        <div className="pt-8 border-t border-border">
            <div className="p-6 bg-secondary-subtle rounded-lg border border-secondary-border space-y-4">
                <h2 className="text-xl font-bold text-secondary-strong">최종 치료 계획 확정</h2>
                <p className="text-sm text-secondary-strong/80">
                    AI 리포트와 환자와의 상담을 바탕으로 최종 합의된 치료 계획을 아래에 입력해 주십시오. 
                    이 내용은 최종 EMR 차트와 환자 안내문에 반영됩니다.
                </p>
                <textarea
                    value={agreedPlan}
                    onChange={(e) => onAgreedPlanChange(e.target.value)}
                    placeholder="예: 주 2회 침치료 진행. 2주 후 경과 확인하여 한약 치료 여부 재논의."
                    className="w-full h-40 p-3 bg-surface border border-input rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-accent"
                    disabled={isBusy || !assessmentReport}
                />
                <button
                    onClick={generateFinalEmr}
                    disabled={isBusy || !agreedPlan?.trim()}
                    className="w-full flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground text-lg font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:bg-muted disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                >
                    {appState === AppState.ANALYZING_ASSESSMENT ? (
                        <>
                            <SpinnerIcon className="w-6 h-6 mr-3 animate-spin" />
                            AI 분석 진행 중...
                        </>
                    ) : (
                        <>
                            <WandIcon className="w-6 h-6 mr-3" />
                            최종 EMR 및 안내문 생성
                        </>
                    )}
                </button>
            </div>
        </div>
    </div>
  );
};