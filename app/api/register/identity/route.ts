import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🆔 /api/register/identity called');
  
  try {
    // 1. قراءة التوكن من الكوكيز
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى'
        },
        { status: 401 }
      );
    }

    // 2. قراءة البيانات من body
    const body = await request.json();
    const {
      name_ar,
      father_name_ar,
      family_name_ar,
      mother_name_ar,
      address,
      birth_date,
      name_en,
      father_name_en,
      mother_name_en,
      family_name_en,
      personal_photo,
      user_id
    } = body;

    // 3. التحقق من البيانات المطلوبة
    const requiredFields = [
      'name_ar', 'father_name_ar', 'family_name_ar', 'mother_name_ar',
      'address', 'birth_date',
      'name_en', 'father_name_en', 'family_name_en', 'mother_name_en',
      'personal_photo', 'user_id'
    ];

    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'MISSING_FIELDS',
          message: `حقول مطلوبة: ${missingFields.join(', ')}`,
          fields: missingFields
        },
        { status: 400 }
      );
    }

    console.log('📤 إرسال بيانات الهوية لـ API الخارجي');

    // 4. إرسال البيانات لـ API الخارجي
    const externalResponse = await fetch('https://app.basfast.com/api/create_userInfo', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify({
        name_ar,
        father_name_ar,
        family_name_ar,
        mother_name_ar,
        address,
        birth_date,
        name_en,
        father_name_en,
        mother_name_en,
        family_name_en,
        personal_photo, // Base64 string
        user_id
      }),
    });

    const responseText = await externalResponse.text();
    console.log('📨 API response status:', externalResponse.status);

    if (!externalResponse.ok) {
      let errorMessage = 'فشل في حفظ بيانات الهوية';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // إذا كان الرد غير JSON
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

    // 5. تحليل الرد الناجح
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
      console.log('✅ تم حفظ بيانات الهوية بنجاح');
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

    // 6. إرجاع النتيجة
    return NextResponse.json({
      success: true,
      message: 'تم حفظ بيانات الهوية بنجاح',
      data: parsedData.data || parsedData,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Error in identity API:', error);
    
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