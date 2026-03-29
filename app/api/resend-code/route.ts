// /app/api/resend-code/route.ts
import { NextRequest, NextResponse } from 'next/server';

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

    // إرسال طلب إعادة الإرسال للـAPI الخارجي
    const externalResponse = await fetch('https://app.basfast.com/api/resend-code-verify', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language': 'ar'
      },
      body: JSON.stringify(payload),
    });

    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);
    console.log('📨 API response body:', responseText);

    if (!externalResponse.ok) {
      let errorMessage = 'فشل في إعادة إرسال الكود';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // إذا كان الرد غير JSON
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'RESEND_FAILED',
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
      console.log('✅ تم إعادة الإرسال بنجاح:', parsedData);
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

    return NextResponse.json({
      success: true,
      status: true,
      message: 'تم إرسال كود جديد',
      data: parsedData.data || parsedData,
      sent_at: new Date().toISOString(),
      expires_in: 600, // 10 دقائق
      contact: email || mobile_number,
    });

  } catch (error: any) {
    console.error('❌ Error in resend API:', error);
    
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

// يمكنك أيضا دعم POST لنفس الوظيفة
export async function POST(request: NextRequest) {
  return PUT(request);
}