"use client"

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import '../../Home/Homepage.css'
import './Acounts.css'
import Operations from '@/app/Home/Components/Operations/Operations'

interface Coin {
  id: number;
  coin_name: string;
  country_flag: string;
  percent: Array<{
    id: number;
    value: string;
    operation_type: string;
  }>;
}

interface Wallet {
  id: number;
  amount: string;
  max_amount: number;
  coin: Coin;
}

interface Operation {
  amount: number;
  type: string;
  date: string;
  color: string;
  imgarow: string;
}

// واجهة بيانات المحفظة المخزنة في الكوكي
interface StoredWallet {
  id: number;
  coin_id: number;
  coin_name: string;
  amount: string;
  max_amount: number;
  country_flag: string;
  coin_percent: Array<{
    id: number;
    value: string;
    operation_type: string;
  }>;
}

export default function Acounts() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [error, setError] = useState<string | null>(null)
  const id = params.id
  const quickNumericId = +(id as string);
  const [loadingUnread, setLoadingUnread] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // 🔧 دالة جلب عدد الإشعارات غير المقروءة
  const fetchUnreadCount = async () => {
    try {
      setLoadingUnread(true);
      
      const response = await fetch('/api/notifications/unread-count', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success && typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('unread_notifications', data.unreadCount.toString());
          localStorage.setItem('notifications_last_fetch', Date.now().toString());
        }
      } else if (data.unread_count !== undefined) {
        setUnreadCount(data.unread_count);
      } else {
        setUnreadCount(0);
      }

    } catch (error: any) {
      console.error('❌ خطأ في جلب عدد الإشعارات:', error);

      if (typeof window !== 'undefined') {
        const savedUnread = localStorage.getItem('unread_notifications');
        if (savedUnread) {
          const count = parseInt(savedUnread);
          if (!isNaN(count)) {
            setUnreadCount(count);
          } else {
            setUnreadCount(0);
          }
        } else {
          setUnreadCount(0);
        }
      }
    } finally {
      setLoadingUnread(false);
    }
  };

  // 🔧 دالة محسنة للنقر على الإشعارات
  const handleNotificationClick = () => {
    console.log('🖱️ نقر على زر الإشعارات، العدد الحالي:', unreadCount);

    if (unreadCount > 0) {
      setUnreadCount(0);

      if (typeof window !== 'undefined') {
        localStorage.setItem('unread_notifications', '0');
      }
    }

    router.push('/notifications');
  };

  // دالة لقراءة الكوكيز
  const getCookie = (name: string): string | null => {
    if (typeof document === 'undefined') return null;

    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      const [cookieName, cookieValue] = cookie.trim().split('=');
      if (cookieName === name) {
        return decodeURIComponent(cookieValue);
      }
    }
    return null;
  };

  // دالة للعثور على المحفظة الحقيقية من الكوكيز
  const findRealWalletByCoinId = (coinId: string | string[]): Wallet | null => {
    try {
      // 1. محاولة قراءة user_wallet من الكوكيز أولاً
      const userWalletCookie = getCookie('user_wallet');
      
      if (!userWalletCookie) {
        console.log('❌ لا يوجد كوكي user_wallet');
        return null;
      }

      const storedWallets: StoredWallet[] = JSON.parse(userWalletCookie);
      const targetCoinId = Array.isArray(coinId) ? parseInt(coinId[0]) : parseInt(coinId);

      console.log('🔍 البحث عن محفظة بـ coin_id:', targetCoinId);
      console.log('📊 المحافظ المتاحة:', storedWallets);

      const foundStoredWallet = storedWallets.find(wallet => 
        wallet.coin_id === targetCoinId
      );

      if (!foundStoredWallet) {
        console.log(`❌ لم يتم العثور على محفظة بـ coin_id: ${targetCoinId}`);
        return null;
      }

      // بناء كائن المحفظة الحقيقي من البيانات المخزنة
      const realWallet: Wallet = {
        id: foundStoredWallet.id,
        amount: foundStoredWallet.amount,
        max_amount: foundStoredWallet.max_amount,
        coin: {
          id: foundStoredWallet.coin_id,
          coin_name: foundStoredWallet.coin_name,
          country_flag: foundStoredWallet.country_flag,
          percent: foundStoredWallet.coin_percent || []
        }
      };

      console.log('✅ تم العثور على محفظة حقيقية:', {
        id: realWallet.id,
        coin_name: realWallet.coin.coin_name,
        amount: realWallet.amount,
        max_amount: realWallet.max_amount
      });

      return realWallet;

    } catch (error) {
      console.error('❌ خطأ في قراءة المحفظة من الكوكيز:', error);
      return null;
    }
  };

  // جلب بيانات المحفظة عند تحميل الصفحة
  useEffect(() => {
    const loadWalletData = async () => {
      try {
        setLoading(true);
        setError(null);

        // التحقق من وجود params.id
        if (!params.id) {
          setError('معرف العملة غير محدد');
          setLoading(false);
          return;
        }

        console.log('🔄 تحميل بيانات المحفظة لـ coin ID:', params.id);

        // البحث عن المحفظة الحقيقية في الكوكيز
        const foundWallet = findRealWalletByCoinId(params.id);

        if (foundWallet) {
          // التحقق من صحة البيانات
          if (!foundWallet.amount || foundWallet.amount === '0.00') {
            console.warn('⚠️ قيمة المحفظة قد تكون افتراضية');
          }
          
          if (!foundWallet.coin.country_flag) {
            console.warn('⚠️ صورة العلم غير موجودة');
          }
          
          setWallet(foundWallet);
          console.log('✅ تم تحميل بيانات المحفظة بنجاح');
        } else {
          setError('لم يتم العثور على محفظة حقيقية لهذه العملة');
          console.log('❌ لا توجد محفظة حقيقية لـ coin ID:', params.id);
          
          // محاولة جلب البيانات من API إذا لم توجد في الكوكيز
          try {
            console.log('🔄 محاولة جلب بيانات المحفظة من API...');
            const response = await fetch(`/api/wallet/${params.id}`, {
              method: 'GET',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
              },
            });
            
            if (response.ok) {
              const data = await response.json();
              if (data.success && data.data) {
                setWallet(data.data);
                console.log('✅ تم جلب بيانات المحفظة من API');
              }
            }
          } catch (apiError) {
            console.error('❌ خطأ في جلب البيانات من API:', apiError);
          }
        }

      } catch (error) {
        console.error('❌ خطأ في تحميل بيانات المحفظة:', error);
        setError('حدث خطأ أثناء تحميل بيانات المحفظة');
      } finally {
        setLoading(false);
      }
    };

    loadWalletData();
  }, [params.id]);

  useEffect(() => {
    console.log('🏦 بدء تحميل صفحة المحفظة');

    // 🔄 جلب عدد الإشعارات بعد تأخير بسيط
    setTimeout(() => {
      fetchUnreadCount();
    }, 1000);

    // 🔄 تحديث العداد كل 30 ثانية
    const interval = setInterval(fetchUnreadCount, 30000);

    // 🔔 الاستماع لتغييرات localStorage من صفحات أخرى
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'unread_notifications' && e.newValue) {
        const newCount = parseInt(e.newValue);
        if (!isNaN(newCount)) {
          setUnreadCount(newCount);
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange);
    }

    return () => {
      clearInterval(interval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageChange);
      }
    };
  }, []);

  // دالة لتنسيق الأرقام بفواصل
  const formatNumber = (numStr: string): string => {
    if (!numStr) return '0';
    
    // إزالة أي فواصل موجودة مسبقاً
    const cleanStr = numStr.replace(/,/g, '');
    const [integer, decimal] = cleanStr.split('.');
    
    // إضافة فاصلة كل 3 خانات في الجزء الصحيح
    const formattedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    
    // إعادة الجزء العشري إذا وجد
    return decimal ? `${formattedInteger}.${decimal}` : formattedInteger;
  };

  // شاشة التحميل
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>جاري تحميل بيانات المحفظة...</p>
        <div className="loading-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    );
  }

  // شاشة الخطأ
  if (error) {
    return (
      <div className="error-screen">
        <div className="error-content">
          <div className="error-icon">❌</div>
          <h3>{error}</h3>
          <div className="error-actions">
            <button
              onClick={() => router.back()}
              className="back-btn"
            >
              العودة للخلف
            </button>
            <button
              onClick={() => router.push('/Home')}
              className="home-btn"
            >
              العودة للرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  // إذا لم توجد محفظة
  if (!wallet) {
    return (
      <div className="error-screen">
        <div className="error-content">
          <div className="error-icon">💳</div>
          <h3>المحفظة غير متاحة</h3>
          <p>لا توجد بيانات حقيقية للمحفظة المطلوبة</p>
          <div className="error-actions">
            <button
              onClick={() => router.back()}
              className="back-btn"
            >
              العودة للخلف
            </button>
            <button
              onClick={() => router.push('/Home')}
              className="home-btn"
            >
              العودة للرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  // التحقق من بيانات المحفظة قبل العرض
  const isValidWallet = wallet && 
                       wallet.amount && 
                       wallet.coin && 
                       wallet.coin.coin_name;

  if (!isValidWallet) {
    return (
      <div className="error-screen">
        <div className="error-content">
          <div className="error-icon">⚠️</div>
          <h3>بيانات المحفظة غير مكتملة</h3>
          <p>بعض المعلومات المطلوبة غير متوفرة</p>
          <div className="error-actions">
            <button
              onClick={() => router.back()}
              className="back-btn"
            >
              العودة للخلف
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="box-of-app">
      <div style={{ width: "100%", minHeight: "100vh" }}>
        {/* شريط التنقل */}
        <nav className="Navbargeneral">
          <div className="notification-container">
            <button
              className="notification-button"
              onClick={handleNotificationClick}
              disabled={loadingUnread}
              title="الإشعارات"
              aria-label={`الإشعارات ${unreadCount > 0 ? `(${unreadCount} غير مقروء)` : ''}`}
            >
              <img src="/NOTIFACATION.svg" alt="الإشعارات" />
              {loadingUnread ? (
                <div className="notification-loading-spinner"></div>
              ) : unreadCount > 0 ? (
                <span className="notification-badge">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </button>
          </div>
          <img className="LogoImG" src="/LogeSvg.svg" alt="شعار BAS FAST" />
          <button
            className="home-button"
            onClick={() => router.push('/Home')}
            title="العودة للصفحة الرئيسية"
            aria-label="العودة للصفحة الرئيسية"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              <span style={{ color: 'black', fontSize: '14px' }}>الرئيسية</span>
            </div>
          </button>
        </nav>

        {/* معلومات المحفظة الرئيسية */}
        <div className='Acountspesefec'>
          <img
            src={wallet.coin.country_flag || "/default-flag.svg"}
            alt={`علم ${wallet.coin.coin_name}`}
            className="wallet-flag"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              target.src = "/default-flag.svg";
            }}
          />
          <p className="wallet-amount">{formatNumber(wallet.amount)}</p>
          <span className="wallet-currency">{wallet.coin.coin_name}</span>
        </div>

        {/* قسم العمليات */}
        <div className="operations-section">
          <Operations
            fixedCoinId={quickNumericId}
          />
        </div>
      </div>
    </div>
  );
}