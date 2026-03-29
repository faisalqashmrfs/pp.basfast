// استيراد الأنواع من المخطط
import type { BillType, BillPaymentFormInput } from '../schemas/bill-payment.schema';

// إعادة تصدير الأنواع
export type { BillType, BillPaymentFormInput };

// بيانات المزود
export interface ProviderInfo {
  id: string;
  name: string;
  category: BillType;
  isActive: boolean;
}

// أنواع العملات
export type Currency = 'دينار عراقي' | 'دولار أمريكي' | 'يورو';

// أسعار الصرف
export interface ExchangeRates {
  [key: string]: number;
}

// رد API
export interface ApiResponse {
  success: boolean;
  message: string;
  transactionId?: string;
  amount?: string;
  currency?: string;
  timestamp?: string;
  errorCode?: string;
}

// حالة الدفع
export type PaymentStatus = 'pending' | 'processing' | 'success' | 'failed';