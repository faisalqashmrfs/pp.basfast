// components/QRScanner.tsx
'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

// استيراد المكتبة بدون SSR
const Scanner = dynamic(
  () => import('@yudiel/react-qr-scanner').then((mod) => mod.Scanner),
  { ssr: false }
);

interface QRScannerProps {
  onScanSuccess: (data: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function QRScanner({ onScanSuccess, isOpen, onClose }: QRScannerProps) {
  const [error, setError] = useState('');

  if (!isOpen) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}
      onClick={(e) => {
        // إغلاق عند الضغط على الخلفية
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div style={{
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '10px',
        maxWidth: '500px',
        width: '90%',
        direction: 'rtl'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
            مسح QR Code
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '5px 10px'
            }}
          >
            ✕
          </button>
        </div>
        
        <div style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1/1',
          backgroundColor: '#000'
        }}>
          <Scanner
            onScan={(result) => {
              if (result?.length > 0) {
                onScanSuccess(result[0].rawValue);
                onClose();
              }
            }}
            // onError={(err) => setError(err?.message  || 'حدث خطأ في الكاميرا')}
            formats={['qr_code']}
            components={{ 
              finder: true,
              torch: false,
              zoom: false 
            }}
            styles={{
              container: { width: '100%', height: '100%' },
              video: { objectFit: 'cover' }
            }}
          />
        </div>
        
        {error && (
          <p style={{
            color: '#d32f2f',
            marginTop: '15px',
            fontSize: '14px',
            textAlign: 'center'
          }}>
            {error}
          </p>
        )}
        
        <p style={{
          color: '#666',
          marginTop: '15px',
          fontSize: '14px',
          textAlign: 'center'
        }}>
          وجه رمز QR باتجاه كاميرا الجهاز
        </p>
      </div>
    </div>
  );
}