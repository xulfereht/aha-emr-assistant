import React, { useEffect, useRef, useState } from 'react';
import { ChartBarIcon, SpinnerIcon } from './icons';

declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

interface ConsultationReportDisplayProps {
  report: string | null;
  isLoading: boolean;
}

const ConsultationReportDisplay: React.FC<ConsultationReportDisplayProps> = ({ report, isLoading }) => {
    const contentRef = useRef<HTMLDivElement>(null);
    const [loadingMessage, setLoadingMessage] = useState("AI가 상담 대화의 흐름을 분석하고 있습니다...");

    const reportLoadingMessages = [
      "AI가 상담 대화의 흐름을 분석하고 있습니다...",
      "커뮤니케이션 패턴에서 주요 포인트를 찾고 있습니다...",
      "재진율 및 환자 만족도 향상을 위한 제안을 생성 중입니다...",
    ];

    useEffect(() => {
        if (report && contentRef.current && window.marked) {
            contentRef.current.innerHTML = window.marked.parse(report, { breaks: true });
        }
    }, [report]);

    useEffect(() => {
      if (isLoading) {
          let messageIndex = 0;
          setLoadingMessage(reportLoadingMessages[0]);
          const intervalId = setInterval(() => {
              messageIndex = (messageIndex + 1) % reportLoadingMessages.length;
              setLoadingMessage(reportLoadingMessages[messageIndex]);
          }, 3000);
          return () => clearInterval(intervalId);
      }
    }, [isLoading]);
    
  return (
    <div className="bg-surface rounded-lg border border-border min-h-[300px] h-full flex flex-col justify-between p-4">
      <div className="overflow-y-auto pr-2 flex-grow">
        {isLoading && (
           <div className="flex flex-col items-center justify-center m-auto text-center h-full">
              <SpinnerIcon className="w-10 h-10 text-secondary animate-spin" />
              <p className="mt-4 text-lg font-semibold text-foreground">상담 품질 분석 리포트 생성 중</p>
              <p className="mt-2 text-muted-foreground">{loadingMessage}</p>
           </div>
        )}
        {!isLoading && !report && (
          <div className="m-auto text-center text-muted-foreground flex flex-col items-center justify-center h-full">
            <ChartBarIcon className="w-12 h-12 text-border mb-2"/>
            <p>상담 품질 분석 리포트가 여기에 표시됩니다.</p>
          </div>
        )}
        {!isLoading && report && (
          <div ref={contentRef} className="prose-custom max-w-none">
            {/* Rendered markdown content will appear here */}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConsultationReportDisplay;