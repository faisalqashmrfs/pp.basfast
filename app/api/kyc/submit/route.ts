// app/api/kyc/submit/route.ts
import { log } from 'console';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  console.log('🚨🚨🚨 /api/kyc/submit CALLED 🚨🚨🚨');
  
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
    const email = formData.get('email');
    const phone_number = formData.get('phone_number'); // ✅ تم التغيير هنا
    const id_number = formData.get('id_number');
    const document_type = formData.get('document_type');
    const expected_dollar = formData.get('expected_dollar');
    const expected_syp = formData.get('expected_syp');
    const kyc_type = formData.get('kyc_type');
    const registration_method = formData.get('registration_method');
    const submitted_at = formData.get('submitted_at');
    
    // استخراج الملفات
    const front_card_image = formData.get('front_card_image') as File | null;
    const back_card_image = formData.get('back_card_image') as File | null;
    const expected_photo = formData.get('expected_photo') as File | null;

    console.log('📥 KYC Data received:', {
      user_id,
      email,
      phone_number, // ✅ تم التغيير
      id_number,
      document_type,
      hasFrontImage: !!front_card_image,
      hasBackImage: !!back_card_image,
      hasExpectedPhoto: !!expected_photo,
    });

    // التحقق من البيانات المطلوبة
    const requiredFields = [
      { key: 'user_id', value: user_id, name: 'معرف المستخدم' },
      { key: 'id_number', value: id_number, name: 'رقم الوثيقة' },
      { key: 'document_type', value: document_type, name: 'نوع الوثيقة' },
      { key: 'front_card_image', value: front_card_image, name: 'صورة الوثيقة الأمامية' },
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

    // التحقق من الحقول الإضافية حسب طريقة التسجيل
    if (registration_method === 'email' && !phone_number) { // ✅ تم التغيير هنا
      return NextResponse.json(
        { 
          status: false, 
          message: 'رقم الهاتف مطلوب (للتسجيل بالبريد الإلكتروني)'
        },
        { status: 400 }
      );
    }

    if (registration_method === 'phone' && !email) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'البريد الإلكتروني مطلوب (للتسجيل برقم الهاتف)'
        },
        { status: 400 }
      );
    }

    // التحقق من أنواع الوثائق المسموحة
    const allowedDocumentTypes = ['id_card', 'passport', 'driving_license', 'family_record'];
    if (!allowedDocumentTypes.includes(document_type as string)) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'نوع وثيقة غير مسموح به' 
        },
        { status: 400 }
      );
    }

    if (document_type === 'id_card' && !back_card_image) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'صورة الوجه الخلفي للهوية مطلوبة' 
        },
        { status: 400 }
      );
    }

    console.log('🔑 Token found, sending to external API');
    console.log('📤 Sending KYC data to external API');

    // إنشاء FormData جديد لإرساله إلى الـAPI الخارجي
    const externalFormData = new FormData();
    
    // إضافة البيانات النصية
    externalFormData.append('user_id', user_id as string);
    
    if (email) externalFormData.append('email', email as string);
    if (phone_number) externalFormData.append('mobile_number', phone_number as string);
    
    externalFormData.append('id_number', id_number as string);
    externalFormData.append('document_type', document_type as string);
    
    if (expected_dollar) externalFormData.append('expected_dollar', expected_dollar as string);
    if (expected_syp) externalFormData.append('expected_syp', expected_syp as string);
    
    externalFormData.append('kyc_type', kyc_type as string);
    if (registration_method) externalFormData.append('registration_method', registration_method as string);
    externalFormData.append('submitted_at', submitted_at as string);

    // إضافة الملفات
    if (front_card_image && front_card_image.size > 0) {
      externalFormData.append('front_card_image', front_card_image);
    }
    
    if (back_card_image && back_card_image.size > 0) {
      externalFormData.append('back_card_image', back_card_image);
    }
    
    if (expected_photo && expected_photo.size > 0) {
      externalFormData.append('expected_photo', expected_photo);
    }

    // إرسال البيانات إلى الـAPI الخارجي كـ FormData       submit
    const externalApiUrl = 'https://app.basfast.com/api/kyc/submit';
    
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
      let errorMessage = 'فشل في تقديم طلب التحقق من الهوية';
      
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
      message: externalData.message || 'تم تقديم طلب التحقق من الهوية بنجاح',
      data: externalData.data || {
        kyc_id: Date.now(),
        user_id,
        kyc_type,
        verification_status: 'pending',
        submitted_at: new Date().toISOString(),
        estimated_review_time: '24-48 ساعة عمل',
      }
    });

  } catch (error: any) {
    console.error('❌ Error in kyc/submit API:', error);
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

// تهيئة لمنع تحليل body كـ JSON
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';