// app/register/success/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import './success-page.css';

export default function SuccessPage() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    // تنظيف كافة البيانات
    const cleanupData = () => {
      // تنظيف localStorage
      const localStorageKeys = [
        'temp_user_id',
        'temp_user_email',
        'temp_user_phone',
        'identity_data_submitted',
        'account_type',
        'normal_account_submitted',
        'business_account_submitted',
        'document_verification_id',
        'business_account_id',
        'registration_step',
        'user_data'
      ];

      localStorageKeys.forEach(key => localStorage.removeItem(key));
      
      // تنظيف sessionStorage
      sessionStorage.clear();
      
      // تنظيف cookies المتعلقة بالتسجيل
      document.cookie.split(";").forEach(cookie => {
        const name = cookie.split("=")[0].trim();
        if (name.includes('register') || name.includes('temp')) {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        }
      });
    };

    cleanupData();

    // التحويل التلقائي بعد العد التنازلي
    const countdownTimer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownTimer);
          router.push('/');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownTimer);
  }, [router]);

  const handleGoToHome = () => {
    router.push('/');
  };

  return (
    <div className="success-page-container">
      <div className="success-card">
        <div className="success-icon">
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            width="80" 
            height="80" 
            viewBox="0 0 24 24" 
            fill="#10b981"
          >
            <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm-1.959 17l-4.5-4.319 1.395-1.435 3.08 2.937 7.021-7.183 1.422 1.409-8.418 8.591z"/>
          </svg>
        </div>

        <h1 className="success-title">تم التسجيل بنجاح!</h1>
        
        <div className="success-message">
          <p>شكراً لك على اختيار منصتنا</p>
          <p>سيتم مراجعة طلبك وتفعيل حسابك قريباً</p>
        </div>

        <button
          onClick={handleGoToHome}
          className="home-button"
        >
          العودة للرئيسية ({countdown})
        </button>

        <p className="countdown-text">
          جاري تحويلك للصفحة الرئيسية...
        </p>
      </div>
    </div>
  );
}