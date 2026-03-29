import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🔄 /api/password/reset called');
  
  try {
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'انتهت صلاحية الجلسة'
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { code, password, confirmation_password, email, mobile_number } = body;

    console.log('📋 Received reset password request');

    // التحقق من البيانات
    if (!code || code.length !== 6) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_CODE',
          message: 'كود التحقق يجب أن يكون 6 أرقام'
        },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_PASSWORD',
          message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'
        },
        { status: 400 }
      );
    }

    if (password !== confirmation_password) {
      return NextResponse.json(
        { 
          success: false,
          error: 'PASSWORD_MISMATCH',
          message: 'كلمتا المرور غير متطابقتين'
        },
        { status: 400 }
      );
    }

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

    // إعداد payload - تأكد من تنسيق API الخارجي
    const payload: any = {
      code: code.toString(), // تأكد أنه نص
      password,
      password_confirmation: confirmation_password, // قد يكون الاسم مختلفاً في API
    };
    
    if (email) {
      payload.username = email;
    } else if (mobile_number) {
      payload.username = mobile_number;
    }

    console.log('📤 إعادة تعيين كلمة المرور:', { ...payload, password: '***' });

    const externalResponse = await fetch('https://app.basfast.com/api/password/reset/user', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify(payload),
    });

    // معالجة الرد - قد يكون HTML أو JSON
    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);
    console.log('📨 API response (first 500 chars):', responseText.substring(0, 500));

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (parseError) {
      // إذا كان الرد HTML وليس JSON
      console.error('❌ Failed to parse response as JSON:', responseText.substring(0, 200));
      
      // تحليل الـ HTML للحصول على رسالة الخطأ
      let errorMessage = 'فشل في إعادة تعيين كلمة المرور';
      
      if (responseText.includes('validation') || responseText.includes('Validation')) {
        errorMessage = 'بيانات التحقق غير صالحة';
      } else if (responseText.includes('expired') || responseText.includes('منتهي')) {
        errorMessage = 'انتهت صلاحية رمز التحقق';
      } else if (responseText.includes('invalid') || responseText.includes('غير صالح')) {
        errorMessage = 'رمز التحقق غير صالح';
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: errorMessage,
          details: 'الخادم الخارجي أعاد استجابة غير متوقعة'
        },
        { status: 500 }
      );
    }

    if (!externalResponse.ok) {
      // تحليل رسالة الخطأ من API
      let errorMessage = result.message || result.error || 'فشل في إعادة تعيين كلمة المرور';
      
      // إذا كان هناك أخطاء تفصيلية
      if (result.errors) {
        if (typeof result.errors === 'object') {
          const errors = Object.values(result.errors).flat();
          errorMessage = errors.join(', ');
        } else if (Array.isArray(result.errors)) {
          errorMessage = result.errors.join(', ');
        }
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'RESET_FAILED',
          message: errorMessage,
          statusCode: externalResponse.status
        },
        { status: externalResponse.status }
      );
    }

    return NextResponse.json({
      success: true,
      status: true,
      message: 'تم إعادة تعيين كلمة المرور بنجاح',
      data: result.data || result,
      reset_at: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('❌ Error in password reset API:', error);
    
    let errorMessage = 'حدث خطأ في السيرفر';
    if (error.message.includes('JSON')) {
      errorMessage = 'خطأ في معالجة استجابة الخادم الخارجي';
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}