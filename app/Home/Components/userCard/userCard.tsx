"use client"

import { useState, useEffect } from 'react';
import './userCard.css';

interface UserProfile {
  // معلومات الحساب
  account?: string;
  account_type?: string;

  user_id?: number;
  email?: string;
  mobile_number?: string;
  status?: string;
  role_name?: string;

  full_name?: string;
  full_name_en?: string | null;
  id_number?: string;
  photo?: string;
  date_of_birth?: string;

  city?: string;
  country?: string;
  address?: string;

  front_card_image?: string;
  back_card_image?: string | null;
  expected_photo?: string;

  mother_name?: string;
  expected_dollar?: number;
  expected_syp?: number;
  document_type?: string;

  wallets?: Array<{
    id: number;
    coin_name: string;
    amount: string;
    country_flag: string;
  }>;
}

interface UserCardProps {
  user?: UserProfile | null;
  onUpdateProfile?: (updatedProfile: Partial<UserProfile>) => void;
}

export default function UserCard({ user, onUpdateProfile }: UserCardProps) {
  const [totalBalance, setTotalBalance] = useState<string>('0.00');
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<Partial<UserProfile>>({});
  const [qrValue, setQrValue] = useState<string>('');

  useEffect(() => {
    if (user?.wallets) {
      const total = user.wallets.reduce((sum, wallet) => {
        return sum + parseFloat(wallet.amount);
      }, 0);
      setTotalBalance(total.toFixed(2));
    }
  }, [user]);

  useEffect(() => {
    // إنشاء QR code بناءً على رقم الحساب
    if (user?.account) {
      setQrValue(user.account);
    }
  }, [user]);

  const userPhoto = user?.photo || '/default-avatar.png';
  const userStatus = user?.status || 'غير معروف';
  const userFullName = user?.full_name || 'مستخدم غير معروف';
  const userEmail = user?.email || 'لا يوجد بريد إلكتروني';
  const userPhone = user?.mobile_number || 'لا يوجد رقم هاتف';
  const userAccount = user?.account || 'غير متوفر';
  const userAccountType = user?.account_type || 'غير معروف';
  const userCity = user?.city || 'غير محدد';
  const userCountry = user?.country || 'غير محدد';
  const userAddress = user?.address || 'غير محدد';

  return (
    <div className='userInformation' dir='rtl'>
      <div className="user-header">
        <div className="user-info-main">
          <div className="user-details">
            <h2 className="user-name">{userFullName}</h2>
            <p className="user-account">{userAccount}</p>
          </div>
          <img className='avatar-container' src={userPhoto} alt={userFullName} />
        </div>
      </div>
    </div>
  );
}

{/*  */}