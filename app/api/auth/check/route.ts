import { NextResponse } from 'next/server';

export async function GET() {
  console.log('✅ /api/auth/check API called');
  
  try {
    // إرجاع استجابة بسيطة للاختبار
    return NextResponse.json({
      authenticated: false,
      message: 'Auth check API is working',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in auth check API:', error);
    
    // إرجاع استجابة ناجحة حتى في حالة الخطأ
    return NextResponse.json({
      authenticated: false,
      message: 'Auth check error (but API is working)',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}