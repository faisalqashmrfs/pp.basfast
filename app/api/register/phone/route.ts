import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('📱 /api/register/phone called');
  
  try {
    const body = await request.json();
    const { mobile_number, password, password_confirmation, fcm_token } = body;

    if (!mobile_number || !password || !password_confirmation) {
      return NextResponse.json(
        { 
          success: false,
          error: 'MISSING_FIELDS',
          message: 'رقم الجوال وكلمة المرور وتأكيدها مطلوبة'
        },
        { status: 400 }
      );
    }

    if (password !== password_confirmation) {
      return NextResponse.json(
        { 
          success: false,
          error: 'PASSWORD_MISMATCH',
          message: 'كلمتا المرور غير متطابقتين'
        },
        { status: 400 }
      );
    }

    // تنظيف الرقم للتحقق من صحته فقط
    const cleanPhone = mobile_number.replace(/\D/g, '');
    
    if (cleanPhone.length < 9) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_PHONE',
          message: 'رقم الجوال غير صالح (يجب أن يحتوي على 9 أرقام على الأقل)'
        },
        { status: 400 }
      );
    }

    console.log('📤 إرسال طلب إنشاء حساب بالجوال');

    // ✅ التعديل هنا: نرسل mobile_number كما هو مع + بدون تنظيف
    const externalResponse = await fetch('https://app.basfast.com/api/register-phone', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify({
        mobile_number: mobile_number, // ✅ إرسال الرقم كما ورد مع +
        password,
        password_confirmation,
        fcm_token: fcm_token || null
      }),
    });

    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);

    if (!externalResponse.ok) {
      let errorMessage = 'فشل في إنشاء الحساب';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
        
        if (errorData.errors) {
          const firstError = Object.values(errorData.errors)[0];
          if (Array.isArray(firstError)) {
            errorMessage = firstError[0];
          } else if (typeof firstError === 'string') {
            errorMessage = firstError;
          }
        }
      } catch (e) {}
      
      return NextResponse.json(
        { 
          success: false,
          error: 'REGISTRATION_FAILED',
          message: errorMessage,
          status: externalResponse.status
        },
        { status: externalResponse.status }
      );
    }

    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
      console.log('✅ تم إنشاء الحساب بنجاح:', parsedData);
    } catch (parseError) {
      console.error('❌ Error parsing response:', parseError);
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: 'خطأ في تحليل استجابة الخادم'
        },
        { status: 500 }
      );
    }

    const userData = parsedData.data?.user;
    const token = parsedData.data?.token;
    
    if (!userData || !userData.id) {
      console.error('❌ No user data in response:', parsedData);
      return NextResponse.json(
        { 
          success: false,
          error: 'NO_USER_DATA',
          message: 'لا توجد بيانات مستخدم في الاستجابة'
        },
        { status: 500 }
      );
    }

    if (!token) {
      console.error('❌ No token in response:', parsedData);
      return NextResponse.json(
        { 
          success: false,
          error: 'NO_TOKEN',
          message: 'لا يوجد توكن في الاستجابة'
        },
        { status: 500 }
      );
    }

    const userSecureData = {
      id: userData.id,
      email: userData.email || '',
      mobile_number: userData.mobile_number || mobile_number, // ✅ استخدام الرقم الأصلي مع +
    };

    const userPublicData = {
      name: userData.name || 'مستخدم',
      status: userData.status || 'نشط',
      type: userData.type || 'مستخدم',
      role_name: userData.role_name || 'مستخدم',
    };

    const response = NextResponse.json({
      success: true,
      message: 'تم إنشاء الحساب بنجاح',
      user: {
        ...userSecureData,
        ...userPublicData
      },
      userId: userData.id,
      timestamp: new Date().toISOString()
    });

    response.cookies.set('BFbf', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    response.cookies.set('user_secure', JSON.stringify(userSecureData), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    response.cookies.set('user_public', JSON.stringify(userPublicData), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 1,
      path: '/',
    });

    response.cookies.set('user_id', userData.id.toString(), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    console.log('✅ تم إنشاء حساب جديد بالجوال:', mobile_number); // ✅ تسجيل الرقم مع +
    console.log('✅ Token saved in BFbf cookie');

    return response;

  } catch (error: any) {
    console.error('❌ Error in phone registration API:', error);
    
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