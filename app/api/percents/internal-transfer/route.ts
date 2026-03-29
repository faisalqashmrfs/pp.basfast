import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('💰 /api/percents/internal-transfer called');
  
  try {
    // 1. قراءة التوكن من الكوكي (HTTPOnly)
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      console.error('❌ No auth token found');
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    // 2. قراءة معامل coin_id من query parameters
    const searchParams = request.nextUrl.searchParams;
    const coin_id = searchParams.get('coin_id');
    
    if (!coin_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'MISSING_COIN_ID',
          message: 'معرف العملة مطلوب'
        },
        { status: 400 }
      );
    }
    
    console.log('🔍 Fetching percent for coin_id:', coin_id);

    // 3. بناء URL للـ API الخارجي
    const externalUrl = new URL('https://app.basfast.com/api/percents/internal-transfer');
    externalUrl.searchParams.append('coin_id', coin_id);
    
    console.log('🚀 Fetching from external API:', externalUrl.toString());

    // 4. إرسال الطلب إلى API الخارجي مع التوكن
    const externalResponse = await fetch(externalUrl.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language': 'ar'
      },
    });

    console.log('📨 External API response status:', externalResponse.status);

    // 5. قراءة الاستجابة
    const responseText = await externalResponse.text();
    
    if (!externalResponse.ok) {
      console.error('❌ External API error:', responseText);
      
      let errorMessage = 'حدث خطأ في جلب نسبة التحويل';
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
      console.log('✅ Percent data parsed successfully:', parsedData);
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

    // 7. التحقق من بنية البيانات المتوقعة
    // نتوقع استجابة مثل: { "data": { "percent": 0.5 }, "message": "done" }
    if (parsedData.data && typeof parsedData.data.percent === 'number') {
      // إرجاع البيانات بنفس البنية التي يتوقعها الـ frontend
      return NextResponse.json({
        success: true,
        message: 'تم جلب نسبة التحويل بنجاح',
        data: {
          percent: parsedData.data.percent
        }
      });
    } else {
      // إذا كانت البنية مختلفة، نحاول استخراج النسبة بطرق أخرى
      console.warn('⚠️ Unexpected response structure:', parsedData);
      
      // محاولة العثور على النسبة في أي مكان في الاستجابة
      let percent = null;
      if (parsedData.percent) {
        percent = parsedData.percent;
      } else if (parsedData.data?.percent) {
        percent = parsedData.data.percent;
      } else if (parsedData.value) {
        percent = parsedData.value;
      }
      
      if (percent !== null) {
        return NextResponse.json({
          success: true,
          message: 'تم جلب نسبة التحويل بنجاح',
          data: {
            percent: parseFloat(percent)
          }
        });
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_RESPONSE',
          message: 'استجابة غير متوقعة من الخادم',
          receivedData: parsedData
        },
        { status: 500 }
      );
    }

  } catch (error: any) {
    console.error('❌ Error in percents API:', error);
    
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

// يمكن إضافة معالجة POST إذا لزم الأمر
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { 
      success: false,
      error: 'METHOD_NOT_ALLOWED',
      message: 'طريقة POST غير مدعومة'
    },
    { status: 405 }
  );
}