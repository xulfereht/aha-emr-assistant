import React, { useEffect } from 'react';
import { useAppStore, useSessionStore } from '../stores';
import { Notification } from '../types';
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon } from './icons';

const NotificationCard: React.FC<{ notification: Notification }> = ({ notification }) => {
    const { removeNotification } = useAppStore();
    const { loadSession, setStep } = useSessionStore();

    useEffect(() => {
        const timer = setTimeout(() => {
            removeNotification(notification.id);
        }, 5000); // Auto-dismiss after 5 seconds
        return () => clearTimeout(timer);
    }, [notification.id, removeNotification]);

    const handleActionClick = async () => {
        if (notification.sessionId) {
             const session = await import('../utils/db').then(db => db.getSession(notification.sessionId!));
             if (session) {
                await loadSession(session);
                if (notification.targetStep) {
                    setStep(notification.targetStep);
                }
             }
        }
        removeNotification(notification.id);
    };

    const icons = {
        success: <CheckCircleIcon className="w-6 h-6 text-success" />,
        error: <XCircleIcon className="w-6 h-6 text-destructive" />,
        info: <InformationCircleIcon className="w-6 h-6 text-info" />,
    };

    return (
        <div className="bg-surface rounded-lg shadow-2xl border border-border w-full max-w-sm overflow-hidden animate-fade-in mb-4">
            <div className="p-4 flex items-start gap-4">
                <div className="flex-shrink-0">{icons[notification.type]}</div>
                <div className="flex-grow">
                    <p className="text-sm font-semibold text-foreground">{notification.message}</p>
                    {(notification.sessionId) && (
                         <button onClick={handleActionClick} className="mt-2 text-sm font-bold text-primary hover:underline">
                             결과 보기
                         </button>
                    )}
                </div>
                <button onClick={() => removeNotification(notification.id)} className="text-muted-foreground hover:text-foreground text-sm">&times;</button>
            </div>
        </div>
    );
};

const NotificationSystem: React.FC = () => {
    const { notifications } = useAppStore();

    if (notifications.length === 0) return null;

    return (
        <div className="fixed bottom-12 right-4 z-50 flex flex-col items-end no-print">
            {notifications.map(n => (
                <NotificationCard key={n.id} notification={n} />
            ))}
        </div>
    );
};

export default NotificationSystem;