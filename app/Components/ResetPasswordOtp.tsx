// /app/components/ResetPasswordOtp.tsx
'use client';

import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import OtpInput from '../register/verify-otp/components/OtpInput';

interface ResetPasswordOtpProps {
  contactInfo: string;
  contactMethod: 'email' | 'phone';
  onComplete: (code: string) => Promise<void>;
  onBack: () => void;
  onClose: () => void;
  onResend: () => Promise<void>;
  isSubmitting?: boolean;
}

export default function ResetPasswordOtp({
  contactInfo,
  contactMethod,
  onComplete,
  onBack,
  onClose,
  onResend,
  isSubmitting = false,
}: ResetPasswordOtpProps) {
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  const handleOtpComplete = async (code: string) => {
    setIsVerifying(true);
    try {
      await onComplete(code);
    } catch (error) {
      // الخطأ تم معالجته في الدالة الأصلية
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    try {
      await onResend();
    } catch (error) {
      // الخطأ تم معالجته في الدالة الأصلية
    }
  };

  const formatContactInfo = (info: string): string => {
    if (contactMethod === 'phone') {
      const cleaned = info.replace(/\D/g, '');
      if (cleaned.length === 10) {
        return `+${cleaned.substring(0, 3)} ${cleaned.substring(3, 6)} ${cleaned.substring(6)}`;
      } else if (cleaned.length === 9) {
        return `+963 ${cleaned.substring(0, 3)} ${cleaned.substring(3, 6)}`;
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
    <div className="reset-otp-content">
      <div className="modal-header">
        <h3 className="modal-title">التحقق من الهوية</h3>
        <button 
          type="button" 
          className="modal-close" 
          onClick={onClose}
          aria-label="إغلاق"
        >
          ×
        </button>
      </div>
      
      <div className="modal-body">
        <div className="verification-info">
          <p className="verification-text">
            تم إرسال رمز التحقق إلى:
          </p>
          <p className="contact-info-display">
            <strong>{formatContactInfo(contactInfo)}</strong>
          </p>
          <p className="verification-hint">
            أدخل الرمز المكون من 6 أرقام
          </p>
        </div>

        <div className="otp-section">
          <OtpInput
            length={6}
            onComplete={handleOtpComplete}
            disabled={isVerifying || isSubmitting}
            loading={isVerifying}
            resendTimer={60}
            onResend={handleResendCode}
          />
        </div>

        <div className="verification-tips">
          <p className="tip-title">ملاحظات:</p>
          <ul className="tip-list">
            <li>الكود صالح لمدة 10 دقائق</li>
            <li>يمكنك طلب كود جديد بعد 60 ثانية</li>
            <li>قد يستغرق وصول الكود دقيقة أو دقيقتين</li>
          </ul>
        </div>

        <div className="form-navigation">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-secondary"
            disabled={isVerifying || isSubmitting}
          >
            رجوع
          </button>
          
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
            disabled={isVerifying || isSubmitting}
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}