import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('📋 [API] بدء طلب قائمة الإشعارات');
  
  try {
    const authToken = request.cookies.get('BFbf')?.value;
    console.log('🔐 [API] التوكن:', authToken ? 'موجود' : 'مفقود');
    
    if (!authToken) {
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '20';
    
    console.log('🔍 [API] معاملات البحث:', { page, limit });

    const externalUrl = `https://app.basfast.com/api/notifications?page=${page}&limit=${limit}`;
    console.log('🌐 [API] الاتصال بـ:', externalUrl);
    
    const externalResponse = await fetch(externalUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      cache: 'no-store',
    });

    console.log('📨 [API] استجابة السيرفر:', externalResponse.status);
    
    const externalData = await externalResponse.json();
    console.log('📊 [API] البيانات الخام:', {
      hasMessage: !!externalData.message,
      hasData: !!externalData.data,
      hasNotifications: !!externalData.data?.notifications,
      notificationsCount: externalData.data?.notifications?.length || 0
    });
    
    // ⚠️ الإصلاح هنا: البيانات في externalData.data.notifications
    const notifications = externalData.data?.notifications || [];
    
    return NextResponse.json({
      success: externalResponse.ok,
      message: externalData.message || 'تم جلب الإشعارات',
      data: notifications, // نرسل المصفوفة مباشرة
      pagination: externalData.data?.pagination || externalData.pagination || {
        total: notifications.length,
        current_page: parseInt(page),
        per_page: parseInt(limit)
      }
    });
    
  } catch (error: any) {
    console.error('💥 [API] خطأ:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر',
        data: []
      },
      { status: 500 }
    );
  }
}