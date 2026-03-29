// /app/api/password/email/route.ts - الإصدار المعدل
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('📧 /api/password/email called');
  
  try {
    const body = await request.json();
    let { email, mobile_number } = body;

    console.log('📋 Received reset request (raw):', { email, mobile_number });

    // التحقق من وجود إيميل أو رقم هاتف
    if (!email && !mobile_number) {
      return NextResponse.json(
        { 
          success: false,
          error: 'CONTACT_REQUIRED',
          message: 'يرجى تقديم البريد الإلكتروني أو رقم الجوال'
        },
        { status: 400 }
      );
    }

    // إعداد payload - دائماً نستخدم username
    const payload: any = {};
    
    // تحديد القيمة المرسلة (username هي المفتاح المطلوب)
    const usernameValue = email?.toLowerCase().trim() || mobile_number?.trim();
    payload.username = usernameValue;

    console.log('📤 إرسال طلب إعادة تعيين كلمة المرور:', { 
      username: usernameValue,
      original_email: email,
      original_mobile: mobile_number 
    });

    // إرسال الطلب للـAPI الخارجي
    const externalResponse = await fetch('https://app.basfast.com/api/resend-code', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Language': 'ar',
        'Content-Type': 'application/json', // ✅ إضافة Content-Type صراحة
      },
      body: JSON.stringify(payload),  // ✅ يرسل { username: "القيمة" }
    });

    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);
    console.log('📨 API request payload:', payload); // للتأكد
    console.log('📨 API response body:', responseText.substring(0, 500));

    if (!externalResponse.ok) {
      // ... معالجة الأخطاء
    }

    // تحليل الرد الناجح
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
      console.log('✅ تم إرسال طلب إعادة التعيين بنجاح:', parsedData);
    } catch (parseError) {
      // ... معالجة الخطأ
    }

    // إرجاع استجابة موحدة
    return NextResponse.json({
      success: true,
      status: true,
      message: 'تم إرسال رمز التحقق',
      data: {
        ...parsedData.data,
        username: usernameValue, // ✅ إضافة username في البيانات
        contact: usernameValue,   // ✅ للتوافق مع الكود القديم
        email: email,            // ✅ للرجوع للقيمة الأصلية
        mobile_number: mobile_number // ✅ للرجوع للقيمة الأصلية
      },
      sent_at: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('❌ Error in password reset API:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}