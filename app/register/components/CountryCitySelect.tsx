// app/register/components/CountryCitySelect.tsx
'use client';

import React, { useState, useEffect } from 'react';

interface CountryCitySelectProps {
  countryId?: number | null;
  cityId?: number | null;
  onCountryChange: (countryId: number | null) => void;
  onCityChange: (cityId: number | null) => void;
  disabled?: boolean;
  errors?: {
    country?: string;
    city?: string;
  };
}

export default function CountryCitySelect({
  countryId,
  cityId,
  onCountryChange,
  onCityChange,
  disabled = false,
  errors = {},
}: CountryCitySelectProps) {
  const [countries, setCountries] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);

  useEffect(() => {
    fetchCountries();
  }, []);

  useEffect(() => {
    if (countryId) {
      fetchCities(countryId);
    } else {
      setCities([]);
      onCityChange(null);
    }
  }, [countryId]);

  const fetchCountries = async () => {
    setLoadingCountries(true);
    try {
      const response = await fetch('/api/country');
      const result = await response.json();
      
      if (result.status) {
        setCountries(result.data);
      }
    } catch (error) {
      console.error('Error fetching countries:', error);
    } finally {
      setLoadingCountries(false);
    }
  };

  const fetchCities = async (countryId: number) => {
    setLoadingCities(true);
    try {
      const response = await fetch(`/api/city?country_id=${countryId}`);
      const result = await response.json();
      
      if (result.status) {
        setCities(result.data);
      } else {
        setCities([]);
      }
    } catch (error) {
      console.error('Error fetching cities:', error);
      setCities([]);
    } finally {
      setLoadingCities(false);
    }
  };

  return (
    <div className="country-city-select">
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">البلد</label>
          <select
            value={countryId || ''}
            onChange={(e) => onCountryChange(e.target.value ? parseInt(e.target.value) : null)}
            className={`form-input ${errors.country ? 'error' : ''}`}
            disabled={disabled || loadingCountries}
          >
            <option value="">اختر البلد</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </select>
          {loadingCountries && <div className="loading-text">جاري تحميل البلدان...</div>}
          {errors.country && <span className="error-message">{errors.country}</span>}
        </div>

        <div className="form-group">
          <label className="form-label">المدينة</label>
          <select
            value={cityId || ''}
            onChange={(e) => onCityChange(e.target.value ? parseInt(e.target.value) : null)}
            className={`form-input ${errors.city ? 'error' : ''}`}
            disabled={disabled || !countryId || loadingCities}
          >
            <option value="">اختر المدينة</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          {loadingCities && <div className="loading-text">جاري تحميل المدن...</div>}
          {errors.city && <span className="error-message">{errors.city}</span>}
        </div>
      </div>
    </div>
  );
}