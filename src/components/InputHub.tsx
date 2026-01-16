import React, { useRef, useEffect } from 'react';
import { AppState, ImageData } from '../types';
import { MicIcon, StopIcon, UploadIcon, WandIcon, SpinnerIcon } from './icons';
import ClinicalContextInput from './ClinicalContextInput';
import ImageInput from './ImageInput';

interface InputHubProps {
    appState: AppState;
    transcript: string;
    onTranscriptChange: (value: string) => void;
    clinicalContext: string;
    onClinicalContextChange: (value: string) => void;
    images: ImageData[];
    onImagesChange: (images: ImageData[]) => void;
    onStartRecording: () => void;
    onStopRecording: () => void;
    onFileUpload: (file: File) => void;
    onGenerate: () => void;
    elapsedTime: number;
    error: string | null;
    clearError: () => void;
}

export const InputHub: React.FC<InputHubProps> = (props) => {
    const {
        appState, transcript, onTranscriptChange, clinicalContext, onClinicalContextChange,
        images, onImagesChange,
        onStartRecording, onStopRecording, onFileUpload, onGenerate,
        elapsedTime, error, clearError
    } = props;
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if(error) {
            const timer = setTimeout(() => {
                clearError();
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [error, clearError]);

    const handleFileUploadEvent = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        onFileUpload(file);
        event.target.value = '';
    };

    const formatTime = (time: number) => `${Math.floor(time / 60).toString().padStart(2, '0')}:${(time % 60).toString().padStart(2, '0')}`;
    
    const isRecording = appState === AppState.RECORDING;
    const isTranscribing = appState === AppState.TRANSCRIBING;
    const isGenerating = appState === AppState.ANALYZING_ASSESSMENT;
    const isBusy = isRecording || isTranscribing || isGenerating;

    return (
        <div className="space-y-8">
            {error && <div className="p-4 rounded-lg text-center font-medium bg-red-100 text-red-800 transition-opacity duration-300"><p>{error}</p></div>}
            
            <section aria-labelledby="voice-input-heading">
                <h2 id="voice-input-heading" className="text-xl font-bold text-slate-800 mb-3">1. 음성 입력</h2>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    {/* Record Button */}
                    <div className="flex items-center gap-4">
                        <button
                            onClick={isRecording ? onStopRecording : onStartRecording}
                            disabled={isBusy}
                            className={`flex items-center justify-center w-16 h-16 rounded-full transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                            isRecording ? 'bg-red-500 hover:bg-red-600 text-white focus:ring-red-500' : 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500'
                            }`}
                            aria-label={isRecording ? 'Stop recording' : 'Start recording'}
                        >
                            {isRecording ? <StopIcon className="w-8 h-8" /> : <MicIcon className="w-8 h-8" />}
                        </button>
                        <div>
                            <p className="text-base font-semibold text-slate-700">{isRecording ? '녹음 중...' : '음성 녹음'}</p>
                            <p className="text-2xl font-mono text-slate-900 tabular-nums">{formatTime(elapsedTime)}</p>
                        </div>
                    </div>
                    {/* Upload Button */}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isBusy}
                        className="w-full h-full flex items-center justify-center gap-4 p-4 text-left bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Upload audio file"
                    >
                         <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center bg-slate-200 rounded-full">
                            <UploadIcon className="w-6 h-6 text-slate-600" />
                        </div>
                        <div>
                            <p className="text-base font-semibold text-slate-700">오디오 파일 업로드</p>
                            <p className="text-sm text-slate-500">클릭하여 파일 선택</p>
                        </div>
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileUploadEvent} className="hidden" accept="audio/*" aria-hidden="true" />
                </div>
            </section>

            <section aria-labelledby="text-input-heading">
                <h2 id="text-input-heading" className="text-xl font-bold text-slate-800 mb-3">2. 텍스트 입력 &amp; 수정</h2>
                <div className="relative">
                    <textarea
                        value={transcript}
                        onChange={(e) => onTranscriptChange(e.target.value)}
                        placeholder="이곳에 진료 기록, 메모를 직접 입력하거나 음성 녹음 후 생성된 스크립트를 수정하세요."
                        className="w-full h-48 p-3 bg-slate-50 border border-slate-200 rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 transition disabled:bg-slate-200 disabled:cursor-not-allowed"
                        disabled={isBusy}
                        aria-label="Transcript text area"
                    />
                    {isTranscribing && (
                        <div className="absolute inset-0 bg-slate-50 bg-opacity-80 flex items-center justify-center rounded-lg">
                            <SpinnerIcon className="w-6 h-6 mr-2 animate-spin text-blue-600" />
                            <span className="text-slate-700 font-semibold">음성을 텍스트로 변환 중...</span>
                        </div>
                    )}
                 </div>
            </section>
            
            <ImageInput
                images={images}
                onImagesChange={onImagesChange}
                disabled={isBusy}
            />

            <ClinicalContextInput 
                context={clinicalContext}
                onContextChange={onClinicalContextChange}
                disabled={isBusy}
            />

            <div className="pt-4 border-t border-slate-200">
                <button
                    onClick={onGenerate}
                    disabled={isBusy || (!transcript.trim() && images.length === 0)}
                    className="w-full flex items-center justify-center px-6 py-4 bg-blue-600 text-white text-lg font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                    {isGenerating ? (
                        <>
                            <SpinnerIcon className="w-6 h-6 mr-3 animate-spin" />
                            EMR 초안 생성 중...
                        </>
                    ) : (
                        <>
                            <WandIcon className="w-6 h-6 mr-3" />
                            EMR 초안 생성
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}