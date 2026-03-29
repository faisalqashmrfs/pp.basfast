// app/homepage/components/AccountStatusModal/AccountStatusModal.tsx
"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import './AccountStatusModal.css'

interface AccountStatusModalProps {
  status: string;
  isOpen: boolean;
  onClose?: () => void;
}

export default function AccountStatusModal({ 
  status, 
  isOpen, 
  onClose 
}: AccountStatusModalProps) {
  const router = useRouter();
  const [countdown, setCountdown] = useState(5);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // الحصول على بيانات الرسالة بناءً على الحالة
  const getStatusDetails = () => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return {
          title: 'الحساب قيد المراجعة',
          message: 'جاري التحقق من دقة المعلومات يرجى الانتظار مدة أقصاها 24 ساعة',
          icon: '⏳',
          color: '#FFA500',
          bgColor: '#FFF7E6'
        };
      case 'blocked':
        return {
          title: 'الحساب موقوف',
          message: 'تم ايقاف حسابك مؤقتا يرجى مراجعة أقرب مركز خدمة',
          icon: '🚫',
          color: '#FF4757',
          bgColor: '#FFEFF1'
        };
      case 'waiting':
        return {
          title: 'معلومات غير مكتملة',
          message: 'هناك خلل في المعلومات يرجى مراجعة أقرب مركز خدمة',
          icon: '⚠️',
          color: '#FFA500',
          bgColor: '#FFF7E6'
        };
      default:
        return {
          title: 'حالة غير معروفة',
          message: 'يرجى الاتصال بالدعم الفني',
          icon: '❓',
          color: '#747D8C',
          bgColor: '#F1F2F6'
        };
    }
  };

  // بدء العد التنازلي للتحويل
  useEffect(() => {
    if (isOpen && status?.toLowerCase() !== 'active') {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsRedirecting(true);
            setTimeout(() => {
              router.push('/');
            }, 1000);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [isOpen, status, router]);

  // إذا كانت الحالة Active، لا نعرض أي شيء
  if (status?.toLowerCase() === 'active' || !isOpen) {
    return null;
  }

  const statusDetails = getStatusDetails();

  return (
    <>
      {/* طبقة الضبابية */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(5px)',
        zIndex: 9999,
        animation: 'fadeIn 0.3s ease-out'
      }} />
      
      {/* نافذة الحالة */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10000,
        padding: '20px'
      }}>
        <div style={{
          maxWidth: '500px',
          width: '100%',
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          overflow: 'hidden',
          animation: 'modalAppear 0.4s ease-out',
          borderLeft: `5px solid ${statusDetails.color}`,
          backgroundColor: statusDetails.bgColor
        }}>
          {/* رأس النافذة */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: '24px',
            gap: '16px'
          }}>
            <div style={{
              fontSize: '40px',
              width: '60px',
              height: '60px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'white',
              borderRadius: '50%',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              color: statusDetails.color
            }}>
              {statusDetails.icon}
            </div>
            <h3 style={{
              margin: 0,
              fontSize: '24px',
              fontWeight: 700,
              color: '#2D3436',
              flex: 1
            }}>
              {statusDetails.title}
            </h3>
          </div>

          {/* محتوى النافذة */}
          <div style={{ padding: '0 24px 24px' }}>
            <p style={{
              margin: '0 0 32px',
              fontSize: '18px',
              lineHeight: 1.6,
              color: '#636E72',
              textAlign: 'center',
              padding: '0 20px'
            }}>
              {statusDetails.message}
            </p>
            
            {/* عداد التحويل */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              marginBottom: '24px'
            }}>
              <div style={{
                position: 'relative',
                width: '100px',
                height: '100px'
              }}>
                <svg style={{
                  width: '100%',
                  height: '100%',
                  transform: 'rotate(-90deg)'
                }} viewBox="0 0 100 100">
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="45" 
                    fill="none" 
                    stroke="#E4E6EF" 
                    strokeWidth="8"
                  />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="45" 
                    fill="none" 
                    stroke={statusDetails.color}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray="283"
                    strokeDashoffset={283 - (283 * countdown / 5)}
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <span style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  fontSize: '32px',
                  fontWeight: 700,
                  color: '#2D3436'
                }}>
                  {countdown}
                </span>
              </div>
              <p style={{
                margin: 0,
                fontSize: '16px',
                color: '#636E72'
              }}>
                سيتم تحويلك إلى الصفحة الرئيسية خلال
              </p>
            </div>

            {/* زر الإغلاق */}
            
          </div>

          {/* حالة التحويل */}
          {isRedirecting && (
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '16px',
              borderRadius: '16px'
            }}>
              <div style={{
                width: '50px',
                height: '50px',
                border: '4px solid #f3f3f3',
                borderTop: '4px solid #3498db',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }}></div>
              <p>جاري التحويل...</p>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes modalAppear {
          0% {
            opacity: 0;
            transform: scale(0.8) translateY(-30px);
          }
          70% {
            transform: scale(1.05) translateY(5px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}