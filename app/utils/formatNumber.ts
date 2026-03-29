// app/utils/formatNumber.ts
/**
 * دالة لتنسيق الأرقام بفواصل كل 3 خانات
 * @param numberStr الرقم كسلسلة نصية (مثال: "1234567.89")
 * @returns الرقم المنسق (مثال: "1,234,567.89")
 */
export const formatNumber = (numberStr: string | number): string => {
  if (!numberStr && numberStr !== 0) return '';
  
  // تحويل الرقم إلى سلسلة نصية
  const str = typeof numberStr === 'number' ? numberStr.toString() : String(numberStr);
  
  // فصل الجزء الصحيح عن الجزء العشري
  const parts = str.split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1] || '';
  
  // إضافة الفواصل كل 3 خانات في الجزء الصحيح
  integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  
  // إعادة تجميع العدد مع الجزء العشري إذا كان موجوداً
  return decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
};

/**
 * دالة لتحويل الرقم المنسق مع فواصل إلى رقم عادي
 * @param formattedStr الرقم المنسق (مثال: "1,234,567.89")
 * @returns الرقم العادي (مثال: "1234567.89")
 */
export const parseFormattedNumber = (formattedStr: string): string => {
  if (!formattedStr) return '';
  
  // إزالة جميع الفواصل
  return formattedStr.replace(/,/g, '');
};

/**
 * دالة للتحقق مما إذا كان النص رقماً صالحاً
 */
export const isValidNumber = (value: string): boolean => {
  const num = parseFormattedNumber(value);
  return !isNaN(parseFloat(num)) && isFinite(parseFloat(num));
};