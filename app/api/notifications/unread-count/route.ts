import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('🔢 [API] بدء طلب عدد الإشعارات غير المقروءة');
  
  try {
    const authToken = request.cookies.get('BFbf')?.value;
    console.log('🔐 [API] التوكن:', authToken ? 'موجود' : 'مفقود');
    
    if (!authToken) {
      console.log('❌ [API] لا يوجد توكن');
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    // ⚠️ الإصلاح هنا: استخدم نفس endpoint الإشعارات لكن احسب العدد
    const externalUrl = 'https://app.basfast.com/api/notifications?per_page=100';
    console.log('🌐 [API] الاتصال بـ:', externalUrl);
    
    const externalResponse = await fetch(externalUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Accept': 'application/json',
      },
      cache: 'no-store',
    });

    console.log('📨 [API] استجابة السيرفر:', externalResponse.status);
    
    const externalData = await externalResponse.json();
    console.log('📊 [API] بيانات العداد:', {
      message: externalData.message,
      hasData: !!externalData.data,
      hasNotifications: !!externalData.data?.notifications,
      totalNotifications: externalData.data?.notifications?.length || 0
    });
    
    // حساب الإشعارات غير المقروءة
    const notifications = externalData.data?.notifications || [];
    const unreadCount = notifications.filter((notification: any) => 
      notification.read_at === null
    ).length;
    
    console.log('✅ [API] عدد الإشعارات غير المقروءة:', unreadCount);
    
    return NextResponse.json({
      success: true,
      unreadCount: unreadCount,
      totalCount: notifications.length,
      message: externalData.message || 'تم حساب العدد'
    });
    
  } catch (error: any) {
    console.error('💥 [API] خطأ:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر',
        unreadCount: 0
      },
      { status: 500 }
    );
  }
}