import React from 'react';
import { AppState } from '../types';

interface StatusIndicatorProps {
    appState: AppState;
    error: string | null;
    view: 'input' | 'results';
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ appState, error, view }) => {
    const getStatusMessage = () => {
        if (error) {
            return { message: error, color: "bg-destructive-subtle text-destructive-strong border border-destructive-border" };
        }

        switch (appState) {
            case AppState.IDLE:
                if (view === 'input') {
                    return { message: "환자 정보를 입력하거나 진료 내용을 기록하여 분석을 시작하세요.", color: "bg-primary-subtle text-primary-strong border border-primary-border" };
                }
                return { message: "준비되었습니다. 추가 분석을 진행하거나 다른 탭을 확인하세요.", color: "bg-primary-subtle text-primary-strong border border-primary-border" };
            case AppState.RECORDING:
                return { message: "대화가 기록되고 있습니다. 완료되면 중지 버튼을 누르세요.", color: "bg-destructive-subtle text-destructive-strong border border-destructive-border" };
            case AppState.TRANSCRIBING:
                return { message: "녹음 파일을 텍스트로 변환하는 중입니다. 잠시만 기다려주세요.", color: "bg-warning-subtle text-warning-strong border border-warning-border" };
            case AppState.GENERATING_GUIDE:
                 return { message: "AI가 환자 정보에 기반한 진료 가이드라인을 생성하고 있습니다.", color: "bg-info-subtle text-info-strong border border-info-border" };
            case AppState.ANALYZING_ASSESSMENT:
                return { message: "AI가 입력을 분석하여 심층 분석 리포트를 작성하고 있습니다.", color: "bg-info-subtle text-info-strong border border-info-border" };
            case AppState.ANALYZING_FINAL:
                return { message: "AI가 모든 정보를 종합하여 최종 EMR과 환자 안내문을 생성하고 있습니다.", color: "bg-info-subtle text-info-strong border border-info-border" };
            case AppState.ANALYZING_REPORT:
                return { message: "AI가 상담 내용을 심층 분석하여 리포트를 생성하고 있습니다.", color: "bg-info-subtle text-info-strong border border-info-border" };
            case AppState.ANALYZING_FEEDBACK:
                return { message: "AI가 차팅 완성도 분석 리포트를 생성하고 있습니다.", color: "bg-success-subtle text-success-strong border border-success-border" };
            case AppState.DONE:
                 if (view === 'results') {
                    return { message: "AI 분석 및 생성이 완료되었습니다. 생성된 내용을 확인하세요.", color: "bg-success-subtle text-success-strong border border-success-border" };
                 }
                 return { message: "작업이 완료되었습니다.", color: "bg-success-subtle text-success-strong border border-success-border" };
            case AppState.ERROR:
                return { message: error || "알 수 없는 오류가 발생했습니다.", color: "bg-destructive-subtle text-destructive-strong border border-destructive-border" };
            default:
                return { message: "", color: "hidden" };
        }
    };

    const { message, color } = getStatusMessage();

    if (!message) return null;

    return (
        <div className={`p-4 rounded-lg text-center font-medium ${color}`}>
            <p>{message}</p>
        </div>
    );
};
