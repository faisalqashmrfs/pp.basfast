export interface UserData {
  id: number;
  email: string;
  mobile_number: string;
  status: string;
  type: string;
  danger: string;
  role_name: string;
  fcm_token: string;
  location: boolean;
  user_info: boolean;
  account: string | null;
  otp: boolean;
  document: boolean;
}

export const determineRedirectPath = (user: UserData): string => {
  console.log('🔍 تحديد مسار التوجيه للمستخدم:', {
    id: user.id,
    otp: user.otp,
    user_info: user.user_info,
    account: user.account,
    document: user.document,
    role_name: user.role_name
  });

  // 1. التحقق من OTP أولاً
  if (user.otp === false) {
    console.log('📍 المستخدم يحتاج لتفعيل OTP');
    return '/register/verify-otp';
  }

  // 2. التحقق من user_info
  if (user.user_info === false) {
    console.log('📍 المستخدم يحتاج لإكمال البيانات الشخصية');
    return '/register/step2';
  }

  // 3. التحقق من account (null أو 'null')
  if (user.account === null || user.account === 'null') {
    console.log('📍 المستخدم يحتاج لتحديد نوع الحساب');
    return '/register/step3';
  }

  // 4. التحقق من document مع مراعاة نوع account
  if (user.document === false) {
    console.log('📍 المستخدم يحتاج لرفع المستندات');
    
    // التحقق من نوع الحساب
    if (user.account === 'normal') {
      console.log('📍 نوع الحساب: عادي');
      return '/register/step4/normal';
    } 
    else if (user.account === 'marketer') {
      console.log('📍 نوع الحساب: مسوق');
      return '/register/step4/marketer';
    } 
    else {
      console.log('📍 نوع الحساب غير معروف، إعادة التوجيه إلى step3');
      return '/register/step3';
    }
  }

  // 5. إذا اكتمل كل شيء، التوجيه حسب الدور
  switch (user.role_name?.toLowerCase()) {
    case 'admin':
    case 'administrator':
      console.log('📍 تم اكتشاف مستخدم مسؤول');
      return '/admin/dashboard';
    
    case 'employee':
    case 'موظف':
      console.log('📍 تم اكتشاف مستخدم موظف');
      return '/employee/dashboard';
    
    case 'user':
    case 'customer':
    default:
      console.log('📍 مستخدم عادي، التوجيه إلى الصفحة الرئيسية');
      return '/Home';
  }
};

export const saveUserDataToLocalStorage = (user: UserData): void => {
  try {
    localStorage.setItem('user_id', user.id.toString());
    localStorage.setItem('user_email', user.email || '');
    localStorage.setItem('user_phone', user.mobile_number || '');
    localStorage.setItem('user_role', user.role_name || 'user');
    
    // حفظ حالة التسجيل
    const registrationState = {
      otp_completed: user.otp,
      user_info_completed: user.user_info,
      account_type: user.account,
      document_completed: user.document,
      completed: user.otp && user.user_info && user.account && user.document
    };
    
    localStorage.setItem('registration_state', JSON.stringify(registrationState));
    
    console.log('✅ تم حفظ بيانات المستخدم في localStorage');
  } catch (error) {
    console.error('❌ خطأ في حفظ بيانات المستخدم:', error);
  }
};

export const getUserRegistrationStatus = (): any => {
  try {
    const state = localStorage.getItem('registration_state');
    return state ? JSON.parse(state) : null;
  } catch (error) {
    console.error('❌ خطأ في قراءة حالة التسجيل:', error);
    return null;
  }
};