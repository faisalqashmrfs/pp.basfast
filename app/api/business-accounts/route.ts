import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🚨🚨🚨 /api/business-accounts CALLED 🚨🚨🚨');
  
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

    // قراءة FormData
    const formData = await request.formData();
    
    // استخراج البيانات النصية من FormData
    const user_id = formData.get('user_id');
    const company_name = formData.get('company_name');
    const commercial_record = formData.get('commercial_record');
    const validity_period = formData.get('validity_period');
    
    // استخراج الملفات
    const logo = formData.get('logo') as File | null;
    const commercial_register_photo = formData.get('commercial_register_photo') as File | null;

    console.log('📥 Business Data received:', {
      user_id,
      company_name,
      commercial_record,
      validity_period,
      hasLogo: !!logo,
      hasCommercialRegisterPhoto: !!commercial_register_photo,
    });

    // التحقق من البيانات المطلوبة
    const requiredFields = [
      { key: 'user_id', value: user_id, name: 'معرف المستخدم' },
      { key: 'company_name', value: company_name, name: 'اسم الشركة' },
      { key: 'commercial_record', value: commercial_record, name: 'رقم السجل التجاري' },
      { key: 'validity_period', value: validity_period, name: 'تاريخ الصلاحية' },
      { key: 'logo', value: logo, name: 'شعار الشركة' },
      { key: 'commercial_register_photo', value: commercial_register_photo, name: 'صورة السجل التجاري' },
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

    // التحقق من صيغ الملفات
    const allowedImageTypes = [
      'image/png',
      'image/jpg',
      'image/jpeg',
      'image/gif',
    ];

    // التحقق من صيغة الـlogo
    if (logo && !allowedImageTypes.includes(logo.type.toLowerCase())) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'صيغة شعار الشركة غير مدعومة. يجب أن تكون: PNG, JPG, JPEG, GIF'
        },
        { status: 400 }
      );
    }

    // التحقق من صيغة صورة السجل التجاري
    if (commercial_register_photo && !allowedImageTypes.includes(commercial_register_photo.type.toLowerCase())) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'صيغة صورة السجل التجاري غير مدعومة. يجب أن تكون: PNG, JPG, JPEG, GIF'
        },
        { status: 400 }
      );
    }

    // التحقق من تاريخ الصلاحية
    const validityDate = new Date(validity_period as string);
    const today = new Date();
    
    if (validityDate < today) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'تاريخ الصلاحية منتهي' 
        },
        { status: 400 }
      );
    }

    console.log('🔑 Token found, sending to external API');
    console.log('📤 Sending Business data to external API');

    // إنشاء FormData جديد لإرساله إلى الـAPI الخارجي
    const externalFormData = new FormData();
    
    // إضافة البيانات النصية
    externalFormData.append('user_id', user_id as string);
    externalFormData.append('company_name', company_name as string);
    externalFormData.append('commercial_record', commercial_record as string);
    externalFormData.append('validity_period', validity_period as string);

    // إضافة الملفات
    if (logo && logo.size > 0) {
      externalFormData.append('logo', logo);
    }
    
    if (commercial_register_photo && commercial_register_photo.size > 0) {
      externalFormData.append('commercial_register_photo', commercial_register_photo);
    }

    // إرسال البيانات إلى الـAPI الخارجي كـ FormData
    const externalApiUrl = 'https://app.basfast.com/api/business-accounts';
    
    const externalResponse = await fetch(externalApiUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept-Language' : 'ar'
      },
      body: externalFormData,
    });

    const responseText = await externalResponse.text();
    console.log('📨 External API status:', externalResponse.status);
    console.log('📄 External API response:', responseText.substring(0, 300));

    if (!externalResponse.ok) {
      let errorMessage = 'فشل في إنشاء الحساب التجاري';
      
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
      message: externalData.message || 'تم إنشاء الحساب التجاري بنجاح',
      data: externalData.data || {
        account_id: Date.now(),
        user_id,
        company_name,
        status: 'under_review',
        created_at: new Date().toISOString(),
        estimated_completion: '48 ساعة عمل',
      }
    });

  } catch (error: any) {
    console.error('❌ Error in business-accounts API:', error);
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