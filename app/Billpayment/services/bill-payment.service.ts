import axios from 'axios';
import { BillPaymentFormInput, ApiResponse } from '../types/bill-payment';

class BillPaymentService {
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || '/api';
  }

  // إرسال فاتورة جديدة
  async submitPayment(data: BillPaymentFormInput): Promise<ApiResponse> {
    try {
      const response = await axios.post<ApiResponse>(
        `${this.baseURL}/bill-payment`,
        data,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getAuthToken()}`
          },
          timeout: 15000
        }
      );
      
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw {
          success: false,
          message: error.response?.data?.message || 'خطأ في الاتصال',
          errorCode: error.response?.data?.errorCode || 'NETWORK_ERROR'
        };
      }
      throw {
        success: false,
        message: 'خطأ غير متوقع',
        errorCode: 'UNKNOWN_ERROR'
      };
    }
  }

  // التحقق من حالة المعاملة
  async checkPaymentStatus(transactionId: string): Promise<ApiResponse> {
    const response = await axios.get<ApiResponse>(
      `${this.baseURL}/payment-status/${transactionId}`
    );
    return response.data;
  }

  // الحصول على تاريخ الفواتير
  async getPaymentHistory(page: number = 1, limit: number = 10) {
    const response = await axios.get(
      `${this.baseURL}/payment-history?page=${page}&limit=${limit}`
    );
    return response.data;
  }

  // مساعدة: الحصول على توكن المصادقة
  private getAuthToken(): string {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('authToken') || '';
    }
    return '';
  }
}

export const billPaymentService = new BillPaymentService();