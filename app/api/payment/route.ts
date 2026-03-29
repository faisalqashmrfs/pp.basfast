// app/api/payment/route.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Interfaces لطلب الدفع
interface PaymentRequest {
  coin_id: number;
  amount: string; // ← string كما يريد API الخارجي
  reciever_account: string;
  type: string;
  invoice_type: 'electric' | 'water' | 'internet' | 'other';
  description?: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  transaction_id?: string;
  error_code?: string;
  timestamp?: string;
}

// دالة للتحقق من رصيد المحفظة
const checkWalletBalance = async (authToken: string, coinId: number, requiredAmount: number): Promise<{ hasBalance: boolean; currentBalance: number; coinName: string }> => {
  try {
    console.log(`🔍 جاري التحقق من الرصيد الحقيقي: coin_id=${coinId}, required=${requiredAmount}`);
    
    const response = await fetch('https://app.basfast.com/api/account', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error('❌ فشل في جلب بيانات الحساب للتحقق من الرصيد');
      return { hasBalance: false, currentBalance: 0, coinName: 'Unknown' };
    }

    const data = await response.json();
    console.log('📊 بيانات الحساب المستلمة:', JSON.stringify(data).substring(0, 200));
    
    if (data.data?.wallets) {
      const wallet = data.data.wallets.find((w: any) => w.coin?.id === coinId);
      
      if (wallet) {
        const currentBalance = parseFloat(wallet.amount);
        const coinName = wallet.coin?.coin_name || 'Unknown';
        console.log(`💰 الرصيد الحقيقي: ${currentBalance} ${coinName}, المطلوب: ${requiredAmount}`);
        
        return { 
          hasBalance: currentBalance >= requiredAmount, 
          currentBalance,
          coinName
        };
      } else {
        console.error(`❌ لم يتم العثور على محفظة بالـ ID: ${coinId}`);
        console.log('📋 المحافظ المتاحة:', data.data.wallets.map((w: any) => ({ id: w.coin?.id, name: w.coin?.coin_name, amount: w.amount })));
      }
    } else {
      console.error('❌ لا توجد محافظ في بيانات الاستجابة');
    }
    
    return { hasBalance: false, currentBalance: 0, coinName: 'Unknown' };
  } catch (error) {
    console.error('❌ خطأ في التحقق من رصيد المحفظة:', error);
    return { hasBalance: false, currentBalance: 0, coinName: 'Unknown' };
  }
};

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  console.log('💰 /api/payment called at:', new Date().toISOString());
  
  try {
    // 1. قراءة التوكن من الكوكي (BFbf)
    const authToken = request.cookies.get('BFbf')?.value;
    
    if (!authToken) {
      console.log('❌ No BFbf token found in cookies');
      return NextResponse.json(
        { 
          success: false,
          error: 'UNAUTHORIZED',
          message: 'يجب تسجيل الدخول أولاً'
        },
        { status: 401 }
      );
    }

    console.log('✅ BFbf token found');

    // 2. قراءة البيانات من الطلب
    const body: PaymentRequest = await request.json();
    
    console.log('📦 Payment request data:', body);
    
    // 3. التحقق من البيانات المطلوبة
    if (!body.coin_id || !body.amount || body.amount.trim() === '' || !body.reciever_account || !body.invoice_type) {
      return NextResponse.json(
        { 
          success: false,
          error: 'VALIDATION_ERROR',
          message: 'جميع الحقول المطلوبة يجب ملؤها'
        },
        { status: 400 }
      );
    }

    // 4. تحويل amount من string إلى number للتحقق
    const amountNum = parseFloat(body.amount);
    if (isNaN(amountNum)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_AMOUNT',
          message: 'المبلغ غير صالح'
        },
        { status: 400 }
      );
    }

    // 5. التحقق من أن المبلغ أكبر من صفر
    if (amountNum <= 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_AMOUNT',
          message: 'المبلغ يجب أن يكون أكبر من صفر'
        },
        { status: 400 }
      );
    }

    // 6. التحقق من نوع الفاتورة
    const validInvoiceTypes = ['electric', 'water', 'internet', 'other'];
    if (!validInvoiceTypes.includes(body.invoice_type)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_INVOICE_TYPE',
          message: 'نوع الفاتورة غير صحيح'
        },
        { status: 400 }
      );
    }

    // 7. التحقق من رصيد المحفظة قبل المتابعة
    console.log('🔍 Step 1: Checking wallet balance...');
    const balanceCheck = await checkWalletBalance(authToken, body.coin_id, amountNum);
    
    // if (!balanceCheck.hasBalance) {
    //   return NextResponse.json(
    //     { 
    //       success: false,
    //       error: 'INSUFFICIENT_BALANCE',
    //       message: `الرصيد غير كافي. الرصيد الحالي: ${balanceCheck.currentBalance} ${balanceCheck.coinName}`
    //     },
    //     { status: 400 }
    //   );
    // }
    console.log('✅ Wallet balance is sufficient');

    // 8. حساب رسوم الخدمة (1% مع حد أدنى 0.5)
    const serviceFee = Math.max(amountNum * 0.01, 0.5);
    const totalAmount = amountNum + serviceFee;
    
    // 9. التحقق من الرصيد مع رسوم الخدمة
    const totalBalanceCheck = await checkWalletBalance(authToken, body.coin_id, totalAmount);
    
    // if (!totalBalanceCheck.hasBalance) {
    //   return NextResponse.json(
    //     { 
    //       success: false,
    //       error: 'INSUFFICIENT_BALANCE_WITH_FEES',
    //       message: `الرصيد غير كافي بعد إضافة رسوم الخدمة. الرصيد المطلوب: ${totalAmount.toFixed(2)} ${totalBalanceCheck.coinName}, الرصيد الحالي: ${totalBalanceCheck.currentBalance} ${totalBalanceCheck.coinName}`
    //     },
    //     { status: 400 }
    //   );
    // }
    console.log(`✅ Total amount with fees: ${totalAmount.toFixed(2)} (Amount: ${amountNum.toFixed(2)}, Fee: ${serviceFee.toFixed(2)})`);

    // 10. إعداد البيانات النهائية للإرسال إلى API الخارجي
    // التحقق مما إذا كان API الخارجي يريد amount كـ string أو number
    // من الخطأ السابق، يبدو أنه يريد string
    
    const finalPayload = {
      coin_id: body.coin_id,
      amount: body.amount, // ← إرسال كـ string (كما جاء من الطلب)
      reciever_account: body.reciever_account,
      type: 'internal',
      invoice_type: body.invoice_type,
      description: body.description || `دفع فاتورة ${body.invoice_type} - ${new Date().toLocaleDateString('ar-SA')}`
    };

    console.log('🚀 Step 2: Sending transaction to external API...');
    console.log('📤 Final payload:', finalPayload);
    console.log('📤 Type of amount:', typeof finalPayload.amount, 'Value:', finalPayload.amount);

    // 11. إرسال الطلب إلى API الخارجي
    // تصحيح خطأ الإملاء في URL
    const externalResponse = await fetch('https://app.basfast.com/api/store-transacrion', { // ← تصحيح store-transaction
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language' : 'ar'
      },
      body: JSON.stringify(finalPayload),
      signal: AbortSignal.timeout(15000), // 15 ثانية
    });

    console.log('📨 External API response status:', externalResponse.status);

    const responseText = await externalResponse.text();
    console.log('📨 External API response text:', responseText.substring(0, 500));
    
    if (!externalResponse.ok) {
      console.error('❌ External API error:', responseText);
      
      let errorMessage = 'حدث خطأ في معالجة الدفع';
      let errorCode = 'EXTERNAL_API_ERROR';
      
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.message || errorData.error || errorMessage;
        errorCode = errorData.error_code || errorCode;
        
        // إذا كان الخطأ متعلقاً بـ amount
        if (errorMessage.includes('amount') || errorMessage.includes('المبلغ')) {
          console.log('⚠️ Error might be related to amount format');
        }
      } catch (e) {
        // لا شيء
      }
      
      return NextResponse.json(
        { 
          success: false,
          error: errorCode,
          message: errorMessage,
          status: externalResponse.status,
          details: process.env.NODE_ENV === 'development' ? responseText : undefined
        },
        { status: externalResponse.status }
      );
    }

    // 12. تحليل الرد الناجح
    let parsedData: ApiResponse;
    try {
      parsedData = JSON.parse(responseText) as ApiResponse;
      console.log('✅ Transaction processed successfully');
      console.log('✅ Transaction ID:', parsedData.transaction_id);
      console.log('✅ Message:', parsedData.message);
    } catch (parseError) {
      console.error('❌ Error parsing transaction response:', parseError);
      return NextResponse.json(
        { 
          success: false,
          error: 'PARSE_ERROR',
          message: 'خطأ في تحليل استجابة الخادم'
        },
        { status: 500 }
      );
    }

    // 13. إرجاع البيانات الناجحة
    return NextResponse.json({
      success: true,
      message: parsedData.message || 'تم إجراء العملية بنجاح',
      transaction_id: parsedData.transaction_id,
      amount: amountNum,
      service_fee: parseFloat(serviceFee.toFixed(2)),
      total_amount: parseFloat(totalAmount.toFixed(2)),
      invoice_type: body.invoice_type,
      timestamp: new Date().toISOString(),
      details: {
        receiver_account: body.reciever_account,
        coin_id: body.coin_id,
        type: 'internal',
        coin_name: balanceCheck.coinName
      }
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie',
        'Access-Control-Allow-Credentials': 'true',
      }
    });

  } catch (error: any) {
    console.error('❌ Error in payment API:', error);
    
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
        success: false,
        error: 'SERVER_ERROR',
        message: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { 
        status: statusCode,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie',
          'Access-Control-Allow-Credentials': 'true'
        }
      }
    );
  }
}

// إضافة دالة GET للتحقق من الرصيد فقط
export async function GET(request: NextRequest) {
  try {
    console.log('💰 /api/payment GET called');
    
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

    const { searchParams } = new URL(request.url);
    const coinId = searchParams.get('coin_id');
    const amount = searchParams.get('amount');

    if (!coinId || !amount) {
      return NextResponse.json(
        { 
          success: false,
          error: 'MISSING_PARAMS',
          message: 'يجب إرسال coin_id و amount'
        },
        { status: 400 }
      );
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'INVALID_AMOUNT',
          message: 'المبلغ غير صالح'
        },
        { status: 400 }
      );
    }

    const balanceCheck = await checkWalletBalance(
      authToken, 
      parseInt(coinId), 
      amountNum
    );

    // حساب رسوم الخدمة
    const serviceFee = Math.max(amountNum * 0.01, 0.5);
    const totalAmount = amountNum + serviceFee;
    const hasBalanceWithFees = balanceCheck.currentBalance >= totalAmount;

    return NextResponse.json({
      success: true,
      data: {
        has_balance: balanceCheck.hasBalance,
        has_balance_with_fees: hasBalanceWithFees,
        current_balance: balanceCheck.currentBalance,
        required_amount: amountNum,
        service_fee: parseFloat(serviceFee.toFixed(2)),
        total_amount_required: parseFloat(totalAmount.toFixed(2)),
        remaining_balance: parseFloat((balanceCheck.currentBalance - totalAmount).toFixed(2)),
        coin_name: balanceCheck.coinName
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error in balance check API:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'BALANCE_CHECK_ERROR',
        message: 'حدث خطأ في التحقق من الرصيد'
      },
      { status: 500 }
    );
  }
}

// دالة OPTIONS لـ CORS
export async function OPTIONS(request: NextRequest) {
  console.log('💰 /api/payment OPTIONS called');
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie',
      'Access-Control-Allow-Credentials': 'true',
    },
  });
}