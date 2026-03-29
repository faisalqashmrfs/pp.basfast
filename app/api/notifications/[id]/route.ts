import { NextRequest, NextResponse } from 'next/server';

export async function PATCH(
  request: NextRequest,
  // ⚠️ params هو Promise الآن
  props: { params: Promise<{ id: string }> }
) {
  console.log('🔔 [PATCH] بدء وضع علامة مقروء');
  
  try {
    // 1. ⚠️ **الأهم: استخدم await مع params**
    const params = await props.params;
    console.log('📝 [PATCH] params بعد await:', params);
    
    const notificationId = params.id;
    console.log('🔢 [PATCH] معرف الإشعار:', notificationId);
    
    // 2. التحقق من الـ ID
    if (!notificationId || isNaN(parseInt(notificationId))) {
      console.log('❌ [PATCH] معرف غير صالح:', notificationId);
      return NextResponse.json({
        success: false,
        error: 'INVALID_ID',
        message: 'معرف الإشعار غير صالح'
      }, { status: 400 });
    }

    // 3. الحصول على التوكن
    const authToken = request.cookies.get('BFbf')?.value;
    console.log('🔐 [PATCH] التوكن:', authToken ? 'موجود' : 'مفقود');
    
    if (!authToken) {
      return NextResponse.json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'يجب تسجيل الدخول أولاً'
      }, { status: 401 });
    }

    // 4. الاتصال بالسيرفر الخارجي
    const externalUrl = `https://app.basfast.com/api/notifications/${notificationId}`;
    console.log('🌐 [PATCH] الاتصال بـ:', externalUrl);
    
    const externalResponse = await fetch(externalUrl, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify({}), // فارغ كما في Postman
    });

    console.log('📨 [PATCH] استجابة السيرفر:', externalResponse.status);
    
    // 5. قراءة الاستجابة
    let externalData: any = {};
    try {
      const text = await externalResponse.text();
      if (text) {
        externalData = JSON.parse(text);
      }
    } catch (error) {
      console.warn('⚠️ [PATCH] استجابة غير JSON');
    }

    // 6. التحقق من النجاح
    if (!externalResponse.ok) {
      console.error('❌ [PATCH] فشل من السيرفر الخارجي:', externalData);
      
      return NextResponse.json({
        success: false,
        error: 'EXTERNAL_API_ERROR',
        message: 'فشل في تحديث الإشعار',
        details: externalData
      }, { status: externalResponse.status });
    }

    // 7. النجاح
    console.log('✅ [PATCH] تم تحديث الإشعار بنجاح');
    
    return NextResponse.json({
      success: true,
      data: externalData,
      message: 'تم وضع علامة مقروء بنجاح'
    });

  } catch (error: any) {
    console.error('💥 [PATCH] خطأ غير متوقع:', error);
    
    return NextResponse.json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'حدث خطأ غير متوقع في السيرفر'
    }, { status: 500 });
  }
}

// ⚠️ **تحديث GET أيضاً**
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  
  console.log('🔍 [GET] فحص endpoint:', params.id);
  
  return NextResponse.json({
    success: true,
    message: 'Endpoint لوضع علامة مقروء',
    notificationId: params.id,
    method: 'PATCH'
  });
}