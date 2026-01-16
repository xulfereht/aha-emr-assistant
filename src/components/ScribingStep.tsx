import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useAppStore, useSessionStore } from '../stores';
import { AppState } from '../types';
import { MicIcon, StopIcon, UploadIcon, WandIcon, SpinnerIcon } from './icons';
import ClinicalContextInput from './ClinicalContextInput';
import { ConsultationGuide } from './ConsultationGuide';
import ImageInput from './ImageInput';
import { PrescriptionStep } from './PrescriptionStep';

export const ScribingStep: React.FC = () => {
    const { appState } = useAppStore();
    const {
        sessionType, preliminaryNotes, transcript, clinicalContext, images, consultationGuide,
        updateCurrentSession, processAudio, generateAssessment,
    } = useSessionStore();

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [elapsedTime, setElapsedTime] = useState(0);
    const timerRef = useRef<number | null>(null);
    
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const mediaStreamRef = useRef<MediaStream | null>(null);

    const isRecording = appState === AppState.RECORDING;

    useEffect(() => {
        if (isRecording) {
            timerRef.current = window.setInterval(() => {
                setElapsedTime(prev => prev + 1);
            }, 1000);
        } else {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isRecording]);


    const handleFileUploadEvent = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) processAudio(file, 0);
        event.target.value = '';
    };

    const handleStartRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            const mimeType = 'audio/webm'; // A common and widely supported format
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                 useAppStore.getState().setError("이 브라우저에서는 오디오 녹음이 지원되지 않습니다.");
                 return;
            }

            const recorder = new MediaRecorder(stream, { mimeType });
            mediaRecorderRef.current = recorder;
            audioChunksRef.current = [];

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };
            
            recorder.start();
            useAppStore.getState().setAppState(AppState.RECORDING);
            setElapsedTime(0);

        } catch (err) {
            console.error("Error starting recording:", err);
            useAppStore.getState().setError("마이크에 접근할 수 없습니다. 브라우저 권한을 확인해주세요.");
        }
    }, []);
    
    const handleStopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            // Define the onstop handler here to capture the current elapsedTime
            mediaRecorderRef.current.onstop = () => {
                const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
                const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
                
                processAudio(audioBlob, elapsedTime);

                // Clean up stream tracks
                if (mediaStreamRef.current) {
                    mediaStreamRef.current.getTracks().forEach(track => track.stop());
                    mediaStreamRef.current = null;
                }
            };
            
            mediaRecorderRef.current.stop();
            // The onstop handler will call processAudio, which will then set the recording state.
        }
    }, [elapsedTime, processAudio]);

    const formatTime = (time: number) => `${Math.floor(time / 60).toString().padStart(2, '0')}:${(time % 60).toString().padStart(2, '0')}`;

    const isProcessing = [
        AppState.TRANSCRIBING,
        AppState.ANALYZING_ASSESSMENT,
        AppState.GENERATING_GUIDE
    ].includes(appState);

    if (sessionType === '처방') {
        return <PrescriptionStep />;
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="lg:sticky lg:top-24 h-fit">
                <ConsultationGuide 
                    guide={consultationGuide}
                    isLoading={appState === AppState.GENERATING_GUIDE}
                    preliminaryNotes={preliminaryNotes}
                />
            </div>

            <div className="space-y-8">
                <section aria-labelledby="voice-input-heading">
                    <h3 id="voice-input-heading" className="text-lg font-semibold text-foreground mb-2">음성 입력</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={isRecording ? handleStopRecording : handleStartRecording}
                            disabled={isProcessing}
                            className={`flex flex-col items-center justify-center p-4 rounded-lg transition-colors h-28 ${
                            isRecording 
                                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' 
                                : 'bg-primary text-primary-foreground hover:bg-primary/90'
                            } disabled:bg-muted disabled:cursor-not-allowed`}
                        >
                            {isRecording ? <StopIcon className="w-8 h-8 mb-1" /> : <MicIcon className="w-8 h-8 mb-1" />}
                            <span className="font-semibold">{isRecording ? formatTime(elapsedTime) : '녹음 시작'}</span>
                        </button>
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isProcessing}
                            className="flex flex-col items-center justify-center p-4 bg-surface border border-input rounded-lg hover:bg-accent h-28 disabled:bg-muted disabled:cursor-not-allowed"
                        >
                            <UploadIcon className="w-8 h-8 mb-1 text-muted-foreground" />
                            <span className="font-semibold text-muted-foreground">파일 업로드</span>
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileUploadEvent} className="hidden" accept="audio/*" />
                    </div>
                </section>
                
                <section aria-labelledby="text-input-heading">
                    <div className="relative">
                        <textarea
                            value={transcript}
                            onChange={(e) => updateCurrentSession({ transcript: e.target.value })}
                            placeholder="이곳에 진료 기록, 메모를 직접 입력하거나 음성 녹음 후 생성된 스크립트를 수정하세요."
                            className="w-full h-48 p-3 bg-surface border border-input rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-accent"
                            disabled={isProcessing}
                        />
                            {appState === AppState.TRANSCRIBING && (
                            <div className="absolute inset-0 bg-surface/80 flex items-center justify-center rounded-lg">
                                <SpinnerIcon className="w-6 h-6 mr-2 animate-spin text-primary" />
                                <span className="text-foreground font-semibold">음성을 텍스트로 변환 중...</span>
                            </div>
                        )}
                    </div>
                </section>
            
                <ImageInput
                    images={images || []}
                    onImagesChange={(imgs) => updateCurrentSession({ images: imgs })}
                    disabled={isProcessing}
                />
                <ClinicalContextInput
                    context={clinicalContext}
                    onContextChange={(ctx) => updateCurrentSession({ clinicalContext: ctx })}
                    disabled={isProcessing}
                />
                
                <div className="pt-6 border-t border-border flex justify-end">
                    <button
                        onClick={generateAssessment}
                        disabled={isProcessing || (!transcript.trim() && (images || []).length === 0)}
                        className="w-full md:w-auto flex items-center justify-center px-8 py-3 bg-primary text-primary-foreground text-lg font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:bg-muted disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                    >
                        {appState === AppState.ANALYZING_ASSESSMENT ? (
                            <>
                                <SpinnerIcon className="w-6 h-6 mr-3 animate-spin" />
                                AI 분석 실행 중...
                            </>
                        ) : (
                            <>
                                <WandIcon className="w-6 h-6 mr-3" />
                                AI 분석 실행
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};