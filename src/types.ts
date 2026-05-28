/**
 * DSD Astronomical Observation Dashboard TS Types
 */

export interface Location {
  name: string;
  lat: number;
  lng: number;
  isCustomName?: boolean;
}

export interface WeatherHour {
  timeMs: number; // UTC Epoch ms
  timeStr: string; // local YYYY-MM-DD HH:mm
  temp: number;
  humidity: number;
  cloudTotal: number;
  cloudLow: number;
  cloudMid: number;
  cloudHigh: number;
  windSpeed: number;
  windDirection: number;
  windGust: number;
  
  // Astro 7Timer parameters (optional, matched by time)
  astroCloud?: number; // 7T cloudcover
  seeing?: number;    // 7T seeing
  transparency?: number; // 7T transparency
  
  // Computed
  isDsdActive: boolean;
}

export interface WeatherDay {
  dateStr: string; // YYYY-MM-DD
  dayName: string; // 일, 월, 화...
  
  // Astro parameters
  astronomicalDusk: Date | null;
  astronomicalDawn: Date | null;
  dsdStartStr: string;
  dsdEndStr: string;
  dsdDurationStr: string;
  totalDsdMinutes: number;
  isDsdDifficult: boolean;
  
  // Average values during DSD period
  avgCloudTotal: number;
  avgCloudLow: number;
  avgCloudMid: number;
  avgCloudHigh: number;
  avgTemp: number;
  avgSeeing: number;
  avgTransparency: number;
}
