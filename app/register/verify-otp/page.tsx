// /app/register/verify-otp/page.tsx - الإصدار المصحح
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import OtpInput from './components/OtpInput';
import './verify-otp.css';

export default function VerifyOtpPage() {
  const router = useRouter();
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<'email' | 'phone'>('email');
  const [contactInfo, setContactInfo] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [retryCount, setRetryCount] = useState<number>(0);
  const [maxRetries] = useState<number>(3);

  useEffect(() => {
    // الحصول على طريقة التسجيل وبيانات المستخدم من localStorage
    const registrationMethod = localStorage.getItem('registration_method');
    const email = localStorage.getItem('temp_user_email');
    const phone = localStorage.getItem('temp_user_phone');

    if (registrationMethod === 'phone' && phone) {
      setVerificationMethod('phone');
      setContactInfo(phone);
    } else if (email) {
      setVerificationMethod('email');
      setContactInfo(email);
    } else {
      toast.error('بيانات الاتصال غير متوفرة');
      router.push('/login');
    }
  }, [router]);

  const handleOtpComplete = async (otp: string) => {
    if (isVerifying) return;
    
    if (retryCount >= maxRetries) {
      setError('لقد تجاوزت عدد المحاولات المسموح بها. يرجى طلب كود جديد');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      // إعداد البيانات للإرسال حسب طريقة التحقق
      const requestData: any = {
        code: otp,
      };

      if (verificationMethod === 'email') {
        requestData.email = contactInfo;
      } else {
        requestData.mobile_number = contactInfo;
      }

      console.log('📤 إرسال طلب التحقق:', requestData);

      // إرسال طلب التحقق
      const response = await fetch('/api/verify-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setRetryCount(prev => prev + 1);
        throw new Error(result.message || 'كود التحقق غير صحيح');
      }

      // التحقق الناجح
      toast.success('تم التحقق بنجاح!');
      
      // حفظ حالة التحقق
      localStorage.setItem('otp_verified', 'true');
      localStorage.setItem('verification_timestamp', new Date().toISOString());
      
      // الانتقال لـ Step2
      setTimeout(() => {
        router.push('/register/step2');
      }, 1000);

    } catch (error: any) {
      console.error('Verification error:', error);
      
      const attemptsLeft = maxRetries - retryCount - 1;
      const errorMessage = attemptsLeft > 0 
        ? `${error.message}. متبقى ${attemptsLeft} محاولة`
        : error.message;
      
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    try {
      // إعداد البيانات للإرسال
      const requestData: any = {};

      if (verificationMethod === 'email') {
        requestData.email = contactInfo;
      } else {
        requestData.mobile_number = contactInfo;
      }

      console.log('📤 إرسال طلب إعادة الإرسال:', requestData);

      const response = await fetch('/api/resend-code', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'فشل في إعادة إرسال الكود');
      }

      setRetryCount(0);
      setError('');
      toast.success('تم إرسال كود جديد إلى ' + contactInfo);

    } catch (error: any) {
      console.error('Resend error:', error);
      setError(error.message);
      toast.error(error.message);
    }
  };

  const handleBack = () => {
    router.push('/');
  };

  const formatContactInfo = (info: string, method: 'email' | 'phone'): string => {
    if (!info) return '';
    
    if (method === 'phone') {
      // تنسيق رقم الهاتف
      const cleaned = info.replace(/\D/g, '');
      if (cleaned.length === 10) {
        return `+${cleaned.substring(0, 3)} ${cleaned.substring(3, 6)} ${cleaned.substring(6)}`;
      }
      return info;
    }
    
    // تنسيق الإيميل
    const [username, domain] = info.split('@');
    if (username && domain) {
      return `${username.substring(0, 3)}***@${domain}`;
    }
    return info;
  };

  return (
    <div className="form-container">
      <div className="form-header">
        <div className="verification-icon">
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeWidth="2" />
            <polyline points="22 4 12 14.01 9 11.01" strokeWidth="2" />
          </svg>
        </div>
        
        <h2 className="form-title">تحقق من حسابك</h2>
        
        <p className="form-description">
          تم إرسال رمز التحقق إلى 
          <strong className="contact-info">
            {formatContactInfo(contactInfo, verificationMethod)}
          </strong>
        </p>
        
        <p className="form-subdescription">
          أدخل الرمز المكون من 6 أرقام الذي تلقيته
        </p>
      </div>

      <div className="otp-verification-container" >
        <OtpInput
          length={6}
          onComplete={handleOtpComplete}
          disabled={isVerifying}
          loading={isVerifying}
          resendTimer={60}
          onResend={handleResendCode}
        />

        {error && (
          <div className="otp-error-message">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="10" strokeWidth="2" />
              <line x1="12" y1="8" x2="12" y2="12" strokeWidth="2" />
              <line x1="12" y1="16" x2="12.01" y2="16" strokeWidth="2" />
            </svg>
            {error}
          </div>
        )}

        <div className="verification-info"  style={{direction : "rtl"}}>
          <div className="info-card">
            <h4 className="info-title">ملاحظات مهمة:</h4>
            <ul className="info-list">
              <li>لديك 3 محاولات فقط للتحقق</li>
              <li>تأكد من صحة الرقم/الإيميل المدخل</li>
            </ul>
          </div>
        </div>

        <div className="form-navigation">
          <button
            type="button"
            onClick={handleBack}
            className="btn btn-secondary"
            disabled={isVerifying}
          >
            رجوع للتسجيل
          </button>
          
          <div className="verification-stats">
            <span className="stat-item">
              المحاولات: {retryCount}/{maxRetries}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}