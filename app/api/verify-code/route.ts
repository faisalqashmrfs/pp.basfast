// /app/api/verify-code/route.ts - الإصدار المصحح
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🔐 /api/verify-code called');
  
  try {
    // قراءة التوكن من الكوكيز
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

    // قراءة البيانات
    const body = await request.json();
    const { code, email, mobile_number } = body;

    console.log('📋 Received verification data:', { code, email, mobile_number });

    // التحقق من البيانات المطلوبة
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

    // إعداد البيانات للإرسال
    const payload: any = {
      code,
    };

    // إضافة إما email أو mobile_number
    if (email) {
      payload.email = email;
    } else if (mobile_number) {
      payload.mobile_number = `+${mobile_number}`;
    }

    console.log('📤 إرسال بيانات التحقق لـ API الخارجي:', payload);

    // إرسال طلب التحقق للـAPI الخارجي
    const externalResponse = await fetch('https://app.basfast.com/api/verify-code', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify(payload),
    });

    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);
    console.log('📨 API response body:', responseText);

    if (!externalResponse.ok) {
      let errorMessage = 'فشل في التحقق من الكود';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // إذا كان الرد غير JSON
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'VERIFICATION_FAILED',
          message: errorMessage,
          statusCode: externalResponse.status
        },
        { status: externalResponse.status }
      );
    }

    // تحليل الرد الناجح
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
      console.log('✅ تم التحقق بنجاح:', parsedData);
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

    // إرجاع النتيجة الناجحة
    return NextResponse.json({
      success: true,
      status: true,
      message: 'تم التحقق بنجاح',
      data: parsedData.data || parsedData,
      verified_at: new Date().toISOString(),
      contact: email || mobile_number,
    });

  } catch (error: any) {
    console.error('❌ Error in verification API:', error);
    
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

// API لإعادة إرسال الكود
export async function PUT(request: NextRequest) {
  console.log('🔄 /api/resend-code called');
  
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
    const { email, mobile_number } = body;

    console.log('📋 Received resend request:', { email, mobile_number });

    // التحقق من البيانات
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
    const payload: any = {};
    
    if (email) {
      payload.email = email;
    } else if (mobile_number) {
      payload.mobile_number = mobile_number;
    }

    console.log('📤 إرسال طلب إعادة الإرسال:', payload);

    // إرسال طلب إعادة الإرسال
    const externalResponse = await fetch('https://app.basfast.com/api/resend-code', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await externalResponse.json();
    console.log('📨 API response:', result);

    if (!externalResponse.ok) {
      return NextResponse.json(
        { 
          success: false,
          error: 'RESEND_FAILED',
          message: result.message || 'فشل في إعادة إرسال الكود'
        },
        { status: externalResponse.status }
      );
    }

    return NextResponse.json({
      success: true,
      status: true,
      message: 'تم إرسال كود جديد',
      data: result.data || result,
      sent_at: new Date().toISOString(),
      expires_in: 600,
      contact: email || mobile_number,
    });

  } catch (error: any) {
    console.error('❌ Error in resend API:', error);
    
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