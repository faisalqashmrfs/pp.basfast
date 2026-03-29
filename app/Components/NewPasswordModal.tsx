'use client';

import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

interface NewPasswordModalProps {
  onSubmit: (password: string, confirmPassword: string) => Promise<void>;
  onBack: () => void;
  onClose: () => void;
  isSubmitting?: boolean;
}

export default function NewPasswordModal({
  onSubmit,
  onBack,
  onClose,
  isSubmitting = false,
}: NewPasswordModalProps) {
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  const validatePassword = (): string[] => {
    const errors: string[] = [];
    
    if (!password) {
      errors.push('كلمة المرور مطلوبة');
    } else if (password.length < 6) {
      errors.push('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    }
    
    if (!confirmPassword) {
      errors.push('تأكيد كلمة المرور مطلوب');
    } else if (password !== confirmPassword) {
      errors.push('كلمتا المرور غير متطابقتين');
    }
    
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const errors = validatePassword();
    if (errors.length > 0) {
      errors.forEach(error => toast.error(error));
      return;
    }

    try {
      await onSubmit(password, confirmPassword);
    } catch (error: any) {
      // الخطأ تم معالجته في الدالة الأصلية
    }
  };

  const isPasswordValid = password.length >= 6;
  const isConfirmValid = confirmPassword === password && confirmPassword.length > 0;
  const isFormValid = isPasswordValid && isConfirmValid;

  return (
    <div className="new-password-content">
      <div className="modal-header">
        <h3 className="modal-title">كلمة مرور جديدة</h3>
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
          اختر كلمة مرور جديدة قوية لحسابك
        </p>
        
        <form onSubmit={handleSubmit} className="new-password-form"  style={{direction : "rtl"}}>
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
                className={`form-input ${!isPasswordValid && password.length > 0 ? 'error' : ''}`}
                placeholder="أدخل كلمة المرور الجديدة"
                disabled={isSubmitting}
                minLength={6}
                required
                autoFocus
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isSubmitting}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            <div className={`input-hint ${isPasswordValid ? 'valid' : ''}`}>
              {isPasswordValid ? '✓ 6 أحرف على الأقل' : 'يجب أن تكون 6 أحرف على الأقل'}
            </div>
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
                className={`form-input ${!isConfirmValid && confirmPassword.length > 0 ? 'error' : ''}`}
                placeholder="أعد إدخال كلمة المرور"
                disabled={isSubmitting}
                minLength={6}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isSubmitting}
                aria-label={showConfirmPassword ? "إخفاء تأكيد كلمة المرور" : "إظهار تأكيد كلمة المرور"}
              >
                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            <div className={`input-hint ${isConfirmValid ? 'valid' : ''}`}>
              {isConfirmValid ? '✓ كلمتا المرور متطابقتان' : 'يجب أن تتطابق مع كلمة المرور'}
            </div>
          </div>
          
          <div className="password-strength">
            <div className="strength-title">متطلبات كلمة المرور:</div>
            <ul className="strength-list">
              <li className={password.length >= 6 ? 'valid' : ''}>
                {password.length >= 6 ? '✓' : '○'} 6 أحرف على الأقل
              </li>
              <li className={password.length > 0 ? 'valid' : ''}>
                {password.length > 0 ? '✓' : '○'} غير فارغة
              </li>
              <li className={isConfirmValid ? 'valid' : ''}>
                {isConfirmValid ? '✓' : '○'} كلمتا المرور متطابقتان
              </li>
            </ul>
          </div>
          
          <div className="form-navigation">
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
              disabled={isSubmitting || !isFormValid}
            >
              {isSubmitting ? 'جاري الحفظ...' : 'تعيين كلمة المرور'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}