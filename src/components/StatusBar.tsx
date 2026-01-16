import React from 'react';
import { useAppStore } from '../stores';
import { SpinnerIcon, WarningIcon, XCircleIcon } from './icons';
import UsageIndicator from './UsageIndicator';

const StatusBar: React.FC = () => {
    const { loadingMessage, error, abortController, cancelCurrentTask } = useAppStore();

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border p-2 px-4 text-sm z-30 flex items-center justify-between no-print">
            {/* Status messages will appear on the left */}
            <div className="flex items-center">
                {error ? (
                    <div className="flex items-center text-destructive font-semibold">
                        <WarningIcon className="w-4 h-4 mr-2" />
                        <span>오류: {error}</span>
                    </div>
                ) : loadingMessage ? (
                    <div className="flex items-center text-foreground font-semibold">
                        <SpinnerIcon className="w-4 h-4 mr-2 animate-spin" />
                        <span>{loadingMessage}</span>
                        {abortController && (
                            <button 
                                onClick={cancelCurrentTask}
                                className="ml-4 flex items-center text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
                                aria-label="Cancel current AI task"
                            >
                                <XCircleIcon className="w-5 h-5 mr-1" />
                                취소
                            </button>
                        )}
                    </div>
                ) : (
                    // Empty div to ensure UsageIndicator stays on the right
                    <div></div>
                )}
            </div>
            {/* Usage indicator will appear on the right */}
            <UsageIndicator />
        </div>
    );
};

export default StatusBar;