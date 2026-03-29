// app/register/step4/normal/page.tsx - النسخة الكاملة المعدلة
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import "../../register-steps.css"

interface NormalFormData {
  // حقل إضافي حسب طريقة التسجيل الأولى
  email: string;
  phone_number: string; // ✅ تم التغيير من mobile_number

  // معلومات الوثيقة الرسمية
  id_number: string; // ✅ سيتم إرساله كنص
  document_type: 'id_card' | 'passport' | 'driver_license' | 'other';
  front_card_image: File | null;
  back_card_image: File | null;

  // معلومات الدخل الجديدة
  expected_dollar: string;
  expected_syp: string;
  expected_photo: File | null;
}

export default function Step4Normal() {
  const router = useRouter();

  const [formData, setFormData] = useState<NormalFormData>({
    email: '',
    phone_number: '', // ✅ تم التغيير
    id_number: '',
    document_type: 'id_card',
    front_card_image: null,
    back_card_image: null,
    expected_dollar: '',
    expected_syp: '',
    expected_photo: null,
  });

  const [displayDollar, setDisplayDollar] = useState<string>('');
  const [displaySyp, setDisplaySyp] = useState<string>('');
  const [registrationMethod, setRegistrationMethod] = useState<'email' | 'phone' | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idNumberLength, setIdNumberLength] = useState(0);

  useEffect(() => {
    // تحديث عداد طول رقم الوثيقة
    setIdNumberLength(formData.id_number.length);
  }, [formData.id_number]);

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

    if (accountTypeSelected !== 'normal') {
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

    } else if (registrationMethodFromStorage === 'phone') {
      setRegistrationMethod('phone');

    } else {
      // إذا لم نعرف الطريقة، نطلب كليهما
      toast('يرجى إكمال المعلومات المطلوبة');
    }
  };

  // دالة تنسيق الأرقام بفواصل كل 3 خانات
  const formatNumberWithCommas = (value: string): string => {
    // إزالة أي فواصل موجودة أولاً
    const rawValue = value.replace(/,/g, '');
    // التأكد من أن القيمة تحتوي على أرقام فقط
    if (!/^\d*$/.test(rawValue)) return value;

    // تنسيق الرقم بفواصل كل 3 خانات
    return rawValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  // إزالة الفواصل للحصول على القيمة الرقمية الصافية
  const removeCommas = (value: string): string => {
    return value.replace(/,/g, '');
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

    // 🔥 التحقق من رقم الوثيقة - تم التعديل
    if (!formData.id_number) {
      newErrors.id_number = 'رقم الوثيقة مطلوب';
    } else {
      // إزالة المسافات من البداية والنهاية
      const trimmedId = formData.id_number.trim();

      // التحقق من الطول بين 5 و 25 محرف
      if (trimmedId.length < 5) {
        newErrors.id_number = 'رقم الوثيقة قصير جداً (5 محرف على الأقل)';
      } else if (trimmedId.length > 25) {
        newErrors.id_number = 'رقم الوثيقة طويل جداً (25 محرف كحد أقصى)';
      }

      // التحقق من أن المحارف مسموحة (أحرف وأرقام فقط)
      // السماح بالأحرف العربية، الإنجليزية، والأرقام
      if (!/^[\u0600-\u06FFa-zA-Z0-9\s]+$/.test(trimmedId)) {
        newErrors.id_number = 'يمكن إدخال أحرف وأرقام فقط (بدون رموز خاصة)';
      }
    }

    if (!formData.front_card_image) newErrors.front_card_image = 'صورة الوثيقة الأمامية مطلوبة';

    if (formData.document_type === 'id_card' && !formData.back_card_image) {
      newErrors.back_card_image = 'صورة الوجه الخلفي للهوية مطلوبة';
    }

    // التحقق من معلومات الدخل
    if (formData.expected_dollar) {
      const dollarValue = parseInt(removeCommas(formData.expected_dollar));
      if (isNaN(dollarValue) || dollarValue < 0) {
        newErrors.expected_dollar = 'قيمة غير صالحة';
      }
    }

    if (formData.expected_syp) {
      const sypValue = parseInt(removeCommas(formData.expected_syp));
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
        document_type: value as NormalFormData['document_type'],
        back_card_image: value === 'id_card' ? prev.back_card_image : null
      }));

      if (value !== 'id_card' && errors.back_card_image) {
        setErrors(prev => ({ ...prev, back_card_image: '' }));
      }
    } else if (name === 'expected_dollar') {
      // السماح فقط بالأرقام
      const rawValue = value.replace(/[^\d]/g, '');

      // تحديث القيمة المخزنة (بدون فواصل)
      setFormData(prev => ({
        ...prev,
        expected_dollar: rawValue
      }));

      // تحديث القيمة المعروضة (بفواصل)
      setDisplayDollar(formatNumberWithCommas(rawValue));
    } else if (name === 'expected_syp') {
      // السماح فقط بالأرقام
      const rawValue = value.replace(/[^\d]/g, '');

      // تحديث القيمة المخزنة (بدون فواصل)
      setFormData(prev => ({
        ...prev,
        expected_syp: rawValue
      }));

      // تحديث القيمة المعروضة (بفواصل)
      setDisplaySyp(formatNumberWithCommas(rawValue));
    } else if (name === 'email') {
      setFormData(prev => ({ ...prev, email: value.toLowerCase() }));
    } else if (name === 'id_number') {
      // 🔥 السماح بالأحرف والأرقام فقط (بما في ذلك العربية والإنجليزية)
      const cleanValue = value; // يمكنك إزالة المسافات هنا إذا أردت

      setFormData(prev => ({ ...prev, [name]: cleanValue }));
    } else if (name === 'phone_number') {
      // تنظيف رقم الهاتف (حذف المسافات والرموز غير المرغوب فيها)
      const cleanPhone = value.replace(/[^\d+\-]/g, '');
      setFormData(prev => ({ ...prev, [name]: cleanPhone }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileUpload = (file: File | null, field: 'front_card_image' | 'back_card_image' | 'expected_photo') => {
    setFormData(prev => ({ ...prev, [field]: file }));

    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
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

      // 🔥 إعداد البيانات مع التحقق الدقيق
      const submissionData: any = {
        user_id: userId,
        document_type: formData.document_type,
        kyc_type: 'normal',
        registration_method: registrationMethod || '',
        submitted_at: new Date().toISOString()
      };

      // 🔥 إضافة البريد الإلكتروني (إذا كان صالحاً)
      if (formData.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        submissionData.email = formData.email;
      } else if (registrationMethod === 'phone') {
        throw new Error('البريد الإلكتروني مطلوب عند التسجيل برقم الهاتف');
      }

      if (formData.phone_number && /^[0-9+\-\s]{8,15}$/.test(formData.phone_number)) {
        let phoneNumber = formData.phone_number;

        phoneNumber = phoneNumber.replace(/[\s-]/g, '');
   
        if (!phoneNumber.startsWith('+')) {
          phoneNumber = '+' + phoneNumber;
        }

        submissionData.phone_number = phoneNumber;
      } else if (registrationMethod === 'email') {
        throw new Error('رقم الهاتف مطلوب عند التسجيل بالبريد الإلكتروني');
      }

      // 🔥 التحقق من رقم الوثيقة وإرساله كنص (Text)
      if (!formData.id_number) {
        throw new Error('رقم الوثيقة مطلوب');
      }

      const trimmedId = formData.id_number.trim();

      // التحقق من الطول
      if (trimmedId.length < 5 || trimmedId.length > 25) {
        throw new Error('رقم الوثيقة يجب أن يكون بين 5 و 25 محرف');
      }

      // التحقق من المحارف المسموحة
      if (!/^[\u0600-\u06FFa-zA-Z0-9\s]+$/.test(trimmedId)) {
        throw new Error('يمكن إدخال أحرف وأرقام فقط في رقم الوثيقة');
      }

      submissionData.id_number = trimmedId; // 🔥 إرساله كنص وليس رقم

      // 🔥 إضافة معلومات الدخل (إذا كانت موجودة) - إزالة الفواصل قبل الإرسال
      if (formData.expected_dollar && formData.expected_dollar.trim() !== '') {
        const dollarValue = parseInt(removeCommas(formData.expected_dollar));
        if (!isNaN(dollarValue) && dollarValue >= 0) {
          submissionData.expected_dollar = dollarValue;
        }
      }

      if (formData.expected_syp && formData.expected_syp.trim() !== '') {
        const sypValue = parseInt(removeCommas(formData.expected_syp));
        if (!isNaN(sypValue) && sypValue >= 0) {
          submissionData.expected_syp = sypValue;
        }
      }

      // إعداد FormData للإرسال
      const formDataToSend = new FormData();

      // إضافة البيانات النصية
      Object.keys(submissionData).forEach(key => {
        const value = submissionData[key];
        if (value !== null && value !== undefined) {
          formDataToSend.append(key, value.toString());
        }
      });

      // إضافة الملفات
      if (formData.front_card_image) {
        formDataToSend.append('front_card_image', formData.front_card_image);
      }

      if (formData.back_card_image) {
        formDataToSend.append('back_card_image', formData.back_card_image);
      }

      if (formData.expected_photo) {
        formDataToSend.append('expected_photo', formData.expected_photo);
      }

      // 🔥 تسجيل البيانات المرسلة للتشخيص
      console.log('📤 إرسال بيانات KYC:', submissionData);
      console.log('📦 بيانات FormData:', {
        userId: submissionData.user_id,
        id_number: submissionData.id_number,
        type: typeof submissionData.id_number,
        document_type: submissionData.document_type,
        email: submissionData.email,
        phone_number: submissionData.phone_number
      });

      // إرسال البيانات للـ API
      const response = await fetch('/api/kyc/submit', {
        method: 'POST',
        credentials: 'include',
        body: formDataToSend,
      });

      // قراءة الاستجابة كـ text أولاً
      const responseText = await response.text();
      console.log('📨 استجابة الخادم:', {
        status: response.status,
        statusText: response.statusText,
        rawResponse: responseText
      });

      let result;
      try {
        result = JSON.parse(responseText);
        console.log('✅ تم تحليل استجابة الخادم:', result);
      } catch (parseError) {
        console.error('❌ خطأ في تحليل استجابة الخادم:', parseError);
        throw new Error('استجابة غير صالحة من الخادم');
      }

      if (!response.ok) {
        // تحديد رسالة الخطأ المناسبة
        let errorMessage = 'فشل في تقديم طلب التحقق من الهوية';

        if (result && result.message) {
          errorMessage = result.message;
        } else if (result && result.error) {
          errorMessage = result.error;
        } else if (response.status === 422) {
          errorMessage = 'بيانات غير صحيحة. يرجى التحقق من المعلومات المدخلة';
        } else if (response.status === 400) {
          errorMessage = 'طلب غير صالح. يرجى التحقق من البيانات';
        } else if (response.status === 401) {
          errorMessage = 'انتهت صلاحية الجلسة. يرجى إعادة التسجيل';
        }

        throw new Error(errorMessage);
      }

      if (!result.status) {
        throw new Error(result.message || 'فشل في معالجة الطلب');
      }

      // حفظ في localStorage
      localStorage.setItem('normal_account_submitted', 'true');
      if (result.data && result.data.kyc_id) {
        localStorage.setItem('kyc_submission_id', result.data.kyc_id.toString());
      }

      // الانتقال لصفحة النجاح
      toast.success('تم تقديم طلب التحقق من الهوية بنجاح');
      setTimeout(() => {
        router.push('/register/success');
      }, 1000);

    } catch (error: any) {
      console.error('❌ خطأ في تقديم الطلب:', error);

      // عرض رسالة خطأ واضحة
      if (error.message.includes('id_number') || error.message.includes('وثيقة')) {
        toast.error(`خطأ في رقم الوثيقة: ${error.message}`);
      } else if (error.message.includes('email') || error.message.includes('بريد')) {
        toast.error(`خطأ في البريد الإلكتروني: ${error.message}`);
      } else if (error.message.includes('phone') || error.message.includes('هاتف')) {
        toast.error(`خطأ في رقم الهاتف: ${error.message}`);
      } else {
        toast.error(error.message || 'حدث خطأ أثناء حفظ البيانات');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push('/register/step3');
  };

  return (
    <div className="form-container" style={{ direction: "rtl" }}>
      <div className="form-header">
        <h2 className="form-title">إكمال بيانات التحقق من الهوية</h2>
        <p className="form-description">
          يرجى إكمال المعلومات المطلوبة للتحقق من هويتك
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
                  placeholder="example@email.com"
                  disabled={isSubmitting}
                />
                {errors.email && <span className="error-message">{errors.email}</span>}
                <div className="input-hint">
                  سوف نستخدم هذا البريد للتواصل معك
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
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleInputChange}
                  className={`form-input ${errors.phone_number ? 'error' : ''}`}
                  placeholder="+963XXXXXXXX"
                  disabled={isSubmitting}
                />
                {errors.phone_number && <span className="error-message">{errors.phone_number}</span>}
                <div className="input-hint">
                  (يُفضل إدخال الرقم مع مفتاح الدولة +963)
                </div>
              </div>
            )}
          </div>
        </div>

        {/* معلومات الوثيقة الرسمية */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات الوثيقة الرسمية</h3>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">نوع الوثيقة <span style={{ color: "red" }}>(مطلوب)</span></label>
              <select
                name="document_type"
                value={formData.document_type}
                onChange={handleInputChange}
                className="form-input"
                disabled={isSubmitting}
              >
                <option value="id_card">هوية وطنية</option>
                <option value="passport">جواز سفر</option>
                <option value="driving_license">رخصة قيادة</option>
                <option value="family_record">وثيقة أخرى</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">رقم الوثيقة <span style={{ color: "red" }}>(مطلوب)</span></label>
              <input
                type="text"
                name="id_number"
                value={formData.id_number}
                onChange={handleInputChange}
                className={`form-input ${errors.id_number ? 'error' : ''}`}
                placeholder="أدخل رقم الوثيقة (بين 5 و 25 محرف)"
                disabled={isSubmitting}
                maxLength={25}
              />
              {errors.id_number && <span className="error-message">{errors.id_number}</span>}
            </div>
          </div>
        </div>

        {/* رفع وثائق */}
        <div className="form-section">
          <h3 className="form-section-title">رفع صور الوثيقة</h3>

          {/* الصورة الأمامية */}
          <div className="document-upload-section">
            <h4 className="document-upload-title">
              صورة {getDocumentName(formData.document_type)} الأمامية <span style={{ color: "red" }}>(مطلوب)</span>
            </h4>
            <p className="document-upload-description">
              يرجى رفع صورة واضحة للوجه الأمامي للوثيقة
            </p>

            <ImageUpload
              onFileSelect={(file) => handleFileUpload(file, 'front_card_image')}
              initialFile={formData.front_card_image}
              accept="image/*"
              maxSize={5 * 1024 * 1024}
              required={true}
              label=""
              description=""
            />

            {errors.front_card_image && (
              <span className="error-message">{errors.front_card_image}</span>
            )}
          </div>

          {/* الصورة الخلفية (للهوية فقط) */}
          {formData.document_type === 'id_card' && (
            <div className="document-upload-section">
              <h4 className="document-upload-title">
                صورة الهوية الخلفية <span style={{ color: "red" }}>(مطلوب)</span>
              </h4>
              <p className="document-upload-description">
                يرجى رفع صورة واضحة للوجه الخلفي للهوية
              </p>

              <ImageUpload
                onFileSelect={(file) => handleFileUpload(file, 'back_card_image')}
                initialFile={formData.back_card_image}
                accept="image/*"
                maxSize={5 * 1024 * 1024}
                required={true}
                label=""
                description=""
              />

              {errors.back_card_image && (
                <span className="error-message">{errors.back_card_image}</span>
              )}
            </div>
          )}
        </div>

        {/* معلومات الدخل */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات الدخل المتوقع </h3>
          <p className="form-description">
            هذه المعلومات تساعدنا في تقديم خدمات أفضل وتخصيص التجربة المناسبة لك
          </p>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">الدخل الشهري المتوقع (دولار)</label>
              <div className="input-with-conversion">
                <input
                  type="text"
                  name="expected_dollar"
                  value={displayDollar || formatNumberWithCommas(formData.expected_dollar)}
                  onChange={handleInputChange}
                  className={`form-input ${errors.expected_dollar ? 'error' : ''}`}
                  placeholder="0"
                  inputMode="numeric"
                  pattern="[0-9,]*"
                  disabled={isSubmitting}
                />
                <span className="input-currency">USD</span>
              </div>
              {errors.expected_dollar && <span className="error-message">{errors.expected_dollar}</span>}
              <div className="input-hint">أدخل القيمة بالدولار</div>
            </div>

            <div className="form-group">
              <label className="form-label">الدخل الشهري المتوقع (ليرة سورية)</label>
              <div className="input-with-conversion">
                <input
                  type="text"
                  name="expected_syp"
                  value={displaySyp || formatNumberWithCommas(formData.expected_syp)}
                  onChange={handleInputChange}
                  className={`form-input ${errors.expected_syp ? 'error' : ''}`}
                  placeholder="0"
                  inputMode="numeric"
                  pattern="[0-9,]*"
                  disabled={isSubmitting}
                />
                <span className="input-currency">SYP</span>
              </div>
              {errors.expected_syp && <span className="error-message">{errors.expected_syp}</span>}
              <div className="input-hint">أدخل القيمة بالليرة السورية</div>
            </div>
          </div>

          {/* وثيقة إثبات الدخل (اختيارية) */}
          <div className="document-upload-section">
            <h4 className="document-upload-title">
              وثيقة إثبات الدخل (اختيارية)
            </h4>
            <p className="document-upload-description">
              يمكنك رفع أي وثيقة تثبت دخلك (كشف حساب، عقد عمل، إلخ)
            </p>

            <ImageUpload
              onFileSelect={(file) => handleFileUpload(file, 'expected_photo')}
              initialFile={formData.expected_photo}
              accept="image/*,application/pdf"
              maxSize={5 * 1024 * 1024}
              required={false}
              label=""
              description=""
            />

            <div className="upload-requirements">
              <p className="requirements-title">أنواع الوثائق المقبولة:</p>
              <ul className="requirements-list">
                <li>كشف حساب بنكي</li>
                <li>عقد عمل أو تعيين</li>
                <li>إفادة دخل من جهة العمل</li>
                <li>فاتورة مبيعات (لأصحاب الأعمال)</li>
                <li>أي وثيقة رسمية تثبت الدخل</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ملاحظات مهمة */}
        <div className="form-section">
          <div className="important-notes">
            <h4 className="notes-title">ملاحظات مهمة:</h4>
            <ul className="notes-list">
              <li>معلومات الدخل تساعدنا في تقديم خدمات مالية أفضل</li>
              <li>جميع بياناتك محمية وفق سياسة الخصوصية</li>
              <li>معلومات الدخل لا تؤثر على قبول طلب التسجيل</li>
              <li>سيتم مراجعة طلبك خلال 24-48 ساعة عمل</li>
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
            className="btn btn-primary"
          >
            {isSubmitting ? 'جاري التقديم...' : 'تقديم طلب التحقق'}
          </button>
        </div>
      </form>
    </div>
  );
}

// دالة مساعدة للحصول على اسم الوثيقة
function getDocumentName(type: string): string {
  switch (type) {
    case 'id_card': return 'الهوية';
    case 'passport': return 'الجواز';
    case 'driving_license': return 'الرخصة';
    default: return 'الوثيقة';
  }
}