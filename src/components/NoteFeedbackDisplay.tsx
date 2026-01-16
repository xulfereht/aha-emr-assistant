import React, { useEffect, useRef, useState } from 'react';
import { LightBulbIcon, SpinnerIcon } from './icons';

declare global {
    interface Window {
        marked: {
            parse: (markdown: string, options?: any) => string;
        };
    }
}

interface NoteFeedbackDisplayProps {
  feedback: string | null;
  isLoading: boolean;
}

const NoteFeedbackDisplay: React.FC<NoteFeedbackDisplayProps> = ({ feedback, isLoading }) => {
    const contentRef = useRef<HTMLDivElement>(null);
    const [loadingMessage, setLoadingMessage] = useState("AI가 S.O.A.P. 원칙에 따라 상담 내용을 평가하고 있습니다...");
    
    const feedbackLoadingMessages = [
        "AI가 S.O.A.P. 원칙에 따라 상담 내용을 평가하고 있습니다...",
        "차팅 완성도를 높이기 위한 질문 항목을 검토 중입니다...",
        "더 정확한 기록을 위한 개선 제안을 생성하고 있습니다...",
    ];

    useEffect(() => {
        if (feedback && contentRef.current && window.marked) {
            contentRef.current.innerHTML = window.marked.parse(feedback, { breaks: true });
        }
    }, [feedback]);

    useEffect(() => {
        if (isLoading) {
            let messageIndex = 0;
            setLoadingMessage(feedbackLoadingMessages[0]);
            const intervalId = setInterval(() => {
                messageIndex = (messageIndex + 1) % feedbackLoadingMessages.length;
                setLoadingMessage(feedbackLoadingMessages[messageIndex]);
            }, 3000);
            return () => clearInterval(intervalId);
        }
    }, [isLoading]);
    
  return (
    <div className="bg-surface rounded-lg border border-border min-h-[300px] h-full flex flex-col justify-between p-4">
      <div className="overflow-y-auto pr-2 flex-grow">
        {isLoading && (
           <div className="flex flex-col items-center justify-center m-auto text-center h-full">
              <SpinnerIcon className="w-10 h-10 text-success animate-spin" />
              <p className="mt-4 text-lg font-semibold text-foreground">차팅 완성도 분석 리포트 생성 중</p>
              <p className="mt-2 text-muted-foreground">{loadingMessage}</p>
           </div>
        )}
        {!isLoading && !feedback && (
          <div className="m-auto text-center text-muted-foreground flex flex-col items-center justify-center h-full">
            <LightBulbIcon className="w-12 h-12 text-border mb-2"/>
            <p>차팅 완성도 분석이 여기에 표시됩니다.</p>
          </div>
        )}
        {!isLoading && feedback && (
          <div ref={contentRef} className="prose-custom max-w-none">
            {/* Rendered markdown content will appear here */}
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteFeedbackDisplay;