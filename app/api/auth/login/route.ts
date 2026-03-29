import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  console.log('🔐 /api/auth/login called');
  
  try {
    // 1. الحصول على البيانات من الطلب
    const body = await req.json();
    console.log('📥 Request body:', { 
      email: body.email, 
      hasPassword: !!body.password,
      hasMobileNumber: !!body.mobile_number 
    });

    // 2. إعداد البيانات للإرسال للـ API الخارجي
    const apiPayload = {
      email: body.email,
      mobile_number: body.mobile_number,
      password: body.password,
      fcm_token: body.fcm_token || null
    };

    console.log('🚀 إرسال إلى API الخارجي' + JSON.stringify(apiPayload));

    // 3. إرسال الطلب للـ API الخارجي
    let externalResponse;
    try {
      externalResponse = await fetch('https://app.basfast.com/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Language': 'ar'
        },
        body: JSON.stringify(apiPayload),
      });
    } catch (fetchError) {
      console.error('❌ خطأ في الاتصال بالخادم الخارجي:', fetchError);
      return NextResponse.json(
        { 
          success: false, 
          message: 'لا يمكن الاتصال بالخادم الخارجي',
          error: 'NETWORK_ERROR'
        },
        { status: 502 }
      );
    }

    // 4. قراءة الاستجابة
    let responseText;
    try {
      responseText = await externalResponse.text();
      console.log('📨 حالة الاستجابة الخارجية:', externalResponse.status);
    } catch (textError) {
      console.error('❌ خطأ في قراءة الاستجابة:', textError);
      return NextResponse.json(
        { 
          success: false, 
          message: 'خطأ في قراءة استجابة الخادم',
          error: 'RESPONSE_READ_ERROR'
        },
        { status: 500 }
      );
    }

    // 5. تحليل JSON
    let externalData;
    try {
      externalData = JSON.parse(responseText);
    } catch (parseError) {
      console.error('❌ خطأ في تحليل JSON:', parseError);
      
      if (responseText.includes('<!DOCTYPE') || responseText.includes('<html')) {
        return NextResponse.json(
          { 
            success: false, 
            message: 'الخادم الخارجي يعيد صفحة HTML',
            error: 'HTML_RESPONSE'
          },
          { status: 502 }
        );
      }
      
      return NextResponse.json(
        { 
          success: false, 
          message: 'استجابة غير صالحة من الخادم الخارجي',
          error: 'INVALID_JSON'
        },
        { status: 502 }
      );
    }

    console.log('✅ بيانات API الخارجي مستلمة');

    // 6. التحقق من نجاح العملية
    if (!externalResponse.ok) {
      console.error('❌ استجابة خطأ من API الخارجي:', externalData);
      
      let errorMessage = 'بيانات الدخول غير صحيحة';
      if (externalData.message) {
        errorMessage = externalData.message;
      } else if (externalData.errors) {
        const firstError = Object.values(externalData.errors)[0];
        errorMessage = Array.isArray(firstError) ? firstError[0] : String(firstError);
      }
      
      return NextResponse.json(
        { 
          success: false, 
          message: errorMessage,
          error: 'EXTERNAL_API_ERROR'
        },
        { status: externalResponse.status }
      );
    }

    // 7. استخراج بيانات المستخدم والتوكن
    const userData = externalData.data?.user;
    const token = externalData.data?.token || externalData.token;
    
    if (!userData || !userData.id) {
      console.error('❌ لا توجد بيانات مستخدم في الاستجابة:', externalData);
      return NextResponse.json(
        { 
          success: false, 
          message: 'لا توجد بيانات مستخدم صالحة في الاستجابة',
          error: 'NO_USER_DATA'
        },
        { status: 500 }
      );
    }

    if (!token) {
      console.error('❌ لا يوجد توكن في الاستجابة:', externalData);
      return NextResponse.json(
        { 
          success: false, 
          message: 'لا يوجد توكن في الاستجابة',
          error: 'NO_TOKEN'
        },
        { status: 500 }
      );
    }

    // 8. إعداد البيانات المقسمة مع الحقول الجديدة
    // البيانات الحساسة (سريّة - httpOnly)
    const secureData = {
      id: userData.id,
      email: userData.email || '',
      mobile_number: userData.mobile_number || '',
    };

    // البيانات العامة (غير حساسة - غير httpOnly)
    const publicData = {
      name: userData.name || userData.email?.split('@')[0] || 'مستخدم',
      status: userData.status || 'نشط',
      type: userData.type || 'مستخدم',
      role_name: userData.role_name || 'user',
      avatar: userData.avatar || null,
      location: userData.location || false,
      user_info: userData.user_info || false,
      account: userData.account || null,
      otp: userData.otp || false,
      document: userData.document || false,
      danger: userData.danger || 'none',
      fcm_token: userData.fcm_token || null,
    };

    console.log('📋 بيانات المستخدم العامة:', publicData);

    // 9. إنشاء الاستجابة
    const response = NextResponse.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      data: {
        user: {
          ...secureData,
          ...publicData
        },
        token: token,
        refresh_token: externalData.data?.refresh_token
      },
      timestamp: new Date().toISOString()
    });

    // 10. ترميز البيانات قبل تخزينها في الكوكيز
    const secureDataString = JSON.stringify(secureData);
    const publicDataString = JSON.stringify(publicData);

    // 🔐 التوكن - مهم: httpOnly: true للمأمونية
    response.cookies.set('BFbf', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 أيام
      path: '/',
    });

    // 🔒 البيانات الآمنة (httpOnly)
    response.cookies.set('user_secure', secureDataString, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    // 🌐 البيانات العامة (غير httpOnly)
    response.cookies.set('user_public', publicDataString, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    // 🆔 معرف المستخدم (غير httpOnly للوصول السريع)
    response.cookies.set('user_id', userData.id.toString(), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    // 🔑 كووكي الجلسة
    const sessionId = Date.now().toString(36) + Math.random().toString(36).substr(2);
    response.cookies.set('session_id', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    console.log('✅ تسجيل الدخول ناجح للمستخدم:', userData.email || userData.mobile_number);
    console.log('✅ التوكن محفوظ في كوكي آمن');
    console.log('✅ الكوكيز مضبوطة: BFbf, user_secure, user_public, user_id, session_id');

    return response;

  } catch (error: any) {
    console.error('❌ خطأ غير متوقع في login API:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'حدث خطأ غير متوقع في السيرفر',
        error: 'SERVER_ERROR',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}