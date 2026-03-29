// /app/forgot-password/components/NewPassword.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

interface NewPasswordProps {
  contactInfo: string;
  contactMethod: 'email' | 'phone';
  otpCode: string;
  onSuccess: () => void;
  onBack: () => void;
}

interface PasswordValidation {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'medium' | 'strong';
}

interface PasswordRequirements {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
}

export default function NewPassword({ 
  contactInfo, 
  contactMethod, 
  otpCode, 
  onSuccess, 
  onBack 
}: NewPasswordProps) {
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  
  // حالة متطلبات كلمة المرور
  const [requirements, setRequirements] = useState<PasswordRequirements>({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  // تحديث متطلبات كلمة المرور عند تغيير كلمة المرور
  useEffect(() => {
    setRequirements({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    });
  }, [password]);

  const validatePassword = (): PasswordValidation => {
    const errors: string[] = [];
    let strength: 'weak' | 'medium' | 'strong' = 'weak';

    if (!password) {
      errors.push('كلمة المرور مطلوبة');
    } else {
      // التحقق من جميع المتطلبات
      const hasLength = password.length >= 8;
      const hasUpperCase = /[A-Z]/.test(password);
      const hasLowerCase = /[a-z]/.test(password);
      const hasNumbers = /\d/.test(password);
      const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

      if (!hasLength) {
        errors.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      }

      if (!hasUpperCase) {
        errors.push('يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل');
      }

      if (!hasLowerCase) {
        errors.push('يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل');
      }

      if (!hasNumbers) {
        errors.push('يجب أن تحتوي كلمة المرور على رقم واحد على الأقل');
      }

      if (!hasSpecialChars) {
        errors.push('يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل (!@#$%^&*)');
      }

      // حساب القوة بناءً على عدد المتطلبات المحققة
      let score = 0;
      if (hasLength) score++;
      if (hasUpperCase) score++;
      if (hasLowerCase) score++;
      if (hasNumbers) score++;
      if (hasSpecialChars) score++;

      if (score >= 5) strength = 'strong';
      else if (score >= 3) strength = 'medium';
      else strength = 'weak';
    }

    if (!confirmPassword) {
      errors.push('تأكيد كلمة المرور مطلوب');
    } else if (password !== confirmPassword) {
      errors.push('كلمتا المرور غير متطابقتين');
    }

    return {
      isValid: errors.length === 0 && 
               requirements.length && 
               requirements.uppercase && 
               requirements.lowercase && 
               requirements.number && 
               requirements.special && 
               password === confirmPassword,
      errors,
      strength
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validation = validatePassword();
    
    if (validation.errors.length > 0) {
      validation.errors.forEach(error => toast.error(error));
      return;
    }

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

      toast.success('تم إعادة تعيين كلمة المرور بنجاح!', {
        duration: 4000,
        icon: '✅'
      });
      
      // تأخير قليل قبل الانتقال
      setTimeout(() => {
        onSuccess();
      }, 1500);

    } catch (error: any) {
      toast.error(error.message || 'حدث خطأ أثناء تعيين كلمة المرور الجديدة', {
        duration: 4000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const validation = validatePassword();
  const passwordStrength = validation.strength;

  const getStrengthColor = () => {
    switch (passwordStrength) {
      case 'weak': return '#ef4444';
      case 'medium': return '#f59e0b';
      case 'strong': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getStrengthText = () => {
    switch (passwordStrength) {
      case 'weak': return 'ضعيفة';
      case 'medium': return 'متوسطة';
      case 'strong': return 'قوية';
      default: return '';
    }
  };

  // حساب عدد المتطلبات المحققة
  const metRequirementsCount = Object.values(requirements).filter(Boolean).length;
  const totalRequirements = 5;

  return (
    <div className="new-password-container">
      <div className="form-header">
        <h2 className="form-title">كلمة مرور جديدة</h2>
        <p className="form-description">
          اختر كلمة مرور جديدة قوية لحسابك
        </p>
      </div>

      <form onSubmit={handleSubmit} className="new-password-form" dir="rtl">
        <div className="form-group">
          <label htmlFor="newPassword" className="form-label">
            كلمة المرور الجديدة *
          </label>
          <div className="password-input-wrapper">
            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`form-input ${password.length > 0 && validation.errors.length > 0 ? 'error' : ''}`}
              placeholder="أدخل كلمة المرور الجديدة"
              disabled={isSubmitting}
              minLength={8}
              required
              autoFocus
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isSubmitting}
              aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              tabIndex={-1}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
          
          {password.length > 0 && (
            <div className="password-strength-indicator">
              <div className="strength-bar">
                <div 
                  className="strength-fill"
                  style={{
                    width: `${(metRequirementsCount / totalRequirements) * 100}%`,
                    backgroundColor: getStrengthColor()
                  }}
                ></div>
              </div>
              <div className="strength-text" style={{ color: getStrengthColor() }}>
                قوة الكلمة: {getStrengthText()} ({metRequirementsCount}/{totalRequirements})
              </div>
            </div>
          )}
        </div>
        
        <div className="form-group">
          <label htmlFor="confirmPassword" className="form-label">
            تأكيد كلمة المرور *
          </label>
          <div className="password-input-wrapper">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`form-input ${confirmPassword.length > 0 && password !== confirmPassword ? 'error' : ''}`}
              placeholder="أعد إدخال كلمة المرور"
              disabled={isSubmitting}
              minLength={8}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={isSubmitting}
              aria-label={showConfirmPassword ? "إخفاء تأكيد كلمة المرور" : "إظهار تأكيد كلمة المرور"}
              tabIndex={-1}
            >
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
          
          {confirmPassword.length > 0 && password !== confirmPassword && (
            <div className="input-hint error">
              ⚠️ كلمتا المرور غير متطابقتين
            </div>
          )}
          
          {confirmPassword.length > 0 && password === confirmPassword && (
            <div className="input-hint success">
              ✓ كلمتا المرور متطابقتان
            </div>
          )}
        </div>

        <div className="password-requirements">
          <h4 className="requirements-title">متطلبات كلمة المرور:</h4>
          <ul className="requirements-list">
            <li className={requirements.length ? 'met' : 'not-met'}>
              <span className="requirement-icon">{requirements.length ? '✓' : '○'}</span>
              <span className="requirement-text">8 أحرف على الأقل</span>
            </li>
            <li className={requirements.uppercase ? 'met' : 'not-met'}>
              <span className="requirement-icon">{requirements.uppercase ? '✓' : '○'}</span>
              <span className="requirement-text">حرف كبير واحد على الأقل (A-Z)</span>
            </li>
            <li className={requirements.lowercase ? 'met' : 'not-met'}>
              <span className="requirement-icon">{requirements.lowercase ? '✓' : '○'}</span>
              <span className="requirement-text">حرف صغير واحد على الأقل (a-z)</span>
            </li>
            <li className={requirements.number ? 'met' : 'not-met'}>
              <span className="requirement-icon">{requirements.number ? '✓' : '○'}</span>
              <span className="requirement-text">رقم واحد على الأقل (0-9)</span>
            </li>
            <li className={requirements.special ? 'met' : 'not-met'}>
              <span className="requirement-icon">{requirements.special ? '✓' : '○'}</span>
              <span className="requirement-text">رمز خاص واحد على الأقل (!@#$%^&*)</span>
            </li>
          </ul>
        </div>

        <div className="form-actions">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-secondary"
            disabled={isSubmitting}
          >
            رجوع
          </button>
          
          <button
            type="submit"
            className="btn btn-success"
            disabled={isSubmitting || !validation.isValid}
          >
            {isSubmitting ? (
              <>
                <span className="spinner"></span>
                جاري الحفظ...
              </>
            ) : (
              'تعيين كلمة المرور'
            )}
          </button>
        </div>
      </form>

      <div className="security-note">
        <div className="security-icon">🔒</div>
        <div className="security-content">
          <h4>نصيحة أمنية</h4>
          <p>استخدم كلمة مرور مختلفة عن تلك المستخدمة في حسابات أخرى. تجنب استخدام المعلومات الشخصية مثل تاريخ الميلاد أو الأسماء.</p>
        </div>
      </div>
    </div>
  );
}