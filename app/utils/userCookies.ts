// utils/userCookies.ts

export interface UserProfile {
  account?: string;
  account_type?: string;
  user_id?: number;
  email?: string;
  mobile_number?: string;
  status?: string;
  role_name?: string;
  full_name?: string;
  full_name_en?: string | null;
  id_number?: string;
  photo?: string;
  date_of_birth?: string;
  city?: string;
  country?: string;
  address?: string;
  front_card_image?: string;
  back_card_image?: string | null;
  expected_photo?: string;
  mother_name?: string;
  expected_dollar?: number;
  expected_syp?: number;
  document_type?: string;
  wallets?: Array<{
    id: number;
    coin_name: string;
    amount: string;
    country_flag: string;
  }>;
}

// دالة لقراءة بيانات المستخدم من الكوكيز
export const getUserProfileFromCookie = (): UserProfile | null => {
  try {
    if (typeof window === 'undefined') return null;
    
    const cookies = document.cookie.split(';');
    const userProfileCookie = cookies.find(cookie =>
      cookie.trim().startsWith('user_profile=')
    );

    if (userProfileCookie) {
      const userProfileJson = decodeURIComponent(userProfileCookie.split('=')[1].trim());
      const parsedProfile = JSON.parse(userProfileJson);
      console.log('👤 User profile loaded from cookie');
      return parsedProfile;
    }
  } catch (error) {
    console.error('❌ Error reading user profile from cookie:', error);
  }

  return null;
};

// دالة لقراءة البيانات الأساسية من الكوكيز
export const getUserBasicInfoFromCookie = () => {
  try {
    if (typeof window === 'undefined') return null;
    
    const cookies = document.cookie.split(';');
    const basicInfoCookie = cookies.find(cookie =>
      cookie.trim().startsWith('user_basic_info=')
    );

    if (basicInfoCookie) {
      const basicInfoJson = decodeURIComponent(basicInfoCookie.split('=')[1].trim());
      const parsedInfo = JSON.parse(basicInfoJson);
      return parsedInfo;
    }
  } catch (error) {
    console.error('❌ Error reading basic info from cookie:', error);
  }

  return null;
};

// دالة للتحقق مما إذا كان المستخدم مسجل الدخول
export const isUserLoggedIn = (): boolean => {
  try {
    if (typeof window === 'undefined') return false;
    
    // تحقق من وجود أي من الكوكيز المهمة
    const cookies = document.cookie;
    return cookies.includes('user_profile=') || 
           cookies.includes('user_basic_info=') ||
           cookies.includes('user_coins=');
  } catch (error) {
    console.error('❌ Error checking login status:', error);
    return false;
  }
};

// دالة للحصول على اسم المستخدم
export const getUserDisplayName = (): string => {
  const userProfile = getUserProfileFromCookie();
  if (userProfile?.full_name) return userProfile.full_name;
  
  const basicInfo = getUserBasicInfoFromCookie();
  if (basicInfo?.full_name) return basicInfo.full_name;
  
  return 'مستخدم';
};

// دالة للحصول على صورة المستخدم
export const getUserPhoto = (): string => {
  const userProfile = getUserProfileFromCookie();
  if (userProfile?.photo) return userProfile.photo;
  
  const basicInfo = getUserBasicInfoFromCookie();
  if (basicInfo?.photo) return basicInfo.photo;
  
  return '/default-avatar.png';
};

// دالة لحفظ بيانات المستخدم في الكوكيز
export const saveUserProfileToCookie = (userProfile: UserProfile): boolean => {
  try {
    if (typeof window === 'undefined') return false;
    
    const userProfileJson = JSON.stringify(userProfile);
    document.cookie = `user_profile=${encodeURIComponent(userProfileJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    
    // حفظ البيانات الأساسية أيضًا
    const basicInfo = {
      account: userProfile.account,
      full_name: userProfile.full_name,
      email: userProfile.email,
      photo: userProfile.photo
    };
    const basicInfoJson = JSON.stringify(basicInfo);
    document.cookie = `user_basic_info=${encodeURIComponent(basicInfoJson)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    
    console.log('✅ User data saved to cookies');
    return true;
  } catch (error) {
    console.error('❌ Error saving user data to cookies:', error);
    return false;
  }
};

// دالة لمسح بيانات المستخدم من الكوكيز (تسجيل الخروج)
export const clearUserCookies = (): void => {
  try {
    if (typeof window === 'undefined') return;
    
    const cookieNames = ['user_profile', 'user_raw_data', 'user_basic_info', 'user_coins'];
    
    cookieNames.forEach(cookieName => {
      document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    });
    
    console.log('✅ User cookies cleared');
  } catch (error) {
    console.error('❌ Error clearing user cookies:', error);
  }
};