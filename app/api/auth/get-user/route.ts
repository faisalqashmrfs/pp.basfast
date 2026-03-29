import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// دالة مساعدة لفك ترميز الكوكيز
const decodeCookieValue = (value: string): any => {
  try {
    // إذا كانت القيمة مرمزة بـ encodeURIComponent
    return JSON.parse(decodeURIComponent(value));
  } catch (e) {
    try {
      // إذا كانت غير مرمزة
      return JSON.parse(value);
    } catch (e2) {
      console.error('Failed to parse cookie value:', value);
      return null;
    }
  }
};

export async function GET(request: NextRequest) {
  console.log('👤 /api/auth/get-user called');
  
  try {
    // 1. قراءة جميع الكوكيز
    const secureCookie = request.cookies.get('user_secure')?.value;
    const publicCookie = request.cookies.get('user_public')?.value;
    const userIdCookie = request.cookies.get('user_id')?.value;
    const sessionCookie = request.cookies.get('session_id')?.value;

    console.log('🍪 Cookies found:', {
      hasSecure: !!secureCookie,
      hasPublic: !!publicCookie,
      hasUserId: !!userIdCookie,
      hasSession: !!sessionCookie
    });

    // 2. إذا لم يكن هناك أي كووكي للمستخدم
    if (!secureCookie && !publicCookie && !userIdCookie) {
      console.log('❌ No user cookies found');
      return NextResponse.json(
        { 
          success: false, 
          message: 'لم يتم العثور على بيانات جلسة',
          error: 'NO_SESSION'
        },
        { status: 401 }
      );
    }

    // 3. محاولة تجميع بيانات المستخدم
    let userData = {} as any;
    
    // أ. محاولة قراءة البيانات الآمنة (من httpOnly cookie)
    if (secureCookie) {
      const secureData = decodeCookieValue(secureCookie);
      if (secureData) {
        console.log('🔒 Secure data parsed:', { id: secureData.id, email: secureData.email });
        userData = { ...userData, ...secureData };
      }
    }
    
    // ب. محاولة قراءة البيانات العامة
    if (publicCookie) {
      const publicData = decodeCookieValue(publicCookie);
      if (publicData) {
        console.log('🌐 Public data parsed:', publicData);
        userData = { ...userData, ...publicData };
      }
    }
    
    // ج. إذا كان هناك user_id فقط
    if (userIdCookie && !userData.id) {
      userData.id = userIdCookie;
    }

    // 4. التحقق من وجود بيانات أساسية
    if (!userData.id) {
      console.log('❌ No user ID found in cookies');
      return NextResponse.json(
        { 
          success: false, 
          message: 'بيانات المستخدم غير مكتملة',
          error: 'INCOMPLETE_DATA'
        },
        { status: 401 }
      );
    }

    // 5. إضافة الجلسة الحالية
    const sessionInfo = {
      session_active: !!sessionCookie,
      login_time: new Date().toISOString(),
      user_agent: request.headers.get('user-agent')?.substring(0, 100) || 'unknown'
    };

    console.log('✅ User data retrieved:', { 
      id: userData.id, 
      name: userData.name || 'غير معروف' 
    });

    // 6. إرجاع الاستجابة
    return NextResponse.json({
      success: true,
      message: 'تم استرجاع بيانات المستخدم بنجاح',
      user: userData,
      session: sessionInfo,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Error in get-user API:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'خطأ في استرجاع بيانات المستخدم',
        error: 'SERVER_ERROR',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

// إضافة دالة OPTIONS
export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}