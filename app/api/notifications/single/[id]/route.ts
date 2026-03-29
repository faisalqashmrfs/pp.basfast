import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  console.log('🔍 [GET Single] جلب تفاصيل إشعار واحد');
  
  try {
    // 1. انتظار params
    const params = await props.params;
    const notificationId = params.id;
    
    console.log('📝 [GET Single] معرف الإشعار:', notificationId);
    
    // 2. التحقق من صحة ID
    if (!notificationId || isNaN(parseInt(notificationId))) {
      return NextResponse.json({
        success: false,
        error: 'INVALID_ID',
        message: 'معرف الإشعار غير صالح'
      }, { status: 400 });
    }

    // 3. الحصول على التوكن
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      return NextResponse.json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'يجب تسجيل الدخول أولاً'
      }, { status: 401 });
    }

    // 4. الاتصال بالسيرفر الخارجي
    const externalUrl = `https://app.basfast.com/api/notifications/${notificationId}`;
    console.log('🌐 [GET Single] الاتصال بـ:', externalUrl);
    
    const externalResponse = await fetch(externalUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      cache: 'no-store',
    });

    console.log('📨 [GET Single] استجابة السيرفر:', externalResponse.status);
    
    // 5. قراءة الاستجابة
    const externalData = await externalResponse.json();
    
    // 6. إرجاع البيانات
    return NextResponse.json({
      success: externalResponse.ok,
      data: externalData.data || externalData,
      message: externalData.message || 'تم جلب تفاصيل الإشعار'
    });

  } catch (error: any) {
    console.error('💥 [GET Single] خطأ:', error);
    
    return NextResponse.json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'حدث خطأ في السيرفر'
    }, { status: 500 });
  }
}