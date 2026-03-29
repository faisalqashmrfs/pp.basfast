import { z } from 'zod';

// تعريف BillType كـ type مباشرة
export type BillType = 'electricity' | 'water' | 'telecom' | 'internet' | 'rent' | 'other';

// مخطط التحقق
export const billPaymentSchema = z.object({
  billType: z.string()
    .min(1, 'يرجى اختيار نوع الفاتورة')
    .refine(
      (value): value is BillType => 
        ['electricity', 'water', 'telecom', 'internet', 'rent', 'other'].includes(value as any),
      'نوع الفاتورة غير صالح'
    ),
  
  providerId: z.string()
    .min(1, 'رقم الحساب مطلوب')
    .min(3, 'رقم الحساب يجب أن يكون على الأقل 3 أحرف')
    .max(20, 'رقم الحساب يجب ألا يتجاوز 20 حرفاً')
    .regex(
      /^[0-9A-Za-z\-_]+$/,
      'رقم الحساب يجب أن يحتوي على أرقام وحروف فقط'
    ),
  
  amount: z.string()
    .min(1, 'المبلغ مطلوب')
    .refine(
      (value) => {
        const num = parseFloat(value);
        return !isNaN(num) && num > 0;
      },
      'المبلغ يجب أن يكون رقماً أكبر من صفر'
    ),
  
  details: z.string()
    .max(500, 'التفاصيل يجب ألا تتجاوز 500 حرف')
    .optional()
});

export type BillPaymentFormInput = z.infer<typeof billPaymentSchema>;