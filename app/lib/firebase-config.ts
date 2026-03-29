// lib/firebase-config.ts - النسخة المصححة كاملة
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, Messaging, onMessage, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "AIzaSyDqBVb6U54ok1gP9oR0hfkZWhygsbC28rg",
  authDomain: "bas-fast.firebaseapp.com",
  projectId: "bas-fast",
  storageBucket: "bas-fast.firebasestorage.app",
  messagingSenderId: "852803376293",
  appId: "1:852803376293:web:e571fefbb0badc88cb694c",
  measurementId: "G-CHY41LEH04"
};

// VAPID Key
const VAPID_KEY = "BGr5hEN4_MhsuUAI9bwFcyIPML60iilZ6uKszTGbiST1DfQP1ujsBYX-z9sfZZGNW1eUBO0BMWtH7YOCKv2YG_8";

// تهيئة Firebase مرة واحدة فقط
let firebaseApp: FirebaseApp | null = null;
let messagingInstance: Messaging | null = null;
let serviceWorkerRegistration: ServiceWorkerRegistration | null = null;

/**
 * تهيئة Firebase App
 */
export const initializeFirebase = (): FirebaseApp => {
  try {
    if (firebaseApp) {
      return firebaseApp;
    }
    
    const apps = getApps();
    firebaseApp = apps.length > 0 ? apps[0] : initializeApp(firebaseConfig);
    
    return firebaseApp;
  } catch (error) {
    console.error('❌ Firebase initialization error:', error);
    throw new Error('فشل في تهيئة Firebase');
  }
};

/**
 * دالة آمنة لتحويل VAPID Key
 */
const decodeVapidKey = (base64String: string): Uint8Array => {
  try {
    const base64 = base64String.trim();
    const padded = base64.replace(/-/g, '+').replace(/_/g, '/');
    const padding = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
    const standardBase64 = padded + padding;
    
    const rawData = atob(standardBase64);
    const outputArray = new Uint8Array(rawData.length);
    
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    
    return outputArray;
  } catch (error) {
    console.error('Error decoding VAPID key:', error);
    throw new Error(`Invalid VAPID key format: ${base64String.substring(0, 20)}...`);
  }
};

/**
 * طلب إذن Push Notifications (بدون مشاكل TypeScript)
 */
export const requestPushPermission = async (): Promise<PushSubscription | null> => {
  try {

    
    if (!('serviceWorker' in navigator)) {
      throw new Error('المتصفح لا يدعم Service Worker');
    }
    
    if (!('PushManager' in window)) {
      throw new Error('المتصفح لا يدعم Push Notifications');
    }
    
    const registration = await navigator.serviceWorker.ready;

    
    let permission = Notification.permission;
    
    if (permission === 'default') {

      permission = await Notification.requestPermission();
    }
    
    if (permission !== 'granted') {
      console.warn('❌ إذن الإشعارات غير ممنوح:', permission);
      return null;
    }
    
    
    const vapidKey = VAPID_KEY;
    
    if (!vapidKey) {
      throw new Error('VAPID key غير موجود');
    }
    
    
    // الحل: استخدام as any لتجاوز مشكلة TypeScript
    const applicationServerKey = decodeVapidKey(vapidKey) as any;
    
    let subscription = await registration.pushManager.getSubscription();
    
    if (subscription) {

      return subscription;
    }
    

    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey
    });
    
    if (!subscription) {
      throw new Error('فشل في الحصول على اشتراك Push');
    }
    
    
    await sendPushSubscriptionToServer(subscription);
    
    return subscription;
    
  } catch (error: any) {
    console.error('❌ Error requesting push permission:', error);
    
    if (error.message.includes('VAPID')) {
      console.error('تأكد من VAPID key في Firebase Console → Cloud Messaging → Web configuration');
    }
    
    return null;
  }
};

/**
 * إرسال Push Subscription إلى السيرفر
 */
const sendPushSubscriptionToServer = async (subscription: PushSubscription): Promise<void> => {
  try {
    const response = await fetch('/api/notifications/push-subscription', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ subscription }),
    });
    
    if (response.ok) {
    } else {
      console.warn('⚠️ Failed to send push subscription to server');
    }
  } catch (error) {
    console.error('❌ Error sending push subscription:', error);
  }
};

/**
 * التحقق من دعم Push Notifications
 */
export const checkPushSupport = (): boolean => {
  return 'serviceWorker' in navigator && 'PushManager' in window;
};

/**
 * تسجيل Service Worker
 */
export const registerServiceWorker = async (): Promise<ServiceWorkerRegistration> => {
  try {
    if (serviceWorkerRegistration) {
      return serviceWorkerRegistration;
    }
    
    if (!('serviceWorker' in navigator)) {
      throw new Error('المتصفح لا يدعم Service Worker');
    }
    
    serviceWorkerRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/',
      updateViaCache: 'none'
    });
    

    
    await navigator.serviceWorker.ready;

    
    return serviceWorkerRegistration;
  } catch (error) {
    console.error('❌ Service Worker registration error:', error);
    throw new Error('فشل في تسجيل Service Worker');
  }
};

/**
 * الحصول على Firebase Messaging instance
 */
export const getFirebaseMessaging = async (): Promise<Messaging> => {
  try {
    if (messagingInstance) {
      return messagingInstance;
    }
    
    const supported = await isSupported();
    if (!supported) {
      throw new Error('Firebase Messaging غير مدعوم في هذا المتصفح');
    }
    
    const app = initializeFirebase();
    await registerServiceWorker();
    messagingInstance = getMessaging(app);
    

    return messagingInstance;
  } catch (error) {
    console.error('❌ Firebase Messaging initialization error:', error);
    throw error;
  }
};

/**
 * الحصول على FCM token
 */
export const getFCMToken = async (): Promise<string | null> => {
  try {

    
    const messaging = await getFirebaseMessaging();
    
    if (!('Notification' in window)) {
      console.warn('المتصفح لا يدعم الإشعارات');
      return null;
    }
    
    let permission = Notification.permission;
    
    if (permission === 'default') {

      permission = await Notification.requestPermission();
    }
    
    if (permission !== 'granted') {
      console.warn('❌ إذن الإشعارات غير ممنوح:', permission);
      return null;
    }
    

    
    const registration = serviceWorkerRegistration || await navigator.serviceWorker.ready;
    
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration
    });
    
    if (!token) {
      console.warn('❌ لم يتم الحصول على FCM token');
      return null;
    }
    
    
    await sendTokenToServer(token);
    
    return token;
    
  } catch (error) {
    console.error('❌ Error getting FCM token:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('messaging/permission-blocked')) {
        console.warn('الإشعارات محظورة. يرجى تمكينها من إعدادات المتصفح');
      }
    }
    
    return null;
  }
};

/**
 * إرسال FCM token إلى السيرفر
 */
const sendTokenToServer = async (token: string): Promise<void> => {
  try {
    const response = await fetch('/api/notifications/save-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });
    
    if (response.ok) {
    } else {
      console.warn('⚠️ Failed to send token to server:', response.status);
    }
  } catch (error) {
    console.error('❌ Error sending token to server:', error);
  }
};

/**
 * إعداد مستمع للرسائل في الواجهة الأمامية
 */
export const setupForegroundMessageListener = (callback: (payload: any) => void): (() => void) => {
  try {
    getFirebaseMessaging().then((messagingInstance) => {
      onMessage(messagingInstance, (payload) => {
        callback(payload);
      });
      
    }).catch((error) => {
      console.error('❌ Error setting up message listener:', error);
    });
    
    return () => {
    };
  } catch (error) {
    console.error('❌ Error in setupForegroundMessageListener:', error);
    return () => {};
  }
};

/**
 * النسخة القديمة (للتوافق)
 */
export const onMessageListener = (): Promise<any> => {
  return new Promise((resolve) => {
    setupForegroundMessageListener((payload) => {
      resolve(payload);
    });
  });
};

/**
 * التحقق من حالة Firebase و Service Worker
 */
export const checkFirebaseStatus = async (): Promise<{
  firebaseInitialized: boolean;
  serviceWorkerRegistered: boolean;
  notificationPermission: NotificationPermission;
  hasToken: boolean;
  messagingSupported: boolean;
}> => {
  try {
    const messagingSupported = await isSupported();
    const firebaseInitialized = getApps().length > 0;
    const serviceWorkerRegistered = !!(serviceWorkerRegistration || (await navigator.serviceWorker?.getRegistration()));
    const notificationPermission = Notification.permission;
    
    let hasToken = false;
    if (messagingSupported && firebaseInitialized) {
      try {
        const messaging = await getFirebaseMessaging();
        const token = await getToken(messaging, { vapidKey: VAPID_KEY });
        hasToken = !!token;
      } catch (error) {
        hasToken = false;
      }
    }
    
    return {
      firebaseInitialized,
      serviceWorkerRegistered,
      notificationPermission,
      hasToken,
      messagingSupported
    };
  } catch (error) {
    console.error('❌ Error checking Firebase status:', error);
    return {
      firebaseInitialized: false,
      serviceWorkerRegistered: false,
      notificationPermission: 'denied',
      hasToken: false,
      messagingSupported: false
    };
  }
};

/**
 * طلب إذن الإشعارات
 */
export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  try {
    if (!('Notification' in window)) {
      throw new Error('المتصفح لا يدعم الإشعارات');
    }
    
    const permission = await Notification.requestPermission();
    return permission;
  } catch (error) {
    console.error('❌ Error requesting notification permission:', error);
    return 'denied';
  }
};

/**
 * تهيئة كاملة لنظام الإشعارات
 */
export const initializeNotifications = async (): Promise<{
  token: string | null;
  permission: NotificationPermission;
  status: any;
}> => {
  try {
    
    const supported = await isSupported();
    if (!supported) {
      throw new Error('Firebase Messaging غير مدعوم');
    }
    
    initializeFirebase();
    await registerServiceWorker();
    
    const permission = await requestNotificationPermission();
    
    let token: string | null = null;
    
    if (permission === 'granted') {
      token = await getFCMToken();
    }
    
    const status = await checkFirebaseStatus();

    
    return {
      token,
      permission,
      status
    };
    
  } catch (error) {
    console.error('❌ فشل في تهيئة نظام الإشعارات:', error);
    return {
      token: null,
      permission: 'denied',
      status: await checkFirebaseStatus()
    };
  }
};

/**
 * تحديث FCM token
 */
export const refreshFCMToken = async (): Promise<string | null> => {
  try {
    
    const messaging = await getFirebaseMessaging();
    const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });
    
    if (currentToken) {
      return currentToken;
    }
    
    return await getFCMToken();
    
  } catch (error) {
    console.error('❌ Error refreshing FCM token:', error);
    return null;
  }
};

// تصدير VAPID_KEY
export { VAPID_KEY };