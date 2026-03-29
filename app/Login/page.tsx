"use client"

import { MdEmail } from "react-icons/md";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useState, useEffect } from "react"
import { useRouter } from 'next/navigation';
import "./Login.css"
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/bootstrap.css'
import Link from "next/link";
import { getFCMToken } from '../lib/firebase-config';
import toast from 'react-hot-toast';
import ForgotPasswordModalV2 from '../Components/ForgotPasswordModalV2';

// تعريف الأنواع المحلية
interface UserData {
  email?: string;
  phone?: string;
  password: string;
  confirmPassword?: string;
  agreeToTerms?: boolean;
  fcm_token?: string | null;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: {
    user: {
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
      account: string | null;
      otp: boolean;
      document: boolean;
    };
    token: string;
    refresh_token?: string;
  };
  errors?: Record<string, string | string[]>;
  error?: string;
  raw?: string;
}

// دالة محسنة لتحويل النص إلى JSON بشكل آمن
const safeJsonParse = (text: string): any => {
  try {
    return JSON.parse(text);
  } catch (e) {
    if (text.includes('<') && text.includes('>')) {
      const errorMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i)
        || text.match(/<h1[^>]*>([^<]+)<\/h1>/i)
        || text.match(/<p[^>]*>([^<]+)<\/p>/i);

      return {
        error: 'HTML_RESPONSE',
        message: errorMatch ? errorMatch[1] : 'الخادم يعيد صفحة HTML',
        raw: text.substring(0, 200)
      };
    }

    if (text.trim().length > 0) {
      return {
        error: 'INVALID_JSON',
        message: 'استجابة غير صالحة من الخادم',
        raw: text.substring(0, 200)
      };
    }

    return {
      error: 'EMPTY_RESPONSE',
      message: 'لم يتلقى الخادم أي استجابة',
      raw: ''
    };
  };
};

// دالة لتحديد مسار التوجيه
const determineRedirectPath = (userData: any): string => {
  console.log('🔍 تحديد مسار التوجيه للمستخدم:', {
    otp: userData.otp,
    user_info: userData.user_info,
    account: userData.account,
    document: userData.document,
    role_name: userData.role_name
  });

  // 1. التحقق من OTP أولاً
  if (userData.otp === false) {
    console.log('📍 التوجيه إلى تفعيل OTP');
    return '/register/verify-otp';
  }

  // 2. التحقق من user_info
  if (userData.user_info === false) {
    console.log('📍 التوجيه إلى إكمال البيانات الشخصية');
    return '/register/step2';
  }

  // 3. التحقق من account (null أو 'null')
  if (userData.account === null || userData.account === 'null') {
    console.log('📍 التوجيه إلى تحديد نوع الحساب');
    return '/register/step3';
  }

  // 4. التحقق من document مع مراعاة نوع account
  if (userData.document === false) {
    console.log('📍 التوجيه إلى رفع المستندات');

    if (userData.account === 'normal') {
      console.log('📍 نوع الحساب: عادي');
      return '/register/step4/normal';
    }
    else if (userData.account === 'marketer') {
      console.log('📍 نوع الحساب: مسوق');
      return '/register/step4/marketer';
    }
    else {
      console.log('📍 نوع الحساب غير معروف');
      return '/register/step3';
    }
  }

  // 5. إذا اكتمل كل شيء، التوجيه حسب الدور
  switch (userData.role_name?.toLowerCase()) {
    case 'admin':
    case 'administrator':
      console.log('📍 التوجيه إلى لوحة تحكم المسؤول');
      return '/admin/dashboard';

    case 'employee':
    case 'موظف':
      console.log('📍 التوجيه إلى لوحة تحكم الموظف');
      return '/employee/dashboard';

    case 'user':
    case 'customer':
    default:
      console.log('📍 التوجيه إلى الصفحة الرئيسية');
      return '/Home';
  }
};

export default function Login() {
  const router = useRouter();
  const [option, setOption] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [showForgotPassword, setShowForgotPassword] = useState<boolean>(false);
  const [formData, setFormData] = useState<UserData>({
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false
  });
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(false);
  
  // دوال للتحقق من متطلبات كلمة المرور
  const [passwordRequirements, setPasswordRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  // تحديث متطلبات كلمة المرور عند تغيير كلمة المرور
  useEffect(() => {
    const password = formData.password || '';
    
    setPasswordRequirements({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    });
  }, [formData.password]);

  const handleInputChange = (field: keyof UserData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // دالة مبسطة لطلب إذن الإشعارات
  const requestNotificationPermission = async (): Promise<boolean> => {
    try {
      console.log('🔔 طلب إذن الإشعارات...');

      if (!('Notification' in window)) {
        console.warn('⚠️ المتصفح لا يدعم الإشعارات');
        return false;
      }

      if (Notification.permission === 'granted') {
        console.log('✅ إذن الإشعارات ممنوح مسبقاً');
        return true;
      }

      if (Notification.permission === 'denied') {
        console.warn('⚠️ تم رفض إذن الإشعارات');
        return false;
      }

      const permission = await Notification.requestPermission();
      console.log('🔔 نتيجة الإذن:', permission);

      return permission === 'granted';
    } catch (error) {
      console.error('❌ خطأ في طلب إذن الإشعارات:', error);
      return false;
    }
  };

  // دالة مبسطة للحصول على FCM token
  const getFCMTokenWithPermission = async (): Promise<string | null> => {
    try {
      console.log('🔧 جلب FCM token...');

      if (!('serviceWorker' in navigator)) {
        console.warn('⚠️ المتصفح لا يدعم Service Worker');
        return null;
      }

      const permissionGranted = await requestNotificationPermission();

      if (!permissionGranted) {
        console.log('ℹ️ إذن الإشعارات غير ممنوح، تخطي FCM token');
        return null;
      }

      try {
        const token = await getFCMToken();
        console.log('✅ تم استلام FCM Token بنجاح');
        return token;
      } catch (tokenError: any) {
        console.error('❌ خطأ في جلب FCM token:', tokenError);

        if (tokenError.message?.includes('Firebase') || tokenError.message?.includes('VAPID')) {
          console.warn('⚠️ خطأ في Firebase/VAPID، المتابعة بدون FCM token');
          return null;
        }

        throw tokenError;
      }
    } catch (error: any) {
      console.error('❌ خطأ في getFCMTokenWithPermission:', error);
      return null;
    }
  };

  // تنظيف رقم الجوال
  const cleanPhoneNumber = (phone: string): string => {
    return phone.replace(/\D/g, '');
  };

  // التحقق من صحة النموذج
  const validateForm = (): boolean => {
    if (!option && !formData.email) {
      toast.error('يرجى إدخال البريد الإلكتروني');
      return false;
    }

    if (!option && formData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        toast.error('يرجى إدخال بريد إلكتروني صحيح');
        return false;
      }
    }

    if (!formData.password) {
      toast.error('يرجى إدخال كلمة المرور');
      return false;
    }

    // التحقق من متطلبات كلمة المرور
    const password = formData.password;
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    };

    // فقط في حالة إنشاء حساب جديد
    if (!isLogin) {
      if (!requirements.length) {
        toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
        return false;
      }

      if (!requirements.uppercase) {
        toast.error('يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل');
        return false;
      }

      if (!requirements.lowercase) {
        toast.error('يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل');
        return false;
      }

      if (!requirements.number) {
        toast.error('يجب أن تحتوي كلمة المرور على رقم واحد على الأقل');
        return false;
      }

      if (!requirements.special) {
        toast.error('يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل (!@#$%^&*)');
        return false;
      }
    }

    if (option && !formData.phone) {
      toast.error('يرجى إدخال رقم الجوال');
      return false;
    }

    if (option && formData.phone) {
      const phoneDigits = cleanPhoneNumber(formData.phone || '');
      if (phoneDigits.length < 9) {
        toast.error('يرجى إدخال رقم جوال صحيح (9 أرقام على الأقل)');
        return false;
      }
    }

    if (!isLogin) {
      if (!formData.confirmPassword) {
        toast.error('يرجى تأكيد كلمة المرور');
        return false;
      }

      if (formData.password !== formData.confirmPassword) {
        toast.error('كلمتا المرور غير متطابقتين');
        return false;
      }

      if (!formData.agreeToTerms) {
        toast.error('يجب الموافقة على الشروط والأحكام');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      console.log('=== بدء عملية تسجيل الدخول/التسجيل ===');

      // الحصول على FCM token
      let fcmToken: string | null = null;

      try {
        if ('Notification' in window && 'serviceWorker' in navigator) {
          const permission = await Notification.requestPermission();
          console.log('🔔 إذن الإشعارات:', permission);

          if (permission === 'granted') {
            try {
              fcmToken = await getFCMToken();
            } catch (tokenError) {
              fcmToken = null;
            }
          }
        }
      } catch (fcmError) {
        console.log('ℹ️ تم تخطي عملية FCM:', fcmError);
      }

      // تحضير البيانات للإرسال
      const requestData: any = {
        password: formData.password,
      };

      if (fcmToken) {
        requestData.fcm_token = fcmToken;
        console.log('📱 تم إضافة FCM token للطلب');
      }

      let apiEndpoint;

      if (isLogin) {
        // تسجيل الدخول
        apiEndpoint = '/api/auth/login';
        if (!option) {
          requestData.email = formData.email;
        } else {
          const cleanedPhone = cleanPhoneNumber(formData.phone || '');
          requestData.mobile_number = `+${cleanedPhone}` || '';
        }
      } else {
        // إنشاء حساب جديد
        if (!option) {
          // التسجيل بالإيميل
          apiEndpoint = '/api/register/email';
          requestData.email = formData.email;
        } else {
          // التسجيل بالهاتف
          apiEndpoint = '/api/register/phone';
          requestData.mobile_number = `+${formData.phone}` || '';
        }

        // إضافة حقول التسجيل
        requestData.password_confirmation = formData.confirmPassword;
        requestData.agree_terms = formData.agreeToTerms;

        // حقل name اختياري للـAPI الخارجي
        if (!option && formData.email) {
          requestData.name = formData.email.split('@')[0];
        }
      }

      // إرسال الطلب
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(requestData),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // قراءة الرد
      const responseText = await response.text();
      const data = safeJsonParse(responseText);

      console.log('📊 استجابة API كاملة:', data);

      if (!response.ok || !data.success) {
        const errorMessage = data.message || data.error || 'فشل في العملية';
        toast.error(errorMessage);
        return;
      }

      // ✅ نجاح العملية
      const successMessage = isLogin ? 'تم تسجيل الدخول بنجاح!' : 'تم إنشاء الحساب بنجاح!';
      toast.success(successMessage, {
        duration: 3000,
        id: isLogin ? 'login-success' : 'register-success'
      });

      if (isLogin) {
        // تسجيل الدخول - توجيه حسب حالة المستخدم
        const userData = data.data?.user;
        if (userData) {
          console.log('👤 بيانات المستخدم للتوجيه:', {
            id: userData.id,
            otp: userData.otp,
            user_info: userData.user_info,
            account: userData.account,
            document: userData.document,
            role_name: userData.role_name
          });

          // تحديد مسار التوجيه
          const redirectPath = determineRedirectPath(userData);

          console.log(`🎯 مسار التوجيه النهائي: ${redirectPath}`);

          // حفظ بيانات المستخدم في localStorage للصفحات التالية
          if (redirectPath.startsWith('/register/')) {
            localStorage.setItem('user_id', userData.id.toString());
            localStorage.setItem('user_email', userData.email || '');
            localStorage.setItem('user_phone', userData.mobile_number || '');
            localStorage.setItem('account_type', userData.account || 'null');

            // حفظ حالة التسجيل
            const registrationState = {
              otp_completed: userData.otp,
              user_info_completed: userData.user_info,
              account_type: userData.account,
              document_completed: userData.document,
              step: redirectPath
            };
            localStorage.setItem('registration_state', JSON.stringify(registrationState));
          }

          // تأخير التوجيه قليلاً لرؤية الرسالة
          setTimeout(() => {
            router.push(redirectPath);
          }, 1500);
        } else {
          console.warn('⚠️ لا توجد بيانات مستخدم في الاستجابة');
          setTimeout(() => {
            router.push('/Home');
          }, 1500);
        }
      } else {
        // إنشاء حساب جديد - حفظ userId وتوجيه لـ Step2
        const userId = data.userId || data.user?.id || data.data?.user?.id;

        if (userId) {
          localStorage.setItem('temp_user_id', userId.toString());
          localStorage.setItem('temp_user_email', formData.email || '');
          localStorage.setItem('temp_user_phone', formData.phone || '');
          localStorage.setItem('registration_method', option ? 'phone' : 'email');

          console.log('✅ تم حفظ معرف المستخدم:', userId);

          // توجيه لصفحة التحقق OTP
          setTimeout(() => {
            router.push('/register/verify-otp');
          }, 1500);
        } else {
          // إذا لم يكن هناك userId، نعود لتسجيل الدخول
          toast('يرجى تسجيل الدخول الآن', {
            duration: 3000,
            id: 'please-login',
            icon: 'ℹ️',
          });

          setTimeout(() => {
            setIsLogin(true);
            setFormData({
              email: formData.email,
              phone: formData.phone,
              password: '',
              confirmPassword: '',
              agreeToTerms: false
            });
          }, 2000);
        }
      }
    } catch (error: any) {
      console.error('❌ خطأ في الاتصال:', error);

      let errorMessage = 'حدث خطأ في الاتصال';
      if (error.name === 'AbortError') {
        errorMessage = 'انتهت مهلة الاتصال بالخادم';
      } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
        errorMessage = 'لا يمكن الاتصال بالخادم. تأكد من اتصال الإنترنت.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // إذا كان يجري التحقق من المصادقة
  if (isCheckingAuth) {
    return (
      <section className="Login-setion">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>جاري التحقق من حالة المصادقة...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="Login-setion">
      <img src="/LogeSvg.svg" alt="Logo" className="logo" />

      <div className="choseTheoption">
        <button
          className={option ? "active" : ""}
          onClick={() => setOption(true)}
          type="button"
          disabled={loading}
        >
          رقم الجوال
        </button>
        <button
          className={option ? "" : "active"}
          onClick={() => setOption(false)}
          type="button"
          disabled={loading}
        >
          البريد الإلكتروني
        </button>
      </div>

      <form onSubmit={handleSubmit} className="Formlogin">
        {!option ? (
          <div className="editinput">
            <input
              type="email"
              placeholder="أدخل بريدك الإلكتروني"
              value={formData.email || ''}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
              dir="ltr"
              disabled={loading}
            />
            <span className="eyasicon"><MdEmail /></span>
          </div>
        ) : (
          <div className="editinput">
            <PhoneInput
              country={'sy'}
              enableSearch={false}
              placeholder="رقم الجوال"
              value={formData.phone || ''}
              onChange={(phone) => handleInputChange('phone', phone)}
              inputStyle={{
                width: '100%',
                direction: 'ltr',
                paddingLeft: "60px"
              }}
              buttonStyle={{ direction: 'ltr' }}
              containerClass="phone-input-container"
              inputProps={{
                required: true,
                disabled: loading
              }}
            />
          </div>
        )}

        <div className="editinput">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="أدخل كلمة السر"
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            required
            minLength={6}
            dir="ltr"
            disabled={loading}
          />
          <span
            className="eyasicon"
            onClick={() => !loading && setShowPassword(!showPassword)}
            title={showPassword ? "إخفاء" : "إظهار"}
            style={{ cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {showPassword ? <FaEye /> : <FaEyeSlash />}
          </span>
        </div>

        {/* عرض متطلبات كلمة المرور فقط في حالة إنشاء حساب جديد */}
        {!isLogin && (
          <div className="password-requirements">
            <p className="requirements-title">يجب أن تتألف كلمة المرور من:</p>
            <ul className="requirements-list">
              <li className={passwordRequirements.length ? 'met' : 'not-met'}>
                <span className="requirement-icon">{passwordRequirements.length ? '✓' : '○'}</span>
                <span className="requirement-text">8 خانات على الأقل</span>
              </li>
              <li className={passwordRequirements.uppercase ? 'met' : 'not-met'}>
                <span className="requirement-icon">{passwordRequirements.uppercase ? '✓' : '○'}</span>
                <span className="requirement-text">حرف كبير واحد على الأقل (A-Z)</span>
              </li>
              <li className={passwordRequirements.lowercase ? 'met' : 'not-met'}>
                <span className="requirement-icon">{passwordRequirements.lowercase ? '✓' : '○'}</span>
                <span className="requirement-text">حرف صغير واحد على الأقل (a-z)</span>
              </li>
              <li className={passwordRequirements.number ? 'met' : 'not-met'}>
                <span className="requirement-icon">{passwordRequirements.number ? '✓' : '○'}</span>
                <span className="requirement-text">رقم واحد على الأقل (0-9)</span>
              </li>
              <li className={passwordRequirements.special ? 'met' : 'not-met'}>
                <span className="requirement-icon">{passwordRequirements.special ? '✓' : '○'}</span>
                <span className="requirement-text">رمز خاص واحد على الأقل (!@#$%^&*)</span>
              </li>
            </ul>
          </div>
        )}

        {!isLogin && (
          <>
            <div className="editinput">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="تأكيد كلمة السر"
                value={formData.confirmPassword || ''}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                required
                minLength={6}
                dir="ltr"
                disabled={loading}
              />
              <span
                className="eyasicon"
                onClick={() => !loading && setShowConfirmPassword(!showConfirmPassword)}
                title={showConfirmPassword ? "إخفاء" : "إظهار"}
                style={{ cursor: loading ? 'not-allowed' : 'pointer' }}
              >
                {showConfirmPassword ? <FaEye /> : <FaEyeSlash />}
              </span>
            </div>

            <div className="editinput2 terms-checkbox">
              <span>
                أوافق على <a href="/terms" style={{ textDecoration: "underline" }} target="_blank" rel="noopener noreferrer">الشروط والأحكام</a>
              </span>
              <label htmlFor="terms">
                <input
                  id="terms"
                  type="checkbox"
                  checked={formData.agreeToTerms || false}
                  onChange={(e) => !loading && handleInputChange('agreeToTerms', e.target.checked)}
                  required
                  disabled={loading}
                  style={{ boxShadow: "0px 0px 0px 0px #fff" }}
                />
              </label>
            </div>
          </>
        )}

        {isLogin && (
          <div className="forgot-password">
            <Link href="/forgot-password" className="forgot-password-link">
              هل نسيت كلمة السر ؟
            </Link>
          </div>
        )}

        {showForgotPassword && (
          <ForgotPasswordModalV2
            isOpen={showForgotPassword}
            onClose={() => {
              setShowForgotPassword(false);
            }}
          />
        )}

        <button
          type="submit"
          className="GeneralBoutonClass"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            isLogin ? 'جاري تسجيل الدخول...' : 'جاري إنشاء الحساب...'
          ) : (
            isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'
          )}
        </button>
      </form>

      <p className="descriptionLogin">
        <span>
          {isLogin
            ? " ليس لديك حساب على منصة BAS FAST ؟"
            : "لديك حساب على منصة BAS FAST ؟"
          }
        </span>
        <button
          onClick={() => {
            if (!loading) {
              setIsLogin(!isLogin);
              setFormData({
                email: '',
                phone: '',
                password: '',
                confirmPassword: '',
                agreeToTerms: false
              });
            }
          }}
          type="button"
          className="toggle-form-btn"
          disabled={loading}
        >
          {isLogin ? "إنشاء حساب" : "تسجيل دخول"}
        </button>
      </p>
    </section>
  );
}