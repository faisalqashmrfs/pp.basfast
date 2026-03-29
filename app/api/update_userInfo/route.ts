// app/api/update_userInfo/route.ts
import { NextRequest, NextResponse } from 'next/server';

const userDocuments: any[] = [];

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      user_id,
      country_id,
      city_id,
      idNumber,
      document_type,
      front_card_image,
      back_card_image,
    } = body;

    // التحقق من البيانات المطلوبة
    const requiredFields = [
      'user_id',
      'country_id',
      'city_id',
      'idNumber',
      'document_type',
      'front_card_image',
    ];

    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'بيانات ناقصة',
          missing_fields: missingFields 
        },
        { status: 400 }
      );
    }

    // التحقق من أنواع الوثائق المسموحة
    const allowedDocumentTypes = ['id_card', 'passport', 'driver_license', 'other'];
    if (!allowedDocumentTypes.includes(document_type)) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'نوع وثيقة غير مسموح به' 
        },
        { status: 400 }
      );
    }

    // التحقق من أن الهوية الوطنية تتطلب صورة خلفية
    if (document_type === 'id_card' && !back_card_image) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'صورة الوجه الخلفي للهوية مطلوبة' 
        },
        { status: 400 }
      );
    }

    // إنشاء سجل الوثيقة
    const documentRecord = {
      id: Date.now(),
      user_id,
      country_id,
      city_id,
      idNumber,
      document_type,
      front_card_image,
      back_card_image: back_card_image || null,
      verification_status: 'pending',
      submitted_at: new Date().toISOString(),
      verified_at: null,
      verified_by: null,
    };

    // حفظ الوثيقة
    userDocuments.push(documentRecord);

    return NextResponse.json({
      status: true,
      message: 'تم حفظ بيانات الوثيقة بنجاح',
      data: {
        document_id: documentRecord.id,
        verification_status: documentRecord.verification_status,
        estimated_review_time: '24-48 ساعة عمل',
        next_step: '/register/success',
      }
    });

  } catch (error) {
    console.error('Error in update_userInfo:', error);
    return NextResponse.json(
      { status: false, message: 'حدث خطأ في الخادم' },
      { status: 500 }
    );
  }
}