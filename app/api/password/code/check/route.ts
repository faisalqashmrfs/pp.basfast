import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🔐 /api/password/code/check called');
  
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
    const { code, email, mobile_number } = body;

    console.log('📋 Received code check:', { code, email, mobile_number });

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

    // إعداد payload
    const payload: any = { 
      code: code.toString() // تأكد أنه نص
    };
    
    if (email) {
      payload.email = email;
    } else if (mobile_number) {
      payload.mobile_number = mobile_number;
    }

    console.log('📤 التحقق من كود إعادة التعيين:', payload);

    const externalResponse = await fetch('https://app.basfast.com/api/password/code/check', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify(payload),
    });

    // معالجة الرد
    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);
    console.log('📨 API response (first 500 chars):', responseText.substring(0, 500));

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (parseError) {
      // إذا كان الرد HTML
      console.error('❌ Failed to parse response as JSON:', responseText.substring(0, 200));
      
      let errorMessage = 'فشل في التحقق من الكود';
      if (responseText.includes('invalid') || responseText.includes('غير صالح')) {
        errorMessage = 'رمز التحقق غير صالح';
      } else if (responseText.includes('expired') || responseText.includes('منتهي')) {
        errorMessage = 'انتهت صلاحية رمز التحقق';
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: errorMessage
        },
        { status: 500 }
      );
    }

    if (!externalResponse.ok) {
      return NextResponse.json(
        { 
          success: false,
          error: 'CODE_CHECK_FAILED',
          message: result.message || result.error || 'كود التحقق غير صحيح'
        },
        { status: externalResponse.status }
      );
    }

    return NextResponse.json({
      success: true,
      status: true,
      message: 'تم التحقق من الكود بنجاح',
      data: result.data,
      verified_at: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('❌ Error in code check API:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر'
      },
      { status: 500 }
    );
  }
}