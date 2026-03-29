// app/register/step3/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import useRegisterStore from '@/app/store/register-store';
import "./account-type.css"
import "../register-steps.css"

export default function Step3AccountType() {
  const router = useRouter();
  const { accountType, setAccountType } = useRegisterStore();
  
  const [selectedType, setSelectedType] = useState<'normal' | null>(accountType === 'normal' ? 'normal' : null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // التحقق من أن المستخدم جاء من Step2
    const userId = localStorage.getItem('temp_user_id');
    const identityData = localStorage.getItem('identity_data_submitted');
    
    if (!userId || !identityData) {
      toast.error('يرجى إكمال بيانات الهوية أولاً');
      router.push('/register/step2');
    }

    // إظهار toast عند تحميل الصفحة
    const timer = setTimeout(() => {
      toast.success(
        'سيتم إتاحة إنشاء حساب تجاري قريباً، تابعونا! ✨',
        {
          duration: 5000,
          position: 'top-center',
          icon: '🚀',
          style: {
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#ffffff',
            padding: '16px 24px',
            borderRadius: '12px',
            fontSize: '16px',
            fontWeight: '500',
            boxShadow: '0 10px 25px -5px rgba(16, 185, 129, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            maxWidth: '400px',
            textAlign: 'center',
            direction: 'rtl',
          },
        }
      );
    }, 500); // تأخير بسيط لضمان ظهور الـ toast بعد تحميل الصفحة

    return () => clearTimeout(timer);
  }, [router]);

  // دالة للتعامل مع محاولة النقر على الحساب التجاري
  const handleBusinessAccountClick = () => {
    toast.success(
      ' سنتيح إنشاء حساب تجاري قريباً! ترقبوا الإعلان عن هذه الخدمة المميزة',
      {
        duration: 4000,
        position: 'top-center',
        icon: '✨',
        style: {
          background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
          color: '#ffffff',
          padding: '16px 24px',
          borderRadius: '12px',
          fontSize: '16px',
          fontWeight: '500',
          boxShadow: '0 10px 25px -5px rgba(139, 92, 246, 0.5)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          maxWidth: '450px',
          textAlign: 'center',
          direction: 'rtl',
        },
      }
    );
  };

  const handleTypeSelect = (type: 'normal') => {
    setSelectedType(type);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedType) {
      toast.error('يرجى اختيار نوع الحساب');
      return;
    }

    setIsSubmitting(true);

    try {
      const userId = localStorage.getItem('temp_user_id');
      
      if (!userId) {
        toast.error('لم يتم العثور على بيانات المستخدم');
        router.push('/register');
        return;
      }

      // إرسال نوع الحساب للـ API
      const response = await fetch('/api/create-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: parseInt(userId),
          account_type: selectedType,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.status) {
        throw new Error(result.message || 'فشل في تحديد نوع الحساب');
      }

      // حفظ في الـ Store
      setAccountType(selectedType);
      
      // حفظ في localStorage
      localStorage.setItem('account_type', selectedType);

      // التوجيه للخطوة المناسبة
      toast.success('تم تحديد نوع الحساب بنجاح');
      
      router.push('/register/step4/normal');
      
    } catch (error) {
      console.error('Error saving account type:', error);
      toast.error('حدث خطأ أثناء حفظ نوع الحساب');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push('/register/step2');
  };

  return (
    <div className="form-container" dir="rtl">
      <div className="form-header">
        <h2 className="form-title">اختر نوع حسابك</h2>
        <p className="form-description">
          يرجى اختيار نوع الحساب المناسب لك. هذا الاختيار نهائي ولا يمكن تغييره لاحقاً.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="account-type-selection">
          <div className="account-type-grid">
            {/* الحساب العادي */}
            <div 
              className={`account-type-card ${selectedType === 'normal' ? 'selected' : ''}`}
              onClick={() => handleTypeSelect('normal')}
            >
              <div className="account-type-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              <h3 className="account-type-title">حساب شخصي</h3>
              <p className="account-type-description">
                للاستخدام الشخصي اليومي
              </p>
              <ul className="account-type-features">
                <li>عمليات تحويل واستقبال أساسية</li>
                <li>دفع الفواتير والخدمات</li>
                <li>إدارة الحساب الشخصي</li>
                <li>دعم فني مخصص للأفراد</li>
                <li>حدود تحويل مناسبة للأفراد</li>
              </ul>
              
              {selectedType === 'normal' && (
                <div className="account-type-check">
                  <span className="check-mark">✓</span>
                </div>
              )}
            </div>

            {/* الحساب التجاري - معطل حالياً */}
            <div 
              className="account-type-card disabled"
              onClick={handleBusinessAccountClick}
            >
              <div className="account-type-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
              </div>
              <h3 className="account-type-title">حساب تجاري</h3>
              <p className="account-type-description">
                للشركات والأعمال التجارية
              </p>
              <ul className="account-type-features">
                <li>عمليات تجارية متقدمة</li>
                <li>إدارة حسابات متعددة</li>
                <li>تقارير وتحليلات متقدمة</li>
                <li>دعم فني متخصص للأعمال</li>
                <li>واجهة API للتكامل</li>
                <li>حدود تحويل أعلى</li>
                <li>خدمة عملاء مخصصة</li>
              </ul>
              
              {/* رسالة قريباً */}
              <div className="coming-soon-badge">
                <span>قريباً</span>
              </div>
            </div>
          </div>

          {/* ملاحظات مهمة */}
          <div className="account-type-notes">
            <div className="note-card">
              <h4 className="note-title">ملاحظات مهمة:</h4>
              <ul className="note-list">
                <li>✨ الحساب التجاري سيتاح قريباً مع مميزات متعددة</li>
                <li>🚀 يمكنك الترقية لحساب تجاري لاحقاً من داخل التطبيق</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="form-navigation">
          <button 
            type="button" 
            onClick={handleBack}
            className="btn btn-secondary"
            disabled={isSubmitting}
          >
            رجوع
          </button>
          
          <button 
            type="submit" 
            disabled={!selectedType || isSubmitting}
            className="btn btn-primary"
          >
            {isSubmitting ? 'جاري الحفظ...' : 'التالي'}
          </button>
        </div>
      </form>
    </div>
  );
}