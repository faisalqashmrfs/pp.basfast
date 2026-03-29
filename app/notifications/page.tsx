"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './NotificationsPage.css';

interface Notification {
  id: number;
  type: string;
  details: {
    message: string;
    amount?: string;
    coin?: string;
  };
  read_at: string | null;
  created_at: string;
}

interface NotificationDetails {
  id: number;
  sender: string;
  sender_account: string;
  receiver: string;
  receiver_account: string;
  type: string;
  details: {
    id: number;
    amount: string;
    coin: string;
    message: string;
  };
  read_at: string | null;
  created_at: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedNotification, setSelectedNotification] = useState<NotificationDetails | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // دالة لتنسيق الأرقام بإضافة فواصل كل ثلاثة أرقام
  const formatNumber = (num: string | number): string => {
    // تحويل القيمة إلى نص وإزالة أي فواصل موجودة
    const numStr = String(num).replace(/,/g, '');
    // التحقق إذا كان الرقم صالحاً
    if (isNaN(parseFloat(numStr))) return String(num);
    // إضافة الفواصل كل ثلاثة أرقام
    return numStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const fetchNotificationDetails = async (id: number) => {
    try {
      setLoadingDetails(true);
      console.log(`🔍 [Page] جلب تفاصيل الإشعار #${id}`);

      const response = await fetch(`/api/notifications/single/${id}`, {
        method: 'GET',
        credentials: 'include',
      });

      console.log(`📨 [Page] استجابة تفاصيل #${id}:`, response.status);

      const data = await response.json();
      console.log(`📊 [Page] بيانات التفاصيل #${id}:`, data);

      if (data.success && data.data) {
        setSelectedNotification(data.data);
        console.log(`data.data:`, data.data);
        setShowDetails(true);
      } else {
        toast.error(data.message || 'فشل في جلب التفاصيل');
      }

    } catch (error: any) {
      console.error(`❌ [Page] خطأ في جلب التفاصيل #${id}:`, error);
      toast.error('حدث خطأ في الاتصال');
    } finally {
      setLoadingDetails(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('📋 [Page] جرب قائمة الإشعارات...');

      const response = await fetch('/api/notifications?limit=20', {
        method: 'GET',
        credentials: 'include',
      });

      console.log('📨 [Page] استجابة API:', response.status);

      const data = await response.json();
      console.log('📊 [Page] بيانات API:', {
        success: data.success,
        message: data.message,
        dataLength: data.data?.length || 0
      });

      if (data.success && Array.isArray(data.data)) {
        const notificationsList = data.data.map((item: any) => ({
          id: item.id,
          type: item.type,
          details: item.details,
          read_at: item.read_at,
          created_at: item.created_at
        }));

        setNotifications(notificationsList);
        console.log('✅ [Page] تم تحميل الإشعارات:', notificationsList.length);
      } else {
        setError(data.message || 'فشل في تحميل الإشعارات');
      }

    } catch (error: any) {
      console.error('❌ [Page] خطأ:', error);
      setError('حدث خطأ في الاتصال بالسيرفر');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('🏁 [Page] تحميل صفحة الإشعارات');
    fetchNotifications();
  }, []);

  const handleBack = () => {
    router.push('/Home');
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

      if (diffHours < 24) {
        return date.toLocaleTimeString('ar-SA', {
          hour: '2-digit',
          minute: '2-digit'
        });
      } else {
        return date.toLocaleDateString('ar-SA');
      }
    } catch {
      return dateString;
    }
  };

  const markAsRead = async (id: number) => {
    try {
      console.log(`🔔 [Page] جارٍ وضع علامة مقروء على الإشعار #${id}`);

      // عرض تحميل
      const loadingToast = toast.info('جارٍ وضع علامة مقروء...', {
        isLoading: true,
        autoClose: false
      });

      const response = await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      console.log(`📨 [Page] استجابة وضع علامة مقروء #${id}:`, data);

      // إغلاق toast التحميل
      toast.dismiss(loadingToast);

      if (data.success) {
        // تحديث الـ state محلياً
        setNotifications(prev => prev.map(notification =>
          notification.id === id ? {
            ...notification,
            read_at: new Date().toISOString()
          } : notification
        ));

        // ✅ toast نجاح
        toast.success('✅ تم وضع علامة مقروء على الإشعار', {
          position: "top-left",
          autoClose: 3000,
          rtl: true,
          theme: "colored"
        });

        // إعادة تحميل الإشعارات بعد ثانية
        setTimeout(() => {
          fetchNotifications();
        }, 1000);

      } else {
        // ❌ toast خطأ
        toast.error(`❌ ${data.message || 'حدث خطأ أثناء وضع علامة مقروء'}`, {
          position: "top-left",
          autoClose: 4000,
          rtl: true,
          theme: "colored"
        });
      }

    } catch (error: any) {
      console.error(`❌ [Page] خطأ في وضع علامة مقروء #${id}:`, error);

      // ❌ toast خطأ اتصال
      toast.error('❌ حدث خطأ في الاتصال بالسيرفر', {
        position: "top-left",
        autoClose: 4000,
        rtl: true,
        theme: "colored"
      });
    }
  };

  // دالة لتحديث الصفحة
  const handleRefresh = () => {
    toast.info('🔄 جاري تحديث الإشعارات...', {
      position: "top-left",
      autoClose: 2000
    });
    fetchNotifications();
  };

  return (
    <>
      {/* إضافة ToastContainer مرة واحدة في أعلى المكون */}
      <ToastContainer
        position="top-left"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={true}
        pauseOnFocusLoss
        draggable
        pauseOnHover={false}
        theme="colored"
      />

      <div className="notifications-container" dir='rtl'>
        <header className="notifications-header">
          <button
            className="back-button"
            onClick={handleBack}
            aria-label="العودة"
          >
            ← العودة
          </button>
          <h1 className="notifications-title">الإشعارات</h1>

          <div className="header-actions">
            <button
              className="refresh-button"
              onClick={handleRefresh}
              disabled={loading}
              title="تحديث"
            >
              ↻
            </button>
          </div>
        </header>

        <main className="notifications-content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>جاري تحميل الإشعارات...</p>
            </div>
          ) : error ? (
            <div className="error-state">
              <p>❌ {error}</p>
              <button
                className="retry-button"
                onClick={fetchNotifications}
              >
                إعادة المحاولة
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="empty-state">
              <p>📭 لا توجد إشعارات</p>
              <button
                className="retry-button"
                onClick={fetchNotifications}
              >
                تحديث
              </button>
            </div>
          ) : (
            <div className="notifications-list">
              {notifications.map(notification => (
                <div
                  key={notification.id}
                  className={`notification-item ${notification.read_at ? 'read' : 'unread'}`}
                >
                  <div className="notification-header">
                    <h3 className="notification-type">
                      {notification.type}
                      {!notification.read_at && (
                        <span className="unread-badge">جديد</span>
                      )}
                    </h3>
                    <span className="notification-time">
                      {formatDate(notification.created_at)}
                    </span>
                  </div>

                  <p className="notification-message">
                    {notification.details.message}
                  </p>

                  <div className="notification-details">
                    {formatNumber(notification.details.amount) && (
                      <span className="amount-badge">
                        {formatNumber(notification.details.amount)} {notification.details.coin}
                      </span>
                    )}

                    <span className="notification-id">
                      #{notification.id}
                    </span>
                  </div>

                  <div className="notification-actions">
                    {!notification.read_at && (
                      <div className="notification-unread">
                        ⚫ غير مقروء
                      </div>
                    )}

                    <div className="action-buttons">
                      <button
                        className="show-details-button"
                        onClick={() => fetchNotificationDetails(notification.id)}
                        disabled={loadingDetails}
                      >
                        {loadingDetails && selectedNotification?.id === notification.id ? (
                          'جارٍ التحميل...'
                        ) : (
                          'عرض التفاصيل'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {/* Popup لعرض التفاصيل */}
          {showDetails && selectedNotification && (
            <div className="details-overlay" onClick={() => setShowDetails(false)}>
              <div className="details-popup" onClick={(e) => e.stopPropagation()}>
                <button
                  className="close-popup"
                  onClick={() => setShowDetails(false)}
                >
                  ✕
                </button>

                <div className="popup-header">
                  <h2>تفاصيل الإشعار</h2>
                  <span className="popup-id">#{selectedNotification.id}</span>
                </div>

                <div className="popup-content">
                  <div className="detail-section">
                    <h3>المعلومات الأساسية</h3>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <span className="detail-label">النوع:</span>
                        <span className="detail-value">{selectedNotification.type}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">الحالة:</span>
                        <span className={`detail-value ${selectedNotification.read_at ? 'status-read' : 'status-unread'}`}>
                          {selectedNotification.read_at ? 'مقروء' : 'غير مقروء'}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">التاريخ:</span>
                        <span className="detail-value">
                          {formatDate(selectedNotification.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="detail-section">
                    <h3>تفاصيل التحويل</h3>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <span className="detail-label">المبلغ:</span>
                        <span className="detail-value amount-highlight">
                          {formatNumber(selectedNotification.details.amount)} {selectedNotification.details.coin}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">رقم العملية:</span>
                        <span className="detail-value">#{selectedNotification.details.id}</span>
                      </div>
                    </div>
                    <div className="detail-message">
                      <p>{selectedNotification.details.message}</p>
                    </div>
                  </div>

                  <div className="detail-section">
                    <h3>الأطراف</h3>
                    <div className="detail-grid one-columns">
                      <div className="detail-item sender">
                        <span className="detail-label">المرسل:</span>
                        <span className="detail-value">{selectedNotification.sender}</span>
                        <span className="detail-account">{selectedNotification.sender_account}</span>
                      </div>
                      <div className="detail-item receiver">
                        <span className="detail-label">المستلم:</span>
                        <span className="detail-value">{selectedNotification.receiver}</span>
                        <span className="detail-account">{selectedNotification.receiver_account}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
}