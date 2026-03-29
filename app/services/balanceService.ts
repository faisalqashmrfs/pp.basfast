// services/balanceService.ts (محدث)
import axios from 'axios';

// إنشاء مثيل axios مع إعدادات افتراضية
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// أنواع TypeScript
export interface AddBalanceRequest {
  amount: number;
  city: string;
  accountId?: string;
}

export interface AddBalanceResponse {
  success: boolean;
  message: string;
  transactionId?: string;
  newBalance?: number;
}

// دالة وهمية لإضافة رصيد
export const addBalanceToAccount = async (amount: number, city?: string): Promise<AddBalanceResponse> => {
  try {
    // في الواقع، سيكون هذا استدعاء API حقيقي
    // const response = await apiClient.post<AddBalanceResponse>('/balance/add', { amount, city });
    // return response.data;
    
    // محاكاة API للتنمية
    await new Promise(resolve => setTimeout(resolve, 1500)); // تأخير لمحاكاة الشبكة
    
    // التحقق من وجود المدينة
    if (!city) {
      throw new Error('الرجاء اختيار المدينة');
    }
    
    // محاكاة استجابة ناجحة
    const mockResponse: AddBalanceResponse = {
      success: true,
      message: `تم تحويل ${amount} ريال سعودي بنجاح إلى حسابك في مدينة ${city}`,
      transactionId: `TRX-${Date.now()}`,
      newBalance: 15000 + amount, // رصيد وهمي
    };
    
    // محاكاة فشل عشوائي (15% فرصة فشل)
    if (Math.random() < 0.15) {
      throw new Error('فشل في عملية التحويل. يرجى المحاولة مرة أخرى.');
    }
    
    return mockResponse;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || 'حدث خطأ في الاتصال بالخادم');
    }
    throw error;
  }
};

// دالة للحصول على بيانات الحسابات البنكية
export const getBankAccounts = async () => {
  try {
    // محاكاة API للتنمية
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const mockAccounts = [
      {
        id: 1,
        name: 'مكتبنا الرئيسية',
        accountNumber: '35 245 6799',
        details: 'اسم البنك: اسم الفرع: الشارع',
        icon: '🏦'
      },
    ];
    
    return mockAccounts;
  } catch (error) {
    console.error('Error fetching bank accounts:', error);
    throw error;
  }
};