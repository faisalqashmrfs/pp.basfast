// app/api/validate-account/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('🔍 /api/validate-account called');
  
  try {
    // 1. قراءة التوكن من الكوكيز (HTTP Only)
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    // 2. قراءة المعاملات من query
    const searchParams = request.nextUrl.searchParams;
    const account_number = searchParams.get('account_number');
    const coin_id = searchParams.get('coin_id');

    if (!account_number || !coin_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'BAD_REQUEST',
          message: 'يجب إدخال رقم الحساب واختيار العملة'
        },
        { status: 400 }
      );
    }

    console.log(`🔍 التحقق من الحساب: ${account_number} للعملة: ${coin_id}`);

    // 3. إرسال الطلب إلى API الخارجي
    const response = await fetch(
      `https://app.basfast.com/api/get-sender-account?account_number=${account_number}&coin_id=${coin_id}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Language' : 'ar'
        },
      }
    );

    const responseText = await response.text();
    console.log('📨 API response status:', response.status);

    if (!response.ok) {
      let errorMessage = 'فشل التحقق من الحساب';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // إذا كان الرد غير JSON
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'VALIDATION_FAILED',
          message: errorMessage,
          status: response.status
        },
        { status: response.status }
      );
    }

    // 4. تحليل الرد الناجح
    let data;
    try {
      data = JSON.parse(responseText);
      console.log('✅ تم التحقق من الحساب بنجاح');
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

    // 5. إرجاع البيانات
    return NextResponse.json({
      success: true,
      message: 'تم التحقق من الحساب بنجاح',
      data: data.data || data,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Error in validate-account API:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر',
      },
      { status: 500 }
    );
  }
}