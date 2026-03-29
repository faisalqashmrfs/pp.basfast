// /app/components/ForgotPasswordModal.tsx - الإصدار المصحح
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import ResetPasswordOtp from './ResetPasswordOtp';
import NewPasswordModal from './NewPasswordModal';
import './ForgotPasswordModal.css';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ForgotPasswordModal({ isOpen, onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<'email' | 'otp' | 'newPassword'>('email');
  const [contactMethod, setContactMethod] = useState<'email' | 'phone'>('email');
  const [contactInfo, setContactInfo] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [otpCode, setOtpCode] = useState<string>('');
  const [userId, setUserId] = useState<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const modalContainerRef = useRef<HTMLDivElement>(null);

  // إغلاق المودال عند الضغط على Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleEscape);
      
      // منع التمرير خلف المودال
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  // ** التصحيح: إصلاح handleClickOutside **
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      // التحقق إذا كان النقر خارج المودال (على الـ overlay)
      if (
        modalContainerRef.current && 
        !modalContainerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      // استخدام setTimeout للتأكد من إضافة الـ event listener بعد تقديم المودال
      const timer = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 0);
      
      return () => {
        clearTimeout(timer);
        document.removeEventListener('click', handleClickOutside);
      };
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // إعادة تعيين الحالة عند الإغلاق
  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setStep('email');
        setContactMethod('email');
        setContactInfo('');
        setOtpCode('');
        setUserId(null);
      }, 300);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // ** التصحيح: معالج النقر للمحتوى الداخلي **
  const handleModalContentClick = (e: React.MouseEvent) => {
    // منع انتشار النقر للمحتوى الداخلي من إغلاق المودال
    e.stopPropagation();
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!contactInfo.trim()) {
      toast.error('يرجى إدخال البريد الإلكتروني أو رقم الجوال');
      return;
    }

    setIsSubmitting(true);

    try {
      let cleanContactInfo = contactInfo;
      let isEmail = contactInfo.includes('@');
      
      if (!isEmail) {
        cleanContactInfo = contactInfo.replace(/\D/g, '');
        
        if (cleanContactInfo.length < 9) {
          throw new Error('رقم الجوال غير صالح. يجب أن يكون 9 أرقام على الأقل');
        }
      }

      const endpoint = '/api/password/email';
      
      const requestData = isEmail 
        ? { email: cleanContactInfo }
        : { mobile_number: cleanContactInfo };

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
        throw new Error(result.message || 'فشل في إرسال طلب إعادة التعيين');
      }

      setContactMethod(isEmail ? 'email' : 'phone');
      setUserId(result.data?.user_id || null);
      setStep('otp');
      
      toast.success(`تم إرسال رمز التحقق إلى ${contactInfo}`);

    } catch (error: any) {
      console.error('Error:', error);
      toast.error(error.message || 'حدث خطأ أثناء إرسال الطلب');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpComplete = async (code: string) => {
    setIsSubmitting(true);
    
    try {
      const endpoint = '/api/password/code/check';
      
      const requestData: any = {
        code,
      };

      if (contactMethod === 'email') {
        requestData.email = contactInfo.includes('@') ? contactInfo : '';
      } else {
        requestData.mobile_number = contactInfo.replace(/\D/g, '');
      }

      console.log('📤 التحقق من كود OTP:', { ...requestData, code: '***' });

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

      setOtpCode(code);
      setStep('newPassword');
      toast.success('تم التحقق بنجاح! يمكنك الآن تعيين كلمة مرور جديدة');

    } catch (error: any) {
      console.error('OTP Verification Error:', error);
      toast.error(error.message || 'فشل في التحقق من الكود');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordReset = async (password: string, confirmPassword: string) => {
    setIsSubmitting(true);
    
    try {
      const endpoint = '/api/password/reset';
      
      const requestData: any = {
        code: otpCode,
        password,
        confirmation_password: confirmPassword,
      };

      if (contactMethod === 'email') {
        requestData.email = contactInfo.includes('@') ? contactInfo : '';
      } else {
        requestData.mobile_number = contactInfo.replace(/\D/g, '');
      }

      console.log('📤 إعادة تعيين كلمة المرور:', { ...requestData, password: '***', code: '***' });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'فشل في إعادة تعيين كلمة المرور');
      }

      toast.success('تم إعادة تعيين كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول');
      
      setTimeout(() => {
        onClose();
      }, 2000);

    } catch (error: any) {
      console.error('Password Reset Error:', error);
      toast.error(error.message || 'حدث خطأ أثناء تعيين كلمة المرور الجديدة');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step === 'otp') {
      setStep('email');
    } else if (step === 'newPassword') {
      setStep('otp');
    }
  };

  const handleResendCode = async () => {
    try {
      const endpoint = '/api/password/email';
      
      const requestData = contactMethod === 'email' 
        ? { email: contactInfo.includes('@') ? contactInfo : '' }
        : { mobile_number: contactInfo.replace(/\D/g, '') };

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

    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const formatContactInfo = (info: string): string => {
    if (contactMethod === 'phone') {
      const cleaned = info.replace(/\D/g, '');
      if (cleaned.length === 10) {
        return `+${cleaned.substring(0, 3)} ${cleaned.substring(3, 6)} ${cleaned.substring(6)}`;
      }
      return cleaned || info;
    }
    
    const [username, domain] = info.split('@');
    if (username && domain) {
      return `${username.substring(0, 3)}***@${domain}`;
    }
    return info;
  };

  const renderContent = () => {
    switch (step) {
      case 'email':
        return (
          <div 
            className="forgot-password-content"
            onClick={handleModalContentClick} // ** التصحيح هنا **
          >
            <div className="modal-header">
              <h3 className="modal-title">إعادة تعيين كلمة المرور</h3>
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
              <p className="modal-description">
                أدخل البريد الإلكتروني أو رقم الجوال المرتبط بحسابك
              </p>
              
              <form onSubmit={handleContactSubmit} className="reset-form">
                <div className="form-group">
                  <label htmlFor="contactInput" className="form-label">
                    البريد الإلكتروني أو رقم الجوال *
                  </label>
                  <input
                    id="contactInput"
                    type="text"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    className="form-input"
                    placeholder="example@email.com أو 0912345678"
                    disabled={isSubmitting}
                    required
                    autoFocus
                  />
                  <div className="input-hint">
                    {contactInfo.includes('@') 
                      ? 'سيرسل الكود إلى بريدك الإلكتروني' 
                      : contactInfo.match(/\d/)
                        ? 'سيرسل الكود إلى رقم جوالك'
                        : 'أدخل البريد الإلكتروني أو رقم الجوال'}
                  </div>
                </div>
                
                <div className="form-navigation">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn btn-secondary"
                    disabled={isSubmitting}
                  >
                    إلغاء
                  </button>
                  
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSubmitting || !contactInfo.trim()}
                  >
                    {isSubmitting ? 'جاري الإرسال...' : 'التالي'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );

      case 'otp':
        return (
          <ResetPasswordOtp
            contactInfo={contactInfo}
            contactMethod={contactMethod}
            onComplete={handleOtpComplete}
            onBack={handleBack}
            onClose={onClose}
            onResend={handleResendCode}
            isSubmitting={isSubmitting}
          />
        );

      case 'newPassword':
        return (
          <NewPasswordModal
            onSubmit={handlePasswordReset}
            onBack={handleBack}
            onClose={onClose}
            isSubmitting={isSubmitting}
          />
        );

      default:
        return null;
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="modal-overlay"
      ref={modalRef}
    >
      <div 
        className="modal-container" 
        ref={modalContainerRef} // ** المرجع الجديد **
        role="dialog"
        aria-labelledby="modal-title"
        aria-modal="true"
        onClick={handleModalContentClick} // ** التصحيح هنا **
      >
        {renderContent()}
      </div>
    </div>
  );
}