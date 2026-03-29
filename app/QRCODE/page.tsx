"use client";
import { useEffect, useState } from "react";
import Cookies from 'js-cookie';

export default function Page() {
  const [userData, setUserData] = useState(null);
  const [qrValue, setQrValue] = useState("");

  useEffect(() => {
    // استخراج بيانات المستخدم من الكوكيز
    const userProfileCookie = Cookies.get('user_profile');
    
    if (userProfileCookie) {
      try {
        // فك تشفير الـ URL encoded string
        const decodedData = decodeURIComponent(userProfileCookie);
        // تحويل النص إلى كائن JSON
        const parsedData = JSON.parse(decodedData);
        setUserData(parsedData);
        
        // تعيين قيمة QR code باستخدام رقم الحساب
        if (parsedData.account) {
          setQrValue(parsedData.account);
        }
      } catch (error) {
        console.error("خطأ في تحليل بيانات المستخدم:", error);
      }
    }
  }, []);

  if (!userData) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>جاري تحميل البيانات...</p>
        
        <style jsx>{`
          .loading-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 400px;
            gap: 20px;
          }
          .loading-spinner {
            width: 50px;
            height: 50px;
            border: 5px solid #f3f3f3;
            border-top: 5px solid #4CAF50;
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* بطاقة الملف الشخصي */}
      <div className="profile-card">
        {/* صورة المستخدم */}
        <div className="profile-image-container">
          {userData.photo ? (
            <img 
              src={userData.photo} 
              alt={userData.full_name}
              className="profile-image"
              onError={(e) => {
                const target = e.currentTarget;
                target.src = "/default-avatar.png";
              }}
            />
          ) : (
            <div className="default-avatar">
              {userData.full_name?.charAt(0) || "U"}
            </div>
          )}
        </div>

        {/* معلومات المستخدم */}
        <div className="user-info">
          <h2 className="user-name">{userData.full_name || "اسم المستخدم"}</h2>
          <div className="account-number">
            <span className="account-label">رقم الحساب:</span>
            <span className="account-value">{userData.account}</span>
          </div>
          <div className="user-status">
            <span className={`status-badge ${userData.status?.toLowerCase()}`}>
              {userData.status === "Active" ? "نشط" : userData.status}
            </span>
          </div>
        </div>
      </div>

      {/* قسم QR Code */}
      <div className="qr-section">
        {qrValue ? (
          <div className="qr-container">
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrValue)}`}
              alt={`QR Code للحساب ${userData.account}`}
              className="qr-code"
            />
            <p className="qr-instruction">امسح الرمز للوصول السريع إلى حسابك</p>
          </div>
        ) : (
          <div className="qr-placeholder">
            <span>لا يوجد رقم حساب</span>
          </div>
        )}
      </div>

      {/* معلومات إضافية */}
      <div className="additional-info">
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">البريد الإلكتروني:</span>
            <span className="info-value">{userData.email || "غير متوفر"}</span>
          </div>
          <div className="info-item">
            <span className="info-label">رقم الهاتف:</span>
            <span className="info-value">{userData.mobile_number || "غير متوفر"}</span>
          </div>
          <div className="info-item">
            <span className="info-label">البلد:</span>
            <span className="info-value">{userData.country || "غير متوفر"}</span>
          </div>
          <div className="info-item">
            <span className="info-label">المدينة:</span>
            <span className="info-value">{userData.city || "غير متوفر"}</span>
          </div>
        </div>
      </div>

      <style jsx>{`
        .profile-page {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          direction: rtl;
        }

        .profile-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 20px;
          padding: 30px;
          color: white;
          display: flex;
          align-items: center;
          gap: 30px;
          margin-bottom: 30px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        }

        .profile-image-container {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          overflow: hidden;
          border: 4px solid white;
          box-shadow: 0 5px 15px rgba(0,0,0,0.2);
          background: white;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .profile-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .default-avatar {
          width: 100%;
          height: 100%;
          background: #4CAF50;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 48px;
          font-weight: bold;
        }

        .user-info {
          flex: 1;
        }

        .user-name {
          font-size: 28px;
          margin: 0 0 10px 0;
          font-weight: bold;
          color : white;
        }

        .account-number {
          background: rgba(255,255,255,0.2);
          padding: 10px 15px;
          border-radius: 10px;
          display: inline-block;
          margin-bottom: 15px;
          color : white;
        }

        .account-label {
          font-size: 14px;
          opacity: 0.9;
          margin-left: 10px;
        }

        .account-value {
          font-size: 18px;
          font-weight: bold;
          font-family: monospace;
        }

        .status-badge {
          display: inline-block;
          padding: 5px 15px;
          border-radius: 20px;
          font-size: 14px;
          font-weight: bold;
          text-transform: uppercase;
        }

        .status-badge.active {
          background: #4CAF50;
          color: white;
        }

        .qr-section {
          background: white;
          border-radius: 20px;
          padding: 30px;
          margin-bottom: 30px;
          text-align: center;
          box-shadow: 0 5px 20px rgba(0,0,0,0.05);
        }

        .qr-title {
          font-size: 20px;
          color: #333;
          margin-bottom: 20px;
        }

        .qr-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 15px;
        }

        .qr-code {
          width: 250px;
          height: 250px;
          border-radius: 15px;
          padding: 10px;
          background: white;
          box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }

        .qr-instruction {
          color: #666;
          font-size: 14px;
        }

        .qr-placeholder {
          width: 250px;
          height: 250px;
          margin: 0 auto;
          background: #f5f5f5;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #999;
          font-size: 16px;
        }

        .additional-info {
          background: white;
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 5px 20px rgba(0,0,0,0.05);
        }

        .info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 20px;
        }

        .info-item {
          display: flex;;
          align-items: center;
          gap: 5px;
        }

        .info-label {
          font-size: 14px;
          color: #666;
        }

        .info-value {
          font-size: 16px;
          color: #333;
          font-weight: 500;
        }

        @media (max-width: 750px) {
          .profile-card {
            flex-direction: column;
            text-align: center;
          }
          
          .info-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}