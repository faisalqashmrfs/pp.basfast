// app/api/proxy/office-infos/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 1. قراءة التوكن من الكوكي (BFbf) - httpOnly
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      console.log('❌ No BFbf token found in cookies');
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    // 2. قراءة معاملات البحث من URL
    const { searchParams } = new URL(request.url);
    const countryId = searchParams.get('country_id');
    const cityId = searchParams.get('city_id');
    
    if (!countryId || !cityId) {
      return NextResponse.json(
        { 
          success: false,
          error: 'MISSING_PARAMS',
          message: 'يجب إرسال country_id و city_id'
        },
        { status: 400 }
      );
    }

    // 3. إرسال الطلب إلى API الخارجي مع التوكن
    console.log(`🔍 Fetching office data: country=${countryId}, city=${cityId}`);
    
    const externalResponse = await fetch(
      `https://app.basfast.com/api/officeInfos?country_id=${countryId}&city_id=${cityId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Language' : 'ar'
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    console.log('📨 External API response status:', externalResponse.status);

    if (!externalResponse.ok) {
      const errorText = await externalResponse.text();
      console.error('❌ External API error:', errorText);
      
      let errorMessage = 'حدث خطأ في جلب بيانات المكاتب';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // لا شيء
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

    // 4. تحويل الاستجابة وإرجاعها
    const data = await externalResponse.json();
    
    return NextResponse.json({
      success: true,
      data: data.data || [],
      message: data.message || 'تم جلب البيانات بنجاح'
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      }
    });

  } catch (error: any) {
    console.error('❌ Error in office proxy API:', error);
    
    let errorMessage = 'حدث خطأ في السيرفر';
    let statusCode = 500;
    
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      errorMessage = 'انتهت مهلة الاتصال بالخادم';
      statusCode = 408;
    } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
      errorMessage = 'تعذر الاتصال بالخادم الخارجي';
      statusCode = 502;
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: statusCode }
    );
  }
}

// دالة OPTIONS لـ CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie',
      'Access-Control-Allow-Credentials': 'true',
    },
  });
}