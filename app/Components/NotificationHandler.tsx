'use client';

import { useEffect } from 'react';
import { onMessageListener } from '../lib/firebase-config';
import { toast } from 'react-hot-toast';

export default function NotificationHandler() {
    useEffect(() => {
        const setupMessageListener = async () => {
            try {
                // استخدام الدالة الموجودة لديك
                const payload = await onMessageListener();

                // معالجة الرسائل في الواجهة الأمامية
                console.log('📱 Message received in React:', payload);

                // عرض إشعار للمستخدم
                if (payload.notification) {
                    toast.success(
                        <div>
                            <div className="font-bold">{payload.notification.title}</div>
                            <div className="text-sm">{payload.notification.body}</div>
                        </div>,
                        {
                            duration: 5000,
                            position: 'top-right',
                        }
                    );;

                    // أو عرض إشعار المتصفح
                    if (Notification.permission === 'granted') {
                        new Notification(payload.notification.title, {
                            body: payload.notification.body,
                            icon: '/icon-192x192.png',
                        });
                    }
                }
            } catch (error) {
                console.error('Error in message listener:', error);
            }
        };

        setupMessageListener();
    }, []);

    return null; // مكون غير مرئي
}