// types/office.ts
export interface Country {
  id: number;
  name: string;
  code: string;
}

export interface City {
  id: number;
  name: string;
  country_id: number;
}

export interface Office {
  name: string;
  city: {
    id: number;
    city: string;
    is_active: boolean;
    country: {
      id: number;
      name: string;
      is_active: boolean;
    };
  };
  location: string;
}

export interface Agent {
  name: string;
  address: string;
  photo: string;
}

export interface CityData {
  city_name: string;
  offices: Office[];
  agents: Agent[];
}

export interface RegionalData {
  country_name: string;
  cities: CityData[];
}

export interface OfficeApiResponse {
  data: RegionalData[];
  message: string;
}