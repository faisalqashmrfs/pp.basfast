import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  console.log('🚪 /api/auth/logout called');
  
  try {
    // إنشاء الاستجابة
    const response = NextResponse.json({
      success: true,
      message: 'تم تسجيل الخروج بنجاح'
    });

    // مسح جميع الكوكيز
    response.cookies.delete('user_secure');
    response.cookies.delete('user_public');
    response.cookies.delete('user_id');
    response.cookies.delete('session_id');

    console.log('✅ All cookies cleared');

    return response;

  } catch (error: any) {
    console.error('❌ Error in logout API:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'حدث خطأ أثناء تسجيل الخروج',
        error: 'LOGOUT_ERROR'
      },
      { status: 500 }
    );
  }
}