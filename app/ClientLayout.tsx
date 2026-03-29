// app/ClientLayout.tsx (Client Component)
'use client';

import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import NotificationHandler from './Components/NotificationHandler';

export default function ClientLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  useEffect(() => {
    // تسجيل Service Worker
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/firebase-messaging-sw.js', {
            scope: '/'
          })
          .then((registration) => {
            console.log('Service Worker registered:', registration);
          })
          .catch((error) => {
            console.error('Service Worker registration failed:', error);
          });
      });
    }
  }, []);

  return (
    <>
      {/* لديك اثنين Toaster - احذف أحدهم */}
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
            textAlign: 'right',
            fontFamily: 'inherit',
          },
        }}
      />
      {/* حذفت Toaster الثاني */}
      <NotificationHandler />
      <div id="__next">{children}</div>
    </>
  );
}