import React, { useState, useEffect } from 'react';
import { SpinnerIcon, LightBulbIcon } from './icons';

declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

interface ConsultationGuideProps {
  guide: string | null;
  isLoading: boolean;
  preliminaryNotes: string | null;
}

const parseGuideToCards = (markdown: string | null): { title: string; content: string }[] => {
    if (!markdown) return [];
    // Split by Markdown H3 headings (###), keeping the delimiter
    const sections = markdown.split(/^(?=###\s)/m).filter(s => s.trim() !== '');
    
    return sections.map(section => {
        const lines = section.trim().split('\n');
        const title = lines[0].replace('###', '').trim();
        const content = lines.slice(1).join('\n').trim();
        return { title, content };
    });
};

export const ConsultationGuide: React.FC<ConsultationGuideProps> = ({ guide, isLoading, preliminaryNotes }) => {
  const cards = parseGuideToCards(guide);
  const [loadingMessage, setLoadingMessage] = useState("환자 초기 정보를 분석하고 있습니다...");

  const consultationLoadingMessages = [
    "환자 초기 정보를 분석하고 있습니다...",
    "AI가 맞춤형 질문 목록을 생성 중입니다...",
    "잠시만 기다려주시면 진료 가이드라인이 완성됩니다.",
  ];

  useEffect(() => {
      let intervalId: number | undefined;
      if (isLoading) {
          let messageIndex = 0;
          setLoadingMessage(consultationLoadingMessages[0]);
          intervalId = window.setInterval(() => {
              messageIndex = (messageIndex + 1) % consultationLoadingMessages.length;
              setLoadingMessage(consultationLoadingMessages[messageIndex]);
          }, 3000);
      }
      return () => {
          if (intervalId) clearInterval(intervalId);
      };
  }, [isLoading]);

  return (
    <section aria-labelledby="consultation-guide-heading">
      <h2 id="consultation-guide-heading" className="text-xl font-bold text-foreground mb-3">AI 진료 가이드라인</h2>
      <div className="bg-secondary-subtle border border-secondary-border rounded-lg min-h-[150px] p-4 space-y-4">
        {preliminaryNotes && (
             <div className="bg-surface/70 p-4 rounded-md shadow-sm border border-secondary-border/50">
                <h4 className="font-bold text-foreground mb-2">데스크 예진 정보</h4>
                <p className="prose-custom max-w-none whitespace-pre-wrap">{preliminaryNotes}</p>
            </div>
        )}
        
        {isLoading && (
          <div className="flex flex-col items-center justify-center text-center text-secondary-strong h-full p-4">
            <SpinnerIcon className="w-8 h-8 animate-spin text-secondary" />
            <p className="mt-3 font-semibold">AI 진료 가이드라인 생성 중...</p>
            <p className="mt-1 text-sm text-secondary-strong/80">{loadingMessage}</p>
          </div>
        )}
        {!isLoading && !guide && (
          <div className="flex items-center justify-center text-center text-secondary-strong h-full">
             <LightBulbIcon className="w-8 h-8 mx-auto mr-3"/>
            <p className="font-semibold">오류: 가이드라인을 생성하지 못했습니다.</p>
          </div>
        )}
        {!isLoading && guide && (
            <div className="flex flex-col gap-4">
                {cards.length > 0 ? cards.map((card, index) => (
                    <div key={index} className="flex-1 bg-surface/70 p-4 rounded-md shadow-sm border border-secondary-border/50">
                        <h4 className="font-bold text-foreground mb-2">{card.title}</h4>
                        <div
                            className="prose-custom max-w-none"
                            dangerouslySetInnerHTML={{ __html: window.marked.parse(card.content, { breaks: true }) }}
                        />
                    </div>
                )) : (
                    <div
                        className="prose-custom max-w-none w-full"
                        dangerouslySetInnerHTML={{ __html: window.marked.parse(guide, { breaks: true }) }}
                    />
                )}
            </div>
        )}
      </div>
    </section>
  );
};