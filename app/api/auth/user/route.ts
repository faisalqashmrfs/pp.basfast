import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  console.log('👤 /api/auth/user called');
  
  try {
    // الحصول على الكوكيز من الرأس
    const cookieHeader = req.headers.get('cookie') || '';
    const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
      const [name, value] = cookie.trim().split('=');
      acc[name] = decodeURIComponent(value);
      return acc;
    }, {} as Record<string, string>);

    // التحقق من وجود user_data
    if (!cookies.user_data) {
      return NextResponse.json(
        { error: 'لا توجد بيانات مستخدم' },
        { status: 404 }
      );
    }

    try {
      const userData = JSON.parse(cookies.user_data);
      
      return NextResponse.json({
        user: userData,
        timestamp: new Date().toISOString()
      });
    } catch (e) {
      return NextResponse.json(
        { error: 'بيانات المستخدم غير صالحة' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('❌ Error in user API:', error);
    
    return NextResponse.json(
      { error: 'خطأ في السيرفر' },
      { status: 500 }
    );
  }
}