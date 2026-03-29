"use client"

import React, { useState, useEffect } from 'react';
import './AddBalance.css';
import Link from 'next/link';

// أنواع البيانات
interface Country {
  id: number;
  name: string;
  code: string;
}

interface City {
  id: number;
  name: string;
}

interface Office {
  name: string;
  location: string;
  city: {
    id: number;
    city: string;
  };
}

interface Agent {
  name: string;
  address: string;
  photo: string;
}

interface RegionalData {
  country_name: string;
  cities: Array<{
    city_name: string;
    offices: Office[];
    agents: Agent[];
  }>;
}

const AddBalance: React.FC = () => {
  // States
  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [regionalData, setRegionalData] = useState<RegionalData[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<number | null>(null);
  const [selectedCity, setSelectedCity] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [countriesLoading, setCountriesLoading] = useState<boolean>(true);
  const [citiesLoading, setCitiesLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // الحساب البنكي (ثابت)
  const bankAccount = {
    name: 'مكتبنا الرئيسي',
    accountNumber: 'SA N02 1654 4872 2177 9545 4545',
    details: 'اسم البنك: البنك الأهلي التجاري | اسم الفرع: الرياض - العليا | الشارع: الأمير تركي بن عبدالعزيز الأول',
    icon: '🏦'
  };

  // IBAN الحساب
  const iban = 'SA N02 1654 4872 2177 9545 4545';

  // جلب قائمة البلدان عند التحميل
  useEffect(() => {
    fetchCountries();
  }, []);

  // جلب المدن عند اختيار البلد
  useEffect(() => {
    if (selectedCountry) {
      fetchCities(selectedCountry);
      setSelectedCity(null); // إعادة تعيين المدينة المختارة
      setRegionalData([]); // مسح البيانات القديمة
    }
  }, [selectedCountry]);

  // جلب بيانات المكاتب والوكلاء عند اختيار المدينة
  useEffect(() => {
    if (selectedCountry && selectedCity) {
      fetchOfficeData(selectedCountry, selectedCity);
    }
  }, [selectedCountry, selectedCity]);

  // دالة جلب البلدان
  const fetchCountries = async () => {
    try {
      setCountriesLoading(true);
      setError(null);
      const response = await fetch('/api/country?lang=ar');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'فشل في جلب البلدان');
      }
      
      if (data.status && data.data) {
        setCountries(data.data);
        if (data.data.length > 0) {
          setSelectedCountry(data.data[0].id); // تحديد أول بلد افتراضي
        }
      }
    } catch (error: any) {
      console.error('❌ خطأ في جلب البلدان:', error);
      setError(error.message || 'حدث خطأ في جلب قائمة البلدان');
    } finally {
      setCountriesLoading(false);
    }
  };

  // دالة جلب المدن
  const fetchCities = async (countryId: number) => {
    try {
      setCitiesLoading(true);
      setError(null);
      const response = await fetch(`/api/city?country_id=${countryId}&lang=ar`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'فشل في جلب المدن');
      }
      
      if (data.status && data.data) {
        setCities(data.data);
        if (data.data.length > 0) {
          setSelectedCity(data.data[0].id); // تحديد أول مدينة افتراضية
        }
      }
    } catch (error: any) {
      console.error('❌ خطأ في جلب المدن:', error);
      setError(error.message || 'حدث خطأ في جلب قائمة المدن');
      setCities([]);
    } finally {
      setCitiesLoading(false);
    }
  };

  // دالة جلب بيانات المكاتب والوكلاء (باستخدام proxy)
  const fetchOfficeData = async (countryId: number, cityId: number) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log(`🔍 جلب بيانات المكاتب: country=${countryId}, city=${cityId}`);
      
      // استخدام API proxy بدلاً من API الخارجي مباشرة
      const response = await fetch(`/api/proxy/office-infos?country_id=${countryId}&city_id=${cityId}`);
      
      const data = await response.json();
      
      if (!response.ok) {
        console.error('❌ خطأ من API proxy:', data);
        
        // إذا كان الخطأ متعلقاً بالمصادقة
        if (data.error === 'UNAUTHORIZED' || response.status === 401) {
          throw new Error('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.');
        }
        
        throw new Error(data.message || 'فشل في جلب بيانات المكاتب والوكلاء');
      }
      
      if (data.success && Array.isArray(data.data)) {
        setRegionalData(data.data);
        console.log('✅ بيانات المكاتب المستلمة:', data.data);
      } else {
        setRegionalData([]);
        setError('لا توجد بيانات متاحة');
      }
    } catch (error: any) {
      console.error('❌ خطأ في جلب بيانات المكاتب:', error);
      
      let errorMsg = error.message;
      
      if (errorMsg.includes('انتهت صلاحية الجلسة')) {
        errorMsg = 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى من الصفحة الرئيسية.';
      } else if (errorMsg.includes('فشل في جلب بيانات المكاتب')) {
        errorMsg = 'لا يمكن الوصول إلى بيانات المكاتب حالياً. يرجى المحاولة لاحقاً.';
      }
      
      setError(errorMsg);
      setRegionalData([]);
    } finally {
      setLoading(false);
    }
  };

  // إعادة المحاولة
  const handleRetry = () => {
    if (selectedCountry && selectedCity) {
      fetchOfficeData(selectedCountry, selectedCity);
    } else if (selectedCountry) {
      fetchCities(selectedCountry);
    } else {
      fetchCountries();
    }
  };

  const handleCopyIban = () => {
    const ibanWithoutSpaces = iban.replace(/\s/g, '');
    navigator.clipboard.writeText(ibanWithoutSpaces)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(err => {
        console.error('فشل نسخ النص: ', err);
        setError('فشل نسخ الرقم، يرجى المحاولة يدوياً');
      });
  };

  // عرض معلومات الاتصال للمكتب
  const renderOfficeContact = (office: Office) => {
    return (
      <div className="office-contact-info">
        <p><strong>📍 الموقع:</strong> {office.location}</p>
        <p><strong>🏙️ المدينة:</strong> {office.city.city}</p>
      </div>
    );
  };

  // عرض معلومات الوكيل
  const renderAgentInfo = (agent: Agent) => {
    return (
      <div className="agent-info">
        {agent.photo && (
          <img 
            src={agent.photo} 
            alt={agent.name}
            className="agent-photo"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/default-avatar.png';
            }}
          />
        )}
        <div className="agent-details">
          <p><strong>👤 الاسم:</strong> {agent.name}</p>
          <p><strong>📍 العنوان:</strong> {agent.address}</p>
        </div>
      </div>
    );
  };

  // الحصول على بيانات الدولة المحددة
  const selectedCountryData = selectedCountry 
    ? countries.find(c => c.id === selectedCountry)
    : null;

  // الحصول على بيانات المدينة المحددة
  const selectedCityData = selectedCity 
    ? cities.find(c => c.id === selectedCity)
    : null;

  return (
    <div className="box-of-app">
      <div className="add-balance-container">
        {/* العنوان الرئيسي */}
        <div className="page-header">
          <h1 className="page-title">
            <span className="title-icon">🏢</span>
            مراكزنا ووكلاؤنا
          </h1>
          <p className="page-subtitle">ابحث عن أقرب مركز أو وكيل لك حسب الدولة والمدينة</p>
        </div>

        {/* خيارات البحث */}
        <div className="search-filters">
          <div className="filter-group">
            <label className="filter-label">اختر الدولة</label>
            <select
              value={selectedCountry || ''}
              onChange={(e) => setSelectedCountry(parseInt(e.target.value))}
              className="filter-select"
              disabled={countriesLoading}
            >
              {countriesLoading ? (
                <option value="">جاري التحميل...</option>
              ) : (
                <>
                  <option value="">-- اختر الدولة --</option>
                  {countries.map(country => (
                    <option key={country.id} value={country.id}>
                      {country.name}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">اختر المدينة</label>
            <select
              value={selectedCity || ''}
              onChange={(e) => setSelectedCity(parseInt(e.target.value))}
              className="filter-select"
              disabled={!selectedCountry || citiesLoading}
            >
              {citiesLoading ? (
                <option value="">جاري التحميل...</option>
              ) : (
                <>
                  <option value="">-- اختر المدينة --</option>
                  {cities.map(city => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>

        {/* رسالة الخطأ */}
        {error && (
          <div className="error-message">
            <div className="error-icon">⚠️</div>
            <div className="error-content">
              <h4>حدث خطأ</h4>
              <p>{error}</p>
              <button 
                className="retry-btn"
                onClick={handleRetry}
              >
                🔄 إعادة المحاولة
              </button>
            </div>
          </div>
        )}

        {/* معلومات البحث المحدد */}
        {(selectedCountryData || selectedCityData) && (
          <div className="selected-info">
            <h3 className="selected-title">
              <span className="info-icon">📍</span>
              نتائج البحث
            </h3>
            <div className="selected-details">
              {selectedCountryData && (
                <span className="country-badge">
                  🌍 {selectedCountryData.name}
                </span>
              )}
              {selectedCityData && (
                <span className="city-badge">
                  🏙️ {selectedCityData.name}
                </span>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>جاري تحميل بيانات المكاتب والوكلاء...</p>
          </div>
        ) : (
          <>
            {/* عرض بيانات المكاتب والوكلاء */}
            {regionalData.length > 0 ? (
              regionalData.map((region, regionIndex) => (
                <div key={regionIndex} className="regional-section">
                  {/* مكاتب الشركة */}
                  {region.cities.length > 0 && (
                    <section className="offices-section">
                      <h2 className="section-title">
                        <span className="section-icon">🏢</span>
                        مكاتبنا في {region.country_name}
                      </h2>
                      
                      <div className="cities-container">
                        {region.cities.map((cityData, cityIndex) => (
                          <div key={cityIndex} className="city-card">
                            <h3 className="city-title">
                              <span className="city-icon">📍</span>
                              {cityData.city_name}
                            </h3>
                            
                            {/* المكاتب */}
                            {cityData.offices.length > 0 && (
                              <div className="offices-list">
                                <h4 className="subsection-title">المكاتب:</h4>
                                {cityData.offices.map((office, officeIndex) => (
                                  <div key={officeIndex} className="office-card">
                                    <div className="office-header">
                                      <div className="office-icon">🏢</div>
                                      <h3 className="office-name">{office.name}</h3>
                                    </div>
                                    <div className="office-details">
                                      {renderOfficeContact(office)}
                                    </div>
                                    <button 
                                      className="contact-btn"
                                      onClick={() => window.open(`https://maps.google.com/?q=${office.location}`, '_blank')}
                                    >
                                      📍 عرض الموقع
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {/* الوكلاء */}
                            {cityData.agents.length > 0 && (
                              <div className="agents-list">
                                <h4 className="subsection-title">وكلاؤنا:</h4>
                                {cityData.agents.map((agent, agentIndex) => (
                                  <div key={agentIndex} className="agent-card">
                                    <div className="agent-header">
                                      <div className="agent-icon">👤</div>
                                      <h3 className="agent-name">{agent.name}</h3>
                                    </div>
                                    <div className="agent-details-wrapper">
                                      {renderAgentInfo(agent)}
                                    </div>
                                    <button 
                                      className="contact-btn"
                                      onClick={() => window.open(`https://wa.me/${agent.address}`, '_blank')}
                                    >
                                      💬 تواصل
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ))
            ) : selectedCountry && selectedCity && !error ? (
              <div className="no-results">
                <div className="no-results-icon">📭</div>
                <h3>لا توجد نتائج</h3>
                <p>لا توجد مكاتب أو وكلاء في المدينة المحددة.</p>
                <button 
                  className="retry-btn"
                  onClick={handleRetry}
                >
                  🔄 تحديث النتائج
                </button>
              </div>
            ) : !selectedCountry || !selectedCity ? (
              <div className="select-prompt">
                <div className="prompt-icon">📍</div>
                <h3>اختر الدولة والمدينة لعرض المكاتب والوكلاء</h3>
                <p>اختر الدولة أولاً، ثم اختر المدينة لعرض جميع المكاتب والوكلاء المتاحين.</p>
              </div>
            ) : null}
          </>
        )}

        {/* قسم الحساب البنكي (ثابت) */}
        {/* <section className="bank-transfer-section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-icon">💳</span>
              الحساب البنكي للشركة
            </h2>
            <p className="section-description">
              يمكنك إضافة رصيد لحسابك من خلال التحويل البنكي للحساب التالي:
            </p>
          </div>

          <div className="bank-account-card static">
            <div className="account-icon">{bankAccount.icon}</div>
            <div className="account-details">
              <h3>{bankAccount.name}</h3>
              <p className="account-info">{bankAccount.details}</p>
            </div>
          </div>

          <div className="iban-container">
            <label className="iban-label">IBAN رقم الحساب الدولي</label>
            <div className="iban-display">
              <code className="iban-number">{iban}</code>
              <button
                className={`copy-btn ${copied ? 'copied' : ''}`}
                onClick={handleCopyIban}
                type="button"
              >
                {copied ? '✅ تم النسخ!' : '📋 نسخ'}
              </button>
            </div>
            <small className="iban-hint">(انسخ الرقم بدون المسافات)</small>
          </div>

          <div className="transfer-notes">
            <h3 className="notes-title">📌 ملاحظات مهمة للتحويل:</h3>
            <ul className="notes-list">
              <li>📝 الرجاء كتابة <strong>"إضافة رصيد"</strong> في وصف الحوالة</li>
              <li>📧 أدخل <strong>البريد الإلكتروني المسجل</strong> في التطبيق</li>
              <li>📱 أو أدخل <strong>رقم الجوال المسجل</strong> في التطبيق</li>
              <li>👤 أدخل <strong>اسمك الكامل</strong> كما هو مسجل في التطبيق</li>
            </ul>
            <div className="important-note">
              ⚠️ <strong>تنبيه:</strong> سيتم إضافة الرصيد تلقائياً خلال 24 ساعة عمل بعد تأكيد التحويل
            </div>
          </div>
        </section> */}

        {/* قسم المساعدة */}
        <section className="help-section">
          <h2 className="section-title">
            <span className="section-icon">❓</span>
            هل تحتاج لمساعدة؟
          </h2>
          <div className="help-options">
            <button 
    className="help-btn"
    onClick={() => window.location.href = 'mailto:support@basfast.com'}
>
    📧 تواصل عبر البريد
</button>
            <Link href={"/Home"} 
              className="help-btn"
              style={{background : "#29298d"}}
              
            >
              الرئيسية
            </Link>
            <button 
              className="help-btn"
              onClick={() => window.open('https://wa.me/966112345678', '_blank')}
            >
              💬 واتساب الدعم
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AddBalance;