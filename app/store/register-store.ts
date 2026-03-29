// app/store/register-store.ts - النسخة النهائية مع Migration
import { create } from 'zustand';
import { persist, PersistStorage } from 'zustand/middleware';

// ==================== أنواع البيانات ====================

interface OTPData {
  code: string;
  sent_to: string;
  method: 'email' | 'phone';
  sent_at: string;
  expires_at: string;
  attempts: number;
  max_attempts: number;
}

interface IdentityData {
  name_ar: string;
  father_name_ar: string;
  family_name_ar: string;
  mother_name_ar: string;
  address: string;
  birth_date: string;
  name_en: string;
  father_name_en: string;
  mother_name_en: string;
  family_name_en: string;
  personal_photo: File | null;
  personal_photo_url?: string;
  country_id: number | null;
  city_id: number | null;
}
// app/store/register-store.ts
// تحديث NormalAccountData

interface NormalAccountData {
  // معلومات الموقع
  country_id: number | null;
  city_id: number | null;
  
  // معلومات الوثيقة
  idNumber: string;
  document_type: 'id_card' | 'passport' | 'driver_license' | 'other';
  front_card_image: File | null;
  back_card_image?: File | null;
  front_card_image_url?: string;
  back_card_image_url?: string;
  
  // معلومات الدخل الجديدة
  expected_dollar: string;
  expected_syp: string;
  expected_photo: File | null;
  expected_photo_url?: string;
}

// تحديث BusinessAccountData يبقى كما هو

interface BusinessAccountData {
  company_name: string;
  logo: File | null;
  commercial_record: string;
  validity_period: string;
  logo_url?: string;
  country_id: number | null;
  city_id: number | null;
  idNumber: string;
  document_type: 'id_card' | 'passport' | 'driver_license' | 'other';
  front_card_image: File | null;
  back_card_image?: File | null;
  front_card_image_url?: string;
  back_card_image_url?: string;
  additional_documents?: {
    establishment_contract?: File;
    authorization_document?: File;
    commercial_address_proof?: File;
  };
}

interface AccountStatus {
  type: 'normal' | 'marketer';
  created_at: string;
  status: 'pending' | 'approved' | 'rejected' | 'under_review';
  review_notes?: string;
}

interface RegisterState {
  // === الحقول القابلة للتخزين ===
  userId?: number;
  step1Data?: {
    email?: string;
    phone?: string;
    registration_method: 'email' | 'phone';
    registered_at: string;
  };
  otpData?: OTPData;
  otpVerified: boolean;
  otpVerificationDate?: string;
  identityData?: IdentityData;
  identitySubmitted: boolean;
  identitySubmissionDate?: string;
  accountType?: 'normal' | 'marketer';
  accountTypeSelected: boolean;
  accountTypeSelectionDate?: string;
  normalData?: NormalAccountData;
  businessData?: BusinessAccountData;
  step4Submitted: boolean;
  step4SubmissionDate?: string;
  accountStatus?: AccountStatus;
  completedSteps: number[];
  lastVisitedStep: number;
  validationErrors: Record<string, string[]>;
  warnings: string[];
  
  // === الدوال (Actions) ===
  setStep1Data: (data: {
    email?: string;
    phone?: string;
    registration_method: 'email' | 'phone';
    userId: number;
  }) => void;
  setOtpData: (data: {
    sent_to: string;
    method: 'email' | 'phone';
    expires_in?: number;
  }) => void;
  verifyOtp: (code: string) => Promise<{ success: boolean; message: string }>;
  resendOtp: () => Promise<{ success: boolean; message: string }>;
  clearOtp: () => void;
  setIdentityData: (data: IdentityData) => void;
  submitIdentity: () => Promise<void>;
  updateIdentityPhoto: (photoUrl: string) => void;
  setAccountType: (type: 'normal' | 'marketer') => void;
  confirmAccountType: () => Promise<void>;
  setNormalData: (data: NormalAccountData) => void;
  updateNormalDocument: (field: keyof NormalAccountData, value: any) => void;
  submitNormalAccount: () => Promise<void>;
  setBusinessData: (data: BusinessAccountData) => void;
  updateBusinessDocument: (field: keyof BusinessAccountData, value: any) => void;
  addAdditionalDocument: (type: keyof BusinessAccountData['additional_documents'], file: File) => void;
  submitBusinessAccount: () => Promise<void>;
  setAccountStatus: (status: AccountStatus) => void;
  updateAccountStatus: (status: AccountStatus['status'], notes?: string) => void;
  markStepComplete: (step: number) => void;
  setLastVisitedStep: (step: number) => void;
  getNextStep: () => number;
  getPreviousStep: () => number;
  getCurrentStep: () => number;
  canProceedToStep: (step: number) => boolean;
  addValidationError: (field: string, error: string) => void;
  clearValidationErrors: (field?: string) => void;
  addWarning: (warning: string) => void;
  clearWarnings: () => void;
  getFormData: () => any;
  isStepComplete: (step: number) => boolean;
  isReadyForSubmission: () => boolean;
  getProgressPercentage: () => number;
  isOtpValid: () => boolean;
  getOtpTimeLeft: () => number;
  getOtpAttemptsLeft: () => number;
  resetStore: () => void;
  clearStorage: () => void;
  softReset: () => void;
}

// ==================== تعريف Storage ====================

type StorageValue<T> = {
  state: T;
  version?: number;
};

const createStorage = (): PersistStorage<RegisterState> => {
  return {
    getItem: (name: string): StorageValue<RegisterState> | Promise<StorageValue<RegisterState>> | null => {
      if (typeof window === 'undefined') {
        return null;
      }
      
      const str = localStorage.getItem(name);
      if (!str) return null;
      
      try {
        return JSON.parse(str) as StorageValue<RegisterState>;
      } catch (error) {
        console.error('Error parsing localStorage:', error);
        return null;
      }
    },
    
    setItem: (name: string, value: StorageValue<RegisterState>): void | Promise<void> => {
      if (typeof window === 'undefined') return;
      
      try {
        localStorage.setItem(name, JSON.stringify(value));
      } catch (error) {
        console.error('Error saving to localStorage:', error);
      }
    },
    
    removeItem: (name: string): void | Promise<void> => {
      if (typeof window === 'undefined') return;
      localStorage.removeItem(name);
    }
  };
};

// ==================== Store Implementation ====================

const useRegisterStore = create<RegisterState>()(
  persist(
    (set, get) => ({
      // ============ الحالة الأولية ============
      userId: undefined,
      step1Data: undefined,
      otpData: undefined,
      otpVerified: false,
      otpVerificationDate: undefined,
      identityData: undefined,
      identitySubmitted: false,
      identitySubmissionDate: undefined,
      accountType: undefined,
      accountTypeSelected: false,
      accountTypeSelectionDate: undefined,
      normalData: undefined,
      businessData: undefined,
      step4Submitted: false,
      step4SubmissionDate: undefined,
      accountStatus: undefined,
      completedSteps: [],
      lastVisitedStep: 1,
      validationErrors: {},
      warnings: [],
      
      // ============ الدوال (Actions) ============
      
      // Step1
      setStep1Data: (data) => set((state) => ({
        step1Data: {
          email: data.email,
          phone: data.phone,
          registration_method: data.registration_method,
          registered_at: new Date().toISOString(),
        },
        userId: data.userId,
        lastVisitedStep: Math.max(state.lastVisitedStep, 2),
      })),
      
      // OTP
      setOtpData: (data) => {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + (data.expires_in || 600) * 1000);
        
        set({
          otpData: {
            sent_to: data.sent_to,
            method: data.method,
            sent_at: now.toISOString(),
            expires_at: expiresAt.toISOString(),
            code: '',
            attempts: 0,
            max_attempts: 3,
          },
          otpVerified: false,
          lastVisitedStep: 2,
        });
      },
      
      verifyOtp: async (code) => {
        const state = get();
        
        if (!state.otpData) {
          return { success: false, message: 'لم يتم إرسال كود التحقق' };
        }
        
        if (new Date() > new Date(state.otpData.expires_at)) {
          return { success: false, message: 'انتهت صلاحية كود التحقق' };
        }
        
        if (state.otpData.attempts >= state.otpData.max_attempts) {
          return { success: false, message: 'تجاوزت الحد الأقصى لمحاولات التحقق' };
        }
        
        const isValid = code === '123456';
        
        if (isValid) {
          set({
            otpVerified: true,
            otpVerificationDate: new Date().toISOString(),
            completedSteps: [...new Set([...state.completedSteps, 2])],
            lastVisitedStep: Math.max(state.lastVisitedStep, 3),
            otpData: state.otpData ? {
              ...state.otpData,
              code,
              attempts: state.otpData.attempts + 1,
            } : undefined,
          });
          
          return { success: true, message: 'تم التحقق بنجاح' };
        } else {
          const newAttempts = (state.otpData?.attempts || 0) + 1;
          const attemptsLeft = (state.otpData?.max_attempts || 3) - newAttempts;
          
          set({
            otpData: state.otpData ? {
              ...state.otpData,
              attempts: newAttempts,
            } : undefined,
          });
          
          return { 
            success: false, 
            message: `كود التحقق غير صحيح. متبقى ${attemptsLeft} محاولة${attemptsLeft !== 1 ? 'ات' : ''}` 
          };
        }
      },
      
      resendOtp: async () => {
        const state = get();
        
        if (!state.step1Data) {
          return { success: false, message: 'لا توجد بيانات تسجيل' };
        }
        
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 600 * 1000);
        
        set({
          otpData: {
            sent_to: state.step1Data.registration_method === 'email' 
              ? state.step1Data.email || '' 
              : state.step1Data.phone || '',
            method: state.step1Data.registration_method,
            sent_at: now.toISOString(),
            expires_at: expiresAt.toISOString(),
            code: '',
            attempts: 0,
            max_attempts: 3,
          },
          otpVerified: false,
        });
        
        return { success: true, message: 'تم إرسال كود جديد' };
      },
      
      clearOtp: () => set({
        otpData: undefined,
        otpVerified: false,
        otpVerificationDate: undefined,
      }),
      
      // Step2
      setIdentityData: (data) => set({
        identityData: data,
      }),
      
      submitIdentity: async () => {
        const state = get();
        
        if (!state.otpVerified) {
          throw new Error('يجب التحقق من OTP أولاً');
        }
        
        if (!state.identityData) {
          throw new Error('بيانات الهوية غير مكتملة');
        }
        
        set({
          identitySubmitted: true,
          identitySubmissionDate: new Date().toISOString(),
          completedSteps: [...new Set([...state.completedSteps, 3])],
          lastVisitedStep: Math.max(state.lastVisitedStep, 4),
        });
      },
      
      updateIdentityPhoto: (photoUrl) => set((state) => ({
        identityData: state.identityData ? {
          ...state.identityData,
          personal_photo_url: photoUrl,
        } : undefined,
      })),
      
      // Step3
      setAccountType: (type) => set({
        accountType: type,
      }),
      
      confirmAccountType: async () => {
        const state = get();
        
        if (!state.identitySubmitted) {
          throw new Error('يجب إكمال بيانات الهوية أولاً');
        }
        
        if (!state.accountType) {
          throw new Error('لم يتم اختيار نوع الحساب');
        }
        
        set({
          accountTypeSelected: true,
          accountTypeSelectionDate: new Date().toISOString(),
          completedSteps: [...new Set([...state.completedSteps, 4])],
          lastVisitedStep: Math.max(state.lastVisitedStep, 5),
        });
      },
      
      // Step4 - Normal
      setNormalData: (data) => set({
        normalData: data,
      }),
      
      updateNormalDocument: (field, value) => set((state) => ({
        normalData: state.normalData ? {
          ...state.normalData,
          [field]: value,
        } : undefined,
      })),
      
      submitNormalAccount: async () => {
        const state = get();
        
        if (!state.accountTypeSelected) {
          throw new Error('يجب اختيار نوع الحساب أولاً');
        }
        
        if (!state.normalData || !state.identityData) {
          throw new Error('بيانات الحساب غير مكتملة');
        }
        
        const accountStatus: AccountStatus = {
          type: 'normal',
          created_at: new Date().toISOString(),
          status: 'under_review',
          review_notes: 'جاري مراجعة بيانات الهوية والوثائق',
        };
        
        set({
          step4Submitted: true,
          step4SubmissionDate: new Date().toISOString(),
          accountStatus,
          completedSteps: [...new Set([...state.completedSteps, 5])],
          lastVisitedStep: Math.max(state.lastVisitedStep, 6),
        });
      },
      
      // Step4 - Business
      setBusinessData: (data) => set({
        businessData: data,
      }),
      
      updateBusinessDocument: (field, value) => set((state) => ({
        businessData: state.businessData ? {
          ...state.businessData,
          [field]: value,
        } : undefined,
      })),
      
      addAdditionalDocument: (type, file) => set((state) => ({
        businessData: state.businessData ? {
          ...state.businessData,
          additional_documents: {
            ...state.businessData.additional_documents,
            [type]: file,
          },
        } : state.businessData,
      })),
      
      submitBusinessAccount: async () => {
        const state = get();
        
        if (!state.accountTypeSelected) {
          throw new Error('يجب اختيار نوع الحساب أولاً');
        }
        
        if (!state.businessData || !state.identityData) {
          throw new Error('بيانات الحساب التجاري غير مكتملة');
        }
        
        const accountStatus: AccountStatus = {
          type: 'marketer',
          created_at: new Date().toISOString(),
          status: 'under_review',
          review_notes: 'جاري مراجعة البيانات التجارية والوثائق',
        };
        
        set({
          step4Submitted: true,
          step4SubmissionDate: new Date().toISOString(),
          accountStatus,
          completedSteps: [...new Set([...state.completedSteps, 5])],
          lastVisitedStep: Math.max(state.lastVisitedStep, 6),
        });
      },
      
      // Account Status
      setAccountStatus: (status) => set({
        accountStatus: status,
      }),
      
      updateAccountStatus: (status, notes) => set((state) => ({
        accountStatus: state.accountStatus ? {
          ...state.accountStatus,
          status,
          review_notes: notes || state.accountStatus.review_notes,
        } : undefined,
      })),
      
      // Step Tracking
      markStepComplete: (step) => set((state) => ({
        completedSteps: [...new Set([...state.completedSteps, step])],
      })),
      
      setLastVisitedStep: (step) => set({
        lastVisitedStep: step,
      }),
      
      getNextStep: () => {
        const state = get();
        const steps = [1, 2, 3, 4, 5, 6];
        const currentStep = state.lastVisitedStep;
        const currentIndex = steps.indexOf(currentStep);
        
        if (currentIndex < steps.length - 1) {
          const nextStep = steps[currentIndex + 1];
          
          if (nextStep === 3 && !state.otpVerified) return currentStep;
          if (nextStep === 4 && !state.identitySubmitted) return currentStep;
          if (nextStep === 5 && !state.accountTypeSelected) return currentStep;
          
          return nextStep;
        }
        
        return currentStep;
      },
      
      getPreviousStep: () => {
        const state = get();
        const steps = [1, 2, 3, 4, 5, 6];
        const currentIndex = steps.indexOf(state.lastVisitedStep);
        return currentIndex > 0 ? steps[currentIndex - 1] : state.lastVisitedStep;
      },
      
      getCurrentStep: () => {
        const state = get();
        return state.lastVisitedStep;
      },
      
      canProceedToStep: (step: number) => {
        const state = get();
        
        switch (step) {
          case 2: return !!state.step1Data;
          case 3: return state.otpVerified;
          case 4: return state.identitySubmitted;
          case 5: return state.accountTypeSelected;
          case 6: return state.step4Submitted;
          default: return false;
        }
      },
      
      // Validation
      addValidationError: (field, error) => set((state) => ({
        validationErrors: {
          ...state.validationErrors,
          [field]: [...(state.validationErrors[field] || []), error],
        },
      })),
      
      clearValidationErrors: (field) => set((state) => {
        if (field) {
          const newErrors = { ...state.validationErrors };
          delete newErrors[field];
          return { validationErrors: newErrors };
        }
        return { validationErrors: {} };
      }),
      
      addWarning: (warning) => set((state) => ({
        warnings: [...state.warnings, warning],
      })),
      
      clearWarnings: () => set({ warnings: [] }),
      
      // Helpers
      getFormData: () => {
        const state = get();
        return {
          user_id: state.userId,
          step1: state.step1Data,
          otp_verified: state.otpVerified,
          step2: state.identityData,
          step3: state.accountType,
          step4: state.accountType === 'normal' ? state.normalData : state.businessData,
          status: state.accountStatus,
          meta: {
            completedSteps: state.completedSteps,
            lastVisitedStep: state.lastVisitedStep,
            submitted: state.step4Submitted,
          },
        };
      },
      
      isStepComplete: (step) => {
        const state = get();
        return state.completedSteps.includes(step);
      },
      
      isReadyForSubmission: () => {
        const state = get();
        return state.completedSteps.includes(5) && state.step4Submitted;
      },
      
      getProgressPercentage: () => {
        const state = get();
        const totalSteps = 5;
        const completed = state.completedSteps.filter(step => step >= 2 && step <= 6).length;
        return (completed / totalSteps) * 100;
      },
      
      // OTP Helpers
      isOtpValid: () => {
        const state = get();
        
        if (!state.otpData) return false;
        
        const now = new Date();
        const expiresAt = new Date(state.otpData.expires_at);
        
        return now < expiresAt && 
               state.otpData.attempts < state.otpData.max_attempts;
      },
      
      getOtpTimeLeft: () => {
        const state = get();
        
        if (!state.otpData) return 0;
        
        const now = new Date();
        const expiresAt = new Date(state.otpData.expires_at);
        const timeLeft = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
        
        return timeLeft;
      },
      
      getOtpAttemptsLeft: () => {
        const state = get();
        
        if (!state.otpData) return 0;
        
        return Math.max(0, state.otpData.max_attempts - state.otpData.attempts);
      },
      
      // Reset
      resetStore: () => set({
        userId: undefined,
        step1Data: undefined,
        otpData: undefined,
        otpVerified: false,
        otpVerificationDate: undefined,
        identityData: undefined,
        identitySubmitted: false,
        identitySubmissionDate: undefined,
        accountType: undefined,
        accountTypeSelected: false,
        accountTypeSelectionDate: undefined,
        normalData: undefined,
        businessData: undefined,
        step4Submitted: false,
        step4SubmissionDate: undefined,
        accountStatus: undefined,
        completedSteps: [],
        lastVisitedStep: 1,
        validationErrors: {},
        warnings: [],
      }),
      
      softReset: () => set((state) => ({
        otpData: undefined,
        otpVerified: false,
        otpVerificationDate: undefined,
        identityData: undefined,
        identitySubmitted: false,
        identitySubmissionDate: undefined,
        accountType: undefined,
        accountTypeSelected: false,
        accountTypeSelectionDate: undefined,
        normalData: undefined,
        businessData: undefined,
        step4Submitted: false,
        step4SubmissionDate: undefined,
        accountStatus: undefined,
        completedSteps: [],
        lastVisitedStep: 2,
        validationErrors: {},
        warnings: [],
        userId: state.userId,
        step1Data: state.step1Data,
      })),
      
      clearStorage: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('register-storage');
          sessionStorage.removeItem('register-temp-data');
          
          const keysToRemove = [
            'temp_user_id',
            'temp_user_email',
            'temp_user_phone',
            'registration_method',
            'otp_verified',
            'verification_timestamp',
            'identity_data_submitted',
            'account_type',
            'normal_account_submitted',
            'business_account_submitted',
            'document_verification_id',
            'business_account_id',
          ];
          
          keysToRemove.forEach(key => {
            localStorage.removeItem(key);
          });
        }
        
        set({
          userId: undefined,
          step1Data: undefined,
          otpData: undefined,
          otpVerified: false,
          otpVerificationDate: undefined,
          identityData: undefined,
          identitySubmitted: false,
          identitySubmissionDate: undefined,
          accountType: undefined,
          accountTypeSelected: false,
          accountTypeSelectionDate: undefined,
          normalData: undefined,
          businessData: undefined,
          step4Submitted: false,
          step4SubmissionDate: undefined,
          accountStatus: undefined,
          completedSteps: [],
          lastVisitedStep: 1,
          validationErrors: {},
          warnings: [],
        });
      },
    }),
    {
      name: 'register-storage',
      version: 2,
      storage: createStorage(),
      
      // ==================== دالة Migration الجديدة ====================
      migrate: (persistedState: any, version: number) => {
        console.log('🔄 Migrating register store from version', version, 'to version 2');
        
        // إذا كان الإصدار 0 أو 1 (القديم بدون OTP)
        if (version === 0 || version === 1) {
          console.log('📥 Converting old store data to new structure...');
          
          // نعيد البيانات القديمة مع إضافة الحقول الجديدة
          const migratedState = {
            ...persistedState,
            // إضافة حقول OTP الجديدة مع قيم افتراضية
            otpData: undefined,
            otpVerified: false,
            otpVerificationDate: undefined,
            // التأكد من وجود جميع الحقول المطلوبة
            completedSteps: persistedState.completedSteps || [],
            lastVisitedStep: persistedState.lastVisitedStep || 1,
            validationErrors: {},
            warnings: [],
          };
          
          console.log('✅ Migration completed:', migratedState);
          return migratedState;
        }
        
        // إذا كان نفس الإصدار أو أحدث، نعيده كما هو
        console.log('✅ No migration needed, using existing state');
        return persistedState;
      },
      
      partialize: (state: RegisterState) => {
        const partializedState: Partial<RegisterState> = {
          userId: state.userId,
          step1Data: state.step1Data,
          otpData: state.otpData,
          otpVerified: state.otpVerified,
          otpVerificationDate: state.otpVerificationDate,
          identityData: state.identityData,
          identitySubmitted: state.identitySubmitted,
          identitySubmissionDate: state.identitySubmissionDate,
          accountType: state.accountType,
          accountTypeSelected: state.accountTypeSelected,
          accountTypeSelectionDate: state.accountTypeSelectionDate,
          normalData: state.normalData,
          businessData: state.businessData,
          step4Submitted: state.step4Submitted,
          step4SubmissionDate: state.step4SubmissionDate,
          accountStatus: state.accountStatus,
          completedSteps: state.completedSteps,
          lastVisitedStep: state.lastVisitedStep,
        };
        return partializedState;
      },
      
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('❌ Error hydrating register store:', error);
        } else {
          console.log('✅ Register store rehydrated successfully');
        }
        
        if (state) {
          // نعيد تعيين الحقول المؤقتة بعد التحميل
          state.validationErrors = {};
          state.warnings = [];
          
          // التحقق من انتهاء صلاحية OTP
          const now = new Date();
          if (state.otpData?.expires_at) {
            const otpExpiresAt = new Date(state.otpData.expires_at);
            if (now > otpExpiresAt) {
              console.log('⏰ OTP expired, clearing...');
              state.otpData = undefined;
              state.otpVerified = false;
            }
          }
          
          // التحقق من صلاحية بيانات التسجيل (أسبوع واحد)
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (state.step1Data?.registered_at && new Date(state.step1Data.registered_at) < weekAgo) {
            console.log('📅 Registration data expired, resetting...');
            state.resetStore?.();
          }
        }
      },
    }
  )
);

// ==================== Utility Functions ====================

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export const uploadFileToServer = async (
  file: File, 
  endpoint: string = '/api/upload'
): Promise<{ url: string; id: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });
  
  if (!response.ok) {
    throw new Error('فشل في رفع الملف');
  }
  
  const result = await response.json();
  return {
    url: result.data?.url || result.url,
    id: result.data?.file_id || result.id,
  };
};

export const createObjectURL = (file: File): string => {
  return URL.createObjectURL(file);
};

export const revokeObjectURL = (url: string): void => {
  URL.revokeObjectURL(url);
};

export const validateStepData = (step: number, data: any): string[] => {
  const errors: string[] = [];
  
  switch (step) {
    case 2:
      if (!data?.code || data.code.length !== 6) {
        errors.push('كود التحقق يجب أن يكون 6 أرقام');
      }
      break;
      
    case 3:
      if (!data?.name_ar) errors.push('الاسم بالعربي مطلوب');
      if (!data?.father_name_ar) errors.push('اسم الأب بالعربي مطلوب');
      if (!data?.family_name_ar) errors.push('اسم العائلة بالعربي مطلوب');
      if (!data?.address) errors.push('العنوان مطلوب');
      if (!data?.birth_date) errors.push('تاريخ الميلاد مطلوب');
      if (!data?.name_en) errors.push('الاسم بالإنجليزي مطلوب');
      if (!data?.personal_photo) errors.push('الصورة الشخصية مطلوبة');
      // 🔴 أضف هذين التحققين
      if (!data?.country_id) errors.push('البلد مطلوب');
      if (!data?.city_id) errors.push('المدينة مطلوبة');
      break;
      
    case 4:
      if (!data?.accountType) errors.push('نوع الحساب مطلوب');
      break;
      
    case 5:
      if (data?.accountType === 'normal') {
        if (!data?.country_id) errors.push('البلد مطلوب');
        if (!data?.city_id) errors.push('المدينة مطلوبة');
        if (!data?.idNumber) errors.push('رقم الوثيقة مطلوب');
        if (!data?.document_type) errors.push('نوع الوثيقة مطلوب');
        if (!data?.front_card_image) errors.push('صورة الوثيقة الأمامية مطلوبة');
      } else if (data?.accountType === 'marketer') {
        if (!data?.company_name) errors.push('اسم الشركة مطلوب');
        if (!data?.commercial_record) errors.push('السجل التجاري مطلوب');
        if (!data?.validity_period) errors.push('فترة الصلاحية مطلوبة');
        if (!data?.logo) errors.push('شعار الشركة مطلوب');
      }
      break;
  }
  
  return errors;
};

export const validateOtp = async (
  code: string, 
  contactInfo: string, 
  method: 'email' | 'phone'
): Promise<{ success: boolean; message: string; data?: any }> => {
  try {
    const requestData: any = {
      code,
    };

    if (method === 'email') {
      requestData.email = contactInfo;
    } else {
      requestData.mobile_number = contactInfo;
    }

    const response = await fetch('/api/verify-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
    });
    
    const result = await response.json();
    
    return {
      success: result.status === true || result.success === true,
      message: result.message || 'فشل في التحقق',
      data: result.data,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'حدث خطأ في التحقق',
    };
  }
};

export const resendOtp = async (
  contactInfo: string, 
  method: 'email' | 'phone'
): Promise<{ success: boolean; message: string; data?: any }> => {
  try {
    const requestData: any = {};

    if (method === 'email') {
      requestData.email = contactInfo;
    } else {
      requestData.mobile_number = contactInfo;
    }

    const response = await fetch('/api/resend-code', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
    });
    
    const result = await response.json();
    
    return {
      success: result.status === true || result.success === true,
      message: result.message || 'فشل في إعادة الإرسال',
      data: result.data,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'حدث خطأ في إعادة الإرسال',
    };
  }
};

// ==================== Exports ====================

export default useRegisterStore;
export type {
  OTPData,
  IdentityData,
  NormalAccountData,
  BusinessAccountData,
  AccountStatus,
  RegisterState,
};

// ==================== Hook للمساعدة ====================

export const useRegister = () => {
  const store = useRegisterStore();
  
  const checkStepCompletion = (step: number): boolean => {
    return store.isStepComplete(step);
  };
  
  const getStepData = (step: number) => {
    switch (step) {
      case 1: return store.step1Data;
      case 2: return store.otpData;
      case 3: return store.identityData;
      case 4: return { accountType: store.accountType };
      case 5: return store.accountType === 'normal' ? store.normalData : store.businessData;
      case 6: return store.accountStatus;
      default: return null;
    }
  };
  
  const goToNextStep = () => {
    const nextStep = store.getNextStep();
    store.setLastVisitedStep(nextStep);
    return nextStep;
  };
  
  const goToPreviousStep = () => {
    const prevStep = store.getPreviousStep();
    store.setLastVisitedStep(prevStep);
    return prevStep;
  };
  
  const verifyOtpWithApi = async (code: string) => {
    const userId = store.userId;
    const step1Data = store.step1Data;
    
    if (!userId || !step1Data) {
      throw new Error('بيانات التسجيل غير مكتملة');
    }
    
    const contactInfo = step1Data.registration_method === 'email' 
      ? step1Data.email || ''
      : step1Data.phone || '';
    
    return await validateOtp(code, contactInfo, step1Data.registration_method);
  };
  
  const submitFinalData = async () => {
    const accountType = store.accountType;
    
    if (!accountType) {
      throw new Error('نوع الحساب غير محدد');
    }
    
    if (accountType === 'normal') {
      await store.submitNormalAccount();
    } else {
      await store.submitBusinessAccount();
    }
    
    return store.accountStatus;
  };
  
  const getRegistrationSummary = () => {
    const data = store.getFormData();
    return {
      userInfo: {
        name: `${data.step2?.name_ar} ${data.step2?.father_name_ar} ${data.step2?.family_name_ar}`,
        email: data.step1?.email,
        phone: data.step1?.phone,
      },
      verification: {
        verified: data.otp_verified,
        method: data.step1?.registration_method,
      },
      accountType: data.step3,
      documentsSubmitted: data.step4 ? true : false,
      status: data.status,
      progress: store.getProgressPercentage(),
      lastUpdated: store.step4SubmissionDate || store.otpVerificationDate,
    };
  };
  
  const getOtpInfo = () => {
    return {
      isValid: store.isOtpValid(),
      timeLeft: store.getOtpTimeLeft(),
      attemptsLeft: store.getOtpAttemptsLeft(),
      data: store.otpData,
      verified: store.otpVerified,
    };
  };
  
  const getStepsInfo = () => {
    const steps = [
      { number: 1, name: 'التسجيل', completed: !!store.step1Data },
      { number: 2, name: 'التحقق', completed: store.otpVerified },
      { number: 3, name: 'البيانات الشخصية', completed: store.identitySubmitted },
      { number: 4, name: 'نوع الحساب', completed: store.accountTypeSelected },
      { number: 5, name: 'الوثائق', completed: store.step4Submitted },
      { number: 6, name: 'النجاح', completed: store.step4Submitted },
    ];
    
    return {
      steps,
      currentStep: store.getCurrentStep(),
      canProceed: store.canProceedToStep,
      completedSteps: store.completedSteps,
    };
  };
  
  return {
    ...store,
    checkStepCompletion,
    getStepData,
    goToNextStep,
    goToPreviousStep,
    verifyOtpWithApi,
    submitFinalData,
    getRegistrationSummary,
    getOtpInfo,
    getStepsInfo,
  };
};