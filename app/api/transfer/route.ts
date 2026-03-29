// app/api/transfer/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🏦 /api/transfer called');
  
  try {
    // 1. قراءة التوكن من الكوكيز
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

    // 2. قراءة البيانات من body الطلب
    const body = await request.json();
    const { coin_id, amount, reciever_account, type = "internal" } = body;

    console.log('📤 بيانات التحويل:', {
      coin_id,
      amount,
      reciever_account,
      type
    });

    // 3. التحقق من البيانات المطلوبة
    if (!coin_id || !amount || !reciever_account) {
      return NextResponse.json(
        { 
          success: false,
          error: 'BAD_REQUEST',
          message: 'يجب إدخال جميع البيانات المطلوبة'
        },
        { status: 400 }
      );
    }

    // 4. إرسال الطلب إلى API الخارجي
    console.log('🚀 إرسال طلب التحويل إلى API الخارجي...');
    
    const externalResponse = await fetch('https://app.basfast.com/api/store-transacrion', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify({
        coin_id,
        amount,
        reciever_account,
        type
      }),
    });

    console.log('📨 API response status:', externalResponse.status);

    // 5. قراءة الاستجابة
    const responseText = await externalResponse.text();
    
    if (!externalResponse.ok) {
      console.error('❌ External API error:', responseText);
      
      let errorMessage = 'حدث خطأ في إرسال التحويل';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // إذا كان الرد HTML
        if (responseText.includes('<html') || responseText.includes('<!DOCTYPE')) {
          errorMessage = 'الخادم يعيد صفحة HTML بدلاً من JSON';
        }
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'EXTERNAL_API_ERROR',
          message: errorMessage,
          status: externalResponse.status
        },
        { status: externalResponse.status }
      );
    }

    // 6. تحليل الرد الناجح
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
      console.log('✅ تم إرسال التحويل بنجاح:', parsedData);
    } catch (parseError) {
      console.error('❌ Error parsing transfer response:', parseError);
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: 'خطأ في تحليل استجابة الخادم'
        },
        { status: 500 }
      );
    }

    // 7. إرجاع النتيجة
    return NextResponse.json({
      success: true,
      message: 'تم إرسال التحويل بنجاح',
      data: parsedData.data || parsedData,
      transactionId: parsedData.id || parsedData.transaction_id,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Error in transfer API:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر',
        details: process.env.NODE_ENV === 'development' ? {
          name: error.name,
          message: error.message,
        } : undefined
      },
      { status: 500 }
    );
  }
}