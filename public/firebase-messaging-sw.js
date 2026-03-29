// public/firebase-messaging-sw.js - النسخة المحسنة
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyDqBVb6U54ok1gP9oR0hfkZWhygsbC28rg",
  authDomain: "bas-fast.firebaseapp.com",
  projectId: "bas-fast",
  storageBucket: "bas-fast.firebasestorage.app",
  messagingSenderId: "852803376293",
  appId: "1:852803376293:web:e571fefbb0badc88cb694c",
  measurementId: "G-CHY41LEH04"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// ========== الحل: Keep Service Worker Alive ==========
let keepAliveInterval;

function startKeepAlive() {
  // إرسال ping كل 25 ثانية للحفاظ على Service Worker نشط
  keepAliveInterval = setInterval(() => {
    console.log('[SW] 💓 Keep-alive heartbeat');
    
    // إرسال message إلى أي client مفتوح
    self.clients.matchAll().then(clients => {
      clients.forEach(client => {
        client.postMessage({ type: 'PING', time: Date.now() });
      });
    });
  }, 25000); // 25 ثانية (أقل من 30 ثانية وقت انقطاع Chrome)
}

// استقبال رسائل FCM
messaging.onBackgroundMessage((payload) => {
  
  // إعادة تشغيل keep-alive
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
  }
  startKeepAlive();
  
  // تأخير بسيط لضمان استقرار SW
  setTimeout(() => {
    showDesktopNotification(payload);
  }, 100);
});

function showDesktopNotification(payload) {
  const notificationTitle = payload.notification?.title || payload.data?.title || 'BasFast';
  const notificationBody = payload.notification?.body || payload.data?.body || 'إشعار جديد';
  
  const options = {
    body: notificationBody,
    icon: payload.notification?.icon || payload.data?.icon || '/icon-192x192.png',
    badge: '/icon-192x192.png',
    tag: 'desktop-' + Date.now() + '-' + Math.random(), // tag فريد
    renotify: true,
    requireInteraction: true, // مهم: يجبر المستخدم على التفاعل
    silent: false,
    timestamp: Date.now(),
    vibrate: [200, 100, 200, 100, 200],
    data: {
      ...payload.data,
      click_action: payload.data?.click_action || payload.data?.url || '/',
      fcmMessageId: payload.fcmMessageId,
      priority: 'high'
    },
    actions: [
      {
        action: 'open',
        title: 'فتح'
      },
      {
        action: 'close',
        title: 'إغلاق'
      }
    ]
  };

  
  // استخدام event.waitUntil لضمان بقاء SW نشطاً
  return self.registration.showNotification(notificationTitle, options)
    .then(() => {
      
      // إرسال تأكيد للخادم
      if (payload.fcmMessageId) {
        sendDeliveryReport(payload.fcmMessageId);
      }
      
      return true;
    })
    .catch(error => {
      console.error('[SW] ❌ Desktop Notification Failed:', error);
      
      // محاولة مرة أخرى بدون خيارات متقدمة
      const simpleOptions = {
        body: notificationBody,
        icon: options.icon,
        tag: 'simple-' + Date.now()
      };
      
      return self.registration.showNotification(notificationTitle, simpleOptions);
    });
}

function sendDeliveryReport(messageId) {
  // يمكنك إرسال تقرير استلام إلى سيرفرك
  fetch('/api/notifications/delivery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messageId,
      status: 'delivered',
      timestamp: Date.now(),
      platform: 'desktop'
    })
  }).catch(err => console.log('failed:', err));
}

// ========== Push Events ==========
self.addEventListener('push', function(event) {
  startKeepAlive(); // إعادة تشغيل keep-alive
  
  if (event.data) {
    try {
      const data = event.data.json();
      showDesktopNotification({
        notification: {
          title: data.title || 'إشعار',
          body: data.body || 'لديك إشعار جديد'
        },
        data: data
      });
    } catch (error) {
      console.log('[SW] Push data parse error:', error);
    }
  }
});

// ========== Notification Click ==========
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  
  const url = event.notification.data?.click_action || 
              event.notification.data?.url || 
              '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(function(clientList) {
        // البحث عن نافذة مفتوحة
        for (const client of clientList) {
          if (client.url.includes(url) && 'focus' in client) {
            return client.focus();
          }
        }
        // افتح نافذة جديدة
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});

// ========== SW Lifecycle ==========
self.addEventListener('install', function(event) {

  self.skipWaiting();
});

self.addEventListener('activate', function(event) {

  event.waitUntil(clients.claim());
  startKeepAlive();
});

// ========== Message Handling ==========
self.addEventListener('message', function(event) {

  
  if (event.data === 'ping') {
    event.ports[0].postMessage('pong');
  }
  
  if (event.data.type === 'KEEP_ALIVE') {

    startKeepAlive();
  }
});
