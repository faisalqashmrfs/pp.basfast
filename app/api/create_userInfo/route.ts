import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🚨🚨🚨 /api/create_userInfo CALLED 🚨🚨🚨');
  
  try {
    // استخراج التوكن من الكوكيز
    const token = request.cookies.get('BFbf')?.value;
    
    if (!token) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'التوكن مطلوب',
        },
        { status: 401 }
      );
    }

    // 🔴 **تغيير من JSON إلى FormData**
    const formData = await request.formData();
    
    // 🔴 **استخراج البيانات النصية من FormData**
    const user_id = formData.get('user_id');
    const name_ar = formData.get('name_ar');
    const father_name_ar = formData.get('father_name_ar');
    const family_name_ar = formData.get('family_name_ar');
    const mother_name_ar = formData.get('mother_name_ar');
    const address = formData.get('address');
    const birth_date = formData.get('birth_date');
    const name_en = formData.get('name_en');
    const father_name_en = formData.get('father_name_en');
    const mother_name_en = formData.get('mother_name_en');
    const family_name_en = formData.get('family_name_en');
    const country_id = formData.get('country_id');
    const city_id = formData.get('city_id');
    
    // 🔴 **استخراج الملف**
    const personal_photo = formData.get('personal_photo') as File | null;
    
    // 🔴 **التحقق من البيانات المطلوبة**
    const requiredFields = [
      { key: 'user_id', value: user_id, name: 'معرف المستخدم' },
      { key: 'name_ar', value: name_ar, name: 'الاسم بالعربي' },
      { key: 'father_name_ar', value: father_name_ar, name: 'اسم الأب بالعربي' },
      { key: 'family_name_ar', value: family_name_ar, name: 'اسم العائلة بالعربي' },
      { key: 'address', value: address, name: 'العنوان' },
      { key: 'birth_date', value: birth_date, name: 'تاريخ الميلاد' },
      { key: 'country_id', value: country_id, name: 'البلد' },
      { key: 'city_id', value: city_id, name: 'المدينة' },
    ];

    const missingFields = requiredFields.filter(field => !field.value);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'بيانات ناقصة',
          missing_fields: missingFields.map(f => f.name)
        },
        { status: 400 }
      );
    }

    // 🔴 **تجميع الاسم الكامل حسب المفاتيح المطلوبة**
    const full_name = `${name_ar} ${father_name_ar} ${family_name_ar}`.trim();
    const full_name_en = `${name_en} ${father_name_en || ''} ${family_name_en || ''}`.trim() || null;

    console.log('🔑 Token found, sending to external API');
    console.log('📤 Formatted user data:', {
      user_id: user_id,
      full_name,
      full_name_en,
      mother_ar: mother_name_ar || null,
      hasPhoto: personal_photo ? 'Yes' : 'No',
      photoSize: personal_photo ? `${personal_photo.size} bytes` : 'No photo'
    });

    // 🔴 **إنشاء FormData جديد لإرساله إلى API الخارجي**
    const externalFormData = new FormData();
    
    // 🔴 **إضافة البيانات النصية**
    externalFormData.append('user_id', user_id as string);
    externalFormData.append('full_name', full_name);
    externalFormData.append('full_name_en', full_name_en || '');
    externalFormData.append('mother_ar', mother_name_ar || '');
    externalFormData.append('mother_en', mother_name_en || '');
    externalFormData.append('date_of_birth', birth_date as string);
    externalFormData.append('address', address as string);
    externalFormData.append('country_id', country_id as string);
    externalFormData.append('city_id', city_id as string);
    externalFormData.append('status', 'pending');
    externalFormData.append('created_at', new Date().toISOString());
    
    // 🔴 **إضافة الملف إذا كان موجوداً**
    if (personal_photo && personal_photo.size > 0) {
      externalFormData.append('photo', personal_photo);
      console.log(`📤 إضافة الصورة للإرسال: ${personal_photo.name} (${personal_photo.size} bytes)`);
    } else {
      externalFormData.append('photo', ''); // إرسال قيمة فارغة إذا لم يكن هناك صورة
    }

    // 🔴 **إرسال البيانات إلى API الخارجي كـ FormData**
    const externalApiUrl = 'https://app.basfast.com/api/creat_userInfo';
    
    console.log('📤 إرسال FormData إلى API الخارجي');
    
    const externalResponse = await fetch(externalApiUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept-Language' : 'ar'
        // لا تضيف 'Content-Type' - سيتم ضبطه تلقائياً مع boundary
      },
      body: externalFormData,
    });

    const responseText = await externalResponse.text();
    console.log('📨 External API status:', externalResponse.status);
    console.log('📄 External API response:', responseText.substring(0, 300));

    if (!externalResponse.ok) {
      let errorMessage = 'فشل في حفظ بيانات الهوية';
      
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
      message: externalData.message || 'تم حفظ بيانات الهوية بنجاح',
      data: externalData.data || {
        user_id: user_id,
        full_name: full_name,
        status: 'pending',
        created_at: new Date().toISOString(),
      }
    });

  } catch (error: any) {
    console.error('❌ Error in create_userInfo API:', error);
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

// 🔴 **التعديل: استبدال config بالطريقة الصحيحة**
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';