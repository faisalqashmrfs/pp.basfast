// app/api/country/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // 1. قراءة التوكن من الكوكي (BFbf) - httpOnly
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      console.log('❌ No BFbf token found in cookies');
      return NextResponse.json(
        { 
          status: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const lang = searchParams.get('lang') || 'ar';
    
    console.log('🌍 جلب قائمة البلدان الحقيقية...');

    // 2. إرسال الطلب إلى API الخارجي
    const externalResponse = await fetch('https://app.basfast.com/api/countries', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      signal: AbortSignal.timeout(10000),
    });

    console.log('📨 استجابة API البلدان:', externalResponse.status);

    if (!externalResponse.ok) {
      const errorText = await externalResponse.text();
      console.error('❌ خطأ في API البلدان:', errorText);
      
      let errorMessage = 'حدث خطأ في جلب قائمة البلدان';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // لا شيء
      }
      
      return NextResponse.json(
        { 
          status: false,
          error: 'EXTERNAL_API_ERROR',
          message: errorMessage
        },
        { status: externalResponse.status }
      );
    }

    // 3. تحليل الاستجابة
    const externalData = await externalResponse.json();
    
    console.log('✅ بيانات البلدان المستلمة:', {
      hasData: !!externalData.data,
      dataType: typeof externalData.data,
      dataLength: Array.isArray(externalData.data) ? externalData.data.length : 'N/A'
    });

    let countriesData = [];

    // 4. معالجة البيانات حسب هيكل الاستجابة المتوقع
    if (externalData.data && Array.isArray(externalData.data)) {
      // إذا كانت البيانات عبارة عن مصفوفة مباشرة
      countriesData = externalData.data.map((country: any) => ({
        id: country.id || country.country_id || 0,
        name: lang === 'en' ? (country.name_en || country.name) : (country.name_ar || country.name),
        code: country.code || country.country_code || ''
      })).filter((country: any) => country.id > 0); // تصفية البلدان ذات المعرف الصحيح
    } else if (externalData.data && externalData.data.countries) {
      // إذا كانت البيانات في حقل countries
      countriesData = externalData.data.countries.map((country: any) => ({
        id: country.id || country.country_id || 0,
        name: lang === 'en' ? (country.name_en || country.name) : (country.name_ar || country.name),
        code: country.code || country.country_code || ''
      })).filter((country: any) => country.id > 0);
    } else if (externalData.countries) {
      // إذا كانت البيانات في الجذر الرئيسي
      countriesData = externalData.countries.map((country: any) => ({
        id: country.id || country.country_id || 0,
        name: lang === 'en' ? (country.name_en || country.name) : (country.name_ar || country.name),
        code: country.code || country.country_code || ''
      })).filter((country: any) => country.id > 0);
    }


    return NextResponse.json({
      status: true,
      data: countriesData,
      count: countriesData.length,
      message: externalData.message || 'تم جلب البلدان بنجاح'
    });

  } catch (error: any) {
    console.error('❌ خطأ في API البلدان:', error);
    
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
        status: false,
        error: 'SERVER_ERROR',
        message: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: statusCode }
    );
  }
}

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

export const dynamic = 'force-dynamic'; // للـAPIs الديناميكية التي تستقبل ملفات
export const runtime = 'nodejs'; // لـAPIs التي تحتاج Node.js APIs