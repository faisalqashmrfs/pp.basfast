import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// مهم: إضافة dynamic export لمنع التصدير الثابت
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  console.log('🏦 /api/external/account called');
  
  try {
    // 1. قراءة التوكن من الكوكي (الاسم الصحيح BFbf)
    const authToken = request.cookies.get('BFbf')?.value;
    
    console.log('🔍 Looking for BFbf cookie:', !!authToken);
    
    if (!authToken) {
      console.log('❌ No auth token (BFbf) found in cookies');
      console.log('🍪 Available cookies:', request.cookies.getAll());
      
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    // 2. إرسال الطلب إلى API الخارجي
    console.log('🚀 Fetching account data from external API...');
    console.log('🔑 Token length:', authToken.length);
    console.log('🔑 Token first 20 chars:', authToken.substring(0, 20) + '...');
    
    const externalResponse = await fetch('https://app.basfast.com/api/account', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
    });

    console.log('📨 External API response status:', externalResponse.status);
    console.log('📨 External API response headers:', Object.fromEntries(externalResponse.headers.entries()));

    // 3. قراءة الاستجابة
    const responseText = await externalResponse.text();
    
    // تسجيل أول 500 حرف من الاستجابة للتصحيح
    console.log('📄 Response text (first 500 chars):', responseText.substring(0, 500));
    
    if (!externalResponse.ok) {
      console.error('❌ External API error status:', externalResponse.status);
      console.error('❌ External API error response:', responseText);
      
      let errorMessage = 'حدث خطأ في جلب بيانات الحساب';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // إذا كان الرد HTML وليس JSON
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

    // 4. تحليل الرد الناجح
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
      console.log('✅ Account data parsed successfully');
      console.log('✅ Account number:', parsedData.data?.account);
      console.log('✅ Wallets count:', parsedData.data?.wallets?.length || 0);
    } catch (parseError) {
      console.error('❌ Error parsing account response:', parseError);
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: 'خطأ في تحليل استجابة الخادم'
        },
        { status: 500 }
      );
    }

    // 5. إرجاع البيانات
    return NextResponse.json({
      success: true,
      message: 'تم جلب بيانات الحساب بنجاح',
      data: parsedData.data || parsedData,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('❌ Error in account API:', error);
    
    // تسجيل تفاصيل الخطأ
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'SERVER_ERROR',
        message: 'حدث خطأ في السيرفر',
        details: process.env.NODE_ENV === 'development' ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : undefined
      },
      { status: 500 }
    );
  }
}

// إضافة دالة OPTIONS لـ CORS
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

// إضافة دالة HEAD لـ CORS
export async function HEAD(request: NextRequest) {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS, HEAD',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie',
      'Access-Control-Allow-Credentials': 'true',
    },
  });
}