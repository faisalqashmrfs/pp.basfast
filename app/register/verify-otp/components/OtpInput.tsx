// /app/register/verify-otp/components/OtpInput.tsx - الإصدار المصحح
'use client';

import React, { useState, useRef, useEffect, KeyboardEvent, ClipboardEvent, Ref } from 'react';
import { toast } from 'react-hot-toast';
import '../verify-otp.css';

interface OtpInputProps {
  length?: number;
  onComplete: (otp: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
  loading?: boolean;
  resendTimer?: number;
  onResend?: () => Promise<void>;
}

const OtpInput: React.FC<OtpInputProps> = ({
  length = 6,
  onComplete,
  autoFocus = true,
  disabled = false,
  loading = false,
  resendTimer = 60,
  onResend,
}) => {
  const [otp, setOtp] = useState<string[]>(new Array(length).fill(''));
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [resendTime, setResendTime] = useState<number>(resendTimer);
  const [canResend, setCanResend] = useState<boolean>(false);
  
  // 🔴 التصحيح: استخدام useRef مع TypeScript بشكل صحيح
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // إعداد الـ refs
  useEffect(() => {
    inputRefs.current = inputRefs.current.slice(0, length);
  }, [length]);

  // التركيز التلقائي
  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus]);

  // عد تنازلي لإعادة الإرسال
  useEffect(() => {
    let timer: NodeJS.Timeout;
    
    if (resendTime > 0 && !canResend) {
      timer = setInterval(() => {
        setResendTime(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendTime, canResend]);

  const handleChange = (index: number, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    
    if (numericValue) {
      const newOtp = [...otp];
      newOtp[index] = numericValue.charAt(0);
      setOtp(newOtp);

      // الانتقال للخلية التالية
      if (index < length - 1 && numericValue) {
        inputRefs.current[index + 1]?.focus();
        setActiveIndex(index + 1);
      }

      // التحقق من اكتمال الكود
      const combinedOtp = newOtp.join('');
      if (combinedOtp.length === length) {
        onComplete(combinedOtp);
      }
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      
      const newOtp = [...otp];
      
      if (newOtp[index]) {
        // إذا كانت الخلية تحتوي على قيمة، امسحها
        newOtp[index] = '';
        setOtp(newOtp);
      } else if (index > 0) {
        // إذا كانت الخلية فارغة، انتقل للخلية السابقة
        inputRefs.current[index - 1]?.focus();
        setActiveIndex(index - 1);
        
        // امسح الخلية السابقة
        newOtp[index - 1] = '';
        setOtp(newOtp);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
      setActiveIndex(index - 1);
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
      setActiveIndex(index + 1);
    } else if (e.key === 'Delete') {
      e.preventDefault();
      const newOtp = [...otp];
      newOtp[index] = '';
      setOtp(newOtp);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain');
    const numbersOnly = pastedData.replace(/[^0-9]/g, '');

    if (numbersOnly.length === length) {
      const newOtp = numbersOnly.split('').slice(0, length);
      setOtp(newOtp);
      
      // التركيز على الخلية الأخيرة
      inputRefs.current[length - 1]?.focus();
      setActiveIndex(length - 1);
      
      onComplete(newOtp.join(''));
    } else {
      toast.error(`يجب أن يكون الكود ${length} أرقام`);
    }
  };

  const handleFocus = (index: number) => {
    setActiveIndex(index);
  };

  const handleResend = async () => {
    if (!canResend || loading) return;

    try {
      if (onResend) {
        await onResend();
        toast.success('تم إرسال الكود الجديد');
        setResendTime(resendTimer);
        setCanResend(false);
      }
    } catch (error) {
      toast.error('فشل في إعادة إرسال الكود');
    }
  };

  const handleClear = () => {
    setOtp(new Array(length).fill(''));
    inputRefs.current[0]?.focus();
    setActiveIndex(0);
  };

  return (
    <div className="otp-container">
      {/* مدخلات OTP */}
      <div className="otp-inputs-wrapper">
        {otp.map((digit, index) => (
          <div
            key={index}
            className={`otp-digit-container ${activeIndex === index ? 'active' : ''} ${
              disabled ? 'disabled' : ''
            } ${digit ? 'filled' : ''}`}
          >
            <input
              // 🔴 التصحيح: استخدام ref بشكل صحيح
              ref={(el: HTMLInputElement | null) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={() => handleFocus(index)}
              disabled={disabled || loading}
              className="otp-input"
              autoComplete="one-time-code"
            />
            
            {/* المؤشر المتحرك */}
            {activeIndex === index && !loading && (
              <div className="otp-cursor" />
            )}
            
            {/* مؤشر التحميل */}
            {loading && activeIndex === index && (
              <div className="otp-loading">
                <div className="loading-spinner" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* إجراءات OTP */}
      <div className="otp-actions">
        <button
          type="button"
          onClick={handleClear}
          className="otp-action-btn clear-btn"
          disabled={loading || disabled}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
          مسح الكود
        </button>

        {onResend && (
          <button
            type="button"
            onClick={handleResend}
            className={`otp-action-btn resend-btn ${!canResend ? 'disabled' : ''}`}
            disabled={!canResend || loading}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            {canResend ? 'إعادة إرسال' : `إعادة إرسال (${resendTime}ث)`}
          </button>
        )}
      </div>
    </div>
  );
};

export default OtpInput;