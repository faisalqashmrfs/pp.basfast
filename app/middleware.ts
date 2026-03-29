// middleware.ts - النسخة الكاملة المصححة
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  console.log('🔍 Middleware triggered:', {
    path: request.nextUrl.pathname,
    method: request.method,
    time: new Date().toISOString()
  });

  // الحصول على التوكن من الكوكي
  const authToken = request.cookies.get('BFbf')?.value;
  
  console.log('🔐 Middleware - Token check:', {
    hasToken: !!authToken,
    tokenLength: authToken?.length || 0,
    tokenPreview: authToken ? `${authToken.substring(0, 20)}...` : 'none'
  });

  const { pathname } = request.nextUrl;

  // ✅ المسارات المسموح بدون توكن
  const publicPaths = [
    '/',
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh',
    '/api/auth/verify',
    '/api/health'
  ];

  // ✅ مسارات الـ API التي تطلب توكن
  const protectedApiPaths = [
    '/api/notifications',
    '/api/account',
    '/api/profile',
    '/api/transactions',
    '/api/wallets',
    '/api/create_userInfo',
  ];

  // ✅ الصفحات المحمية
  const protectedPages = [
    '/homepage',
    '/dashboard',
    '/profile',
    '/settings',
    '/notifications',
    '/transactions'
  ];

  // 1. التحقق إذا كان المسار عاماً
  const isPublicPath = publicPaths.some(path => 
    pathname === path || pathname.startsWith(`${path}/`)
  );

  // 2. التحقق إذا كان المسار API محمي
  const isProtectedApi = protectedApiPaths.some(path => 
    pathname === path || pathname.startsWith(`${path}/`)
  );

  // 3. التحقق إذا كان المسار صفحة محمية
  const isProtectedPage = protectedPages.some(path => 
    pathname === path || pathname.startsWith(`${path}/`)
  );

  console.log('📊 Middleware - Path analysis:', {
    pathname,
    isPublicPath,
    isProtectedApi,
    isProtectedPage,
    hasToken: !!authToken
  });

  // 🔴 حالة 1: محاولة الوصول لصفحة محمية بدون توكن
  if (isProtectedPage && !authToken) {
    console.log('🚫 محاولة الوصول لصفحة محمية بدون توكن:', pathname);
    
    // إنشاء response للتحويل
    const response = NextResponse.redirect(new URL('/', request.url));
    
    // مسح أي كوكيز تالفة
    response.cookies.delete('BFbf');
    response.cookies.delete('user_profile');
    response.cookies.delete('user_raw_data');
    
    return response;
  }

  // 🔴 حالة 2: طلب API محمي بدون توكن
  if (isProtectedApi && !authToken) {
    console.log('🚫 طلب API محمي بدون توكن:', pathname);
    
    return NextResponse.json(
      {
        status: false,
        error: 'UNAUTHORIZED',
        message: 'يجب تسجيل الدخول أولاً'
      },
      { status: 401 }
    );
  }

  // 🟢 حالة 3: لدينا توكن، نضيفه إلى headers للطلبات الخارجية
  if (authToken && isProtectedApi) {
    console.log('🔑 إضافة التوكن إلى headers للطلب الخارجي');
    
    // نسخ headers الطلب الأصلي
    const requestHeaders = new Headers(request.headers);
    
    // إضافة التوكن للاستخدام الداخلي
    requestHeaders.set('x-auth-token', authToken);
    
    // نسخ request مع headers الجديدة
    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
    
    // تحديث عمر الكوكي عند كل طلب ناجح
    response.cookies.set({
      name: 'BFbf',
      value: authToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // أسبوع
      path: '/',
    });
    
    console.log('✅ Middleware - تم تحديث الكوكي وإضافة التوكن');
    return response;
  }

  // 🟢 حالة 4: الطلب مسموح (عام أو غير محمي)
  console.log('✅ Middleware - الطلب مسموح:', pathname);
  
  const response = NextResponse.next();
  
  // إذا كان هناك توكن، نحدث عمره
  if (authToken) {
    response.cookies.set({
      name: 'BFbf',
      value: authToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });
  }
  
  return response;
}

// ⚙️ التكوين: تحديد المسارات التي ينطبق عليها الـ middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};