// app/api/create-account/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🚨🚨🚨 /api/create-account CALLED 🚨🚨🚨');
  
  try {
    // استخراج التوكن من الكوكيز
    const token = request.cookies.get('BFbf')?.value;
    
    if (!token) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'التوكن مطلوب. يرجى إعادة تسجيل الدخول.',
        },
        { status: 401 }
      );
    }

    console.log('🔑 Token extracted from cookies');

    const body = await request.json();
    console.log('📥 Received request body:', body);
    
    // التحقق من البيانات المطلوبة
    const requiredFields = [
      'user_id',
      'account_type'
    ];

    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'بيانات ناقصة',
          missing_fields: missingFields 
        },
        { status: 400 }
      );
    }

    // التحقق من صحة account_type
    const validAccountTypes = ['normal', 'marketer'];
    if (!validAccountTypes.includes(body.account_type)) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'نوع الحساب غير صالح',
          valid_types: validAccountTypes
        },
        { status: 400 }
      );
    }

    console.log('📤 Account data to send:', {
      user_id: body.user_id,
      account_type: body.account_type,
      token_length: token.length
    });

    // إرسال البيانات إلى الـAPI الخارجي مع التوكن في الهيدر
    const externalApiUrl = 'https://app.basfast.com/api/create-account';
    
    console.log('🌐 Sending request to external API with Authorization header...');
    
    const externalResponse = await fetch(externalApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`, // إرسال التوكن هنا
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify({
        user_id: parseInt(body.user_id),
        account_type: body.account_type,
        created_at: new Date().toISOString(),
      }),
    });

    const responseText = await externalResponse.text();
    console.log('📨 External API status:', externalResponse.status);
    console.log('📄 External API response:', responseText.substring(0, 300));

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
      } catch (e) {
        console.log('⚠️ Could not parse error response');
      }
      
      return NextResponse.json(
        { 
          status: false, 
          message: errorMessage,
          externalStatus: externalResponse.status
        },
        { status: externalResponse.status }
      );
    }

    let externalData;
    try {
      externalData = JSON.parse(responseText);
      console.log('✅ External API success:', {
        success: externalData.success,
        message: externalData.message,
        hasData: !!externalData.data
      });
    } catch (parseError) {
      console.error('❌ Error parsing external API response:', parseError);
      return NextResponse.json(
        { 
          status: false, 
          message: 'خطأ في تحليل استجابة الخادم الخارجي'
        },
        { status: 500 }
      );
    }

    // ✅ نجحت العملية
    return NextResponse.json({
      status: true,
      success: true,
      message: externalData.message || 'تم إنشاء الحساب بنجاح',
      data: externalData.data || {
        user_id: body.user_id,
        account_type: body.account_type,
        created_at: new Date().toISOString(),
      }
    });

  } catch (error: any) {
    console.error('❌ Error in create-account API:', error);
    return NextResponse.json(
      { 
        status: false, 
        message: 'حدث خطأ في السيرفر',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';