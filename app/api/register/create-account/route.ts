// app/api/create-account/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_id, account_type } = body;

    // التحقق من البيانات المدخلة
    if (!user_id || !account_type) {
      return NextResponse.json(
        { status: false, message: 'بيانات غير كاملة' },
        { status: 400 }
      );
    }

    if (!['normal', 'marketer'].includes(account_type)) {
      return NextResponse.json(
        { status: false, message: 'نوع حساب غير صالح' },
        { status: 400 }
      );
    }

    // هنا في الواقع ستحفظ في قاعدة البيانات
    // ولكن للاختبار نعود بنجاح
    
    // حفظ في قاعدة بيانات وهمية
    const accountData = {
      id: Date.now(),
      user_id,
      account_type,
      created_at: new Date().toISOString(),
      status: 'pending'
    };

    return NextResponse.json({
      status: true,
      message: 'تم تحديد نوع الحساب بنجاح',
      data: accountData
    });

  } catch (error) {
    console.error('Error in create-account API:', error);
    return NextResponse.json(
      { status: false, message: 'خطأ في الخادم' },
      { status: 500 }
    );
  }
}