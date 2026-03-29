import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('🏦 /api/external/transactions called');
  
  try {
    // 1. قراءة التوكن من الكوكي
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    // 2. قراءة معاملات الفلترة من query parameters
    const searchParams = request.nextUrl.searchParams;
    const date_from = searchParams.get('date_from');
    const date_to = searchParams.get('date_to');
    const coin_id = searchParams.get('coin_id');
    const transactions = searchParams.get('transactions');
    
    console.log('🔍 Filter parameters:', {
      date_from,
      date_to,
      coin_id,
      transactions
    });

    // 3. بناء URL للـ API الخارجي مع الفلاتر
    const externalUrl = new URL('https://app.basfast.com/api/user-transactions');
    
    // إضافة الفلاتر إلى الـ URL إذا كانت موجودة
    if (date_from) externalUrl.searchParams.append('date_from', date_from);
    if (date_to) externalUrl.searchParams.append('date_to', date_to);
    if (coin_id) externalUrl.searchParams.append('coin_id', coin_id);
    if (transactions) externalUrl.searchParams.append('transactions', transactions);
    
    console.log('🚀 Fetching transactions from:', externalUrl.toString());

    // 4. إرسال الطلب إلى API الخارجي
    const externalResponse = await fetch(externalUrl.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
    });

    console.log('📨 Transactions API response status:', externalResponse.status);

    // 5. قراءة الاستجابة
    const responseText = await externalResponse.text();
    
    if (!externalResponse.ok) {
      console.error('❌ External API error:', responseText);
      
      let errorMessage = 'حدث خطأ في جلب بيانات المعاملات';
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
      console.log('✅ Transactions data parsed successfully');
      console.log('✅ Transactions count:', parsedData.data?.transaction?.length || parsedData.transactions?.length || 0);
    } catch (parseError) {
      console.error('❌ Error parsing transactions response:', parseError);
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: 'خطأ في تحليل استجابة الخادم'
        },
        { status: 500 }
      );
    }

    // 7. إرجاع البيانات
    return NextResponse.json({
      success: true,
      message: 'تم جلب بيانات المعاملات بنجاح',
      data: parsedData.data || parsedData,
      filters: {
        date_from,
        date_to,
        coin_id,
        transactions
      },
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Error in transactions API:', error);
    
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