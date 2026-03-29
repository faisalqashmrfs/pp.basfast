'use client';

import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import Modal from 'react-modal';
import ResetPasswordOtp from './ResetPasswordOtp';
import NewPasswordModal from './NewPasswordModal';
import './ForgotPasswordModalV2.css';

// إعداد الـ Modal للـ React
Modal.setAppElement('#__next');

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ForgotPasswordModalV2({ isOpen, onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<'email' | 'otp' | 'newPassword'>('email');
  const [contactMethod, setContactMethod] = useState<'email' | 'phone'>('email');
  const [contactInfo, setContactInfo] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [otpCode, setOtpCode] = useState<string>('');

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🔍 handleContactSubmit called');
    setIsSubmitting(true);

    try {
      const isEmail = contactInfo.includes('@');
      const endpoint = '/api/password/email';
      
      let requestData;
      
      if (isEmail) {
        // البريد الإلكتروني
        requestData = { 
          email: contactInfo.trim().toLowerCase() 
        };
      } else {
        // رقم الهاتف - نظفه فقط من المسافات
        let cleanedPhone = contactInfo.trim().replace(/\s+/g, '');
        
        // التحقق من التنسيق الأساسي
        const phoneRegex = /^\+?\d+$/;
        if (!phoneRegex.test(cleanedPhone)) {
          throw new Error('رقم الجوال يجب أن يحتوي على أرقام فقط (يمكن أن يبدأ بعلامة +). مثال: +963987654321');
        }
        
        // التحقق من الطول
        const digitsOnly = cleanedPhone.replace(/\D/g, '');
        if (digitsOnly.length < 8) {
          throw new Error('رقم الجوال قصير جدًا. تأكد من إدخال الرقم كاملًا مع رمز الدولة');
        }
        
        requestData = { 
          mobile_number: cleanedPhone 
        };
      }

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
        // تحسين رسائل الخطأ لرقم الهاتف
        let errorMessage = result.message || 'فشل في إرسال طلب إعادة التعيين';
        
        if (errorMessage.includes('رقم') || errorMessage.includes('phone') || errorMessage.includes('mobile')) {
          errorMessage = `رقم الجوال غير صالح. تأكد من: إدخال الرقم كاملًا مع رمز الدولة\n• التنسيق الصحيح: +963987654321 أو 00963987654321\n• عدم وجود مسافات أو رموز خاصة`;
        }
        
        throw new Error(errorMessage);
      }

      setContactMethod(isEmail ? 'email' : 'phone');
      setStep('otp');
      toast.success(`تم إرسال رمز التحقق ${isEmail ? 'إلى بريدك الإلكتروني' : 'إلى رقم جوالك'}`);

    } catch (error: any) {
      console.error('API Error:', error);
      
      // عرض رسائل متعددة الأسطر إذا كانت موجودة
      if (error.message.includes('\n')) {
        const messages = error.message.split('\n');
        messages.forEach((msg: string, index: number) => {
          if (index === 0) {
          } else {
          }
        });
      }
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
        requestData.email = contactInfo;
      } else {
        requestData.mobile_number = contactInfo;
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

      setOtpCode(code);
      setStep('newPassword');
      toast.success('تم التحقق بنجاح!');

    } catch (error: any) {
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
        requestData.email = contactInfo;
      } else {
        requestData.mobile_number = contactInfo;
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
        throw new Error(result.message || 'فشل في إعادة تعيين كلمة المرور');
      }

      toast.success('تم إعادة تعيين كلمة المرور بنجاح!');
      
      setTimeout(() => {
        onClose();
        // إعادة تعيين الحالة بعد الإغلاق
        setStep('email');
        setContactInfo('');
        setOtpCode('');
      }, 1500);

    } catch (error: any) {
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
        ? { email: contactInfo }
        : { mobile_number: contactInfo };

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
    }
  };

  const formatContactInfo = (info: string): string => {
    if (contactMethod === 'phone') {
      const cleaned = info.replace(/\D/g, '');
      if (cleaned.length === 12) { // مثال: 963987654321
        return `+${cleaned.substring(0, 3)} ${cleaned.substring(3, 6)} ${cleaned.substring(6, 9)} ${cleaned.substring(9)}`;
      } else if (cleaned.length > 6) {
        // عرض فقط الأرقام الأولى والأخيرة للخصوصية
        return `+${cleaned.substring(0, 3)} **** ${cleaned.substring(cleaned.length - 3)}`;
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
          <div className="forgot-password-content" dir="rtl">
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
                    placeholder="example@email.com أو +963987654321"
                    disabled={isSubmitting}
                    required
                    autoFocus
                  />
                  <div className="input-hint">
                    لرقم الجوال: أدخل الرقم كاملًا مع رمز الدولة (مثال: +963987654321 أو 00963987654321)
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

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="modal"
      overlayClassName="overlay"
      shouldCloseOnOverlayClick={true}
      shouldCloseOnEsc={true}
    >
      {renderContent()}
    </Modal>
  );
}