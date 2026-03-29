// /app/forgot-password/components/ResetForm.tsx
'use client';

import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/bootstrap.css';

interface ResetFormProps {
  onSuccess: (contactInfo: string, method: 'email' | 'phone') => void;
  onBack: () => void;
}

export default function ResetForm({ onSuccess, onBack }: ResetFormProps) {
  const [contactMethod, setContactMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    const cleanedPhone = phone.replace(/\D/g, '');
    return cleanedPhone.length >= 9;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (contactMethod === 'email') {
      if (!email.trim()) {
        toast.error('يرجى إدخال البريد الإلكتروني');
        return;
      }

      if (!validateEmail(email)) {
        toast.error('يرجى إدخال بريد إلكتروني صحيح');
        return;
      }
    } else {
      if (!phone.trim()) {
        toast.error('يرجى إدخال رقم الجوال');
        return;
      }

      if (!validatePhone(phone)) {
        toast.error('يرجى إدخال رقم جوال صحيح (9 أرقام على الأقل)');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const endpoint = '/api/password/email';
      const requestData = contactMethod === 'email' 
        ? { email: email.trim().toLowerCase() }
        : { mobile_number: `+${phone.replace(/\D/g, '')}` };

      console.log('📤 إرسال طلب إعادة تعيين:', requestData);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const errorMessage = result.message || 'فشل في إرسال طلب إعادة التعيين';
        
        if (errorMessage.includes('رقم') || errorMessage.includes('phone') || errorMessage.includes('mobile')) {
          toast.error(`رقم الجوال غير صالح. تأكد من إدخال الرقم كاملًا مع رمز الدولة`);
        } else {
          toast.error(errorMessage);
        }
        
        throw new Error(errorMessage);
      }

      // إرسال البيانات للخطوة التالية
      onSuccess(
        contactMethod === 'email' ? email.trim().toLowerCase() : phone,
        contactMethod
      );

      toast.success(`تم إرسال رمز التحقق ${contactMethod === 'email' ? 'إلى بريدك الإلكتروني' : 'إلى رقم جوالك'}`);

    } catch (error: any) {
      console.error('API Error:', error);
      
      if (error.message.includes('\n')) {
        const messages = error.message.split('\n');
        messages.forEach((msg: string, index: number) => {
          if (index === 0) {
            toast.error(msg);
          } else {
            setTimeout(() => toast.error(msg, { duration: 4000 }), index * 100);
          }
        });
      } else if (error.message) {
        toast.error(error.message);
      } else {
        toast.error('حدث خطأ أثناء الاتصال بالخادم');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatHint = (): string => {
    return contactMethod === 'email' 
      ? 'أدخل البريد الإلكتروني المرتبط بحسابك'
      : 'رقم الجوال: أدخل الرقم كاملًا مع رمز الدولة (مثال: 963987654321+)';
  };

  return (
    <div className="reset-form-container">
      <div className="form-header">
        <h2 className="form-title">أدخل وسيلة الاتصال</h2>
        <p className="form-description">
          أدخل البريد الإلكتروني أو رقم الجوال المرتبط بحسابك
        </p>
      </div>

      <div className="method-selector">
        <button
          type="button"
          className={`method-button ${contactMethod === 'email' ? 'active' : ''}`}
          onClick={() => setContactMethod('email')}
          disabled={isSubmitting}
        >
          <span className="method-icon">📧</span>
          <span className="method-label">البريد الإلكتروني</span>
        </button>
        
        <button
          type="button"
          className={`method-button ${contactMethod === 'phone' ? 'active' : ''}`}
          onClick={() => setContactMethod('phone')}
          disabled={isSubmitting}
        >
          <span className="method-icon">📱</span>
          <span className="method-label">رقم الجوال</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="reset-form" dir="rtl">
        <div className="form-group">
          {contactMethod === 'email' ? (
            <>
              <label htmlFor="email" className="form-label">
                البريد الإلكتروني *
              </label>
              <input
                dir='ltr'
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                placeholder="example@email.com"
                disabled={isSubmitting}
                required
                autoFocus
              />
            </>
          ) : (
            <>
              <label htmlFor="phone" className="form-label">
                رقم الجوال *
              </label>
              <PhoneInput
              
                country={'sy'}
                enableSearch={true}
                searchPlaceholder="ابحث عن الدولة"
                placeholder="رقم الجوال"
                value={phone}
                onChange={(phone) => setPhone(phone)}
                inputStyle={{
                  width: '100%',
                  direction: 'ltr',
                  paddingRight: '50px',
                  height: '48px',
                  
                }}
                buttonStyle={{ 
                  direction: 'ltr',
                  background: '#f9fafb',
                  border: '1px solid #d1d5db'
                }}
                containerClass="phone-input-container"
                inputProps={{
                  required: true,
                  disabled: isSubmitting,
                  id: 'phone'
                }}
              />
            </>
          )}
          
          <div className="input-hint">
            {formatHint()}
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-secondary"
            disabled={isSubmitting}
          >
            إلغاء
          </button>
          
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting || 
              (contactMethod === 'email' ? !email.trim() : !phone.trim())}
          >
            {isSubmitting ? (
              <>
                <span className="spinner"></span>
                جاري الإرسال...
              </>
            ) : (
              'التالي'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}