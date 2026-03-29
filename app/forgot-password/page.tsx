// /app/forgot-password/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ResetForm from './components/ResetForm';
import VerifyOtp from './components/VerifyOtp';
import NewPassword from './components/NewPassword';
import './forgot-password.css';

type StepType = 'email' | 'otp' | 'password';
type ContactMethodType = 'email' | 'phone';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<StepType>('email');
  const [contactInfo, setContactInfo] = useState<string>('');
  const [contactMethod, setContactMethod] = useState<ContactMethodType>('email');
  const [otpCode, setOtpCode] = useState<string>('');

  const handleEmailSuccess = (info: string, method: ContactMethodType) => {
    setContactInfo(info);
    setContactMethod(method);
    setStep('otp');
  };

  const handleOtpSuccess = (code: string) => {
    setOtpCode(code);
    setStep('password');
  };

  const handlePasswordSuccess = () => {
    router.push('/');
  };

  const handleBackToLogin = () => {
    router.push('/');
  };

  return (
    <div className="forgot-password-page" dir="rtl">
      <div className="container">
        {/* Header */}
        <header className="page-header">
          <button 
            onClick={handleBackToLogin}
            className="back-button"
            aria-label="العودة لتسجيل الدخول"
          >
            ←
          </button>
          <div>
            <h1 className="page-title">استعادة كلمة المرور</h1>
            <p className="page-subtitle">اتبع الخطوات لاستعادة حسابك</p>
          </div>
        </header>

        {/* Steps Indicator */}
        <div className="steps-indicator">
          <div className={`step ${step === 'email' ? 'active' : ''}`}>
            <div className="step-circle">
              <span>1</span>
            </div>
            <p className="step-label">إدخال وسيلة الاتصال</p>
          </div>
          
          <div className="step-connector"></div>
          
          <div className={`step ${step === 'otp' ? 'active' : ''}`}>
            <div className="step-circle">
              <span>2</span>
            </div>
            <p className="step-label"> التحقق برمز الأمان</p>
          </div>
          
          <div className="step-connector"></div>
          
          <div className={`step ${step === 'password' ? 'active' : ''}`}>
            <div className="step-circle">
              <span>3</span>
            </div>
            <p className="step-label">كلمة مرور جديدة</p>
          </div>
        </div>

        {/* Step Content */}
        <div className="step-content">
          {step === 'email' && (
            <ResetForm
              onSuccess={handleEmailSuccess}
              onBack={handleBackToLogin}
            />
          )}

          {step === 'otp' && (
            <VerifyOtp
              contactInfo={contactInfo}
              contactMethod={contactMethod}
              onSuccess={handleOtpSuccess}
              onBack={() => setStep('email')}
              onClose={handleBackToLogin}
            />
          )}

          {step === 'password' && (
            <NewPassword
              contactInfo={contactInfo}
              contactMethod={contactMethod}
              otpCode={otpCode}
              onSuccess={handlePasswordSuccess}
              onBack={() => setStep('otp')}
            />
          )}
        </div>

        {/* Footer */}
        <div className="page-footer">
          <p className="footer-text">
            تذكرت كلمة المرور؟{' '}
            <button 
              onClick={handleBackToLogin} 
              className="link-button"
              type="button"
            >
              العودة لتسجيل الدخول
            </button>
          </p>
          <p className="support-text">
            تحتاج مساعدة؟{' '}
            <a href="mailto:support@example.com" className="support-link">
              تواصل مع الدعم
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}