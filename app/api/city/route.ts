// app/api/city/route.ts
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
    const countryId = searchParams.get('country_id');
    const lang = searchParams.get('lang') || 'ar';
    
    if (!countryId) {
      return NextResponse.json(
        { 
          status: false,
          error: 'MISSING_PARAMS',
          message: 'معرف البلد مطلوب'
        },
        { status: 400 }
      );
    }

    console.log(`🏙️ جلب المدن للبلد: ${countryId}`);

    // 2. إرسال الطلب إلى API الخارجي
    const externalResponse = await fetch(`https://app.basfast.com/api/cities?country_id=${countryId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      signal: AbortSignal.timeout(10000),
    });

    console.log('📨 استجابة API المدن:', externalResponse.status);

    if (!externalResponse.ok) {
      const errorText = await externalResponse.text();
      console.error('❌ خطأ في API المدن:', errorText);
      
      let errorMessage = 'حدث خطأ في جلب قائمة المدن';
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
    
    console.log('✅ بيانات المدن المستلمة:', {
      hasData: !!externalData.data,
      dataType: typeof externalData.data,
      dataLength: Array.isArray(externalData.data) ? externalData.data.length : 'N/A'
    });

    let citiesData = [];

    // 4. معالجة البيانات حسب هيكل الاستجابة المتوقع
    if (externalData.data && Array.isArray(externalData.data)) {
      // إذا كانت البيانات عبارة عن مصفوفة مباشرة
      citiesData = externalData.data.map((city: any) => ({
        id: city.id || city.city_id || 0,
        name: lang === 'en' ? (city.name_en || city.city || city.name) : (city.name_ar || city.city || city.name),
        country_id: parseInt(countryId)
      })).filter((city: any) => city.id > 0 && city.name); // تصفية المدن الصالحة
    } else if (externalData.data && externalData.data.cities) {
      // إذا كانت البيانات في حقل cities
      citiesData = externalData.data.cities.map((city: any) => ({
        id: city.id || city.city_id || 0,
        name: lang === 'en' ? (city.name_en || city.city || city.name) : (city.name_ar || city.city || city.name),
        country_id: parseInt(countryId)
      })).filter((city: any) => city.id > 0 && city.name);
    } else if (externalData.cities) {
      // إذا كانت البيانات في الجذر الرئيسي
      citiesData = externalData.cities.map((city: any) => ({
        id: city.id || city.city_id || 0,
        name: lang === 'en' ? (city.name_en || city.city || city.name) : (city.name_ar || city.city || city.name),
        country_id: parseInt(countryId)
      })).filter((city: any) => city.id > 0 && city.name);
    }

    // 5. إذا لم تكن هناك بيانات، نستخدم بيانات افتراضية حسب البلد
    if (citiesData.length === 0) {
      console.warn(`⚠️ لم يتم العثور على مدن للبلد ${countryId}، استخدام بيانات افتراضية`);
      
      const defaultCities: Record<number, Array<{id: number, name: string}>> = {
        1: [ // السعودية
          { id: 1, name: 'الرياض' },
          { id: 2, name: 'جدة' },
          { id: 3, name: 'مكة المكرمة' },
          { id: 4, name: 'المدينة المنورة' },
          { id: 5, name: 'الدمام' },
        ],
        10: [ // سوريا
          { id: 1001, name: 'دمشق' },
          { id: 1002, name: 'حلب' },
          { id: 1003, name: 'حمص' },
          { id: 1004, name: 'اللاذقية' },
        ],
        // يمكنك إضافة المزيد
      };

      citiesData = defaultCities[parseInt(countryId)] || [];
    }

    console.log(`✅ عدد المدن المعالجة: ${citiesData.length}`);

    return NextResponse.json({
      status: true,
      data: citiesData,
      count: citiesData.length,
      message: externalData.message || 'تم جلب المدن بنجاح'
    });

  } catch (error: any) {
    console.error('❌ خطأ في API المدن:', error);
    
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