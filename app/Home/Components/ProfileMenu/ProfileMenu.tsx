// app/homepage/Components/ProfileMenu/ProfileMenu.tsx
"use client"

import { useState } from 'react';
import './ProfileMenu.css';

interface ProfileMenuProps {
  userProfile: {
    full_name: string;
    photo: string;
    account: string;
    email: string;
    mobile_number: string;
    id_number: string;
    city: string;
    country: string;
    date_of_birth: string;
    role_name: string;
    status: string;
  } | null;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

export default function ProfileMenu({ userProfile, onLogout, onClose }: ProfileMenuProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  console.log(userProfile?.status)

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="profile-menu-overlay" onClick={onClose} style={{direction : "rtl"}}>
      <div className="profile-menu-container" onClick={(e) => e.stopPropagation()}>
        {/* زر الإغلاق */}
        <button className="profile-close-button" onClick={onClose} title="إغلاق">
          ✕
        </button>

        {/* صورة البروفايل */}
        <div className="profile-header">
          <img
            src={userProfile?.photo || '/default-avatar.png'}
            alt="صورة البروفايل"
            className="profile-image"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              target.src = '/default-avatar.png';
            }}
          />
          <div className="profile-title">
            <h2>معلومات البروفايل</h2>
            <p>بيانات الحساب الشخصية</p>
          </div>
        </div>

        {/* معلومات المستخدم */}
        <div className="profile-info-section">
          <h3 className="section-title">المعلومات الشخصية</h3>
          
          <div className="info-grid">
            <div className="info-row">
              <span className="info-label">الاسم الكامل:</span>
              <span className="info-value">{userProfile?.full_name || 'غير متوفر'}</span>
            </div>

            <div className="info-row">
              <span className="info-label">رقم الحساب:</span>
              <span className="info-value account-number">
                {userProfile?.account || 'غير متوفر'}
              </span>
            </div>

            <div className="info-row">
              <span className="info-label">البريد الإلكتروني:</span>
              <span className="info-value">{userProfile?.email || 'غير متوفر'}</span>
            </div>

            <div className="info-row">
              <span className="info-label">رقم الهاتف:</span>
              <span className="info-value" dir='ltr'>{userProfile?.mobile_number || 'غير متوفر'}</span>
            </div>

            <div className="info-row">
              <span className="info-label">رقم الهوية:</span>
              <span className="info-value">{userProfile?.id_number || 'غير متوفر'}</span>
            </div>

            <div className="info-row">
              <span className="info-label">المدينة:</span>
              <span className="info-value">{userProfile?.city || 'غير متوفر'}</span>
            </div>

            <div className="info-row">
              <span className="info-label">الدولة:</span>
              <span className="info-value">{userProfile?.country || 'غير متوفر'}</span>
            </div>

            <div className="info-row">
              <span className="info-label">تاريخ الميلاد:</span>
              <span className="info-value">
                {userProfile?.date_of_birth ? formatDate(userProfile.date_of_birth) : 'غير متوفر'}
              </span>
            </div>

            {/* <div className="info-row">
              <span className="info-label">الدور:</span>
              <span className="info-value role-badge">
                {userProfile?.role_name || 'غير متوفر'}
              </span>
            </div> */}

            <div className="info-row">
              <span className="info-label">حالة الحساب:</span>
              <span className={`info-value status-badge ${userProfile?.status?.toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                {userProfile?.status?.toLowerCase() === 'active' ? 'نشط' : 'غير نشط'}
              </span>
            </div>
          </div>
        </div>

        {/* أزرار التحكم */}
        <div className="profile-actions">
          <button
            className="logout-button"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <>
                <span className="spinner-small"></span>
                جاري تسجيل الخروج...
              </>
            ) : (
              <>
                <span className="icon">🚪</span>
                تسجيل الخروج
              </>
            )}
          </button>
        </div>

        {/* تذييل */}
        <div className="profile-footer">
          <p className="security-note">
            <span className="icon">🔒</span>
            جميع البيانات مشفرة وآمنة
          </p>
          <p className="timestamp">
            آخر تحديث: {new Date().toLocaleString('en-SA')}
          </p>
        </div>
      </div>
    </div>
  );
}