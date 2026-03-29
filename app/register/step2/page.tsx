// app/register/step2/page.tsx - النسخة المبسطة بدون Store
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import ImageUpload from '../components/ImageUpload';
import "../register-steps.css"

interface Country {
  id: number;
  name: string;
  code: string;
}

interface City {
  id: number;
  name: string;
  country_id: number;
}

export default function Step2Identity() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name_ar: '',
    father_name_ar: '',
    family_name_ar: '',
    mother_name_ar: '',
    address: '',
    birth_date: '',
    name_en: '',
    father_name_en: '',
    mother_name_en: '',
    family_name_en: '',
    personal_photo: null as File | null,
    country_id: null as number | null,
    city_id: null as number | null,
  });

  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const userId = localStorage.getItem('temp_user_id');
    if (!userId) {
      toast.error('يرجى التسجيل أولاً');
      router.push('/register');
    } else {
      fetchCountries();
    }
  }, [router]);

  // دالة للتحقق من العمر (14 سنة على الأقل)
  const validateAge = (birthDate: string): { isValid: boolean; message: string } => {
    if (!birthDate) {
      return { isValid: false, message: 'تاريخ الميلاد مطلوب' };
    }

    const today = new Date();
    const birth = new Date(birthDate);
    
    // التحقق من أن التاريخ صحيح
    if (isNaN(birth.getTime())) {
      return { isValid: false, message: 'تاريخ الميلاد غير صحيح' };
    }

    // التحقق من أن تاريخ الميلاد ليس في المستقبل
    if (birth > today) {
      return { isValid: false, message: 'تاريخ الميلاد لا يمكن أن يكون في المستقبل' };
    }

    // حساب العمر
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    // تعديل العمر إذا لم يمر عيد الميلاد هذه السنة
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    // التحقق من أن العمر 14 سنة على الأقل
    if (age < 14) {
      return { isValid: false, message: 'يجب أن يكون عمرك 14 سنة على الأقل للتسجيل' };
    }

    // التحقق من أن العمر لا يتجاوز 100 سنة (اختياري)
    if (age > 100) {
      return { isValid: false, message: 'الرجاء التحقق من تاريخ الميلاد' };
    }

    return { isValid: true, message: '' };
  };

  // دالة للحصول على أقصى تاريخ مسموح به (تاريخ الميلاد الأقصى لعمر 14 سنة)
  const getMaxDate = (): string => {
    const today = new Date();
    const maxDate = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
    return maxDate.toISOString().split('T')[0];
  };

  // دالة للحصول على أدنى تاريخ مسموح به (تاريخ الميلاد الأدنى - اختياري)
  const getMinDate = (): string => {
    const today = new Date();
    const minDate = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());
    return minDate.toISOString().split('T')[0];
  };

  const fetchCountries = async () => {
    setLoadingCountries(true);
    try {
      const response = await fetch('/api/country', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      const result = await response.json();
      
      if (!response.ok || !result.status) {
        throw new Error(result.message || 'فشل في جلب قائمة البلدان');
      }

      if (result.data && Array.isArray(result.data)) {
        setCountries(result.data);
      }
    } catch (error: any) {
      console.error('❌ خطأ في جلب البلدان:', error);
      toast.error(error.message || 'فشل في جلب قائمة البلدان');
    } finally {
      setLoadingCountries(false);
    }
  };

  const fetchCities = async (countryId: number) => {
    if (!countryId) {
      setCities([]);
      return;
    }
    
    setLoadingCities(true);
    setCities([]);
    
    try {
      const response = await fetch(`/api/city?country_id=${countryId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      const result = await response.json();
      
      if (!response.ok || !result.status) {
        throw new Error(result.message || 'فشل في جلب قائمة المدن');
      }

      if (result.data && Array.isArray(result.data)) {
        setCities(result.data);
      }
    } catch (error: any) {
      console.error('❌ خطأ في جلب المدن:', error);
      toast.error(error.message || 'فشل في جلب قائمة المدن');
    } finally {
      setLoadingCities(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name_ar) newErrors.name_ar = 'الاسم بالعربي مطلوب';
    if (!formData.father_name_ar) newErrors.father_name_ar = 'اسم الأب بالعربي مطلوب';
    if (!formData.family_name_ar) newErrors.family_name_ar = 'اسم العائلة بالعربي مطلوب';
    if (!formData.mother_name_ar) newErrors.mother_name_ar = 'اسم الأم بالعربي مطلوب';
    if (!formData.address) newErrors.address = 'العنوان مطلوب';
    
    // التحقق من تاريخ الميلاد والعمر
    if (!formData.birth_date) {
      newErrors.birth_date = 'تاريخ الميلاد مطلوب';
    } else {
      const ageValidation = validateAge(formData.birth_date);
      if (!ageValidation.isValid) {
        newErrors.birth_date = ageValidation.message;
      }
    }
    
    if (!formData.personal_photo) newErrors.personal_photo = 'الصورة الشخصية مطلوبة';
    if (!formData.country_id) newErrors.country_id = 'البلد مطلوب';
    if (!formData.city_id) newErrors.city_id = 'المدينة مطلوبة';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'country_id') {
      const countryId = parseInt(value);
      setFormData(prev => ({
        ...prev,
        country_id: countryId,
        city_id: null
      }));
      
      if (countryId) {
        fetchCities(countryId);
      } else {
        setCities([]);
      }
    } else if (name === 'city_id') {
      setFormData(prev => ({ 
        ...prev, 
        [name]: parseInt(value) || null 
      }));
    } else if (name === 'birth_date') {
      setFormData(prev => ({ ...prev, [name]: value }));
      
      // تحقق فوري من العمر عند تغيير التاريخ
      if (value) {
        const ageValidation = validateAge(value);
        if (!ageValidation.isValid) {
          setErrors(prev => ({ ...prev, birth_date: ageValidation.message }));
        } else {
          setErrors(prev => ({ ...prev, birth_date: '' }));
        }
      }
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    
    if (errors[name] && name !== 'birth_date') {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handlePhotoUpload = (file: File) => {
    setFormData(prev => ({ ...prev, personal_photo: file }));
    if (errors.personal_photo) {
      setErrors(prev => ({ ...prev, personal_photo: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('يرجى تعبئة جميع الحقول المطلوبة بشكل صحيح');
      return;
    }

    setIsSubmitting(true);

    try {
      // جلب userId من localStorage
      const userId = localStorage.getItem('temp_user_id');
      if (!userId) {
        throw new Error('بيانات المستخدم غير مكتملة');
      }

      // إنشاء FormData لإرسال جميع البيانات معاً
      const formDataToSend = new FormData();
      
      // إضافة البيانات النصية
      formDataToSend.append('user_id', userId);
      formDataToSend.append('name_ar', formData.name_ar);
      formDataToSend.append('father_name_ar', formData.father_name_ar);
      formDataToSend.append('family_name_ar', formData.family_name_ar);
      formDataToSend.append('mother_name_ar', formData.mother_name_ar || '');
      formDataToSend.append('address', formData.address);
      formDataToSend.append('birth_date', formData.birth_date);
      formDataToSend.append('name_en', formData.name_en);
      formDataToSend.append('father_name_en', formData.father_name_en || '');
      formDataToSend.append('mother_name_en', formData.mother_name_en || '');
      formDataToSend.append('family_name_en', formData.family_name_en || '');
      
      if (formData.country_id !== null) {
        formDataToSend.append('country_id', formData.country_id.toString());
      }
      
      if (formData.city_id !== null) {
        formDataToSend.append('city_id', formData.city_id.toString());
      }

      // إضافة الصورة الشخصية كملف
      if (formData.personal_photo) {
        formDataToSend.append('personal_photo', formData.personal_photo);
        console.log('📤 الصورة مرفقة في FormData:', formData.personal_photo.name);
      }

      // طباعة بيانات FormData للتأكد (لأغراض التصحيح فقط)
      console.log('📤 إرسال FormData:');
      for (let [key, value] of formDataToSend.entries()) {
        if (key === 'personal_photo') {
          console.log(`${key}:`, (value as File).name, (value as File).size, 'bytes');
        } else {
          console.log(`${key}:`, value);
        }
      }

      // إرسال البيانات إلى الـAPI
      const response = await fetch('/api/create_userInfo', {
        method: 'POST',
        body: formDataToSend,
        credentials: 'include',
      });

      console.log('📨 Response status:', response.status);

      const result = await response.json();
      console.log('📊 API Response:', result);

      if (!response.ok || !result.status) {
        throw new Error(result.message || 'فشل في حفظ البيانات');
      }

      // نجاح - حفظ في localStorage للإشارة إلى اكتمال الخطوة
      localStorage.setItem('identity_data_submitted', 'true');
      
      toast.success('تم حفظ بيانات الهوية بنجاح');
      router.push('/register/step3');

    } catch (error: any) {
      console.error('❌ Error in Step2:', error);
      
      let errorMessage = error.message || 'حدث خطأ أثناء حفظ البيانات';
      
      if (error.message.includes('Token') || error.message.includes('توكن')) {
        errorMessage = 'انتهت جلسة العمل. يرجى إعادة التسجيل';
        
        setTimeout(() => {
          toast.error('جاري إعادة التوجيه للتسجيل...', { duration: 2000 });
          setTimeout(() => {
            router.push('/register');
          }, 2000);
        }, 1000);
      }
      
      toast.error(errorMessage);
      
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push('/register');
  };

  return (
    <div className="form-container">
      <div className="form-header">
        <h2 className="form-title">البيانات الشخصية</h2>
        <p className="form-description">
          يرجى ملء البيانات الشخصية كما تظهر في الوثائق الرسمية
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{direction : "rtl"}}>
        {/* بيانات عربية */}
        <div className="form-section" >
          <h3 className="form-section-title">البيانات باللغة العربية</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">الاسم الأول <span style={{color : "red"}}>(مطلوب)</span></label>
              <input
                type="text"
                name="name_ar"
                value={formData.name_ar}
                onChange={handleInputChange}
                className={`form-input ${errors.name_ar ? 'error' : ''}`}
                placeholder="محمد"
              />
              {errors.name_ar && <span className="error-message">{errors.name_ar}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">اسم الأب <span style={{color : "red"}}>(مطلوب)</span></label>
              <input
                type="text"
                name="father_name_ar"
                value={formData.father_name_ar}
                onChange={handleInputChange}
                className={`form-input ${errors.father_name_ar ? 'error' : ''}`}
                placeholder="احمد"
              />
              {errors.father_name_ar && <span className="error-message">{errors.father_name_ar}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">اسم العائلة <span style={{color : "red"}}>(مطلوب)</span></label>
              <input
                type="text"
                name="family_name_ar"
                value={formData.family_name_ar}
                onChange={handleInputChange}
                className={`form-input ${errors.family_name_ar ? 'error' : ''}`}
                placeholder="العمري"
              />
              {errors.family_name_ar && <span className="error-message">{errors.family_name_ar}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">اسم الأم <span style={{color : "red"}}>(مطلوب)</span></label>
              <input
                type="text"
                name="mother_name_ar"
                value={formData.mother_name_ar}
                onChange={handleInputChange}
                className={`form-input ${errors.mother_name_ar ? 'error' : ''}`}
                placeholder="فاطمة"
              />
              {errors.mother_name_ar && <span className="error-message">{errors.mother_name_ar}</span>}
            </div>
          </div>
        </div>

        {/* بيانات إنجليزية */}
        <div className="form-section" >
          <h3 className="form-section-title">البيانات باللغة الإنجليزية</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">الاسم الأول (إنجليزي)</label>
              <input
                type="text"
                name="name_en"
                value={formData.name_en}
                onChange={handleInputChange}
                className={`form-input`}
                placeholder="Mohammed"
                style={{direction : "ltr"}}
              />
            </div>

            <div className="form-group">
              <label className="form-label">اسم الأب (إنجليزي)</label>
              <input
                type="text"
                name="father_name_en"
                value={formData.father_name_en}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Ahmed"
                style={{direction : "ltr"}}
              />
            </div>

            <div className="form-group">
              <label className="form-label">اسم الأم (إنجليزي)</label>
              <input
                type="text"
                name="mother_name_en"
                value={formData.mother_name_en}
                onChange={handleInputChange}
                className="form-input"
                style={{direction : "ltr"}}
                placeholder="Fatima"
              />
            </div>

            <div className="form-group">
              <label className="form-label">اسم العائلة (إنجليزي)</label>
              <input
                type="text"
                name="family_name_en"
                value={formData.family_name_en}
                onChange={handleInputChange}
                className="form-input"
                style={{direction : "ltr"}}
                placeholder="Al-Omari"
              />
            </div>
          </div>
        </div>

        {/* معلومات الموقع */}
        <div className="form-section">
          <h3 className="form-section-title">الموقع الجغرافي</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">البلد <span style={{color : "red"}}>(مطلوب)</span></label>
              <select
                name="country_id"
                value={formData.country_id || ''}
                onChange={handleInputChange}
                className={`form-input ${errors.country_id ? 'error' : ''} ${
                  loadingCountries ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                disabled={isSubmitting || loadingCountries}
              >
                <option value="">{loadingCountries ? 'جاري تحميل البلدان...' : 'اختر البلد'}</option>
                {countries.map((country) => (
                  <option key={country.id} value={country.id}>
                    {country.name}
                  </option>
                ))}
              </select>
              {errors.country_id && <span className="error-message">{errors.country_id}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">المدينة <span style={{color : "red"}}>(مطلوب)</span></label>
              <select
                name="city_id"
                value={formData.city_id || ''}
                onChange={handleInputChange}
                className={`form-input ${errors.city_id ? 'error' : ''} ${
                  loadingCities || !formData.country_id ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                disabled={isSubmitting || loadingCities || !formData.country_id}
              >
                <option value="">
                  {!formData.country_id 
                    ? 'اختر البلد أولاً' 
                    : loadingCities 
                      ? 'جاري تحميل المدن...' 
                      : cities.length === 0 
                        ? 'لا توجد مدن' 
                        : 'اختر المدينة'}
                </option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
              {errors.city_id && <span className="error-message">{errors.city_id}</span>}
            </div>
          </div>
        </div>

        {/* معلومات إضافية */}
        <div className="form-section">
          <h3 className="form-section-title">معلومات إضافية</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">العنوان <span style={{color : "red"}}>(مطلوب)</span></label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                className={`form-input ${errors.address ? 'error' : ''}`}
                placeholder="شارع الملك فهد، الرياض"
              />
              {errors.address && <span className="error-message">{errors.address}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">تاريخ الميلاد <span style={{color : "red"}}>(مطلوب)</span></label>
              <input
                type="date"
                name="birth_date"
                value={formData.birth_date}
                onChange={handleInputChange}
                className={`form-input ${errors.birth_date ? 'error' : ''}`}
                max={getMaxDate()} // أقصى تاريخ: اليوم - 14 سنة
                min={getMinDate()} // أدنى تاريخ: اليوم - 100 سنة (اختياري)
              />
              {errors.birth_date && (
                <span className="error-message">
                  {errors.birth_date}
                </span>
              )}
              
            </div>
          </div>
        </div>

        {/* الصورة الشخصية */}
        <div className="form-section">
          <h3 className="form-section-title">الصورة الشخصية <span style={{color : "red"}}>(مطلوب)</span></h3>
          <p className="form-description">
            يرجى رفع صورة شخصية حديثة وواضحة بخلفية بيضاء
          </p>

          <ImageUpload
            onFileSelect={handlePhotoUpload}
            initialFile={formData.personal_photo}
            accept="image/*"
            maxSize={5 * 1024 * 1024}
          />

          {errors.personal_photo && (
            <span className="error-message">{errors.personal_photo}</span>
          )}

          <div className="upload-requirements">
            <p className="requirements-title">متطلبات الصورة:</p>
            <ul className="requirements-list">
              <li>خلفية بيضاء أو فاتحة</li>
              <li>الوجه واضح ومرئي بالكامل</li>
              <li>بدون نظارات شمسية أو قبعات</li>
              <li>حجم الملف لا يتجاوز 5 ميجابايت</li>
              <li>صيغ مقبولة: JPG, PNG, JPEG</li>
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
            {isSubmitting ? 'جاري الحفظ...' : 'التالي'}
          </button>
        </div>
      </form>
    </div>
  );
}