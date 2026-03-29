// app/register/step4/marketer/page.tsx - النسخة المعدلة
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import "../../register-steps.css"

interface BusinessFormData {
  // معلومات الحساب الإضافية حسب طريقة التسجيل
  email: string;
  phone_number: string; // ✅ تم التغيير من mobile_number
  
  // معلومات الشركة (للـAPI التجاري فقط)
  company_name: string;
  logo: File | null;
  commercial_record: string;
  commercial_register_photo: File | null; // ✅ صورة شهادة السجل التجاري
  validity_period: string;
  
  // معلومات الوثيقة الرسمية (للـAPI الأول - التحقق من الهوية)
  id_number: string;
  document_type: 'id_card' | 'passport' | 'driver_license' | 'other';
  front_card_image: File | null;
  back_card_image: File | null;
  
  // معلومات الدخل (للـAPI الأول - التحقق من الهوية)
  expected_dollar: string;
  expected_syp: string;
  expected_photo: File | null;
}

export default function Step4Marketer() {
  const router = useRouter();
  
  const [formData, setFormData] = useState<BusinessFormData>({
    // معلومات الحساب الإضافية
    email: '',
    phone_number: '', // ✅ تم التغيير
    
    // معلومات الشركة
    company_name: '',
    logo: null,
    commercial_record: '',
    commercial_register_photo: null,
    validity_period: '',
    
    // معلومات الوثيقة الرسمية
    id_number: '',
    document_type: 'id_card',
    front_card_image: null,
    back_card_image: null,
    
    // معلومات الدخل
    expected_dollar: '',
    expected_syp: '',
    expected_photo: null,
  });

  const [registrationMethod, setRegistrationMethod] = useState<'email' | 'phone' | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // التحقق من أن المستخدم جاء من الخطوات السابقة
    const userId = localStorage.getItem('temp_user_id');
    const identitySubmitted = localStorage.getItem('identity_data_submitted');
    const accountTypeSelected = localStorage.getItem('account_type');
    
    if (!userId) {
      toast.error('لم يتم العثور على بيانات المستخدم');
      router.push('/register');
      return;
    }
    
    if (!identitySubmitted) {
      toast.error('يرجى إكمال بيانات الهوية أولاً');
      router.push('/register/step2');
      return;
    }
    
    if (accountTypeSelected !== 'marketer') {
      toast.error('نوع الحساب غير متطابق');
      router.push('/register/step3');
      return;
    }
    
    // معرفة طريقة التسجيل الأولى
    determineRegistrationMethod();
  }, [router]);

  const determineRegistrationMethod = () => {
    // جلب طريقة التسجيل من localStorage
    const registrationMethodFromStorage = localStorage.getItem('registration_method');
    
    if (registrationMethodFromStorage === 'email') {
      setRegistrationMethod('email');
      toast('يرجى إدخال رقم الهاتف لإكمال التسجيل');
    } else if (registrationMethodFromStorage === 'phone') {
      setRegistrationMethod('phone');
      toast('يرجى إدخال البريد الإلكتروني لإكمال التسجيل');
    } else {
      // إذا لم نعرف الطريقة، نطلب كليهما
      toast('يرجى إكمال المعلومات المطلوبة');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // التحقق من الحقل الإضافي حسب طريقة التسجيل
    if (registrationMethod === 'email') {
      // إذا سجل بالبريد، نطلب الرقم
      if (!formData.phone_number) {
        newErrors.phone_number = 'رقم الهاتف مطلوب';
      } else if (!/^[0-9+\-\s]{8,15}$/.test(formData.phone_number)) {
        newErrors.phone_number = 'رقم الهاتف غير صالح';
      }
    } else if (registrationMethod === 'phone') {
      // إذا سجل بالرقم، نطلب البريد
      if (!formData.email) {
        newErrors.email = 'البريد الإلكتروني مطلوب';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'البريد الإلكتروني غير صالح';
      }
    } else {
      // إذا لم نعرف الطريقة، نطلب كليهما
      if (!formData.email) {
        newErrors.email = 'البريد الإلكتروني مطلوب';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'البريد الإلكتروني غير صالح';
      }
      
      if (!formData.phone_number) {
        newErrors.phone_number = 'رقم الهاتف مطلوب';
      } else if (!/^[0-9+\-\s]{8,15}$/.test(formData.phone_number)) {
        newErrors.phone_number = 'رقم الهاتف غير صالح';
      }
    }

    // معلومات الشركة (للـAPI التجاري)
    if (!formData.company_name.trim()) newErrors.company_name = 'اسم الشركة مطلوب';
    if (!formData.commercial_record.trim()) newErrors.commercial_record = 'رقم السجل التجاري مطلوب';
    if (!formData.validity_period) newErrors.validity_period = 'تاريخ صلاحية السجل مطلوب';
    if (!formData.logo) newErrors.logo = 'شعار الشركة مطلوب';
    if (!formData.commercial_register_photo) newErrors.commercial_register_photo = 'صورة السجل التجاري مطلوبة';
    
    // معلومات الممثل القانوني (للـAPI الأول)
    if (!formData.id_number) newErrors.id_number = 'رقم وثيقة الممثل القانوني مطلوب';
    if (!formData.front_card_image) newErrors.front_card_image = 'صورة وثيقة الممثل القانوني الأمامية مطلوبة';
    
    // التحقق من أن الهوية الوطنية تتطلب صورة خلفية
    if (formData.document_type === 'id_card' && !formData.back_card_image) {
      newErrors.back_card_image = 'صورة الوجه الخلفي للهوية مطلوبة';
    }

    // التحقق من تاريخ الصلاحية
    if (formData.validity_period) {
      const validityDate = new Date(formData.validity_period);
      const today = new Date();
      
      if (validityDate < today) {
        newErrors.validity_period = 'تاريخ الصلاحية منتهي';
      }
    }

    // إزالة شروط التحقق من رقم الوثيقة
    // يتم قبول أي قيمة يدخلها المستخدم
    // if (formData.id_number) {
    //   if (formData.document_type === 'id_card' && !/^\d{10}$/.test(formData.id_number)) {
    //     newErrors.id_number = 'رقم الهوية يجب أن يكون 10 أرقام';
    //   }
    //   if (formData.document_type === 'passport' && !/^[A-Z0-9]{6,9}$/.test(formData.id_number)) {
    //     newErrors.id_number = 'رقم الجواز غير صالح';
    //   }
    // }

    // التحقق من معلومات الدخل (اختيارية)
    if (formData.expected_dollar) {
      const dollarValue = parseFloat(formData.expected_dollar);
      if (isNaN(dollarValue) || dollarValue < 0) {
        newErrors.expected_dollar = 'قيمة غير صالحة';
      }
    }

    if (formData.expected_syp) {
      const sypValue = parseFloat(formData.expected_syp);
      if (isNaN(sypValue) || sypValue < 0) {
        newErrors.expected_syp = 'قيمة غير صالحة';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'document_type') {
      setFormData(prev => ({
        ...prev,
        document_type: value as BusinessFormData['document_type'],
        back_card_image: value === 'id_card' ? prev.back_card_image : null
      }));
      
      // مسح خطأ الصورة الخلفية إذا تغير النوع
      if (value !== 'id_card' && errors.back_card_image) {
        setErrors(prev => ({ ...prev, back_card_image: '' }));
      }
    } else if (name === 'expected_dollar') {
      // فك الربط: تحديث فقط حقل الدولار
      setFormData(prev => ({
        ...prev,
        expected_dollar: value
      }));
    } else if (name === 'expected_syp') {
      // فك الربط: تحديث فقط حقل السوري
      setFormData(prev => ({
        ...prev,
        expected_syp: value
      }));
    } else if (name === 'email') {
      setFormData(prev => ({ ...prev, email: value.toLowerCase() }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    
    // مسح الخطأ للحقل إذا تم تعديله
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileUpload = (file: File | null, field: keyof BusinessFormData) => {
    setFormData(prev => ({ ...prev, [field]: file }));
    
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('يرجى تصحيح الأخطاء في النموذج');
      return;
    }

    setIsSubmitting(true);

    try {
      const userId = localStorage.getItem('temp_user_id');
      
      if (!userId) {
        toast.error('لم يتم العثور على بيانات المستخدم');
        router.push('/register');
        return;
      }

      // التحقق من صيغ الملفات
      const validateFiles = () => {
        const allowedImageTypes = [
          'image/png',
          'image/jpeg',
          'image/jpg',
          'image/gif'
        ];

        const checkFileType = (file: File | null, fieldName: string) => {
          if (file && !allowedImageTypes.includes(file.type.toLowerCase())) {
            throw new Error(`${fieldName}: الصيغة غير مدعومة. يجب أن تكون: PNG, JPG, JPEG, GIF`);
          }
        };

        checkFileType(formData.logo, 'شعار الشركة');
        checkFileType(formData.commercial_register_photo, 'صورة السجل التجاري');
        checkFileType(formData.front_card_image, 'صورة الوثيقة الأمامية');
        checkFileType(formData.back_card_image, 'صورة الوثيقة الخلفية');
        if (formData.expected_photo) {
          checkFileType(formData.expected_photo, 'وثيقة إثبات الدخل');
        }
      };

      // التحقق من الملفات
      validateFiles();

      // 🎯 **الخطوة 1: إرسال API الحساب التجاري أولاً**
      console.log('🚀 بدء إرسال طلب الحساب التجاري...');
      
      const businessFormData = new FormData();
      
      // إضافة البيانات النصية للـAPI التجاري
      businessFormData.append('user_id', userId);
      businessFormData.append('company_name', formData.company_name);
      businessFormData.append('commercial_record', formData.commercial_record);
      businessFormData.append('validity_period', formData.validity_period);
      
      // إضافة الملفات للـAPI التجاري
      if (formData.logo) businessFormData.append('logo', formData.logo);
      if (formData.commercial_register_photo) businessFormData.append('commercial_register_photo', formData.commercial_register_photo);

      // إرسال طلب الحساب التجاري أولاً
      const businessResponse = await fetch('/api/business-accounts', {
        method: 'POST',
        credentials: 'include',
        body: businessFormData,
      });

      const businessResult = await businessResponse.json();

      if (!businessResponse.ok || !businessResult.status) {
        throw new Error(`فشل في تقديم طلب الحساب التجاري: ${businessResult.message}`);
      }

      console.log('✅ API الحساب التجاري تم بنجاح:', businessResult);

      // 🎯 **الخطوة 2: إرسال API التحقق من الهوية فقط إذا نجح الأول**
      console.log('🚀 بدء إرسال طلب التحقق من الهوية...');
      
      const kycFormData = new FormData();
      
      // إضافة البيانات النصية للـAPI الأول
      kycFormData.append('user_id', userId);
      kycFormData.append('email', formData.email || '');
      kycFormData.append('phone_number', formData.phone_number || ''); // ✅ تم التغيير هنا
      kycFormData.append('id_number', formData.id_number);
      kycFormData.append('document_type', formData.document_type);
      
      // إرسال expected_dollar كـ integer
      if (formData.expected_dollar) {
        const dollarValue = parseInt(formData.expected_dollar);
        if (!isNaN(dollarValue)) {
          kycFormData.append('expected_dollar', dollarValue.toString());
        }
      }
      
      // إرسال expected_syp كـ integer
      if (formData.expected_syp) {
        const sypValue = parseInt(formData.expected_syp);
        if (!isNaN(sypValue)) {
          kycFormData.append('expected_syp', sypValue.toString());
        }
      }
      
      kycFormData.append('kyc_type', 'business');
      kycFormData.append('registration_method', registrationMethod || '');
      kycFormData.append('submitted_at', new Date().toISOString());

      // إضافة الملفات للـAPI الأول
      if (formData.front_card_image) kycFormData.append('front_card_image', formData.front_card_image);
      if (formData.back_card_image) kycFormData.append('back_card_image', formData.back_card_image);
      if (formData.expected_photo) kycFormData.append('expected_photo', formData.expected_photo);

      // إرسال طلب التحقق من الهوية
      const kycResponse = await fetch('/api/kyc/submit', {
        method: 'POST',
        credentials: 'include',
        body: kycFormData,
      });

      const kycResult = await kycResponse.json();

      if (!kycResponse.ok || !kycResult.status) {
        toast.error(`تم إنشاء الحساب التجاري ولكن فشل التحقق من الهوية: ${kycResult.message}`);
      } else {
        console.log('✅ API التحقق من الهوية تم بنجاح:', kycResult);
      }

      // حفظ في localStorage
      localStorage.setItem('business_account_submitted', 'true');
      if (kycResult.data?.kyc_id) {
        localStorage.setItem('kyc_submission_id', kycResult.data.kyc_id.toString());
      }
      if (businessResult.data?.account_id) {
        localStorage.setItem('business_account_id', businessResult.data.account_id.toString());
      }

      // الانتقال لصفحة النجاح
      if (kycResponse.ok && kycResult.status) {
        toast.success('تم تقديم طلب الحساب التجاري والتحقق من الهوية بنجاح');
      } else {
        toast.success('تم تقديم طلب الحساب التجاري بنجاح، يرجى إكمال التحقق من الهوية لاحقاً');
      }
      
      router.push('/register/success');
      
    } catch (error: any) {
      console.error('❌ Error:', error);
      toast.error(error.message || 'حدث خطأ أثناء تقديم الطلب');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push('/register/step3');
  };

  return (
    <div className="form-container">
      <div className="form-header">
        <h2 className="form-title">إكمال بيانات الحساب التجاري</h2>
        <p className="form-description">
          يرجى إكمال المعلومات التجارية والوثائق الرسمية للشركة والممثل القانوني
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* الحقول الإضافية حسب طريقة التسجيل */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات التواصل الإضافية</h3>
          
          {registrationMethod && (
            <div className="method-notification">
              {registrationMethod === 'email' ? (
                <div className="notification-info">
                  <p>✅ قمت بالتسجيل باستخدام البريد الإلكتروني</p>
                  <p>يرجى إدخال رقم الهاتف لإكمال التسجيل</p>
                </div>
              ) : (
                <div className="notification-info">
                  <p>✅ قمت بالتسجيل باستخدام رقم الهاتف</p>
                  <p>يرجى إدخال البريد الإلكتروني لإكمال التسجيل</p>
                </div>
              )}
            </div>
          )}
          
          <div className="form-grid">
            {/* البريد الإلكتروني - مطلوب إذا سجل بالرقم أو مجهول الطريقة */}
            {(registrationMethod === 'phone' || !registrationMethod) && (
              <div className="form-group">
                <label className="form-label">
                  البريد الإلكتروني {registrationMethod === 'phone' ? '*' : (!registrationMethod ? '*' : '')}
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="company@example.com"
                  disabled={isSubmitting}
                />
                {errors.email && <span className="error-message">{errors.email}</span>}
                <div className="input-hint">
                  البريد الإلكتروني الرسمي للشركة
                </div>
              </div>
            )}
            
            {/* رقم الهاتف - مطلوب إذا سجل بالبريد أو مجهول الطريقة */}
            {(registrationMethod === 'email' || !registrationMethod) && (
              <div className="form-group">
                <label className="form-label">
                  رقم الهاتف {registrationMethod === 'email' ? '*' : (!registrationMethod ? '*' : '')}
                </label>
                <input
                  type="tel"
                  name="phone_number" // ✅ تم التغيير هنا
                  value={formData.phone_number} // ✅ تم التغيير
                  onChange={handleInputChange}
                  className={`form-input ${errors.phone_number ? 'error' : ''}`} // ✅ تم التغيير
                  placeholder="+963 9XX XXX XXX"
                  disabled={isSubmitting}
                />
                {errors.phone_number && <span className="error-message">{errors.phone_number}</span>} {/* ✅ تم التغيير */}
                <div className="input-hint">
                  رقم التواصل الرسمي للشركة
                </div>
              </div>
            )}
          </div>
        </div>

        {/* معلومات الشركة الأساسية */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات الشركة</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">اسم الشركة الرسمي *</label>
              <input
                type="text"
                name="company_name"
                value={formData.company_name}
                onChange={handleInputChange}
                className={`form-input ${errors.company_name ? 'error' : ''}`}
                placeholder="شركة مثال التجارية"
                disabled={isSubmitting}
              />
              {errors.company_name && <span className="error-message">{errors.company_name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">رقم السجل التجاري *</label>
              <input
                type="text"
                name="commercial_record"
                value={formData.commercial_record}
                onChange={handleInputChange}
                className={`form-input ${errors.commercial_record ? 'error' : ''}`}
                placeholder="1234567890"
                disabled={isSubmitting}
              />
              {errors.commercial_record && <span className="error-message">{errors.commercial_record}</span>}
              <div className="input-hint">
                الرقم المسجل في السجل التجاري
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">تاريخ صلاحية السجل *</label>
              <input
                type="date"
                name="validity_period"
                value={formData.validity_period}
                onChange={handleDateChange}
                className={`form-input ${errors.validity_period ? 'error' : ''}`}
                disabled={isSubmitting}
                min={new Date().toISOString().split('T')[0]}
              />
              {errors.validity_period && <span className="error-message">{errors.validity_period}</span>}
              <div className="input-hint">
                تاريخ انتهاء صلاحية السجل التجاري
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">شعار الشركة *</label>
              <div className="logo-upload-container">
                <ImageUpload
                  onFileSelect={(file) => handleFileUpload(file, 'logo')}
                  initialFile={formData.logo}
                  accept="image/*"
                  maxSize={2 * 1024 * 1024}
                  maxWidth={500}
                  maxHeight={500}
                  label=""
                  description=""
                />
                {errors.logo && <span className="error-message">{errors.logo}</span>}
              </div>
              <div className="upload-hint">الحجم الموصى به: 200×200 بكسل، الحد الأقصى 2 ميجابايت (PNG, JPG, JPEG, GIF)</div>
            </div>

            <div className="form-group">
              <label className="form-label">صورة السجل التجاري *</label>
              <div className="document-upload-container">
                <ImageUpload
                  onFileSelect={(file) => handleFileUpload(file, 'commercial_register_photo')}
                  initialFile={formData.commercial_register_photo}
                  accept="image/*"
                  maxSize={5 * 1024 * 1024}
                  required={true}
                  label=""
                  description=""
                />
                {errors.commercial_register_photo && (
                  <span className="error-message">{errors.commercial_register_photo}</span>
                )}
              </div>
              <div className="upload-hint">
                يرجى رفع صورة واضحة لشهادة السجل التجاري<br />
                يجب أن تكون الصورة واضحة وقراءة الرقم سهلة<br />
                الحد الأقصى 5 ميجابايت (PNG, JPG, JPEG, GIF)
              </div>
            </div>
          </div>
        </div>

        {/* معلومات الممثل القانوني */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات الممثل القانوني</h3>
          <p className="form-description">
            يرجى إدخال معلومات الممثل القانوني للشركة
          </p>
          
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">نوع وثيقة الممثل *</label>
              <select
                name="document_type"
                value={formData.document_type}
                onChange={handleInputChange}
                className="form-input"
                disabled={isSubmitting}
              >
                <option value="id_card">هوية وطنية</option>
                <option value="passport">جواز سفر</option>
                <option value="driver_license">رخصة قيادة</option>
                <option value="other">وثيقة أخرى</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">رقم الوثيقة *</label>
              <input
                type="text"
                name="id_number"
                value={formData.id_number}
                onChange={handleInputChange}
                className={`form-input ${errors.id_number ? 'error' : ''}`}
                placeholder="أدخل رقم الوثيقة"
                disabled={isSubmitting}
              />
              {errors.id_number && <span className="error-message">{errors.id_number}</span>}
              <div className="input-hint">
                أدخل رقم الوثيقة كما هو مكتوب
              </div>
            </div>
          </div>

          {/* رفع وثيقة الممثل القانوني */}
          <div className="document-upload-section">
            <h4 className="document-upload-title">
              صورة وثيقة الممثل القانوني *
            </h4>
            <p className="document-upload-description">
              يرجى رفع صورة واضحة للوجه الأمامي للوثيقة
            </p>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">الصورة الأمامية *</label>
                <ImageUpload
                  onFileSelect={(file) => handleFileUpload(file, 'front_card_image')}
                  initialFile={formData.front_card_image}
                  accept="image/*"
                  maxSize={5 * 1024 * 1024}
                  label=""
                  description=""
                />
                {errors.front_card_image && (
                  <span className="error-message">{errors.front_card_image}</span>
                )}
              </div>

              {formData.document_type === 'id_card' && (
                <div className="form-group">
                  <label className="form-label">الصورة الخلفية *</label>
                  <ImageUpload
                    onFileSelect={(file) => handleFileUpload(file, 'back_card_image')}
                    initialFile={formData.back_card_image}
                    accept="image/*"
                    maxSize={5 * 1024 * 1024}
                    label=""
                    description=""
                  />
                  {errors.back_card_image && (
                    <span className="error-message">{errors.back_card_image}</span>
                  )}
                </div>
              )}
            </div>
            <div className="upload-hint">
              الحد الأقصى 5 ميجابايت لكل صورة (PNG, JPG, JPEG, GIF)
            </div>
          </div>
        </div>

        {/* معلومات الدخل */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات الدخل المتوقع (اختيارية)</h3>
          <p className="form-description">
            هذه المعلومات تساعدنا في تقديم خدمات أفضل للشركة
          </p>
          
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">الدخل الشهري المتوقع (دولار)</label>
              <div className="input-with-conversion">
                <input
                  type="number"
                  name="expected_dollar"
                  value={formData.expected_dollar}
                  onChange={handleInputChange}
                  className={`form-input ${errors.expected_dollar ? 'error' : ''}`}
                  placeholder="0"
                  min="0"
                  step="1"
                  disabled={isSubmitting}
                />
                <span className="input-currency">USD</span>
              </div>
              {errors.expected_dollar && <span className="error-message">{errors.expected_dollar}</span>}
              <div className="input-hint">أدخل القيمة بالدولار (بدون كسور عشرية)</div>
            </div>

            <div className="form-group">
              <label className="form-label">الدخل الشهري المتوقع (ليرة سورية)</label>
              <div className="input-with-conversion">
                <input
                  type="number"
                  name="expected_syp"
                  value={formData.expected_syp}
                  onChange={handleInputChange}
                  className={`form-input ${errors.expected_syp ? 'error' : ''}`}
                  placeholder="0"
                  min="0"
                  step="1"
                  disabled={isSubmitting}
                />
                <span className="input-currency">SYP</span>
              </div>
              {errors.expected_syp && <span className="error-message">{errors.expected_syp}</span>}
              <div className="input-hint">أدخل القيمة بالليرة السورية (بدون كسور عشرية)</div>
            </div>
          </div>

          {/* وثيقة إثبات الدخل (اختيارية) */}
          <div className="document-upload-section">
            <h4 className="document-upload-title">
              وثيقة إثبات الدخل التجاري (اختيارية)
            </h4>
            <p className="document-upload-description">
              يمكنك رفع كشف حساب بنكي أو تقرير مالي للشركة
            </p>
            
            <ImageUpload
              onFileSelect={(file) => handleFileUpload(file, 'expected_photo')}
              initialFile={formData.expected_photo}
              accept="image/*,application/pdf"
              maxSize={10 * 1024 * 1024}
              required={false}
              label=""
              description=""
            />
            <div className="upload-hint">
              الحد الأقصى 10 ميجابايت (صورة أو PDF)
            </div>
          </div>
        </div>

        {/* ملاحظات مهمة */}
        <div className="form-section">
          <div className="important-notes business-notes">
            <h4 className="notes-title">ملاحظات مهمة للحسابات التجارية:</h4>
            <ul className="notes-list">
              <li>مراجعة الحسابات التجارية قد تستغرق حتى 48 ساعة عمل</li>
              <li>سيتم التواصل معك على البريد الإلكتروني عند اكتمال المراجعة</li>
              <li>قد يُطلب منك تقديم وثائق إضافية أثناء عملية المراجعة</li>
              <li>الحسابات التجارية تخضع لرسوم خدمة مختلفة</li>
              <li>سيتم تفعيل الحساب بعد التحقق من جميع الوثائق</li>
              <li>الممثل القانوني يجب أن يكون مفوضاً بالتوقيع نيابة عن الشركة</li>
              <li>صورة السجل التجاري يجب أن تكون واضحة وتظهر التفاصيل كاملة</li>
              <li>يجب أن يكون الدخل المتوقع أرقام صحيحة بدون كسور عشرية</li>
              <li>يمكن إدخال الدخل بالدولار أو الليرة السورية أو كليهما بشكل منفصل</li>
            </ul>
          </div>
        </div>

        {/* أزرار التنقل */}
        <div className="form-navigation">
          <button 
            type="button" 
            onClick={handleBack}
            className="btn btn-secondary"
            disabled={isSubmitting}
          >
            رجوع
          </button>
          
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="btn btn-success"
          >
            {isSubmitting ? 'جاري التقديم...' : 'تقديم طلب الحساب التجاري'}
          </button>
        </div>
      </form>
    </div>
  );
}