// app/homepage/page.tsx - النسخة الكاملة المصححة
"use client"

import Operations from "./Components/Operations/Operations"
import Servises from "./Components/servises/Servises"
import Acounts from "./Components/Acounts/Acounts"
import UserCard from "./Components/userCard/userCard"
import AccountStatusModal from "./Components/AccountStatusModal/AccountStatusModal"
import ProfileMenu from "./Components/ProfileMenu/ProfileMenu"
import "./Homepage.css"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { notificationsAPI } from '../utils/notifications-api'


interface Country {
  id: number;
  name: string;
  is_active: boolean;
}

interface City {
  id: number;
  city: string;
  is_active: boolean;
  country: Country;
}

interface User {
  id: number;
  email: string;
  mobile_number: string;
  status: string;
  type: string;
  danger: string;
  role_name: string;
  fcm_token: string;
  location: boolean;
  user_info: boolean;
}

interface UserInfo {
  id: number;
  user: User;
  city: City;
  country: Country;
  full_name: string;
  full_name_en: string | null;
  id_number: string;
  photo: string;
  front_card_image: string;
  back_card_image: string | null;
  expected_photo: string;
  mother_ar: string;
  mother_en: string | null;
  date_of_birth: string;
  address: string;
  expected_dollar: number;
  expected_syp: number;
  document_type: string;
}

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
  user: User;
}

interface AccountData {
  id: number;
  account: string;
  account_type: string;
  user: User;
  user_info: UserInfo;
  wallets: Wallet[];
}

// Interface للمستخدم المبسط للعرض في UserCard
interface UserProfile {
  // معلومات الحساب
  account: string;
  account_type: string;

  // معلومات المستخدم الأساسية
  user_id: number;
  email: string;
  mobile_number: string;
  status: string;
  role_name: string;

  // المعلومات الشخصية
  full_name: string;
  full_name_en: string | null;
  id_number: string;
  photo: string;
  date_of_birth: string;

  // العنوان والمكان
  city: string;
  country: string;
  address: string;

  // صور الهوية
  front_card_image: string;
  back_card_image: string | null;
  expected_photo: string;

  // معلومات إضافية
  mother_name: string;
  expected_dollar: number;
  expected_syp: number;
  document_type: string;

  // المحافظ
  wallets: Array<{
    id: number;
    coin_name: string;
    amount: string;
    country_flag: string;
  }>;
}

// Interface للإشعارات
interface Notification {
  id: number;
  type: string;
  details: {
    message: string;
    amount?: string;
    coin?: string;
  };
  sender?: string;
  read_at: string | null;
  created_at: string;
}

export default function Homepage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [accountData, setAccountData] = useState<AccountData | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAccount, setLoadingAccount] = useState(false);

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [loadingUnread, setLoadingUnread] = useState<boolean>(false);
  // إضافة states للإشعارات
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notificationsLoading, setNotificationsLoading] = useState<boolean>(false);

  // إضافة state للحالة
  const [accountStatus, setAccountStatus] = useState<string>('');
  const [showStatusModal, setShowStatusModal] = useState(false);


  const logout = async () => {
    try {
      // إغلاق قائمة البروفايل أولاً
      setShowProfileMenu(false);

      // عرض رسالة التحميل
      toast.info('جاري تسجيل الخروج...');

      // محاولة إرسال طلب تسجيل الخروج للخادم
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
        });
      } catch (apiError) {
        console.warn('⚠️ خطأ في طلب تسجيل الخروج من الخادم:', apiError);
      }

      // مسح جميع الكوكيز من المتصفح
      const cookies = document.cookie.split(";");
      cookies.forEach(cookie => {
        const name = cookie.split("=")[0].trim();
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
      });

      // تنظيف localStorage
      if (typeof window !== 'undefined') {
        localStorage.clear();
      }

      // تنظيف sessionStorage
      sessionStorage.clear();

      // تنظيف الـ states
      setUser(null);
      setUserProfile(null);
      setAccountData(null);
      setCoins([]);
      setNotifications([]);
      setUnreadCount(0);

      // رسالة النجاح
      toast.success('تم تسجيل الخروج بنجاح');

      // التوجيه إلى صفحة تسجيل الدخول
      setTimeout(() => {
        router.push('/');
      }, 1500);

    } catch (error) {
      console.error('❌ خطأ في تسجيل الخروج:', error);
      toast.error('حدث خطأ أثناء تسجيل الخروج');
    }
  };


  // دالة لتحويل AccountData إلى UserProfile
  const transformToUserProfile = (accountData: AccountData): UserProfile => {
    return {
      // معلومات الحساب
      account: accountData.account,
      account_type: accountData.account_type,

      // معلومات المستخدم الأساسية
      user_id: accountData.user?.id,
      email: accountData.user?.email,
      mobile_number: accountData.user?.mobile_number,
      status: accountData.user?.status,
      role_name: accountData.user?.role_name,

      // المعلومات الشخصية
      full_name: accountData?.user_info.full_name,
      full_name_en: accountData.user_info?.full_name_en,
      id_number: accountData.user_info?.id_number,
      photo: accountData.user_info?.photo,
      date_of_birth: accountData.user_info?.date_of_birth,

      // العنوان والمكان
      city: accountData.user_info?.city?.city,
      country: accountData.user_info?.country?.name,
      address: accountData.user_info?.address,

      // صور الهوية
      front_card_image: accountData.user_info?.front_card_image,
      back_card_image: accountData.user_info?.back_card_image,
      expected_photo: accountData.user_info?.expected_photo,

      // معلومات إضافية
      mother_name: accountData.user_info?.mother_ar,
      expected_dollar: accountData.user_info?.expected_dollar,
      expected_syp: accountData.user_info?.expected_syp,
      document_type: accountData.user_info?.document_type,

      // المحافظ
      wallets: accountData.wallets.map(wallet => ({
        id: wallet.id,
        coin_name: wallet.coin.coin_name,
        amount: wallet.amount,
        country_flag: wallet.coin.country_flag
      }))
    };
  };

  // دالة لحفظ جميع بيانات المستخدم في الكوكي
  const saveAllUserDataToCookie = (userProfile: UserProfile, rawData: AccountData) => {
    try {

      // 1. حفظ الـ UserProfile
      const userProfileJson = JSON.stringify(userProfile);
      document.cookie = `user_profile=${encodeURIComponent(userProfileJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      // 2. حفظ البيانات الخام
      const rawDataJson = JSON.stringify(rawData);
      document.cookie = `user_raw_data=${encodeURIComponent(rawDataJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      // 3. حفظ معلومات الحساب بشكل منفصل
      const basicInfo = {
        account: userProfile.account,
        full_name: userProfile.full_name,
        email: userProfile.email,
        photo: userProfile.photo
      };
      const basicInfoJson = JSON.stringify(basicInfo);
      document.cookie = `user_basic_info=${encodeURIComponent(basicInfoJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      return true;
    } catch (error) {
      console.error('❌ خطأ في حفظ بيانات المستخدم في الكوكيز:', error);
      return false;
    }
  };

  // دالة لقراءة بيانات المستخدم من الكوكي
  const readUserDataFromCookie = (): {
    userProfile: UserProfile | null;
    rawData: AccountData | null;
    basicInfo: any | null;
  } => {
    try {
      const cookies = document.cookie.split(';');
      let userProfile: UserProfile | null = null;
      let rawData: AccountData | null = null;
      let basicInfo: any | null = null;

      cookies.forEach(cookie => {
        const [name, value] = cookie.trim().split('=');

        if (name === 'user_profile' && value) {
          try {
            const decodedValue = decodeURIComponent(value);
            userProfile = JSON.parse(decodedValue);
          } catch (e) { }
        }

        if (name === 'user_raw_data' && value) {
          try {
            const decodedValue = decodeURIComponent(value);
            rawData = JSON.parse(decodedValue);
          } catch (e) { }
        }

        if (name === 'user_basic_info' && value) {
          try {
            const decodedValue = decodeURIComponent(value);
            basicInfo = JSON.parse(decodedValue);
          } catch (e) { }
        }
      });

      return { userProfile, rawData, basicInfo };
    } catch (error) {
      console.error('❌ خطأ في قراءة بيانات المستخدم من الكوكيز:', error);
      return { userProfile: null, rawData: null, basicInfo: null };
    }
  };

  // دالة لاستخراج العملات من المحافظ وحفظها في الكوكي
// دالة لاستخراج العملات من المحافظ وحفظها في الكوكي
const extractAndSaveCoinsFromWallets = (wallets: Wallet[]): Coin[] => {
  if (!wallets || wallets.length === 0) return [];

  const uniqueCoins: Coin[] = [];
  const seenCoinIds = new Set<number>();
  
  // 🔥 إنشاء مصفوفة مبسطة للمحافظ للكوكي
  const simplifiedWallets = [];

  wallets.forEach(wallet => {
    if (wallet.coin && !seenCoinIds.has(wallet.coin.id)) {
      seenCoinIds.add(wallet.coin.id);
      uniqueCoins.push(wallet.coin);
    }
    
    // 🔥 حفظ بيانات المحفظة المبسطة
    simplifiedWallets.push({
      id: wallet.id,
      coin_id: wallet.coin.id,
      coin_name: wallet.coin.coin_name,
      amount: wallet.amount,
      max_amount: wallet.max_amount,
      country_flag: wallet.coin.country_flag,
      coin_percent: wallet.coin.percent || [] // حفظ النسب أيضاً
    });
  });

  if (uniqueCoins.length > 0) {
    try {
      // 🔥 حفظ العملات في كوكي منفصل
      const coinsJson = JSON.stringify(uniqueCoins);
      document.cookie = `user_coins=${encodeURIComponent(coinsJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
      
      // 🔥 حفظ المحافظ في كوكي منفصل
      const walletsJson = JSON.stringify(simplifiedWallets);
      document.cookie = `user_wallet=${encodeURIComponent(walletsJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
      
      
    } catch (error) {
      console.error('❌ خطأ في حفظ العملات والمحافظ في الكوكي:', error);
    }
  }

  return uniqueCoins;
};

  // دالة لقراءة العملات من الكوكي
  const readCoinsFromCookie = (): Coin[] => {
    try {
      const cookies = document.cookie.split(';');
      const coinsCookie = cookies.find(cookie =>
        cookie.trim().startsWith('user_coins=')
      );

      if (coinsCookie) {
        const coinsJson = decodeURIComponent(coinsCookie.split('=')[1].trim());
        return JSON.parse(coinsJson);
      }
    } catch (error) {
      console.error('❌ خطأ في قراءة العملات من الكوكي:', error);
    }

    return [];
  };

  // دالة للتحقق من حالة الإشعارات
  const shouldShowToast = (toastName: string): boolean => {
    try {
      const shownToasts = JSON.parse(sessionStorage.getItem('shownToasts') || '{}');
      return !shownToasts[toastName];
    } catch {
      return true;
    }
  };

  // دالة لتحديد أن الإشعار تم عرضه
  const markToastAsShown = (toastName: string) => {
    try {
      const shownToasts = JSON.parse(sessionStorage.getItem('shownToasts') || '{}');
      shownToasts[toastName] = true;
      sessionStorage.setItem('shownToasts', JSON.stringify(shownToasts));
    } catch (error) {
      console.error('خطأ في حفظ حالة الإشعار:', error);
    }
  };

  // دالة جلب بيانات الحساب
  const fetchAccountData = async (): Promise<AccountData | null> => {
    try {
      setLoadingAccount(true);

      const response = await fetch('/api/external/account', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      const responseText = await response.text();

      if (!response.ok) {
        let errorData;
        try {
          errorData = JSON.parse(responseText);
        } catch (e) {
          errorData = { message: responseText || 'حدث خطأ غير معروف' };
        }

        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const data = await JSON.parse(responseText);

      if (data.success && data.data) {
        let accountData: AccountData;
        if (data.data.profile && data.data.raw) {
          accountData = data.data.raw as AccountData;
          const userProfile = data.data.profile as UserProfile;
          setUserProfile(userProfile);
          // localStorage.setItem('user_profile', JSON.stringify(userProfile));
          saveAllUserDataToCookie(userProfile, accountData);
        } else {
          accountData = data.data as AccountData;
          const userProfile = transformToUserProfile(accountData);
          setUserProfile(userProfile);
          saveAllUserDataToCookie(userProfile, accountData);
        }

        // تحديث حالة الحساب
        setAccountStatus(accountData.user.status);

        // التحقق من الحالة وعرض المودال إذا لزم الأمر
        if (accountData.user.status.toLowerCase() !== 'active') {
          setShowStatusModal(true);
        }

        if (accountData.wallets && accountData.wallets.length > 0) {
          const extractedCoins = extractAndSaveCoinsFromWallets(accountData.wallets);
          setCoins(extractedCoins);
        }

        if (shouldShowToast('account-loaded')) {
          toast.success('تم تحميل بيانات الحساب بنجاح', {
            toastId: 'account-success',
            autoClose: 3000
          });
          markToastAsShown('account-loaded');
        }

        return accountData;
      } else {
        throw new Error(data.message || 'حدث خطأ في استجابة الخادم');
      }

    } catch (error: any) {
      console.error('❌ خطأ في جلب بيانات الحساب:', error);

      if (shouldShowToast('account-error')) {
        toast.error(error.message || 'خطأ في الاتصال بالخادم');
        markToastAsShown('account-error');
      }

      return null;
    } finally {
      setLoadingAccount(false);
    }
  };

  // دالة جلب بيانات المستخدم
  const fetchUserData = async (): Promise<User | null> => {
    try {
      const response = await fetch('/api/auth/get-user', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {

        const data = await response.json();

        if (data.user && shouldShowToast('user-welcome')) {
          const userName = data.user.name || data.user.email?.split('@')[0] || 'مستخدم';
          toast.success(`مرحباً ${userName}!`, {
            toastId: 'user-welcome',
            autoClose: 3000
          });
          markToastAsShown('user-welcome');
        }

        return data.user;
      } else {
        const errorText = await response.text();
        console.error('❌ User API error:', errorText);

        if (shouldShowToast('user-error')) {
          toast.error('خطأ في تحميل بيانات المستخدم');
          markToastAsShown('user-error');
        }

        return null;
      }
    } catch (error) {
      console.error('❌ Network error fetching user:', error);

      if (shouldShowToast('network-error')) {
        toast.error('خطأ في الاتصال بالخادم');
        markToastAsShown('network-error');
      }

      return null;
    }
  };

  // دالة محسنة لجلب الإشعارات وعد الغير المقروءة
  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true);

      // 1. جلب عدد الإشعارات غير المقروءة أولاً
      try {
        const countResponse = await notificationsAPI.getUnreadCount();
        if (countResponse.status && typeof countResponse.unread_count === 'number') {
          const newUnreadCount = countResponse.unread_count;
          setUnreadCount(newUnreadCount);

          // حفظ في localStorage للوصول السريع
          if (typeof window !== 'undefined') {
            localStorage.setItem('unread_notifications', newUnreadCount.toString());
            localStorage.setItem('notifications_last_fetch', Date.now().toString());
          }
        }
      } catch (countError) {
        console.warn('⚠️ لم نتمكن من جلب عدد الإشعارات غير المقروءة:', countError);
      }

      // 2. جلب الإشعارات
      const response = await notificationsAPI.getAll(1, 5);

      if (response.status && response.data) {
        const notificationsData = Array.isArray(response.data)
          ? response.data
          : (response.data.notifications || response.data.items || []);

        setNotifications(notificationsData);

        // إذا لم نتمكن من جلب العدد، نحسبه محلياً
        if (typeof unreadCount === 'undefined') {
          const unread = notificationsData.filter((n: Notification) => !n.read_at).length;
          setUnreadCount(unread);
        }
      } else {
        setNotifications([]);
      }

    } catch (error: any) {
      console.error('❌ خطأ في جلب الإشعارات:', error);

      // التحقق من خطأ المصادقة
      if (error.message?.includes('UNAUTHORIZED') || error.message?.includes('401')) {
        toast.error('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى');
        setTimeout(() => {
          router.push('/');
        }, 2000);
      }
    } finally {
      setNotificationsLoading(false);
    }
  };

  // عند تحميل الصفحة
  useEffect(() => {


    // محاولة قراءة جميع بيانات المستخدم من الكوكي أولاً
    const savedUserData = readUserDataFromCookie();
    const savedCoins = readCoinsFromCookie();

    if (savedUserData.userProfile) {
      setUserProfile(savedUserData.userProfile);
    }

    if (savedCoins.length > 0) {
      setCoins(savedCoins);
    }

    // محاولة قراءة عدد الإشعارات غير المقروءة من localStorage أولاً
    if (typeof window !== 'undefined') {
      const savedUnread = localStorage.getItem('unread_notifications');
      const lastFetch = localStorage.getItem('notifications_last_fetch');

      if (savedUnread) {
        const count = parseInt(savedUnread);
        const lastFetchTime = lastFetch ? parseInt(lastFetch) : 0;
        const now = Date.now();

        // إذا مر أقل من 5 دقائق منذ آخر جلب، نستخدم القيمة المحفوظة
        if (!isNaN(count) && (now - lastFetchTime) < 5 * 60 * 1000) {
          setUnreadCount(count);
        }
      }
    }

    const initialize = async () => {
      try {
        // 1. جلب بيانات المستخدم أولاً
        const userData = await fetchUserData();

        if (!userData) {
          if (shouldShowToast('auth-error')) {
            toast.error('يرجى تسجيل الدخول أولاً');
            markToastAsShown('auth-error');
          }

          setTimeout(() => router.push('/'), 1500);
          return;
        }

        setUser(userData);

        // 2. جلب بيانات الحساب
        const accountDataResult = await fetchAccountData();

        if (accountDataResult) {
          setAccountData(accountDataResult);
        } else {
          // إذا فشل جلب البيانات، استخدم البيانات المحفوظة من الكوكي
          if (!userProfile && savedUserData.userProfile) {
            setUserProfile(savedUserData.userProfile);
          }
        }

        // 3. جلب الإشعارات بعد تأخير بسيط
        setTimeout(() => {
          fetchNotifications();
        }, 2000);

      } catch (error) {
        console.error('❌ خطأ في التهيئة:', error);

        if (shouldShowToast('init-error')) {
          toast.error('حدث خطأ في تحميل البيانات');
          markToastAsShown('init-error');
        }
      } finally {
        setLoading(false);
      }
    };

    initialize();

    // إعداد interval لتحديث الإشعارات كل 60 ثانية
    const intervalId = setInterval(fetchNotifications, 60000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  // دالة لتحديث البيانات في الكوكيز
  const updateUserProfileInCookies = (updatedProfile: Partial<UserProfile>) => {
    try {
      if (userProfile) {
        const newProfile = { ...userProfile, ...updatedProfile };
        setUserProfile(newProfile);

        const userProfileJson = JSON.stringify(newProfile);
        document.cookie = `user_profile=${encodeURIComponent(userProfileJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

        toast.success('تم تحديث البيانات');
      }
    } catch (error) {
      console.error('❌ خطأ في تحديث ملف المستخدم:', error);
      toast.error('حدث خطأ في تحديث البيانات');
    }
  };

  const fetchUnreadCount = async () => {
    try {
      setLoadingUnread(true);


      const response = await fetch('/api/notifications/unread-count', {
        method: 'GET',
        credentials: 'include',
      });

      const data = await response.json();


      if (data.success && typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);

      } else {
        console.warn('⚠️ استجابة غير متوقعة:', data);
        setUnreadCount(0);
      }

    } catch (error: any) {
      console.error('❌ خطأ في جلب العداد:', error);
      setUnreadCount(0);
    } finally {
      setLoadingUnread(false);
    }
  };

  // عند تحميل الصفحة
  useEffect(() => {


    // جلب عدد الإشعارات بعد تأخير بسيط
    setTimeout(() => {
      fetchUnreadCount();
    }, 1000);

    // تحديث العداد كل 30 ثانية
    const interval = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(interval);
  }, []);

  // دالة للنقر على زر الإشعارات
  const handleNotificationClick = () => {

    router.push('/notifications');
  };

  // دالة تسجيل الخروج

  // شاشة تحميل
  if (loading) {
    return (
      <>
        <ToastContainer
          position="top-left"
          autoClose={3000}
          rtl={true}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          pauseOnFocusLoss={false}
          draggable
          pauseOnHover={false}
        />
        <div className="loading-screen">
          <div className="spinner"></div>
          <p>جاري تحميل البيانات...</p>
          <div className="loading-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <ToastContainer
          position="top-left"
          autoClose={3000}
          rtl={true}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          pauseOnFocusLoss={false}
          draggable
          pauseOnHover={false}
        />
        <div className="error-screen">
          <div className="error-icon">❌</div>
          <h2>لم يتم العثور على بيانات الجلسة</h2>
          <p>يبدو أن جلسة الدخول قد انتهت، يرجى تسجيل الدخول مرة أخرى للوصول إلى حسابك.</p>
          <button onClick={() => router.push('/')}>
            الذهاب لتسجيل الدخول
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <ToastContainer
        position="top-left"
        autoClose={3000}
        rtl={true}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        pauseOnFocusLoss={false}
        draggable
        pauseOnHover={false}
      />

      {/* مكون حالة الحساب */}
      <AccountStatusModal
        status={accountStatus}
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
      />

      {showProfileMenu && userProfile && (
        <ProfileMenu
          userProfile={{
            full_name: userProfile.full_name,
            photo: userProfile.photo,
            account: userProfile.account,
            email: userProfile.email,
            mobile_number: userProfile.mobile_number,
            id_number: userProfile.id_number,
            city: userProfile.city,
            country: userProfile.country,
            date_of_birth: userProfile.date_of_birth,
            role_name: userProfile.role_name,
            status: userProfile.status
          }}
          onLogout={logout}
          onClose={() => setShowProfileMenu(false)}
        />
      )}

      <div className="box-of-app">
        <div style={{ width: "100%", minHeight: "100vh" }}>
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
              className="menu-toggle-button"
              onClick={() => setShowProfileMenu(true)}
              title="فتح القائمة"
              aria-label="القائمة الرئيسية"
            >
              <img src="/togle.svg" alt="القائمة" />
            </button>
          </nav>

          <UserCard
            user={userProfile}
            onUpdateProfile={updateUserProfileInCookies}
          />

          <Acounts
            accountData={accountData?.wallets}
            loading={loadingAccount}
          />

          <Servises />

          <Operations
          
            userAccountNumber={userProfile?.account}
          />
        </div>
      </div>
    </>
  );
}