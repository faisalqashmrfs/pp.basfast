// app/layout.tsx (Server Component)
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ClientLayout from "./ClientLayout";
// import DesktopNotifications from "./Components/DesktopNotifications";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BAS FAST | خدمات مالية إلكترونية",
  description: "منصة باس للمعاملات المالية الآمنة والسريعة",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="ltr">
      <head>
        <meta name="theme-color" content="#ffffff" />
        <link rel="manifest" href="/bbf-01.svg" />
        <link rel="icon" type="image/svg+xml" sizes="32x32" href="/bbf-01.svg" />
        <meta name="description" content="منصة باس للمعاملات المالية الآمنة والسريعة - تحويل الأموال، دفع الفواتير، وإدارة الحسابات بكل سهولة" />
        <meta name="keywords" content="باس, معاملات مالية, تحويل أموال, دفع فواتير, مصرف, بنك, خدمات مالية" />
        
        {/* إعدادات Open Graph */}
        <meta property="og:title" content="باس للمعاملات المالية" />
        <meta property="og:description" content="منصة باس للمعاملات المالية الآمنة والسريعة" />
        <meta property="og:url" content="https://app.basfast.net" />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="ar_SA" />
        
        {/* إعدادات Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="باس للمعاملات المالية" />
        <meta name="twitter:description" content="منصة باس للمعاملات المالية الآمنة والسريعة" />
      </head>
      <body className={`Body-of-app ${geistSans.variable} ${geistMono.variable}`}>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}