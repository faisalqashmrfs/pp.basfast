// /app/forgot-password/components/VerifyOtp.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';

interface VerifyOtpProps {
  contactInfo: string;
  contactMethod: 'email' | 'phone';
  onSuccess: (code: string) => void;
  onBack: () => void;
  onClose: () => void;
}

interface OtpInputProps {
  length: number;
  onComplete: (code: string) => void;
  disabled?: boolean;
}

function OtpInput({ length = 6, onComplete, disabled = false }: OtpInputProps) {
  const [otp, setOtp] = useState<string[]>(Array(length).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    // Initialize refs array
    inputRefs.current = inputRefs.current.slice(0, length);
    
    if (inputRefs.current[0]) {
      inputRefs.current[0]?.focus();
    }
  }, [length]);

  const setInputRef = (index: number) => (el: HTMLInputElement | null) => {
    inputRefs.current[index] = el;
  };

  const handleChange = (index: number, value: string) => {
    if (disabled) return;
    
    // السماح فقط بالأرقام
    if (!/^\d*$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // الانتقال للحقل التالي
    if (value && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // التحقق من اكتمال الكود
    const code = newOtp.join('');
    if (code.length === length) {
      onComplete(code);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    
    // السماح بالتحكم في النسخ واللصق
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    
    if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    const pastedDigits = pastedData.replace(/\D/g, '').slice(0, length);
    
    if (pastedDigits.length === length) {
      const newOtp = pastedDigits.split('');
      setOtp(newOtp);
      
      // التركيز على الحقل الأخير
      inputRefs.current[length - 1]?.focus();
      
      // إرسال الكود
      onComplete(pastedDigits);
    }
  };

  return (
    <div className="otp-container" onPaste={handlePaste} dir='ltr'>
      <div className="otp-inputs">
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={setInputRef(index)}
            type="text"
            inputMode="numeric"
            pattern="\d*"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onFocus={(e) => e.target.select()}
            className="otp-input"
            disabled={disabled}
            autoComplete="one-time-code"
            aria-label={`رقم التحقق ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function VerifyOtp({ 
  contactInfo, 
  contactMethod, 
  onSuccess, 
  onBack, 
  onClose 
}: VerifyOtpProps) {
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [resendTimer, setResendTimer] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);

  // مؤقت لإعادة الإرسال
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendTimer]);

  const handleOtpComplete = async (code: string) => {
    setIsVerifying(true);
    
    try {
      const endpoint = '/api/password/code/check';
      
      const requestData: any = {
        code,
      };

      if (contactMethod === 'email') {
        requestData.email = contactInfo;
      } else {
        requestData.mobile_number = `+${contactInfo.replace(/\D/g, '')}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'كود التحقق غير صحيح');
      }

      onSuccess(code);
      toast.success('تم التحقق بنجاح!');

    } catch (error: any) {
      toast.error(error.message || 'فشل في التحقق من الكود');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend) return;
    
    try {
      const endpoint = '/api/password/email';
      
      const requestData = contactMethod === 'email' 
        ? { email: contactInfo }
        : { mobile_number: `+${contactInfo.replace(/\D/g, '')}` };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'فشل في إعادة إرسال الكود');
      }

      toast.success('تم إرسال كود جديد');
      setResendTimer(60);
      setCanResend(false);

    } catch (error: any) {
      toast.error(error.message || 'حدث خطأ أثناء إعادة الإرسال');
    }
  };

  const formatContactInfo = (info: string): string => {
    if (contactMethod === 'phone') {
      const cleaned = info.replace(/\D/g, '');
      if (cleaned.length >= 9) {
        // إخفاء الأرقام الوسطى للخصوصية
        const visibleStart = cleaned.substring(0, 4);
        const visibleEnd = cleaned.substring(cleaned.length - 3);
        return `+${visibleStart} **** ${visibleEnd}`;
      }
      return cleaned || info;
    }
    
    const [username, domain] = info.split('@');
    if (username && domain) {
      return `${username.substring(0, 3)}***@${domain}`;
    }
    return info;
  };

  return (
    <div className="verify-otp-container">
      <div className="form-header">
        <h2 className="form-title">التحقق من الهوية</h2>
        <p className="form-description">
          تم إرسال رمز التحقق إلى:
        </p>
        <div className="contact-display">
          <div className="contact-icon">
            {contactMethod === 'email' ? '📧' : '📱'}
          </div>
          <div className="contact-info">
            <p className="contact-method">
              {contactMethod === 'email' ? 'البريد الإلكتروني' : 'رقم الجوال'}
            </p>
            <p className="contact-value" dir='ltr'>
              {formatContactInfo(contactInfo)}
            </p>
          </div>
        </div>
      </div>

      <div className="otp-section">
        <p className="otp-instruction">أدخل الرمز المكون من 6 أرقام</p>
        
        <OtpInput
          length={6}
          onComplete={handleOtpComplete}
          disabled={isVerifying}
        />

        {isVerifying && (
          <div className="verifying-overlay">
            <div className="spinner"></div>
            <p>جاري التحقق...</p>
          </div>
        )}
      </div>

      <div className="resend-section">
        <p className="resend-text">
          لم تستلم الرمز؟{' '}
          {canResend ? (
            <button
              type="button"
              onClick={handleResendCode}
              className="resend-button"
              disabled={isVerifying}
            >
              إعادة إرسال الرمز
            </button>
          ) : (
            <span className="resend-timer">
              يمكنك إعادة الإرسال بعد {resendTimer} ثانية
            </span>
          )}
        </p>
      </div>

      <div className="verification-tips">
        <div className="tips-header">
          <span className="tips-icon">💡</span>
          <h3 className="tips-title">ملاحظات هامة</h3>
        </div>
        <ul className="tips-list">
          <li>• الرمز صالح لمدة <strong>10 دقائق</strong></li>
          <li>• تأكد من فحص مجلد البريد العشوائي (Spam)</li>
          <li>• قد يستغرق وصول الرمز 1-2 دقائق</li>
          <li>• تأكد من إدخال الرقم أو البريد بشكل صحيح</li>
        </ul>
      </div>

      <div className="form-actions">
        <button
          type="button"
          onClick={onBack}
          className="btn btn-secondary"
          disabled={isVerifying}
        >
          رجوع
        </button>
        
        <button
          type="button"
          onClick={onClose}
          className="btn btn-outline"
          disabled={isVerifying}
        >
          إلغاء العملية
        </button>
      </div>
    </div>
  );
}