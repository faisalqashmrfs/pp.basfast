// components/DesktopNotifications.tsx - النسخة المصححة
'use client';

import { useState, useEffect } from 'react';
import { requestPushPermission, checkPushSupport, getFCMToken } from '../lib/firebase-config';
import { toast } from 'react-hot-toast';

export default function DesktopNotifications() {
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supported = checkPushSupport();
    setPushSupported(supported);
    checkExistingSubscription();
  }, []);

  const checkExistingSubscription = async () => {
    if (!('serviceWorker' in navigator)) return;
    
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        setPushEnabled(true);
        console.log('Existing push subscription found:', subscription.endpoint);
      }
    } catch (error) {
      console.error('Error checking existing subscription:', error);
    }
  };

  const enableDesktopNotifications = async () => {
    setLoading(true);
    
    try {
      const subscription = await requestPushPermission();
      
      if (!subscription) {
        toast.error('فشل في تفعيل إشعارات سطح المكتب');
        return;
      }
      
      const token = await getFCMToken();
      
      setPushEnabled(true);
      toast.success('تم تفعيل إشعارات سطح المكتب بنجاح!');
      
      console.log('Desktop notifications enabled:', {
        pushSubscription: subscription.endpoint,
        fcmToken: token?.substring(0, 30) + '...'
      });
      
    } catch (error: any) {
      console.error('Error enabling desktop notifications:', error);
      toast.error(error.message || 'حدث خطأ أثناء التفعيل');
    } finally {
      setLoading(false);
    }
  };

  const disableDesktopNotifications = async () => {
    setLoading(true);
    
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        
        if (subscription) {
          const unsubscribed = await subscription.unsubscribe();
          
          if (unsubscribed) {
            setPushEnabled(false);
            toast.success('تم تعطيل إشعارات سطح المكتب');
          }
        }
      }
    } catch (error) {
      console.error('Error disabling push notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!pushSupported) {
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800">
          متصفحك لا يدعم إشعارات سطح المكتب. يرجى استخدام Chrome, Firefox, أو Edge.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-medium text-blue-800">إشعارات سطح المكتب</h3>
          <p className="text-sm text-blue-600">
            {pushEnabled 
              ? 'مفعلة - ستتلقى إشعارات حتى مع إغلاق المتصفح'
              : 'غير مفعلة - قم بالتفعيل لتلقي إشعارات على سطح المكتب'
            }
          </p>
        </div>
        
        {pushEnabled ? (
          <button
            onClick={disableDesktopNotifications}
            disabled={loading}
            className="px-4 py-2 bg-red-100 text-red-700 border border-red-300 rounded-lg hover:bg-red-200 disabled:opacity-50"
          >
            {loading ? 'جاري التعطيل...' : 'تعطيل'}
          </button>
        ) : (
          <button
            onClick={enableDesktopNotifications}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'جاري التفعيل...' : 'تفعيل'}
          </button>
        )}
      </div>
      
      <div className="text-xs text-blue-500 mt-2">
        {pushEnabled 
          ? '✓ ستحصل على إشعارات حتى عند إغلاق الموقع'
          : 'بعد التفعيل، ستتلقى إشعارات على سطح المكتب حتى مع إغلاق المتصفح'
        }
      </div>
    </div>
  );
}