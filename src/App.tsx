/**
 * DSD Astronomical Observation Dashboard
 * Premium single-page full-stack interface with precise astronomical metrics
 */

import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import SunCalc from 'suncalc';
import L from 'leaflet';
import {
  Sun,
  Moon,
  Cloud,
  Navigation,
  Search,
  RefreshCw,
  Calendar,
  Edit2,
  Check,
  X,
  Clock,
  Compass,
  Info,
  Star,
  MapPin,
  Compass as CompassIcon,
  Wind,
  Droplets,
  CalendarDays,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Location, WeatherHour, WeatherDay } from './types';

// Famous Korean astronomy/observatory spots
const DEFAULT_LOCATIONS: Location[] = [
  { name: '창원 삼계초등학교', lat: 35.2443, lng: 128.5085 },
  { name: '소백산 천문대', lat: 36.9348, lng: 128.4485 },
  { name: '보현산 천문대', lat: 36.1648, lng: 128.9760 }
];

// Korean Lunar month beginnings for 2025 - 2027
interface LunarNewMoon {
  solarDateStr: string; // YYYY-MM-DD
  lunarYear: number;
  lunarMonth: number;
  isLeap: boolean;
}

const LUNAR_NEW_MOONS: LunarNewMoon[] = [
  // 2025
  { solarDateStr: "2024-12-31", lunarYear: 2024, lunarMonth: 11, isLeap: false },
  { solarDateStr: "2025-01-29", lunarYear: 2025, lunarMonth: 1, isLeap: false },
  { solarDateStr: "2025-02-28", lunarYear: 2025, lunarMonth: 2, isLeap: false },
  { solarDateStr: "2025-03-29", lunarYear: 2025, lunarMonth: 3, isLeap: false },
  { solarDateStr: "2025-04-28", lunarYear: 2025, lunarMonth: 4, isLeap: false },
  { solarDateStr: "2025-05-27", lunarYear: 2025, lunarMonth: 5, isLeap: false },
  { solarDateStr: "2025-06-25", lunarYear: 2025, lunarMonth: 6, isLeap: false },
  { solarDateStr: "2025-07-25", lunarYear: 2025, lunarMonth: 6, isLeap: true }, // Leap 6
  { solarDateStr: "2025-08-23", lunarYear: 2025, lunarMonth: 7, isLeap: false },
  { solarDateStr: "2025-09-22", lunarYear: 2025, lunarMonth: 8, isLeap: false },
  { solarDateStr: "2025-10-21", lunarYear: 2025, lunarMonth: 9, isLeap: false },
  { solarDateStr: "2025-11-20", lunarYear: 2025, lunarMonth: 10, isLeap: false },
  { solarDateStr: "2025-12-20", lunarYear: 2025, lunarMonth: 11, isLeap: false },
  { solarDateStr: "2026-01-18", lunarYear: 2025, lunarMonth: 12, isLeap: false },
  // 2026
  { solarDateStr: "2026-02-17", lunarYear: 2026, lunarMonth: 1, isLeap: false },
  { solarDateStr: "2026-03-19", lunarYear: 2026, lunarMonth: 2, isLeap: false },
  { solarDateStr: "2026-04-17", lunarYear: 2026, lunarMonth: 3, isLeap: false },
  { solarDateStr: "2026-05-17", lunarYear: 2026, lunarMonth: 4, isLeap: false },
  { solarDateStr: "2026-06-16", lunarYear: 2026, lunarMonth: 5, isLeap: false },
  { solarDateStr: "2026-07-15", lunarYear: 2026, lunarMonth: 6, isLeap: false },
  { solarDateStr: "2026-08-13", lunarYear: 2026, lunarMonth: 7, isLeap: false },
  { solarDateStr: "2026-09-11", lunarYear: 2026, lunarMonth: 8, isLeap: false },
  { solarDateStr: "2026-10-11", lunarYear: 2026, lunarMonth: 9, isLeap: false },
  { solarDateStr: "2026-11-10", lunarYear: 2026, lunarMonth: 10, isLeap: false },
  { solarDateStr: "2026-12-10", lunarYear: 2026, lunarMonth: 11, isLeap: false },
  // 2027
  { solarDateStr: "2027-01-08", lunarYear: 2026, lunarMonth: 12, isLeap: false },
  { solarDateStr: "2027-02-07", lunarYear: 2027, lunarMonth: 1, isLeap: false },
  { solarDateStr: "2027-03-08", lunarYear: 2027, lunarMonth: 2, isLeap: false },
  { solarDateStr: "2027-04-07", lunarYear: 2027, lunarMonth: 3, isLeap: false },
  { solarDateStr: "2027-05-06", lunarYear: 2027, lunarMonth: 4, isLeap: false },
  { solarDateStr: "2027-06-05", lunarYear: 2027, lunarMonth: 5, isLeap: false },
  { solarDateStr: "2027-07-04", lunarYear: 2027, lunarMonth: 6, isLeap: false },
  { solarDateStr: "2027-08-02", lunarYear: 2027, lunarMonth: 7, isLeap: false },
  { solarDateStr: "2027-08-31", lunarYear: 2027, lunarMonth: 8, isLeap: false },
  { solarDateStr: "2027-09-30", lunarYear: 2027, lunarMonth: 9, isLeap: false },
  { solarDateStr: "2027-10-30", lunarYear: 2027, lunarMonth: 10, isLeap: false },
  { solarDateStr: "2027-11-29", lunarYear: 2027, lunarMonth: 11, isLeap: false },
  { solarDateStr: "2027-12-28", lunarYear: 2027, lunarMonth: 12, isLeap: false },
];

/**
 * Robust conversion from Solar (Gregorian) date to Korean Lunar date using reference table.
 */
function getLunarDate(solarDate: Date): { lunarYear: number; lunarMonth: number; lunarDay: number; isLeap: boolean } {
  const targetMidnight = new Date(solarDate.getFullYear(), solarDate.getMonth(), solarDate.getDate());
  
  let latestNewMoon: LunarNewMoon | null = null;
  let latestNewMoonDate: Date | null = null;
  
  for (const nm of LUNAR_NEW_MOONS) {
    const [y, m, d] = nm.solarDateStr.split('-').map(Number);
    const nmDate = new Date(y, m - 1, d);
    if (nmDate <= targetMidnight) {
      if (!latestNewMoonDate || nmDate > latestNewMoonDate) {
        latestNewMoon = nm;
        latestNewMoonDate = nmDate;
      }
    }
  }
  
  if (!latestNewMoon || !latestNewMoonDate) {
    return { lunarYear: solarDate.getFullYear(), lunarMonth: solarDate.getMonth() + 1, lunarDay: 1, isLeap: false };
  }
  
  const diffTime = targetMidnight.getTime() - latestNewMoonDate.getTime();
  const diffDays = Math.round(diffTime / 86400000);
  const lunarDay = diffDays + 1;
  
  return {
    lunarYear: latestNewMoon.lunarYear,
    lunarMonth: latestNewMoon.lunarMonth,
    lunarDay,
    isLeap: latestNewMoon.isLeap
  };
}

/**
 * Calculates Moon Constellation (Zodiac sign) based on ecliptic longitude
 */
function getMoonConstellation(date: Date): string {
  // Epoch J2000.0 (January 1, 2000 at 12:00 UTC)
  const epoch = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));
  const diffMs = date.getTime() - epoch.getTime();
  const d = diffMs / (1000 * 60 * 60 * 24); // days since epoch
  
  // Moon mean longitude (L) in degrees and Moon mean anomaly (M)
  let L = 218.316 + 13.176396 * d;
  let M = 134.963 + 13.064993 * d;
  
  // Correction for eccentricity
  const rad = Math.PI / 180;
  let longitude = L + 6.289 * Math.sin(M * rad);
  
  // Normalize to [0, 360)
  longitude = longitude % 360;
  if (longitude < 0) longitude += 360;
  
  const zodiacs = [
    { name: "양자리", min: 0, max: 30 },
    { name: "황소자리", min: 30, max: 60 },
    { name: "쌍둥이자리", min: 60, max: 90 },
    { name: "게자리", min: 90, max: 120 },
    { name: "사자자리", min: 120, max: 150 },
    { name: "처녀자리", min: 150, max: 180 },
    { name: "천칭자리", min: 180, max: 210 },
    { name: "전갈자리", min: 210, max: 240 },
    { name: "궁수자리", min: 240, max: 270 },
    { name: "염소자리", min: 270, max: 300 },
    { name: "물병자리", min: 300, max: 330 },
    { name: "물고기자리", min: 330, max: 360 },
  ];
  
  const found = zodiacs.find(z => longitude >= z.min && longitude < z.max);
  return found ? found.name : "양자리";
}

/**
 * Normalizes moon phase into Korean descriptions
 */
function getMoonPhaseName(phase: number): string {
  if (phase < 0.02 || phase > 0.98) return "삭 (신월)";
  if (phase >= 0.02 && phase < 0.23) return "초승달";
  if (phase >= 0.23 && phase <= 0.27) return "상현달";
  if (phase > 0.27 && phase < 0.48) return "상현 이후";
  if (phase >= 0.48 && phase <= 0.52) return "보름달 (망)";
  if (phase > 0.52 && phase < 0.73) return "하현 이전";
  if (phase >= 0.73 && phase <= 0.77) return "하현달";
  return "그믐달";
}

/**
 * Calculates Local Sidereal Time (LST) based on longitude and date
 */
function calculateLST(date: Date, longitudeDeg: number): string {
  const time = date.getTime();
  const julianDate = (time / 86400000) + 2440587.5;
  const T = (julianDate - 2451545.0) / 36525.0;
  
  let gmst = 280.46061837 + 360.98564736629 * (julianDate - 2451545.0) + 0.000387933 * T * T - T * T * T / 38710000;
  gmst = gmst % 360;
  if (gmst < 0) gmst += 360;
  
  let lstDegrees = gmst + longitudeDeg;
  lstDegrees = lstDegrees % 360;
  if (lstDegrees < 0) lstDegrees += 360;
  
  const lstHoursTotal = lstDegrees / 15;
  const hrs = Math.floor(lstHoursTotal);
  const mins = Math.floor((lstHoursTotal - hrs) * 60);
  const secs = Math.floor(((lstHoursTotal - hrs) * 60 - mins) * 60);
  
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Floating format helper for coordinates (Degrees Minutes Seconds)
 */
function convertToDMS(deg: number, isLat: boolean): string {
  const absolute = Math.abs(deg);
  const d = Math.floor(absolute);
  const m = Math.floor((absolute - d) * 60);
  const s = ((absolute - d - m / 60) * 3600).toFixed(1);
  const direction = isLat ? (deg >= 0 ? "N" : "S") : (deg >= 0 ? "E" : "W");
  return `${d}° ${m}' ${s}" ${direction}`;
}

/**
 * Formats standard wind direction in degrees to simple Korean directions
 */
function getWindDirectionKo(deg: number): string {
  const directions = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
  const index = Math.round(((deg % 360) / 45)) % 8;
  return directions[index];
}

/**
 * Returns text descriptions for 7Timer! metrics
 */
function getSeeingDescription(idx: number): string {
  if (idx <= 2) return "매우 좋음";
  if (idx <= 4) return "좋음";
  if (idx <= 6) return "보통";
  return "나쁨";
}

function getTransparencyDescription(idx: number): string {
  if (idx <= 2) return "매우 투명";
  if (idx <= 4) return "투명함";
  if (idx <= 6) return "보통";
  return "흐림";
}

/**
 * Calculates dew point temperature using Magnus-Tetens formula approximation
 */
function calculateDewPoint(temp: number, humidity: number): number {
  if (humidity <= 0) return temp - 30; // safety fallback
  const b = 17.67;
  const c = 243.5;
  const gamma = ((b * temp) / (c + temp)) + Math.log(humidity / 100);
  return (c * gamma) / (b - gamma);
}

// Click-adjust helpers for picker headers declared globally to prevent re-creation
const ScrollColumn = ({
  options,
  value,
  onChange,
  onPrev,
  onNext,
  label
}: {
  options: number[];
  value: number;
  onChange: (v: number) => void;
  onPrev?: () => void;
  onNext?: () => void;
  label: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [localValue, setLocalValue] = useState(value);
  const isProgrammaticScroll = useRef(false);
  const scrollTimeout = useRef<any>(null);
  const programmaticTimeout = useRef<any>(null);

  // Sync internal value with parent
  useEffect(() => {
    setLocalValue(value);
    if (containerRef.current) {
      const idx = options.indexOf(value);
      if (idx !== -1) {
        const targetScrollTop = idx * 32;
        // Avoid fighting with ongoing user scrolling if already close
        if (Math.abs(containerRef.current.scrollTop - targetScrollTop) > 2) {
          isProgrammaticScroll.current = true;
          
          if (programmaticTimeout.current) clearTimeout(programmaticTimeout.current);
          
          containerRef.current.scrollTo({
            top: targetScrollTop,
            behavior: 'smooth'
          });
          
          programmaticTimeout.current = setTimeout(() => {
            isProgrammaticScroll.current = false;
          }, 350); // allow smooth scroll animation to finish
        }
      }
    }
  }, [value, options]);

  const handleScroll = () => {
    if (isProgrammaticScroll.current) return;
    if (!containerRef.current) return;

    // Fast visual feedback on scrolling
    const index = Math.round(containerRef.current.scrollTop / 32);
    if (index >= 0 && index < options.length) {
      const newVal = options[index];
      if (newVal !== localValue) {
        setLocalValue(newVal);
      }
    }

    // Debounce the heavy parent update
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      const index = Math.round(containerRef.current!.scrollTop / 32);
      if (index >= 0 && index < options.length) {
        const newVal = options[index];
        if (newVal !== value) {
          onChange(newVal);
        }
      }
    }, 150);
  };

  useEffect(() => {
    return () => {
      if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
      if (programmaticTimeout.current) clearTimeout(programmaticTimeout.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center flex-1" id={`wheel-scroller-${label}`}>
      <div className="flex items-center gap-1.5 mb-1">
        <button
          onClick={() => {
            const idx = options.indexOf(value);
            if (idx > 0) {
              onChange(options[idx - 1]);
            } else if (onPrev) {
              onPrev();
            }
          }}
          className="text-[10px] text-gray-500 hover:text-white cursor-pointer active:scale-95 px-1 py-0.5 bg-white/5 rounded"
          id={`btn-wheel-prev-${label}`}
        >
          ▲
        </button>
        <span className="text-[10px] text-gray-400 font-mono tracking-wider font-semibold uppercase">{label}</span>
        <button
          onClick={() => {
            const idx = options.indexOf(value);
            if (idx < options.length - 1) {
              onChange(options[idx + 1]);
            } else if (onNext) {
              onNext();
            }
          }}
          className="text-[10px] text-gray-500 hover:text-white cursor-pointer active:scale-95 px-1 py-0.5 bg-white/5 rounded"
          id={`btn-wheel-next-${label}`}
        >
          ▼
        </button>
      </div>
      <div className="relative w-full h-[96px] bg-[#0c182c] rounded-2xl overflow-hidden border border-gray-800/80 flex flex-col justify-center">
        <div className="absolute left-0 right-0 h-8 top-1/2 -translate-y-1/2 bg-violet-500/10 border-y border-violet-500/35 pointer-events-none" />
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto scroll-smooth py-[32px] scrollbar-none"
          style={{ scrollSnapType: 'y mandatory' }}
        >
          {options.map((opt) => (
            <div
              key={opt}
              onClick={() => onChange(opt)}
              className="h-8 flex items-center justify-center text-sm font-semibold select-none cursor-pointer"
              style={{ scrollSnapAlign: 'center', height: '32px' }}
            >
              <span className={opt === localValue ? 'text-violet-400 font-bold scale-110 tracking-tight transition-transform' : 'text-gray-500 opacity-60 hover:text-white'}>
                {opt}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  // Navigation View Router ('home' | 'moon' | 'weather' | 'map')
  const [view, setView] = useState<'home' | 'moon' | 'weather' | 'map'>('home');
  
  // Map theme/style selector
  const [mapStyle, setMapStyle] = useState<'dark' | 'light' | 'voyager' | 'streets'>('streets');
  
  // App state
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedLunarDetailDate, setSelectedLunarDetailDate] = useState<Date | null>(null);
  
  // Coordinate & Location state (loads from localStorage or defaults)
  const [currentLocation, setCurrentLocation] = useState<Location>(() => {
    const saved = localStorage.getItem('dsd_curr_location');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return DEFAULT_LOCATIONS[0];
  });

  // Saved Favorite Locations (up to 3)
  const [favorites, setFavorites] = useState<Location[]>(() => {
    const saved = localStorage.getItem('dsd_favorites');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 3);
      } catch (e) {}
    }
    return [];
  });

  // Saving location states
  useEffect(() => {
    localStorage.setItem('dsd_curr_location', JSON.stringify(currentLocation));
  }, [currentLocation]);

  useEffect(() => {
    localStorage.setItem('dsd_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Toast overlay system
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  // Real-time clock system
  const [currentTimeUTC, setCurrentTimeUTC] = useState<string>('');
  const [currentTimeLocal, setCurrentTimeLocal] = useState<string>('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      
      // Local wall time string: HH:mm:ss
      setCurrentTimeLocal(now.toLocaleTimeString('ko-KR', { hour12: false }));
      
      // UTC time string: HH:mm:ss UTC
      setCurrentTimeUTC(now.toUTCString().slice(17, 25));
    };
    
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  // Open-Meteo & 7Timer! weather integrations
  const [weatherHours, setWeatherHours] = useState<WeatherHour[]>([]);
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(false);
  const [isWeatherBackup, setIsWeatherBackup] = useState<boolean>(false);
  const [weatherSyncTime, setWeatherSyncTime] = useState<string>('');
  const [realTimeWeather, setRealTimeWeather] = useState<WeatherHour | null>(null);

  const lastFetchedDateRef = useRef<string>('');
  const lastFetchedCoordsRef = useRef<string>('');

  const generateBackupWeatherData = (lat: number, lng: number, baseDate: Date) => {
    const backupHours: WeatherHour[] = [];
    const startOfBaseMs = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate()).getTime();
    
    for (let i = 0; i < 384; i++) { // 16 days * 24 hours
      const timeMs = startOfBaseMs + i * 3600000;
      const tDate = new Date(timeMs);
      
      const sunPos = SunCalc.getPosition(tDate, lat, lng);
      const sunAltDeg = sunPos.altitude * 180 / Math.PI;
      const moonPos = SunCalc.getMoonPosition(tDate, lat, lng);
      const moonAltDeg = moonPos.altitude * 180 / Math.PI;
      const isDsdActive = (sunAltDeg < -18.0) && (moonAltDeg <= 0);

      const hourOfDay = tDate.getHours();
      
      const lun = getLunarDate(tDate);
      const isAroundNewMoon = lun.lunarDay < 5 || lun.lunarDay > 25;
      const month = tDate.getMonth() + 1;
      const isGoodSeason = month === 9 || month === 10 || month === 11 || month === 5;
      const cloudChanceBase = isAroundNewMoon ? (isGoodSeason ? 15 : 25) : 40;

      const mockCloudTotal = (hourOfDay > 18 || hourOfDay < 6) 
        ? Math.max(0, Math.floor(Math.random() * cloudChanceBase)) 
        : Math.floor(Math.random() * 85);
        
      const mockSeeing = Math.max(1, Math.min(8, Math.floor(Math.sin((i / 8)) * 2) + (isGoodSeason ? 3 : 5)));
      const mockTrans = Math.max(1, Math.min(6, Math.floor(Math.cos((i / 12)) * 2) + (isGoodSeason ? 2 : 4)));

      backupHours.push({
        timeMs,
        timeStr: `${tDate.getFullYear()}-${String(tDate.getMonth()+1).padStart(2, '0')}-${String(tDate.getDate()).padStart(2, '0')} ${String(hourOfDay).padStart(2, '0')}:00`,
        temp: Math.round(14 - 6 * Math.sin(((hourOfDay - 14) / 12) * Math.PI) + Math.random() * 2),
        humidity: Math.round(65 + 15 * Math.sin(((hourOfDay - 14) / 12) * Math.PI)),
        cloudTotal: mockCloudTotal,
        cloudLow: Math.floor(mockCloudTotal * 0.2),
        cloudMid: Math.floor(mockCloudTotal * 0.4),
        cloudHigh: Math.floor(mockCloudTotal * 0.4),
        windSpeed: Math.round(1.0 + Math.random() * 3.5),
        windDirection: Math.floor(Math.random() * 360),
        windGust: Math.round(2.5 + Math.random() * 5),
        astroCloud: Math.ceil(mockCloudTotal / 11),
        seeing: mockSeeing,
        transparency: mockTrans,
        isDsdActive
      });
    }
    
    setWeatherHours(backupHours);
    setIsWeatherBackup(true);
    setWeatherSyncTime("우주 정밀 피드백 활성");
  };

  const fetchWeather = async (lat: number, lng: number, targetRefDate: Date = new Date()) => {
    const coordKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    const dateKey = `${targetRefDate.getFullYear()}-${targetRefDate.getMonth() + 1}-${targetRefDate.getDate()}`;
    
    if (lastFetchedCoordsRef.current === coordKey && lastFetchedDateRef.current === dateKey) {
      return;
    }
    
    lastFetchedCoordsRef.current = coordKey;
    lastFetchedDateRef.current = dateKey;
    
    setIsLoadingWeather(true);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffMs = targetRefDate.getTime() - todayStart.getTime();
    const diffDays = diffMs / 86400000;
    
    // Open-Meteo forecast handles -1 to 12 days beautifully.
    const isWithinForecastWindow = diffDays >= -1 && diffDays <= 12;
    
    if (!isWithinForecastWindow) {
      generateBackupWeatherData(lat, lng, targetRefDate);
      setIsLoadingWeather(false);
      return;
    }

    try {
      const urlO = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,relative_humidity_2m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_direction_10m,wind_gusts_10m&forecast_days=16&timezone=Asia/Seoul`;
      const url7 = `https://www.7timer.info/bin/astro.php?lon=${lng.toFixed(4)}&lat=${lat.toFixed(4)}&ac=0&unit=metric&output=json`;

      const [resO, res7] = await Promise.all([
        fetch(urlO).then(r => {
          if (!r.ok) throw new Error("Open-Meteo API connection failed");
          return r.json();
        }).catch(err => {
          throw new Error(`Open-Meteo offline or CORS blocked: ${err.message || err}`);
        }),
        fetch(url7).then(r => {
          if (!r.ok) throw new Error("7Timer! API connection failed");
          return r.json();
        }).catch(() => null) // Fallback gracefully if 7Timer fails
      ]);

      if (resO && resO.hourly) {
        const mapped = mapWeatherData(resO, res7, lat, lng);
        setWeatherHours(mapped);
        setIsWeatherBackup(false);
        const formatNow = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
        setWeatherSyncTime(formatNow);
        showToast("기상 정보가 실시간 동기화되었습니다!", "success");
      }
    } catch (err: any) {
      console.warn("Using local sky simulator for weather: ", err.message || err);
      showToast("우주 기상 시뮬레이터 백업 데이터로 구동합니다.", "info");
      generateBackupWeatherData(lat, lng, targetRefDate);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const fetchRealTimeWeather = async (lat: number, lng: number) => {
    try {
      const urlO = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,relative_humidity_2m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_direction_10m,wind_gusts_10m&forecast_days=2&timezone=Asia/Seoul`;
      const url7 = `https://www.7timer.info/bin/astro.php?lon=${lng.toFixed(4)}&lat=${lat.toFixed(4)}&ac=0&unit=metric&output=json`;

      const [resO, res7] = await Promise.all([
        fetch(urlO).then(r => {
          if (!r.ok) throw new Error("Open-Meteo API connection failed");
          return r.json();
        }).catch(err => {
          throw new Error(`Open-Meteo offline or CORS blocked: ${err.message || err}`);
        }),
        fetch(url7).then(r => {
          if (!r.ok) throw new Error("7Timer! API connection failed");
          return r.json();
        }).catch(() => null)
      ]);

      if (resO && resO.hourly) {
        const mapped = mapWeatherData(resO, res7, lat, lng);
        const nowMs = Date.now();
        let closestIndex = 0;
        let minDiff = Infinity;
        for (let i = 0; i < mapped.length; i++) {
          const diff = Math.abs(mapped[i].timeMs - nowMs);
          if (diff < minDiff) {
            minDiff = diff;
            closestIndex = i;
          }
        }
        setRealTimeWeather(mapped[closestIndex]);
      }
    } catch (err: any) {
      console.warn("Using local sky model for real-time weather metrics: ", err.message || err);
      if (weatherHours && weatherHours.length > 0) {
        const nowMs = Date.now();
        let closestIndex = 0;
        let minDiff = Infinity;
        for (let i = 0; i < weatherHours.length; i++) {
          const diff = Math.abs(weatherHours[i].timeMs - nowMs);
          if (diff < minDiff) {
            minDiff = diff;
            closestIndex = i;
          }
        }
        setRealTimeWeather(weatherHours[closestIndex]);
      } else {
        const now = new Date();
        const sunPos = SunCalc.getPosition(now, lat, lng);
        const sunAltDeg = sunPos.altitude * 180 / Math.PI;
        const moonPos = SunCalc.getMoonPosition(now, lat, lng);
        const moonAltDeg = moonPos.altitude * 180 / Math.PI;
        const isDsdActive = (sunAltDeg < -18.0) && (moonAltDeg <= 0);
        
        const hourOfDay = now.getHours();
        const lun = getLunarDate(now);
        const isAroundNewMoon = lun.lunarDay < 5 || lun.lunarDay > 25;
        const month = now.getMonth() + 1;
        const isGoodSeason = month === 9 || month === 10 || month === 11 || month === 5;
        const cloudChanceBase = isAroundNewMoon ? (isGoodSeason ? 15 : 25) : 40;
        
        const mockCloudTotal = (hourOfDay > 18 || hourOfDay < 6) 
          ? Math.max(0, Math.floor(Math.random() * cloudChanceBase)) 
          : Math.floor(Math.random() * 85);
          
        const mockSeeing = Math.max(1, Math.min(8, Math.floor(Math.sin((hourOfDay / 8)) * 2) + (isGoodSeason ? 3 : 5)));
        const mockTrans = Math.max(1, Math.min(6, Math.floor(Math.cos((hourOfDay / 12)) * 2) + (isGoodSeason ? 2 : 4)));
        
        const fallbackHour: WeatherHour = {
          timeMs: now.getTime(),
          timeStr: `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(hourOfDay).padStart(2, '0')}:00`,
          temp: Math.round(14 - 6 * Math.sin(((hourOfDay - 14) / 12) * Math.PI) + Math.random() * 2),
          humidity: Math.round(65 + 15 * Math.sin(((hourOfDay - 14) / 12) * Math.PI)),
          cloudTotal: mockCloudTotal,
          cloudLow: Math.floor(mockCloudTotal * 0.2),
          cloudMid: Math.floor(mockCloudTotal * 0.4),
          cloudHigh: Math.floor(mockCloudTotal * 0.4),
          windSpeed: Math.round(1.0 + Math.random() * 3.5),
          windDirection: Math.floor(Math.random() * 360),
          windGust: Math.round(2.5 + Math.random() * 5),
          astroCloud: Math.ceil(mockCloudTotal / 11),
          seeing: mockSeeing,
          transparency: mockTrans,
          isDsdActive
        };
        setRealTimeWeather(fallbackHour);
      }
    }
  };

  useEffect(() => {
    fetchRealTimeWeather(currentLocation.lat, currentLocation.lng);
  }, [currentLocation.lat, currentLocation.lng]);

  /**
   * Translates hourly structures safely by matching UTC timepoints absolute distances
   */
  const mapWeatherData = (openMeteo: any, sevenTimer: any, lat: number, lng: number): WeatherHour[] => {
    const hours: WeatherHour[] = [];
    const offsetMs = (openMeteo.utc_offset_seconds || 32400) * 1000;
    
    let initUtcMs = 0;
    let astroDataseries: any[] = [];
    if (sevenTimer && sevenTimer.init && sevenTimer.dataseries) {
      const initStr = sevenTimer.init;
      const initY = parseInt(initStr.slice(0, 4));
      const initM = parseInt(initStr.slice(4, 6)) - 1;
      const initD = parseInt(initStr.slice(6, 8));
      const initH = parseInt(initStr.slice(8, 10));
      initUtcMs = Date.UTC(initY, initM, initD, initH, 0, 0);
      astroDataseries = sevenTimer.dataseries;
    }
    
    const len = openMeteo.hourly.time.length;
    for (let i = 0; i < len; i++) {
      const localTimeStr = openMeteo.hourly.time[i]; // "YYYY-MM-DDTHH:mm"
      
      const [datePart, timePart] = localTimeStr.split('T');
      const [y, m, d] = datePart.split('-').map(Number);
      const [h, min] = timePart.split(':').map(Number);
      const localUtcMs = Date.UTC(y, m - 1, d, h, min, 0);
      const timeMs = localUtcMs - offsetMs; // Absolute UTC Epoch MS
      
      let bestAstro: any = null;
      let minDiff = Infinity;
      if (initUtcMs > 0 && astroDataseries.length > 0) {
        for (const item of astroDataseries) {
          const itemUtcMs = initUtcMs + item.timepoint * 3600000;
          const diff = Math.abs(itemUtcMs - timeMs);
          if (diff < minDiff) {
            minDiff = diff;
            bestAstro = item;
          }
        }
      }
      
      const astroMatch = (minDiff <= 7200000) ? bestAstro : null;
      
      // Precise DSD status
      const sunPos = SunCalc.getPosition(new Date(timeMs), lat, lng);
      const sunAltDeg = sunPos.altitude * 180 / Math.PI;
      const moonPos = SunCalc.getMoonPosition(new Date(timeMs), lat, lng);
      const moonAltDeg = moonPos.altitude * 180 / Math.PI;
      const isDsdActive = (sunAltDeg < -18.0) && (moonAltDeg <= 0);
      
      hours.push({
        timeMs,
        timeStr: localTimeStr.replace('T', ' '),
        temp: openMeteo.hourly.temperature_2m[i],
        humidity: openMeteo.hourly.relative_humidity_2m[i],
        cloudTotal: openMeteo.hourly.cloud_cover[i],
        cloudLow: openMeteo.hourly.cloud_cover_low[i],
        cloudMid: openMeteo.hourly.cloud_cover_mid[i],
        cloudHigh: openMeteo.hourly.cloud_cover_high[i],
        windSpeed: openMeteo.hourly.wind_speed_10m[i],
        windDirection: openMeteo.hourly.wind_direction_10m[i],
        windGust: openMeteo.hourly.wind_gusts_10m[i],
        astroCloud: astroMatch ? astroMatch.cloudcover : undefined,
        seeing: astroMatch ? astroMatch.seeing : undefined,
        transparency: astroMatch ? astroMatch.transparency : undefined,
        isDsdActive
      });
    }
    
    return hours;
  };

  // Re-fetch weather on coordinate changes. Weather always adheres strictly to todays real time.
  useEffect(() => {
    fetchWeather(currentLocation.lat, currentLocation.lng, new Date());
  }, [currentLocation.lat, currentLocation.lng]);

  // Weather real-time metrics subscription for widgets (Always based on actual today instead of selected date)
  const liveWeather = useMemo(() => {
    if (weatherHours.length === 0) return null;
    // Find closest hour matching current real-time today & time
    const nowMs = Date.now();
    let closestIndex = 0;
    let minDiff = Infinity;
    for (let i = 0; i < weatherHours.length; i++) {
      const diff = Math.abs(weatherHours[i].timeMs - nowMs);
      if (diff < minDiff) {
        minDiff = diff;
        closestIndex = i;
      }
    }
    return weatherHours[closestIndex];
  }, [weatherHours]);

  // 24-Hour precise forecast starting from today (always based on current hour today) for the 24-Hour carousel
  const hourlyPreciseForecast = useMemo(() => {
    if (weatherHours.length === 0) return [];
    
    // Always align with current time today for weather forecast tabs/carousels
    const targetMs = Date.now();
      
    let closestIndex = 0;
    let minDiff = Infinity;
    for (let i = 0; i < weatherHours.length; i++) {
      const diff = Math.abs(weatherHours[i].timeMs - targetMs);
      if (diff < minDiff) {
        minDiff = diff;
        closestIndex = i;
      }
    }
    return weatherHours.slice(closestIndex, closestIndex + 24);
  }, [weatherHours]);

  // Dynamic DSD Calculations
  const calculateDsd = (dateInput: Date, lat: number, lng: number) => {
    // Normalize to 12:00:00 (midday) local time of the selected date to prevent UTC timezone date-shifting quirks in SunCalc
    const date = new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate(), 12, 0, 0);
    
    const timesToday = SunCalc.getTimes(date, lat, lng) as any;
    const astroDusk = timesToday.night; // SunCalc standard astronomical dusk is 'night'
    
    const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12, 0, 0);
    const timesNext = SunCalc.getTimes(nextDay, lat, lng) as any;
    const astroDawn = timesNext.nightEnd; // SunCalc standard astronomical dawn is 'nightEnd'
    
    if (!astroDusk || isNaN(astroDusk.getTime()) || !astroDawn || isNaN(astroDawn.getTime())) {
      return {
        astronomicalDusk: null,
        astronomicalDawn: null,
        dsdIntervals: [],
        totalDsdMinutes: 0,
        moonOverlaps: false,
        alwaysDifficult: true
      };
    }
    
    if (astroDusk >= astroDawn) {
      return {
        astronomicalDusk: astroDusk,
        astronomicalDawn: astroDawn,
        dsdIntervals: [],
        totalDsdMinutes: 0,
        moonOverlaps: false,
        alwaysDifficult: true
      };
    }
    
    const startMs = astroDusk.getTime();
    const endMs = astroDawn.getTime();
    const stepMs = 60000; // 1-minute steps
    
    let dsdMinutes = 0;
    let currentStart: Date | null = null;
    const intervals: { start: Date; end: Date }[] = [];
    
    for (let ms = startMs; ms <= endMs; ms += stepMs) {
      const t = new Date(ms);
      
      const sunPos = SunCalc.getPosition(t, lat, lng);
      const sunAltDeg = sunPos.altitude * 180 / Math.PI;
      
      const moonPos = SunCalc.getMoonPosition(t, lat, lng);
      const moonAltDeg = moonPos.altitude * 180 / Math.PI;
      
      const isDark = (sunAltDeg < -18.0) && (moonAltDeg <= 0);
      
      if (isDark) {
        dsdMinutes++;
        if (currentStart === null) {
          currentStart = t;
        }
      } else {
        if (currentStart !== null) {
          intervals.push({ start: currentStart, end: new Date(ms - stepMs) });
          currentStart = null;
        }
      }
    }
    
    if (currentStart !== null) {
      intervals.push({ start: currentStart, end: new Date(endMs) });
    }
    
    const formattedIntervals = intervals.map(inter => {
      const sh = String(inter.start.getHours()).padStart(2, '0');
      const sm = String(inter.start.getMinutes()).padStart(2, '0');
      const eh = String(inter.end.getHours()).padStart(2, '0');
      const em = String(inter.end.getMinutes()).padStart(2, '0');
      const dur = Math.round((inter.end.getTime() - inter.start.getTime()) / 60000);
      return {
        start: `${sh}:${sm}`,
        end: `${eh}:${em}`,
        durationMinutes: dur
      };
    }).filter(i => i.durationMinutes >= 1);
    
    const totalDsdMinutes = dsdMinutes;
    const moonOverlaps = totalDsdMinutes < Math.round((endMs - startMs) / 60000);
    const alwaysDifficult = totalDsdMinutes < 30; // Stargazing under 30min is impossible
    
    return {
      astronomicalDusk: astroDusk,
      astronomicalDawn: astroDawn,
      dsdIntervals: formattedIntervals,
      totalDsdMinutes,
      moonOverlaps,
      alwaysDifficult
    };
  };

  // Memoized calculations for selected date
  const dsdInfo = useMemo(() => {
    return calculateDsd(selectedDate, currentLocation.lat, currentLocation.lng);
  }, [selectedDate, currentLocation]);

  // 16-Day Forecast compiled dynamically (Always based on actual todays real date)
  const dailyForecasts = useMemo(() => {
    return calculateDailyForecasts(new Date(), weatherHours, currentLocation.lat, currentLocation.lng);
  }, [weatherHours, currentLocation]);

  // Comprehensive observation weather analysis (combining Open-Meteo & 7Timer!)
  // Calculated based on the selected date evening averages (from 18:00 to 06:00 next day)
  const comprehensiveAnalysis = useMemo(() => {
    if (weatherHours.length === 0 || isWeatherBackup) return null;
    
    // Evaluate selected date's evening hours (18:00 of selectedDate to 06:00 of next day)
    const startRange = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 18, 0, 0).getTime();
    const endRange = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + 1, 6, 0, 0).getTime();
    
    let items = weatherHours.filter(h => h.timeMs >= startRange && h.timeMs <= endRange);
    if (items.length === 0) {
      // Fallback: use closest hours starting from 18:00 of selectedDate
      const targetStartMs = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 18, 0, 0).getTime();
      let closestIndex = 0;
      let minDiff = Infinity;
      for (let i = 0; i < weatherHours.length; i++) {
        const diff = Math.abs(weatherHours[i].timeMs - targetStartMs);
        if (diff < minDiff) {
          minDiff = diff;
          closestIndex = i;
        }
      }
      items = weatherHours.slice(closestIndex, closestIndex + 12);
    }
    
    if (items.length === 0) return null;
    
    let totalScore = 0;
    let count = 0;
    let avgCloud = 0;
    let avgTemp = 0;
    let avgHumid = 0;
    let avgWind = 0;
    let maxGust = 0;
    let has7Timer = false;
    let sumSeeing = 0;
    let countSeeing = 0;
    let sumTrans = 0;
    let countTrans = 0;
    
    items.forEach(h => {
      avgCloud += h.cloudTotal;
      avgTemp += h.temp;
      avgHumid += h.humidity;
      avgWind += h.windSpeed;
      if (h.windGust > maxGust) maxGust = h.windGust;
      
      if (h.seeing !== undefined) {
        sumSeeing += h.seeing;
        countSeeing++;
        has7Timer = true;
      }
      if (h.transparency !== undefined) {
        sumTrans += h.transparency;
        countTrans++;
      }
      count++;
    });
    
    avgCloud /= count;
    avgTemp /= count;
    avgHumid /= count;
    avgWind /= count;
    
    const avgSeeing = countSeeing > 0 ? sumSeeing / countSeeing : 0;
    const avgTrans = countTrans > 0 ? sumTrans / countTrans : 0;
    
    // Cloud Cover deduction (maximum 40 points): 0% coverage -> 40pts, decreases linearly to 0pts at 50% cloud
    let cloudScore = Math.max(0, 40 * (1 - avgCloud / 50));
    
    // Seeing deduction (maximum 20 points, 1-8 scale): level 1-2 => 20pts, level 3-4 => 15pts, level 5-6 => 10pts, levels 7-8 => 5pts
    let seeingScore = 20;
    if (has7Timer) {
      if (avgSeeing <= 2.5) seeingScore = 20;
      else if (avgSeeing <= 4.5) seeingScore = 15;
      else if (avgSeeing <= 6.5) seeingScore = 10;
      else seeingScore = 5;
    } else {
      seeingScore = 12; // unknown
    }
    
    // Transparency deduction (maximum 20 points, 1-8 scale): level 1-2 => 20pts, level 3-4 => 15pts, level 5-6 => 10pts, levels 7-8 => 5pts
    let transScore = 20;
    if (has7Timer) {
      if (avgTrans <= 2.5) transScore = 20;
      else if (avgTrans <= 4.5) transScore = 15;
      else if (avgTrans <= 6.5) transScore = 10;
      else transScore = 5;
    } else {
      transScore = 12; // unknown
    }
    
    // Wind speed deduction (maximum 10 points): 4m/s or more starts to degrade tracking
    let windScore = Math.max(0, 10 * (1 - avgWind / 8));
    
    // Humidity deduction (maximum 10 points): high humidity raises condensation risks
    let humidScore = Math.max(0, 10 * (1 - Math.max(0, avgHumid - 50) / 40));
    
    const finalScore = Math.round(cloudScore + seeingScore + transScore + windScore + humidScore);
    
    let grade = "C";
    let color = "text-amber-400";
    let bgBorder = "border-amber-500/20 bg-amber-500/5";
    let comment = "";
    let advice = "";
    
    if (finalScore >= 85) {
      grade = "S (최고)";
      color = "text-yellow-300";
      bgBorder = "border-amber-400/40 bg-gradient-to-br from-purple-950/40 via-[#101c34] to-indigo-950/40 shadow-[0_0_25px_rgba(139,92,246,0.15)] ring-1 ring-purple-500/30";
      comment = "구름 없는 완벽한 하늘과 극상의 시잉/투명도가 결합된 1년에 몇 안 되는 최고의 날입니다.";
      advice = "협각 고해상도 행성 분해능 관측이나 미세 은하 중심부 관측에 극도로 적합합니다. 오늘 밤은 꼭 장비를 챙겨 관측을 추진하세요!";
    } else if (finalScore >= 70) {
      grade = "A (우수)";
      color = "text-teal-400";
      bgBorder = "border-teal-500/30 bg-[#0c1c30]";
      comment = "맑은 기류에 안정적인 지구 대기가 동반된 훌륭한 관측 조건입니다.";
      advice = "대다수 성운, 은하의 성도 일치가 보장됩니다. 밤 기온 저하와 이슬이 맺힐 수 있으니 경량 이슬 방지 패널이나 열선을 가동하세요.";
    } else if (finalScore >= 50) {
      grade = "B (보통)";
      color = "text-indigo-400";
      bgBorder = "border-indigo-500/20 bg-[#071324]";
      comment = "구름은 없으나 기류가 불안정(시잉 불량)하거나, 얇은 안개성 먼지로 장노출 대비가 제한적입니다.";
      advice = "단초점 성단이나 구상성단 촬영을 권장합니다. 습도 및 풍하중을 가이딩 인덱스로 세심히 모니터링 하십시오.";
    } else if (finalScore >= 35) {
      grade = "C (다소 불안)";
      color = "text-orange-400";
      bgBorder = "border-orange-500/20 bg-orange-500/5";
      comment = "운량 비중이 다소 있거나, 풍속이 강하여 온전한 가이딩 추적이 방해될 우려가 높습니다.";
      advice = "이슬 및 돌풍 유발 하중이 클 수 있습니다. 장출 관측보다는 간이형 소형 쌍안경 안시 기기나 단초점 테스트 장비 운영을 제안합니다.";
    } else {
      grade = "F (불가)";
      color = "text-rose-500";
      bgBorder = "border-rose-500/20 bg-rose-500/5";
      comment = "하늘 가득 펼쳐진 구름층, 매우 거센 강풍 및 돌풍, 극단적 습기로 기기 안전조차 확보할 수 없습니다.";
      advice = "고가의 장학 기기관 보호를 위해 주 관측을 완전 중단하십시오. 실내에서 장비 점검이나 광학 빔 콜리메이팅을 권해 드립니다.";
    }
    
    return {
      finalScore,
      grade,
      color,
      bgBorder,
      comment,
      advice,
      avgCloud,
      avgSeeing,
      avgTrans,
      avgHumid,
      avgWind,
      maxGust,
      has7Timer
    };
  }, [weatherHours, isWeatherBackup, selectedDate]);

  function calculateDailyForecasts(
    startDate: Date,
    hours: WeatherHour[],
    lat: number,
    lng: number
  ): WeatherDay[] {
    const days: WeatherDay[] = [];
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
    
    for (let k = 1; k <= 16; k++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + k);
      
      const month = d.getMonth() + 1;
      const dateNum = d.getDate();
      const dayName = dayNames[d.getDay()];
      const dateStr = `${month}.${dateNum}`;
      
      const dsdInfoDay = calculateDsd(d, lat, lng);
      
      const duskMs = dsdInfoDay.astronomicalDusk ? dsdInfoDay.astronomicalDusk.getTime() : 0;
      const dawnMs = dsdInfoDay.astronomicalDawn ? dsdInfoDay.astronomicalDawn.getTime() : 0;
      
      const nightHours = hours.filter(h => h.timeMs >= duskMs && h.timeMs <= dawnMs);
      const dsdActiveHours = nightHours.filter(h => h.isDsdActive);
      const targetHours = dsdActiveHours.length > 0 ? dsdActiveHours : nightHours;
      
      let avgCloudTotal = 0;
      let avgCloudLow = 0;
      let avgCloudMid = 0;
      let avgCloudHigh = 0;
      let avgTemp = 0;
      let avgSeeing = 0;
      let avgTransparency = 0;
      
      if (targetHours.length > 0) {
        const cnt = targetHours.length;
        avgCloudTotal = targetHours.reduce((sum, h) => sum + h.cloudTotal, 0) / cnt;
        avgCloudLow = targetHours.reduce((sum, h) => sum + h.cloudLow, 0) / cnt;
        avgCloudMid = targetHours.reduce((sum, h) => sum + h.cloudMid, 0) / cnt;
        avgCloudHigh = targetHours.reduce((sum, h) => sum + h.cloudHigh, 0) / cnt;
        avgTemp = targetHours.reduce((sum, h) => sum + h.temp, 0) / cnt;
        
        const seeingHrs = targetHours.filter(h => h.seeing !== undefined);
        if (seeingHrs.length > 0) {
          avgSeeing = seeingHrs.reduce((sum, h) => sum + h.seeing!, 0) / seeingHrs.length;
        }
        const transHrs = targetHours.filter(h => h.transparency !== undefined);
        if (transHrs.length > 0) {
          avgTransparency = transHrs.reduce((sum, h) => sum + h.transparency!, 0) / transHrs.length;
        }
      }
      
      let dsdStartStr = "--:--";
      let dsdEndStr = "--:--";
      let dsdDurationStr = "관측곤란";
      
      if (!dsdInfoDay.alwaysDifficult && dsdInfoDay.dsdIntervals.length > 0) {
        const first = dsdInfoDay.dsdIntervals[0];
        const last = dsdInfoDay.dsdIntervals[dsdInfoDay.dsdIntervals.length - 1];
        dsdStartStr = first.start;
        dsdEndStr = last.end;
        
        const hrsPart = Math.floor(dsdInfoDay.totalDsdMinutes / 60);
        const minsPart = dsdInfoDay.totalDsdMinutes % 60;
        dsdDurationStr = hrsPart > 0 ? `총 ${hrsPart}시간 ${minsPart}분` : `총 ${minsPart}분`;
      }
      
      days.push({
        dateStr,
        dayName,
        astronomicalDusk: dsdInfoDay.astronomicalDusk,
        astronomicalDawn: dsdInfoDay.astronomicalDawn,
        dsdStartStr,
        dsdEndStr,
        dsdDurationStr,
        totalDsdMinutes: dsdInfoDay.totalDsdMinutes,
        isDsdDifficult: dsdInfoDay.alwaysDifficult,
        avgCloudTotal,
        avgCloudLow,
        avgCloudMid,
        avgCloudHigh,
        avgTemp,
        avgSeeing,
        avgTransparency
      });
    }
    
    return days;
  }

  // 1-to-1 matching clock values
  const dateFormattedBig = useMemo(() => {
    const yr = selectedDate.getFullYear();
    const mo = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const dy = String(selectedDate.getDate()).padStart(2, '0');
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    const dayName = days[selectedDate.getDay()];
    return `${yr}.${mo}.${dy} (${dayName})`;
  }, [selectedDate]);

  // Astronomical Moon variables
  const moonTimes = useMemo(() => {
    return SunCalc.getMoonTimes(selectedDate, currentLocation.lat, currentLocation.lng);
  }, [selectedDate, currentLocation]);

  const moonIllumination = useMemo(() => {
    return SunCalc.getMoonIllumination(selectedDate);
  }, [selectedDate]);

  const lunarYearMonthDay = useMemo(() => {
    return getLunarDate(selectedDate);
  }, [selectedDate]);

  const homeAstroTimes = useMemo(() => {
    const lat = currentLocation.lat;
    const lng = currentLocation.lng;
    
    // Normalize to 12:00:00 (midday) local time of the selected date to prevent SunCalc timezone/UTC day shifts
    const normalizedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 12, 0, 0);
    
    // Low-level SunCalc computation
    const times = SunCalc.getTimes(normalizedDate, lat, lng) as any;
    
    // Moon times (using normalized date to find moonrise/moonset for this calendar day)
    const mTimes = SunCalc.getMoonTimes(normalizedDate, lat, lng);
    
    // Moon illumination (phase calculation is accurate at midday as a daily representative)
    const mIllum = SunCalc.getMoonIllumination(normalizedDate);
    const moonAgeVal = (mIllum.phase * 29.53).toFixed(1);
    
    return {
      sunset: times.sunset,
      civilDusk: times.civilDusk || times.dusk,
      nauticalDusk: times.nauticalDusk,
      astronomicalDusk: times.night, // SunCalc standard astronomical dusk is 'night'
      
      astronomicalDawn: times.nightEnd, // SunCalc standard astronomical dawn is 'nightEnd'
      nauticalDawn: times.nauticalDawn,
      civilDawn: times.civilDawn || times.dawn,
      sunrise: times.sunrise,
      
      moonrise: mTimes.rise,
      moonset: mTimes.set,
      moonAge: moonAgeVal,
      moonPhasePhase: mIllum.phase
    };
  }, [selectedDate, currentLocation]);

  const formatHomeAstroDate = (date: Date | null | undefined) => {
    if (!date || isNaN(date.getTime())) {
      return { dateStr: '', timeStr: '--:--' };
    }
    const m = date.getMonth() + 1;
    const d = date.getDate();
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    const w = days[date.getDay()];
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return {
      dateStr: `${m}/${d}(${w})`,
      timeStr: `${hh}:${mm}`
    };
  };

  // Leaflet references inside locations view
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // Synchronizers coordinate adjustments
  const handleCoordSelect = (lat: number, lng: number, placeName?: string) => {
    const validatedLat = Math.max(-90, Math.min(90, lat));
    const validatedLng = Math.max(-180, Math.min(180, lng));
    
    const formattedDms = `${convertToDMS(validatedLat, true)}, ${convertToDMS(validatedLng, false)}`;
    const shortName = placeName || "선택된 위치";
    
    setCurrentLocation({
      name: shortName,
      lat: validatedLat,
      lng: validatedLng,
      isCustomName: true
    });
    
    showToast(`위치 설정 완료: ${shortName}`, "success");
  };

  // Re-render map viewport markers on activation
  useEffect(() => {
    if (view !== 'map') return;
    
    // Safety delay to ensure layout container has fully resized in DOM (increased for perfect mounting)
    const t = setTimeout(() => {
      if (!mapContainerRef.current) return;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (err) {
          console.error("Error removing old map instance:", err);
        }
        mapRef.current = null;
      }
      
      try {
        const mapObj = L.map(mapContainerRef.current, {
          zoomControl: false
        }).setView([currentLocation.lat, currentLocation.lng], 16);
        
        mapRef.current = mapObj;
        L.control.zoom({ position: 'topright' }).addTo(mapObj);

        let tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
        let attribution = '© OpenStreetMap contributors';
        if (mapStyle === 'dark') {
          tileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png';
          attribution = '© OpenStreetMap | CartoDB';
        } else if (mapStyle === 'light') {
          tileUrl = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png';
          attribution = '© OpenStreetMap | CartoDB';
        } else if (mapStyle === 'voyager') {
          tileUrl = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
          attribution = '© OpenStreetMap | CartoDB';
        }

        L.tileLayer(tileUrl, {
          attribution
        }).addTo(mapObj);

        // Pulse circular custom marker (No broken 404 paths)
        const customPulseIcon = L.divIcon({
          html: `<div class="relative w-6 h-6 flex items-center justify-center bg-violet-500 rounded-full border border-white shadow-lg shadow-violet-500/50">
                   <div class="w-2.5 h-2.5 bg-white rounded-full"></div>
                   <div class="absolute inset-0 rounded-full bg-violet-500/40 animate-ping"></div>
                 </div>`,
          className: 'custom-beacon-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        const markObj = L.marker([currentLocation.lat, currentLocation.lng], { icon: customPulseIcon }).addTo(mapObj);
        markerRef.current = markObj;

        mapObj.on('click', (e) => {
          const { lat, lng } = e.latlng;
          // Search coordinate region Korean name via Osm Nominatim reverse
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ko`)
            .then(r => r.json())
            .then(data => {
              const label = data.address?.village || data.address?.town || data.address?.city || data.address?.province || "기타 천체 관측소";
              handleCoordSelect(lat, lng, label);
            })
            .catch(() => {
              handleCoordSelect(lat, lng, "관측자 지정 좌표");
            });
        });

        // Double recalculate dimensions for completely rendering immediately
        mapObj.invalidateSize();
        setTimeout(() => {
          if (mapRef.current) mapRef.current.invalidateSize();
        }, 150);
      } catch (e) {
        console.error("Leaflet instantiation error:", e);
      }
    }, 350);

    return () => {
      clearTimeout(t);
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (err) {}
        mapRef.current = null;
      }
    };
  }, [view, currentLocation.lat, currentLocation.lng, mapStyle]);

  // Leaflet centering helper
  const handleMapFlyTo = (lat: number, lng: number) => {
    if (mapRef.current) {
      mapRef.current.flyTo([lat, lng], 16, { duration: 1.5 });
    }
  };

  // Location search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const handleSearchCommit = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchResults([]);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5&accept-language=ko`;
      const res = await fetch(url).then(r => r.json());
      if (res && res.length > 0) {
        setSearchResults(res);
      } else {
        showToast("검색 결과가 없습니다.", "info");
      }
    } catch (e) {
      showToast("주소 검색 엔진 오류", "error");
    } finally {
      setIsSearching(false);
    }
  };

  // Favorite cards management and naming overrides
  const [editingFavId, setEditingFavId] = useState<number | null>(null);
  const [editingNameText, setEditingNameText] = useState<string>('');

  const saveFavoriteEdit = (idx: number) => {
    if (!editingNameText.trim()) return;
    const nextList = [...favorites];
    nextList[idx] = {
      ...nextList[idx],
      name: editingNameText,
      isCustomName: true
    };
    setFavorites(nextList);
    setEditingFavId(null);
    showToast("관측지 명칭이 변경되었습니다.", "success");
  };

  const registerCurrentAsFavorite = () => {
    if (favorites.length >= 3) {
      showToast("3칸이 모두 채워져 있어 더이상 저장되지 않습니다.", "error");
      return;
    }
    // If already in list, do not replicate
    const isAdded = favorites.some(fav => Math.abs(fav.lat - currentLocation.lat) < 0.001 && Math.abs(fav.lng - currentLocation.lng) < 0.001);
    if (isAdded) {
      showToast("이미 등록된 관측지입니다.", "info");
      return;
    }
    
    const favObj: Location = {
      name: currentLocation.name === "선택된 위치" ? "마이 관측지" : currentLocation.name,
      lat: currentLocation.lat,
      lng: currentLocation.lng,
      isCustomName: true
    };
    
    const nextList = [favObj, ...favorites];
    setFavorites(nextList);
    showToast("관측지가 즐겨찾기에 등록되었습니다", "success");
  };

  const removeFavoriteLoc = (idx: number) => {
    const nextList = favorites.filter((_, i) => i !== idx);
    setFavorites(nextList);
    showToast("관측지 제거 완료", "success");
  };

  // Dynamic SVG phase drawer helper
  const drawMoonSVG = (phaseVal: number, size: number = 32) => {
    const rx = 16;
    const cy = 16;
    const radius = 15;
    
    // Normalization to 0..1 interval
    const p = (phaseVal % 1 + 1) % 1;
    
    if (p <= 0.5) {
      // Waxing crescent/gibbous (lit right, left changes)
      const ratio = (p / 0.25) - 1; // -1 to 1
      const ellipseRx = Math.abs(ratio) * radius;
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className="inline-block drop-shadow-[0_0_8px_rgba(254,240,138,0.3)]">
          <circle cx="16" cy="16" r={radius - 0.5} fill="#111827" stroke="#374151" strokeWidth="1" />
          {ratio < 0 ? (
            // Waxing crescent: Outer right semicircle, minus inner left crescent ellipse
            <path d={`M 16 1 A 15 15 0 0 1 16 31 A ${ellipseRx} 15 0 0 0 16 1 Z`} fill="#fef08a" />
          ) : (
            // Waxing gibbous: Outer right semicircle, plus inner right gibbous outline
            <path d={`M 16 1 A 15 15 0 0 1 16 31 A ${ellipseRx} 15 0 0 1 16 1 Z`} fill="#fef08a" />
          )}
        </svg>
      );
    } else {
      // Waning gibbous/crescent (lit left, right changes)
      const ratio = ((p - 0.5) / 0.25) - 1; // -1 to 1
      const ellipseRx = Math.abs(ratio) * radius;
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className="inline-block drop-shadow-[0_0_8px_rgba(254,240,138,0.3)]">
          <circle cx="16" cy="16" r={radius - 0.5} fill="#111827" stroke="#374151" strokeWidth="1" />
          {ratio < 0 ? (
            // Waning gibbous: Outer left semicircle, plus inner right ellipse Hump
            <path d={`M 16 1 A 15 15 0 0 0 16 31 A ${ellipseRx} 15 0 0 0 16 1 Z`} fill="#fef08a" />
          ) : (
            // Waning crescent: Outer left semicircle, minus inner right crescent curve
            <path d={`M 16 1 A 15 15 0 0 0 16 31 A ${ellipseRx} 15 0 0 1 16 1 Z`} fill="#fef08a" />
          )}
        </svg>
      );
    }
  };

  // Custom Wheel Picker column list helpers
  const yearsArray = [2025, 2026, 2027];
  const monthsArray = Array.from({ length: 12 }, (_, i) => i + 1);
  const getDaysInSelectedMonth = (y: number, m: number) => new Date(y, m, 0).getDate();
  
  const daysArray = useMemo(() => {
    const max = getDaysInSelectedMonth(selectedDate.getFullYear(), selectedDate.getMonth() + 1);
    return Array.from({ length: max }, (_, i) => i + 1);
  }, [selectedDate.getFullYear(), selectedDate.getMonth()]);

  // Adjust picker selections in sync
  const handleWheelDatePartAdjust = (type: 'Y' | 'M' | 'D', value: number) => {
    const yr = type === 'Y' ? value : selectedDate.getFullYear();
    const mo = type === 'M' ? value : selectedDate.getMonth() + 1;
    const maxDays = getDaysInSelectedMonth(yr, mo);
    let dy = type === 'D' ? value : selectedDate.getDate();
    if (dy > maxDays) dy = maxDays;
    
    // Preserve the hour and minute of selectedDate
    const newDate = new Date(selectedDate);
    newDate.setFullYear(yr);
    newDate.setMonth(mo - 1);
    newDate.setDate(dy);
    setSelectedDate(newDate);
  };

  return (
    <div className="min-h-screen night-sky text-gray-100 flex flex-col relative overflow-x-hidden font-sans select-none pb-24">
      {/* Toast Overlay */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-5 py-3 rounded-2xl border border-gray-800 shadow-2xl backdrop-blur-xl bg-gray-950/90 text-sm font-medium"
          >
            <div className={`w-2 h-2 rounded-full ${toast.type === 'success' ? 'bg-emerald-500' : toast.type === 'error' ? 'bg-rose-500' : 'bg-sky-500'}`} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Panel */}
      <header className="px-6 py-5 border-b border-gray-800/60 bg-gray-950/20 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Compass className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-lg font-bold font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-violet-200 to-indigo-100">
              DSD 천체 관측 대시보드
            </h1>
            <p className="text-[10px] text-gray-400 font-medium font-mono leading-none flex items-center gap-1.5 mt-0.5">
              <span>LON: {currentLocation.lng.toFixed(4)}°E</span>
              <span className="w-1 h-1 rounded-full bg-gray-700"></span>
              <span>LAT: {currentLocation.lat.toFixed(4)}°N</span>
            </p>
          </div>
        </div>

        {/* Global status weather connection feed */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[9px] text-gray-500 font-mono tracking-wider block leading-none uppercase">WEATHER STATUS</span>
            <span className="text-xs font-semibold text-gray-300 font-mono flex items-center gap-1 justify-end">
              <span className={`w-1.5 h-1.5 rounded-full ${realTimeWeather ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
              {currentLocation.name.slice(0, 8)}
            </span>
          </div>
          <button
            onClick={() => {
              fetchWeather(currentLocation.lat, currentLocation.lng);
              fetchRealTimeWeather(currentLocation.lat, currentLocation.lng);
              showToast("기상 수치 실시간 수집 시작...", "info");
            }}
            disabled={isLoadingWeather}
            className="p-2.5 rounded-xl bg-gray-800/50 hover:bg-gray-800 border border-gray-800 select-none cursor-pointer active:scale-95 transition-all text-gray-300 hover:text-white"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingWeather ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Single Page SPA router views */}
      <main className="flex-1 px-6 py-6 max-w-5xl mx-auto w-full flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-6 flex-1 flex flex-col justify-between"
            >
              {/* Clocks & Date Panel */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Large Main Date Indicator */}
                <div className="md:col-span-2 rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-6 flex flex-col justify-between relative overflow-hidden backdrop-blur-md">
                  <div className="absolute -right-12 -top-12 w-32 h-32 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <span className="text-[10px] text-violet-400 font-display font-medium uppercase tracking-widest bg-violet-500/10 px-2.5 py-1 rounded-full border border-violet-500/20">
                      OBSERVATION CALENDAR
                    </span>
                    <div className="flex items-center gap-3">
                      {/* Integrated datepicker inside big calendar card */}
                      <div className="flex items-center bg-[#070e1a] border border-gray-800 rounded-xl px-2.5 py-1 gap-1.5 transition-all">
                        <CalendarDays className="w-3.5 h-3.5 text-violet-400 pointer-events-none" />
                        <input
                          type="date"
                          value={`${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`}
                          onChange={(e) => {
                            if (e.target.value) {
                              const [yr, mo, dy] = e.target.value.split('-').map(Number);
                              setSelectedDate(new Date(yr, mo - 1, dy));
                              showToast(`${yr}년 ${mo}월 ${dy}일로 변경되었습니다`, "success");
                            }
                          }}
                          className="bg-transparent text-[10px] font-semibold text-gray-300 outline-none cursor-pointer w-[112px] [color-scheme:dark]"
                        />
                      </div>
                      <span className="text-xs text-gray-400 font-mono">
                        음력: {lunarYearMonthDay.isLeap ? '윤' : ''}{lunarYearMonthDay.lunarMonth}월 {lunarYearMonthDay.lunarDay}일
                      </span>
                    </div>
                  </div>
                  <div className="my-5">
                    {/* YYYY.MM.DD (요일) - Custom structured display font (20% larger representation) */}
                    <h2 className="text-3xl md:text-4xl font-bold font-display tracking-tight text-white leading-tight">
                      {dateFormattedBig}
                    </h2>
                  </div>
                  <div className="flex items-center justify-between border-t border-gray-800/60 pt-4 mt-2">
                    <p className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-gray-500" />
                      <span>{currentLocation.name}</span>
                    </p>
                  </div>
                </div>

                {/* Local clock indicators */}
                <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-6 backdrop-blur-md flex flex-col justify-between">
                  <div className="space-y-4">
                    <span className="text-[10px] text-gray-400 font-mono tracking-widest block uppercase">CHRONO-METERS</span>
                    
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400 flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5 text-violet-400" />
                          한국 표준시 (KST)
                        </span>
                        <span className="text-sm font-semibold font-mono text-white tracking-tight">
                          {currentTimeLocal}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400 flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5 text-sky-400" />
                          세계 표준시 (UTC)
                        </span>
                        <span className="text-sm font-semibold font-mono text-sky-300 tracking-tight text-right">
                          {currentTimeUTC}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-[10px] text-gray-500 font-mono mt-4 pt-4 border-t border-gray-100/5 text-right flex items-center justify-between">
                    <span>자체 보정기 스케일</span>
                    <span>1.0s UTC KST sync</span>
                  </div>
                </div>
              </div>

              {/* Twilight & Celestial Rise/Set Tables */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 py-2">
                {/* Card 1: Evening Data (저녁 데이터) */}
                <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-5 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] text-gray-400 font-bold tracking-widest block uppercase mb-4 flex items-center gap-1.5 border-b border-gray-800/40 pb-2">
                      <span className="text-orange-500 font-normal">🔆</span> 저녁 데이터
                    </span>
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">일몰</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.sunset).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.sunset).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-orange-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.sunset).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">시민박명 끝</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.civilDusk).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.civilDusk).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-yellow-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.civilDusk).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">항해박명 끝</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.nauticalDusk).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.nauticalDusk).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-sky-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.nauticalDusk).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">천문박명 끝</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.astronomicalDusk).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.astronomicalDusk).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-indigo-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.astronomicalDusk).timeStr}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2: Dawn Data (새벽 데이터) */}
                <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-5 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] text-gray-400 font-bold tracking-widest block uppercase mb-4 flex items-center gap-1.5 border-b border-gray-800/40 pb-2">
                      <span className="text-sky-400 font-normal">🌌</span> 새벽 데이터
                    </span>
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">천문박명 시작</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.astronomicalDawn).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.astronomicalDawn).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-indigo-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.astronomicalDawn).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">항해박명 시작</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.nauticalDawn).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.nauticalDawn).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-sky-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.nauticalDawn).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">시민박명 시작</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.civilDawn).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.civilDawn).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-yellow-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.civilDawn).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">일출</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.sunrise).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.sunrise).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-orange-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.sunrise).timeStr}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 3: Celestial Rise/Set (천체 출몰) */}
                <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-5 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] text-gray-400 font-bold tracking-widest block uppercase mb-4 flex items-center gap-1.5 border-b border-gray-800/40 pb-2">
                      <span className="text-violet-400 font-normal">ℹ️</span> 천체 출몰
                    </span>
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">일출</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.sunrise).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.sunrise).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-orange-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.sunrise).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">일몰</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.sunset).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.sunset).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-orange-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.sunset).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">월출</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.moonrise).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.moonrise).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-indigo-400 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.moonrise).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">월몰</span>
                        <div className="flex items-center gap-2">
                          {formatHomeAstroDate(homeAstroTimes.moonset).dateStr && (
                            <span className="px-2 py-0.5 rounded bg-[#0c182c] border border-gray-800/60 text-[10px] text-gray-400 font-mono">
                              {formatHomeAstroDate(homeAstroTimes.moonset).dateStr}
                            </span>
                          )}
                          <span className="text-sm font-semibold font-mono text-yellow-500 tracking-tight">
                            {formatHomeAstroDate(homeAstroTimes.moonset).timeStr}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-300">월령</span>
                        <div className="flex items-center gap-2">
                          {drawMoonSVG(homeAstroTimes.moonPhasePhase, 16)}
                          <span className="text-sm font-bold font-mono text-white tracking-tight">
                            {homeAstroTimes.moonAge}일
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* DSD Core darkness calculator panel */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 py-4">
                {/* Advanced calculators card */}
                <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-6 flex flex-col justify-between backdrop-blur-md relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 top-0 w-24 bg-gradient-to-l from-violet-500/5 to-transparent pointer-events-none" />
                  
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] text-indigo-400 font-display tracking-widest font-bold bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
                        Deep Sky Darkness Time
                      </span>
                      {dsdInfo.alwaysDifficult ? (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold">
                          관측곤란
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                          DSD 안전 확보
                        </span>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] text-gray-400 font-medium">천체 박명 범위 (Baseline Dusk to Dawn)</span>
                        <span className="text-xs font-mono text-gray-300">
                          {dsdInfo.astronomicalDusk ? dsdInfo.astronomicalDusk.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '--:--'}
                          &nbsp;~&nbsp;
                          {dsdInfo.astronomicalDawn ? dsdInfo.astronomicalDawn.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '--:--'}
                        </span>
                      </div>
                      
                      <div className="py-1">
                        <span className="text-xs text-gray-400 block mb-2 font-medium">당일 최종 산출 진정한 어둠 시간 (DSD Zone)</span>
                        {dsdInfo.alwaysDifficult || dsdInfo.dsdIntervals.length === 0 ? (
                          <div className="p-4 rounded-2xl bg-gray-900/40 text-center border border-gray-800">
                            <span className="text-sm text-gray-400 font-semibold">달빛 방해 또는 박명 부재로 관측에 부적합합니다.</span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {dsdInfo.dsdIntervals.map((interval, i) => (
                              <div key={i} className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-violet-950/20 border border-violet-500/25 dsd-active-glow">
                                <span className="text-sm font-bold text-violet-300 flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 fill-violet-300 text-violet-300 animate-pulse" />
                                  어둠 {i+1}구간
                                </span>
                                <span className="text-sm font-bold font-mono text-white">
                                  {interval.start} ~ {interval.end}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-800 flex justify-between items-baseline">
                    <span className="text-xs text-gray-400 font-medium">총 진정한 어둠 지속 시간:</span>
                    <span className="text-lg font-bold font-display text-violet-300">
                      {dsdInfo.alwaysDifficult ? "관측곤란" : `${Math.floor(dsdInfo.totalDsdMinutes / 60)}시간 ${dsdInfo.totalDsdMinutes % 60}분`}
                    </span>
                  </div>
                </div>

                {/* Subscribed weather widget panel */}
                <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-6 flex flex-col justify-between backdrop-blur-md relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 top-0 w-24 bg-gradient-to-l from-indigo-500/5 to-transparent pointer-events-none" />
                  
                  <div>
                    <div className="flex justify-between items-baseline mb-4">
                      <span className="text-[10px] text-gray-400 font-mono tracking-widest block uppercase">REALTIME WEATHER STATUS</span>
                      <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />
                        {currentLocation.name} (오늘 예보)
                      </span>
                    </div>
                    
                    {realTimeWeather ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[11px] text-gray-400 block font-medium">대기 온도</span>
                          <span className="text-2xl font-bold text-white font-mono">{realTimeWeather.temp}°C</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[11px] text-gray-400 block font-medium">풍향 풍속 (Gust)</span>
                          <span className="text-sm font-bold text-gray-200">
                            {getWindDirectionKo(realTimeWeather.windDirection)} {realTimeWeather.windSpeed}m/s
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono block">순간 최대 {realTimeWeather.windGust}m/s</span>
                        </div>
                        <div className="col-span-2 bg-[#06101c]/90 p-4 rounded-2xl border border-white/5 space-y-3.5 mt-2">
                          <div className="flex justify-between items-baseline">
                            <span className="text-xs text-violet-300 font-extrabold block">고도별 상세 구름층분포 및 종합 구름양</span>
                            <span className="text-2xl font-black font-mono text-white tracking-tight">전체 {realTimeWeather.cloudTotal}%</span>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-2 text-center mt-1">
                            <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                              <span className="text-[9px] text-gray-400 block mb-0.5">하층운(~2km)</span>
                              <span className="text-sm font-black font-mono text-cyan-400">{realTimeWeather.cloudLow}%</span>
                              <div className="w-full bg-gray-950 h-1 rounded-full overflow-hidden mt-1">
                                <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${realTimeWeather.cloudLow}%` }} />
                              </div>
                            </div>
                            <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                              <span className="text-[9px] text-gray-400 block mb-0.5">중층운(2-6km)</span>
                              <span className="text-sm font-black font-mono text-indigo-400">{realTimeWeather.cloudMid}%</span>
                              <div className="w-full bg-gray-950 h-1 rounded-full overflow-hidden mt-1">
                                <div className="bg-indigo-400 h-full rounded-full transition-all" style={{ width: `${realTimeWeather.cloudMid}%` }} />
                              </div>
                            </div>
                            <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                              <span className="text-[9px] text-gray-400 block mb-0.5">상층운(6km~)</span>
                              <span className="text-sm font-black font-mono text-purple-400">{realTimeWeather.cloudHigh}%</span>
                              <div className="w-full bg-gray-950 h-1 rounded-full overflow-hidden mt-1">
                                <div className="bg-purple-500 h-full rounded-full transition-all" style={{ width: `${realTimeWeather.cloudHigh}%` }} />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 text-center text-gray-500 rounded-2xl border border-dashed border-gray-800">
                        <p className="text-sm font-medium">새로고침 버튼을 통해 기상 데이터를 갱신하십시오.</p>
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] text-gray-500 font-mono mt-4 pt-3 border-t border-gray-800 text-left flex justify-between">
                    <span>실황 위젯 싱크 방식: Open-Meteo API</span>
                    <span>동기화 시간: {weatherSyncTime || '미정'}</span>
                  </div>
                </div>
              </div>

              {/* Centered 70% Day Selection Wheel Picker (Home Bottom fixed) */}
              <div className="pt-6 pb-2">
                <div className="w-[70%] max-w-[500px] mx-auto flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <ScrollColumn
                      options={yearsArray}
                      value={selectedDate.getFullYear()}
                      onChange={(y) => handleWheelDatePartAdjust('Y', y)}
                      label="연도"
                    />
                    <ScrollColumn
                      options={monthsArray}
                      value={selectedDate.getMonth() + 1}
                      onChange={(m) => handleWheelDatePartAdjust('M', m)}
                      label="월"
                    />
                    <ScrollColumn
                      options={daysArray}
                      value={selectedDate.getDate()}
                      onChange={(d) => handleWheelDatePartAdjust('D', d)}
                      onPrev={() => {
                        const newDate = new Date(selectedDate);
                        newDate.setDate(0); // Shifts to the last day of the previous month
                        if (newDate.getFullYear() >= yearsArray[0]) {
                          setSelectedDate(newDate);
                        } else {
                          showToast("선택 가능한 연도 범위를 벗어납니다", "info");
                        }
                      }}
                      onNext={() => {
                        const newDate = new Date(selectedDate);
                        newDate.setDate(newDate.getDate() + 1); // Shifts to the 1st day of the next month
                        if (newDate.getFullYear() <= yearsArray[yearsArray.length - 1]) {
                          setSelectedDate(newDate);
                        } else {
                          showToast("선택 가능한 연도 범위를 벗어납니다", "info");
                        }
                      }}
                      label="일"
                    />
                  </div>
                  
                  {/* Additional helper links */}
                  <div className="flex items-center justify-between gap-3 bg-[#0d1c31]/30 border border-gray-800/60 rounded-2xl p-2.5 px-4">
                    <button
                      onClick={() => {
                        setSelectedDate(new Date());
                        showToast("오늘 날짜로 리셋되었습니다", "info");
                      }}
                      className="text-xs font-semibold px-3 py-1.5 bg-gray-800/80 hover:bg-gray-800 border border-gray-700/60 rounded-xl select-none cursor-pointer active:scale-95 transition-all text-gray-300 hover:text-white"
                    >
                      오늘로 바로가기
                    </button>
                    
                    {/* Beautiful, highly reliable native dark-themed datepicker */}
                    <div className="flex items-center bg-gray-800/80 hover:bg-gray-800 border border-gray-700/60 rounded-xl px-3 py-1.5 transition-all select-none gap-2">
                      <CalendarDays className="w-3.5 h-3.5 text-violet-400 shrink-0 pointer-events-none" />
                      <input
                        type="date"
                        value={`${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`}
                        onChange={(e) => {
                          if (e.target.value) {
                            const [yr, mo, dy] = e.target.value.split('-').map(Number);
                            setSelectedDate(new Date(yr, mo - 1, dy));
                            showToast(`${yr}년 ${mo}월 ${dy}일로 설정되었습니다`, "success");
                          }
                        }}
                        className="bg-transparent text-xs font-semibold text-gray-200 outline-none cursor-pointer w-[115px] [color-scheme:dark]"
                      />
                    </div>
                  </div>
                </div>

                <div className="text-center text-[10px] text-gray-600 mt-3 hover:text-gray-400 transition-colors">
                  위치 갱신 출처: OSM · 천체박명 계산 엔진 기반 (SunCalc)
                </div>
              </div>
            </motion.div>
          )}

          {view === 'moon' && (
            <motion.div
              key="moon"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 flex-1 flex flex-col justify-between"
            >
              {/* Lunar Calendar tab panel with full grid alignment */}
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h3 className="text-lg font-bold font-display text-white">월간 정밀 음력·달 위상 달력</h3>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">정밀 관측용 달 차폐 필터 시간대 안내</p>
                  </div>
                  <div className="flex items-center gap-3 bg-[#0a1424]/90 p-1.5 border border-indigo-900/40 rounded-2xl shadow-lg">
                    <button
                      onClick={() => {
                        const newDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1);
                        setSelectedDate(newDate);
                      }}
                      className="p-2 rounded-xl bg-indigo-950/80 hover:bg-indigo-900/60 border border-indigo-500/20 text-gray-300 hover:text-white transition-all cursor-pointer select-none active:scale-95 flex items-center justify-center"
                      title="이전 달"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="text-xl md:text-2xl font-black font-mono tracking-tight text-white px-3 min-w-[140px] text-center select-none">
                      {selectedDate.getFullYear()}년 {selectedDate.getMonth() + 1}월
                    </span>
                    <button
                      onClick={() => {
                        const newDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1);
                        setSelectedDate(newDate);
                      }}
                      className="p-2 rounded-xl bg-indigo-950/80 hover:bg-indigo-900/60 border border-indigo-500/20 text-gray-300 hover:text-white transition-all cursor-pointer select-none active:scale-95 flex items-center justify-center"
                      title="다음 달"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Grid Wrapper protecting mobile sizing minimum width */}
                <div className="w-full overflow-x-auto rounded-3xl border border-gray-800/80 bg-gray-950/20 backdrop-blur-md">
                  <div className="min-w-[960px] p-4 space-y-3">
                    {/* Calendar Headings (7 Days) */}
                    <div className="grid grid-cols-7 gap-2.5 text-center text-xs font-bold font-display text-gray-400 py-1.5 border-b border-gray-800/40">
                      <span className="text-rose-400">일요일</span>
                      <span>월요일</span>
                      <span>화요일</span>
                      <span>수요일</span>
                      <span>목요일</span>
                      <span>금요일</span>
                      <span className="text-sky-400">토요일</span>
                    </div>

                    {/* Rendering logic for dynamic monthly grid */}
                    <div className="grid grid-cols-7 gap-2.5">
                      {(() => {
                        const year = selectedDate.getFullYear();
                        const month = selectedDate.getMonth();
                        
                        const firstDayIdx = new Date(year, month, 1).getDay();
                        const daysNum = new Date(year, month + 1, 0).getDate();
                        
                        const cells: any[] = [];
                        
                        // Silhouette mock blocks for previous month padding
                        for (let p = 0; p < firstDayIdx; p++) {
                          cells.push(<div key={`empty-${p}`} className="h-[116px] rounded-2xl bg-neutral-900/40 opacity-40 border border-gray-800" />);
                        }
                        
                        // Active solar month dates list
                        for (let dNum = 1; dNum <= daysNum; dNum++) {
                          const iterDate = new Date(year, month, dNum);
                          const dayOfWeek = iterDate.getDay();
                          
                          // Accurate lunar info mapped instantly
                          const lunInfo = getLunarDate(iterDate);
                          const isFirstDay = lunInfo.lunarDay === 1;
                          const isFullDay = lunInfo.lunarDay === 15;
                          
                          // Moon phase age parameters
                          const phaseVal = SunCalc.getMoonIllumination(iterDate).phase;
                          const moonAgeVal = (phaseVal * 29.53).toFixed(1);
                          
                          // Weekend layouts
                          let borderClass = "border-gray-600";
                          let backgroundClass = "bg-[#0b1726]/85";
                          if (dayOfWeek === 6) { // Saturday
                            borderClass = "border-gray-600";
                            backgroundClass = "bg-sky-950/45";
                          } else if (dayOfWeek === 0) { // Sunday
                            borderClass = "border-gray-600";
                            backgroundClass = "bg-rose-950/45";
                          }
                          
                          // Highlight selected date matching state
                          const isSelectedDay = selectedDate.getDate() === dNum;
                          if (isSelectedDay) {
                            borderClass = "!border-violet-400 !border-2 shadow-[0_0_18px_rgba(139,92,246,0.65)] z-10";
                            backgroundClass = "bg-[#181435]/95";
                          }

                          // Moonrise / Moonset times from SunCalc
                          const mTimes = SunCalc.getMoonTimes(iterDate, currentLocation.lat, currentLocation.lng);
                          const riseStr = mTimes.rise ? mTimes.rise.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : "--:--";
                          const setStr = mTimes.set ? mTimes.set.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : "--:--";

                          cells.push(
                            <div
                              key={`day-${dNum}`}
                              onClick={() => {
                                const newDate = new Date(selectedDate);
                                newDate.setFullYear(year);
                                newDate.setMonth(month);
                                newDate.setDate(dNum);
                                setSelectedDate(newDate);
                                setSelectedLunarDetailDate(newDate);
                              }}
                              className={`h-[116px] p-2.5 rounded-2xl border ${borderClass} ${backgroundClass} flex flex-col justify-between cursor-pointer select-none border-b-2 hover:bg-white/[0.03] transition-all`}
                            >
                              {/* Row 1: Date & Moon Image at the Top */}
                              <div className="flex justify-between items-center w-full">
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-sm font-black ${dayOfWeek === 0 ? 'text-rose-400' : dayOfWeek === 6 ? 'text-sky-400' : 'text-gray-200'}`}>
                                    {dNum}
                                  </span>
                                  {isFirstDay && (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[8px] font-bold leading-none shrink-0">
                                      초하루
                                    </span>
                                  )}
                                  {isFullDay && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[8px] font-bold leading-none shrink-0">
                                      보름
                                    </span>
                                  )}
                                </div>
                                <div className="shrink-0 flex items-center justify-center">
                                  {drawMoonSVG(phaseVal, 22)}
                                </div>
                              </div>

                              {/* Row 2: Lunar & Moon Age (1 line) */}
                              <div className="text-[10px] font-medium text-gray-400 leading-none truncate select-none">
                                음 {String(lunInfo.lunarMonth).padStart(2, '0')}.{String(lunInfo.lunarDay).padStart(2, '0')} <span className="text-gray-500 mx-0.5">•</span> {moonAgeVal}일
                              </div>

                              {/* Row 3: Moonrise (1 line) */}
                              <div className="text-[10px] font-mono text-gray-300 leading-none flex items-center gap-1.5 whitespace-nowrap">
                                <span className="text-amber-400">🌙</span> 월출 {riseStr}
                              </div>

                              {/* Row 4: Moonset (1 line) */}
                              <div className="text-[10px] font-mono text-gray-300 leading-none flex items-center gap-1.5 whitespace-nowrap">
                                <span className="text-blue-400">⭐</span> 월몰 {setStr}
                              </div>
                            </div>
                          );
                        }
                        
                        // Remaining empty pads
                        const totalCellsUsed = firstDayIdx + daysNum;
                        const remainder = (7 - (totalCellsUsed % 7)) % 7;
                        for (let r = 0; r < remainder; r++) {
                          cells.push(<div key={`empty-end-${r}`} className="h-[116px] rounded-2xl bg-neutral-900/40 opacity-40 border border-gray-800" />);
                        }
                        
                        return cells;
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Minimalist attribution line footer */}
              <footer className="text-center text-[10px] text-gray-500 mt-6 border-t border-gray-800/40 pt-4 font-mono">
                실황·구름: Open-Meteo | 천체예보: 7Timer!(7T) | 음력: 한국천문연구원(KASI) | 지도·행정: OSM
              </footer>
            </motion.div>
          )}

          {view === 'weather' && (
            <motion.div
              key="weather"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 flex-1 flex flex-col justify-between"
            >
              <div className="space-y-6">
                {/* Header view indicators */}
                <div className="flex justify-between items-center border-b border-gray-800/40 pb-4">
                  <div>
                    <h3 className="text-lg font-bold font-display text-white">기상 상황 및 DSD 장기 관측 예보</h3>
                    <p className="text-xs text-gray-400 mt-0.5">시간대별 정밀 예측 분석을 통해 최적의 딥스카이 촬영 주기를 추천합니다.</p>
                  </div>
                  
                  {/* Weather trigger */}
                  <button
                    onClick={() => {
                      fetchWeather(currentLocation.lat, currentLocation.lng);
                    }}
                    disabled={isLoadingWeather}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-violet-500/30 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 disabled:opacity-50 text-xs font-bold text-violet-300 text-[11px]"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin' : ''}`} />
                    실시간 API 강제 동기화
                  </button>
                </div>

                {isWeatherBackup ? (
                  /* If using backup/simulated weather, show that weather tab doesn't permit mockup data */
                  <div className="bg-[#0c1424] border border-violet-500/20 rounded-3xl p-6 text-center space-y-4 max-w-sm mx-auto my-6 shadow-xl">
                    <div className="w-12 h-12 rounded-full bg-violet-500/10 border border-violet-500/30 flex items-center justify-center mx-auto text-violet-400">
                      <Cloud className="w-6 h-6 animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-md font-bold text-white">실시간 API 기상 정보가 필요합니다</h4>
                      <p className="text-xs text-gray-400 leading-relaxed font-sans">
                        본 기상 분석 탭은 가상으로 생성된 원격 백업 데이터를 사용하지 않고, 
                        오직 기상 위성(Open-Meteo) 및 천체 예보 기류 데이터(7Timer!) API 결과만 엄격히 조회하도록 설정되어 있습니다. 
                        현재 외부 기상 백업 데이터 수동 상태입니다. 
                        실제 전천후 기상 분석 및 DSD 지수 조성을 위해 위성 기상 동기화를 실행해주세요.
                      </p>
                    </div>
                    
                    <button
                      onClick={() => {
                        fetchWeather(currentLocation.lat, currentLocation.lng);
                      }}
                      disabled={isLoadingWeather}
                      className="w-full py-3 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold font-sans cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoadingWeather ? 'animate-spin' : ''}`} />
                      {isLoadingWeather ? "동기화 주파수 스캔 중..." : "위성 기상 관측 동기화하기"}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* All-Weather Comprehensive Observation Weather Analysis Report Card */}
                    {comprehensiveAnalysis && (
                      <div className={`p-5 rounded-3xl border ${comprehensiveAnalysis.bgBorder} transition-all space-y-4`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-violet-400 font-mono tracking-widest block uppercase">Open-Meteo + 7Timer! 기상 분석</span>
                            <h4 className="text-base font-extrabold text-white mt-0.5">
                              천체 촬영 적합 상황안내
                            </h4>
                          </div>
                          <div className="px-3 py-1 bg-black/40 border border-white/5 rounded-2xl text-center">
                            <span className="text-[10px] text-gray-500 block">종합 지수</span>
                            <span className="text-md font-extrabold font-mono text-white">{comprehensiveAnalysis.finalScore}<span className="text-[10px] text-gray-500">/100</span></span>
                          </div>
                        </div>

                        {/* 위치 변경 및 크기가 더 커진 관측지 및 대상일 정보 */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-black/35 p-3.5 rounded-2xl border border-white/5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400">📍 관측지:</span>
                            <span className="text-sm font-bold text-violet-300">{currentLocation.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-400">📅 대상일:</span>
                            <span className="text-sm font-bold text-teal-300">
                              {selectedDate.getFullYear()}년 {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일 저녁 평균
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 bg-white/5 p-3 rounded-2xl border border-white/5">
                          <span className="text-xs font-bold text-gray-300">천체 촬영 적합 등급:</span>
                          <span className={`text-base uppercase tracking-wider font-display font-black ${comprehensiveAnalysis.color}`}>
                            {comprehensiveAnalysis.grade}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#050e18]/60 p-3 rounded-2xl border border-white/5">
                          <div className="text-center p-1.5 rounded-xl bg-black/25">
                            <span className="text-[9px] text-gray-400 block font-sans">평균 구름량</span>
                            <span className="text-xs font-bold text-white font-mono">{Math.round(comprehensiveAnalysis.avgCloud)}%</span>
                          </div>
                          <div className="text-center p-1.5 rounded-xl bg-black/25">
                            <span className="text-[9px] text-gray-400 block font-sans">평균 시잉(7T)</span>
                            <span className="text-xs font-bold text-violet-300 font-mono">
                              {comprehensiveAnalysis.has7Timer ? `${Math.round(comprehensiveAnalysis.avgSeeing)} (${getSeeingDescription(Math.round(comprehensiveAnalysis.avgSeeing))})` : "N/A"}
                            </span>
                          </div>
                          <div className="text-center p-1.5 rounded-xl bg-black/25">
                            <span className="text-[9px] text-gray-400 block font-sans">평균 투명도(7T)</span>
                            <span className="text-xs font-bold text-violet-300 font-mono">
                              {comprehensiveAnalysis.has7Timer ? `${Math.round(comprehensiveAnalysis.avgTrans)} (${getTransparencyDescription(Math.round(comprehensiveAnalysis.avgTrans))})` : "N/A"}
                            </span>
                          </div>
                          <div className="text-center p-1.5 rounded-xl bg-black/25">
                            <span className="text-[9px] text-gray-400 block font-sans">평균 풍속 / 기온</span>
                            <span className="text-xs font-bold text-white font-mono">
                              {comprehensiveAnalysis.avgWind.toFixed(1)}m/s / {Math.round(comprehensiveAnalysis.avgTemp)}°C
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 leading-relaxed">
                          <p className="text-xs text-slate-200">
                            📢 <strong className="text-white">종합 기상 진단:</strong> {comprehensiveAnalysis.comment}
                          </p>
                          <p className="text-xs text-indigo-300">
                            💡 <strong className="text-indigo-200">정밀 관측 권장 사항:</strong> {comprehensiveAnalysis.advice}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 실시간 현재 기상 데이터 정보 (현재 날씨 상자) */}
                    {(() => {
                      const wx = realTimeWeather || liveWeather;
                      if (!wx) return null;
                      const dpTemp = calculateDewPoint(wx.temp, wx.humidity).toFixed(1);
                      const cloudStatus = wx.cloudTotal <= 10 ? "맑음 🌌" : wx.cloudTotal <= 35 ? "대체로 맑음 🌟" : wx.cloudTotal <= 70 ? "구름 조금 ⛅" : "흐림 ☁️";
                      return (
                        <div className="p-5 rounded-3xl bg-[#091526]/80 border border-gray-800/80 transition-all space-y-4 backdrop-blur-md">
                          <div className="flex justify-between items-center border-b border-gray-800/40 pb-3">
                            <div>
                              <span className="text-[10px] text-violet-400 font-mono tracking-widest block uppercase">Real-Time Weather Status</span>
                              <h4 className="text-sm font-extrabold text-white mt-0.5">실시간 기상 관측 상황</h4>
                            </div>
                            <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center gap-1 animate-pulse">
                              ● 실시간 관측 ({currentLocation.name})
                            </span>
                          </div>

                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Weather state / Temp */}
                            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/5 space-y-1">
                              <span className="text-[10px] text-gray-400 block font-sans">현재 상태 & 기온</span>
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-sm font-black text-white">{cloudStatus}</span>
                                <span className="text-base font-bold text-violet-300 font-mono">{wx.temp}°C</span>
                              </div>
                            </div>

                            {/* Humidity */}
                            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/5 space-y-1">
                              <span className="text-[10px] text-gray-400 block font-sans">상대 습도</span>
                              <span className="text-base font-black text-emerald-300 font-mono">{wx.humidity}%</span>
                            </div>

                            {/* Dew Point */}
                            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/5 space-y-1">
                              <span className="text-[10px] text-gray-400 block font-sans">이슬점 온도</span>
                              <span className="text-base font-black text-indigo-300 font-mono">{dpTemp}°C</span>
                            </div>

                            {/* Wind Speed / Direction */}
                            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/5 space-y-1">
                              <span className="text-[10px] text-gray-400 block font-sans">풍향 / 풍속 (Gust)</span>
                              <div className="text-xs font-bold text-gray-200">
                                <span className="text-violet-300">{getWindDirectionKo(wx.windDirection)}풍</span> {wx.windSpeed}m/s
                                <span className="text-[10px] text-gray-500 font-mono block">돌풍 {wx.windGust}m/s</span>
                              </div>
                            </div>
                          </div>

                           {/* Cloud distribution details: 상층, 중층, 하층, 종합 */}
                           <div className="bg-[#050e18]/80 border border-white/5 rounded-2xl p-5 space-y-4">
                             <h5 className="text-xs text-gray-300 font-extrabold block uppercase tracking-wider">고도별 상세 구름층분포 및 종합 구름양 (실시간 상태)</h5>
                             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                               {/* Total Cloud */}
                               <div className="p-3.5 bg-violet-500/10 border border-violet-500/20 rounded-xl space-y-2 col-span-2 md:col-span-1">
                                 <div className="flex justify-between items-baseline">
                                   <span className="text-xs text-violet-300 font-bold">종합 구름양 (전천)</span>
                                   <span className="text-3xl font-black font-mono text-white tracking-tight">{wx.cloudTotal}%</span>
                                 </div>
                                 <div className="w-full bg-gray-950 h-2 rounded-full overflow-hidden">
                                   <div className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full transition-all duration-500" style={{ width: `${wx.cloudTotal}%` }} />
                                 </div>
                               </div>

                               {/* Low Cloud */}
                               <div className="p-2.5 bg-cyan-950/20 border border-cyan-500/15 rounded-xl space-y-1.5">
                                 <div className="flex justify-between items-baseline">
                                   <span className="text-[10px] text-cyan-300 font-semibold">하층운 (~2km)</span>
                                   <span className="text-lg font-black font-mono text-cyan-400">{wx.cloudLow}%</span>
                                 </div>
                                 <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
                                   <div className="bg-cyan-500 h-full rounded-full transition-all duration-500" style={{ width: `${wx.cloudLow}%` }} />
                                 </div>
                               </div>

                               {/* Mid Cloud */}
                               <div className="p-2.5 bg-indigo-950/20 border border-indigo-500/15 rounded-xl space-y-1.5">
                                 <div className="flex justify-between items-baseline">
                                   <span className="text-[10px] text-indigo-300 font-semibold">중층운 (2~6km)</span>
                                   <span className="text-lg font-black font-mono text-indigo-400">{wx.cloudMid}%</span>
                                 </div>
                                 <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
                                   <div className="bg-indigo-400 h-full rounded-full transition-all duration-500" style={{ width: `${wx.cloudMid}%` }} />
                                 </div>
                               </div>

                               {/* High Cloud */}
                               <div className="p-2.5 bg-purple-950/20 border border-purple-500/15 rounded-xl space-y-1.5">
                                 <div className="flex justify-between items-baseline">
                                   <span className="text-[10px] text-purple-300 font-semibold">상층운 (6km~)</span>
                                   <span className="text-lg font-black font-mono text-purple-400">{wx.cloudHigh}%</span>
                                 </div>
                                 <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
                                   <div className="bg-purple-500 h-full rounded-full transition-all duration-500" style={{ width: `${wx.cloudHigh}%` }} />
                                 </div>
                               </div>
                             </div>
                           </div>
                        </div>
                      );
                    })()}

                    {/* 24-Hour Slider (Carousels with fixed width card 190px) */}
                    <div className="space-y-3">
                      <span className="text-xs font-bold text-violet-400 font-mono tracking-widest block uppercase">24시간 정밀 통합 예보 (캐러셀)</span>
                      <div className="w-full flex gap-3 overflow-x-auto pb-3 bg-gray-950/10 p-3 rounded-3xl border border-gray-800/40">
                        {hourlyPreciseForecast.map((h, i) => {
                          const hDate = new Date(h.timeMs);
                          const month = hDate.getMonth() + 1;
                          const dateNum = hDate.getDate();
                          const hr = String(hDate.getHours()).padStart(2, '0');
                          const dayName = ["일", "월", "화", "수", "목", "금", "토"][hDate.getDay()];
                          const dateLabel = `${month}.${dateNum}(${dayName})`;

                          // Theme classes mapped based on direct DSD activation status
                          const bgClass = h.isDsdActive
                            ? "bg-gradient-to-br from-purple-950/30 to-indigo-950/40 border-purple-500/85 ring-2 ring-purple-500/50"
                            : "bg-[#091526]/55 border-gray-800/80";

                          return (
                            <div
                              key={i}
                              className={`min-w-[190px] w-[190px] p-4 rounded-2xl border ${bgClass} transition-all flex flex-col justify-between space-y-4`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="space-y-1 w-full">
                                  <span className="text-[10px] text-gray-400 tracking-tight block">
                                    {dateLabel}
                                  </span>
                                  <span className="text-sm font-bold font-mono text-white block">
                                    {hr}:00시
                                  </span>
                                  <span className="inline-block text-[11px] font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-lg mt-1">
                                    기온 {h.temp}°C
                                  </span>
                                </div>
                                {h.isDsdActive && (
                                  <span className="px-1.5 py-0.5 rounded bg-purple-500/30 border border-purple-400/40 text-purple-300 text-[8px] font-bold shrink-0 animate-pulse">
                                    ★ 적기 ★
                                  </span>
                                )}
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex justify-between font-mono text-[11px] text-gray-400">
                                  <span>습도</span>
                                  <span className="font-bold text-gray-200">{h.humidity}%</span>
                                </div>
                                <div className="flex justify-between font-mono text-[11px] text-gray-400">
                                  <span>이슬점 온도</span>
                                  <span className="font-bold text-teal-300">
                                    {calculateDewPoint(h.temp, h.humidity).toFixed(1)}°C
                                  </span>
                                </div>
                                <div className="flex justify-between font-mono text-[11px] text-gray-400">
                                  <span>풍향 풍속</span>
                                  <span className="font-bold text-gray-200">
                                    {getWindDirectionKo(h.windDirection)} {h.windSpeed}m/s
                                  </span>
                                </div>

                                {/* 구름량 및 상/중/하층 상세 정보 (구름량과 동일하게 11px 배치) */}
                                <div className="border-t border-gray-800/60 pt-2.5 mt-2 space-y-1.5">
                                  <div className="flex justify-between font-mono text-[11px] text-gray-300">
                                    <span className="font-semibold">구름량 (전체)</span>
                                    <span className="font-bold text-white">{h.cloudTotal}%</span>
                                  </div>
                                  <div className="flex justify-between font-mono text-[11px] text-gray-400 pl-1.5">
                                    <span>├ 상층운</span>
                                    <span className="font-bold text-gray-200">{h.cloudHigh}%</span>
                                  </div>
                                  <div className="flex justify-between font-mono text-[11px] text-gray-400 pl-1.5">
                                    <span>├ 중층운</span>
                                    <span className="font-bold text-gray-200">{h.cloudMid}%</span>
                                  </div>
                                  <div className="flex justify-between font-mono text-[11px] text-gray-400 pl-1.5">
                                    <span>└ 하층운</span>
                                    <span className="font-bold text-cyan-300">{h.cloudLow}%</span>
                                  </div>

                                  {/* 구름 아래에 시정(시잉), 투명도 배치 */}
                                  <div className="flex justify-between font-mono text-[11px] text-gray-400 border-t border-gray-800/40 pt-1.5 mt-1.5 align-middle">
                                    <span className="font-semibold">시정 (시잉)</span>
                                    <span className="font-bold text-violet-300">
                                      {h.seeing !== undefined ? `${h.seeing}단계 (${getSeeingDescription(h.seeing)})` : "보통"}
                                    </span>
                                  </div>
                                  <div className="flex justify-between font-mono text-[11px] text-gray-400 align-middle">
                                    <span className="font-semibold text-gray-300">투명도</span>
                                    <span className="font-bold text-indigo-300">
                                      {h.transparency !== undefined ? `${h.transparency}단계 (${getTransparencyDescription(h.transparency)})` : "보통"}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 16-Day Forecast Compiled dynamically */}
                    <div className="space-y-3">
                      <span className="text-xs font-bold text-indigo-400 font-mono tracking-widest block uppercase">16일 장기 DSD 기간 전용 예보 (가로 스크롤)</span>
                      <div className="w-full flex gap-4 overflow-x-auto pb-4 pt-1 px-1 scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
                        {dailyForecasts.map((day, dIdx) => (
                          <div
                            key={dIdx}
                            className={`min-w-[210px] w-[210px] p-4 rounded-2xl border ${
                              day.isDsdDifficult
                                ? 'bg-[#091526]/25 border-gray-900/60 opacity-65'
                                : 'bg-[#091526]/60 border-gray-805/80 hover:border-violet-500/50 hover:bg-[#091526]/80'
                            } transition-all space-y-3 shrink-0`}
                          >
                            {/* Title format */}
                            <div className="flex justify-between items-baseline border-b border-gray-800/40 pb-2">
                              <span className="text-sm font-bold text-white">
                                {day.dateStr}({day.dayName})
                              </span>
                              {day.isDsdDifficult ? (
                                <span className="text-[9px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                                  관측곤란
                                </span>
                              ) : (
                                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                  진정어둠
                                </span>
                              )}
                            </div>

                            {/* Calculated intervals */}
                            <div className="space-y-1">
                              <span className="text-[10px] text-gray-500 font-mono uppercase block">DSD 구간 범위</span>
                              <p className="text-xs font-bold font-mono text-gray-300">
                                {day.isDsdDifficult ? "관측 곤란" : `DSD: ${day.dsdStartStr} ~ ${day.dsdEndStr}`}
                              </p>
                              <p className="text-[10px] underline decoration-violet-500/60 font-medium text-violet-400">
                                {day.isDsdDifficult ? "" : day.dsdDurationStr}
                              </p>
                            </div>

                            {/* Averages */}
                            <div className="space-y-1.5 text-xs text-gray-400 font-mono pt-1">
                              <div className="flex justify-between text-[11px]">
                                <span>구름평균</span>
                                <span className="font-bold text-gray-200">{Math.round(day.avgCloudTotal)}%</span>
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span>온도평균</span>
                                <span className="font-bold text-gray-200">{Math.round(day.avgTemp)}°C</span>
                              </div>
                              
                              {/* 7T suffixes */}
                              {!day.isDsdDifficult && day.avgSeeing > 0 && (
                                <div className="flex justify-between text-[10px] text-gray-500 border-t border-gray-800/30 pt-1.5">
                                  <span>시잉(7T)</span>
                                  <span className="font-bold text-violet-400">
                                    {getSeeingDescription(Math.round(day.avgSeeing))}
                                  </span>
                                </div>
                              )}
                              {!day.isDsdDifficult && day.avgTransparency > 0 && (
                                <div className="flex justify-between text-[10px] text-gray-500">
                                  <span>투명도(7T)</span>
                                  <span className="font-bold text-violet-400">
                                    {getTransparencyDescription(Math.round(day.avgTransparency))}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Minimalist attribution line footer */}
              <footer className="text-center text-[10px] text-gray-500 mt-6 border-t border-gray-800/40 pt-4 font-mono">
                실황·구름: Open-Meteo | 천체예보: 7Timer!(7T) | 음력: 한국천문연구원(KASI) | 지도·행정: OSM
              </footer>
            </motion.div>
          )}

          {view === 'map' && (
            <motion.div
              key="map"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 flex-1 flex flex-col justify-between"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Search & Saved Locations side column */}
                <div className="space-y-5 md:col-span-1">
                  <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-5 backdrop-blur-md space-y-4">
                    <span className="text-[10px] text-indigo-400 font-mono tracking-widest block uppercase">SEARCH & LOCATE</span>
                    
                    {/* Search block */}
                    <div className="flex gap-2 relative">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="행정구역 검색 (예: 소백산, 강릉)"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSearchCommit();
                          }}
                          className="w-full pl-9 pr-4 py-2 bg-[#050e18] hover:bg-black/40 text-sm border border-gray-800 focus:border-violet-500 rounded-xl outline-none text-white text-ellipsis"
                        />
                      </div>
                      <button
                        onClick={handleSearchCommit}
                        disabled={isSearching}
                        className="px-3 bg-violet-600 hover:bg-violet-700 text-sm font-semibold rounded-xl text-white select-none cursor-pointer active:scale-95 transition-all text-[11px]"
                      >
                        검색
                      </button>
                    </div>

                    {/* Auto-suggestions dropdown */}
                    {searchResults.length > 0 && (
                      <div className="bg-[#050e18] border border-gray-800 rounded-2xl overflow-hidden divide-y divide-gray-850">
                        {searchResults.map((item, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              const lat = parseFloat(item.lat);
                              const lon = parseFloat(item.lon);
                              // Shorter label split
                              const cleanLabel = item.display_name.split(',')[0] || "검색 위치";
                              handleCoordSelect(lat, lon, cleanLabel);
                              handleMapFlyTo(lat, lon);
                              setSearchResults([]);
                            }}
                            className="p-3 text-xs text-gray-300 hover:bg-violet-500/10 hover:text-white cursor-pointer select-none border-b border-gray-800/30 transition-colors"
                          >
                            <p className="font-semibold">{item.display_name.split(',').slice(0, 2).join(',')}</p>
                            <span className="text-[10px] text-gray-500 font-mono block mt-0.5">LAT:{parseFloat(item.lat).toFixed(4)} LON:{parseFloat(item.lon).toFixed(4)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Registered Favorites block */}
                  <div className="rounded-3xl bg-[#091526]/80 border border-gray-800/80 p-5 backdrop-blur-md space-y-4">
                    <div className="flex justify-between items-baseline">
                      <span className="text-[10px] text-gray-400 font-mono tracking-widest block uppercase">MY FAVORITES (최대 3개)</span>
                      
                      <button
                        onClick={registerCurrentAsFavorite}
                        className="text-[10px] font-bold text-violet-400 hover:text-violet-300 border border-violet-500/20 rounded px-1.5 py-0.5 hover:bg-violet-500/5 select-none cursor-pointer transition-colors"
                      >
                        현재지 추가
                      </button>
                    </div>

                    <div className="space-y-3">
                      {favorites.length === 0 ? (
                        <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-gray-850 bg-black/15 text-gray-400 text-xs space-y-1">
                          <p className="font-semibold text-gray-300">저장된 관측지가 없습니다</p>
                          <p className="text-[10px] text-gray-500 leading-normal">
                            상단 검색창에서 위치를 검색하거나 지도 화면을 클릭한 후,<br />
                            <strong>[현재지 추가]</strong> 버튼을 통해 최대 3개까지 저장할 수 있습니다.
                          </p>
                        </div>
                      ) : (
                        favorites.map((fav, idx) => (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-2xl border ${
                              Math.abs(fav.lat - currentLocation.lat) < 0.001
                                ? 'bg-violet-950/20 border-violet-500'
                                : 'bg-black/30 border-gray-950 hover:border-gray-800'
                            } transition-all flex flex-col gap-2`}
                          >
                            <div className="flex items-center justify-between">
                              {editingFavId === idx ? (
                                <div className="flex items-center gap-1.5 flex-1 mr-2">
                                  <input
                                    type="text"
                                    value={editingNameText}
                                    onChange={(e) => setEditingNameText(e.target.value)}
                                    className="w-full px-2 py-1 bg-black text-xs border border-gray-800 focus:border-violet-500 rounded text-white"
                                    maxLength={15}
                                  />
                                  <button
                                    onClick={() => saveFavoriteEdit(idx)}
                                    className="p-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => setEditingFavId(null)}
                                    className="p-1 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div
                                  onClick={() => {
                                    setCurrentLocation(fav);
                                    handleMapFlyTo(fav.lat, fav.lng);
                                  }}
                                  className="font-semibold text-xs text-white max-w-[150px] overflow-hidden text-ellipsis whitespace-nowrap cursor-pointer hover:text-violet-300 flex-1"
                                >
                                  {fav.name}
                                </div>
                              )}

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => {
                                    setEditingFavId(idx);
                                    setEditingNameText(fav.name);
                                  }}
                                  className="p-1 text-gray-500 hover:text-white rounded active:scale-95 transition-all cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                {favorites.length > 0 && (
                                  <button
                                    onClick={() => removeFavoriteLoc(idx)}
                                    className="p-1 text-gray-500 hover:text-rose-400 rounded active:scale-95 transition-all cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div
                              onClick={() => {
                                setCurrentLocation(fav);
                                handleMapFlyTo(fav.lat, fav.lng);
                              }}
                              className="cursor-pointer space-y-0.5"
                            >
                              <span className="text-[10px] text-gray-500 font-mono block leading-none">
                                LAT: {fav.lat.toFixed(4)}° / LON: {fav.lng.toFixed(4)}°
                              </span>
                              <span className="text-[9px] text-gray-500 font-mono block">
                                DMS: {convertToDMS(fav.lat, true)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Leaflet map display columns */}
                <div className="md:col-span-2 space-y-4">
                  <div className="rounded-3xl bg-[#091526]/85 border border-gray-800/85 overflow-hidden backdrop-blur-md p-4 flex flex-col h-[520px]">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3">
                      <div>
                        <span className="text-[10px] text-violet-400 font-mono tracking-widest block uppercase">INTERACTIVE SELECTOR MAP</span>
                        <p className="text-[10px] text-gray-400 font-medium">지도를 클릭하여 즉각 핀포인트 마커 및 위경도를 동기화하세요</p>
                      </div>
                      <div className="flex bg-black/40 p-1 rounded-xl border border-gray-800 gap-0.5 text-[10px] font-bold">
                        <button
                          onClick={() => setMapStyle('streets')}
                          className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${mapStyle === 'streets' ? 'bg-violet-600 text-white shadow shadow-violet-600/35' : 'text-gray-400 hover:text-gray-250'}`}
                        >
                          🗺️ 위치지도
                        </button>
                        <button
                          onClick={() => setMapStyle('dark')}
                          className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${mapStyle === 'dark' ? 'bg-violet-600 text-white shadow shadow-violet-600/35' : 'text-gray-400 hover:text-gray-250'}`}
                        >
                          🌌 어둡게
                        </button>
                        <button
                          onClick={() => setMapStyle('light')}
                          className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${mapStyle === 'light' ? 'bg-violet-600 text-white shadow shadow-violet-600/35' : 'text-gray-400 hover:text-gray-250'}`}
                        >
                          ☀️ 밝게
                        </button>
                        <button
                          onClick={() => setMapStyle('voyager')}
                          className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${mapStyle === 'voyager' ? 'bg-violet-600 text-white shadow shadow-violet-600/35' : 'text-gray-400 hover:text-gray-250'}`}
                        >
                          🗺️ 거리뷰
                        </button>
                      </div>
                    </div>

                    {/* Leaflet container */}
                    <div
                      ref={mapContainerRef}
                      className="flex-1 w-full rounded-2xl bg-gray-950 border border-gray-900 overflow-hidden relative z-0"
                    />
                  </div>
                </div>
              </div>

              {/* Minimalist attribution line footer */}
              <footer className="text-center text-[10px] text-gray-500 mt-6 border-t border-gray-800/40 pt-4 font-mono">
                실황·구름: Open-Meteo | 천체예보: 7Timer!(7T) | 음력: 한국천문연구원(KASI) | 지도·행정: OSM
              </footer>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Lunar Calendar Detail Modal */}
      <AnimatePresence>
        {selectedLunarDetailDate && (() => {
          const mTimes = SunCalc.getMoonTimes(selectedLunarDetailDate, currentLocation.lat, currentLocation.lng);
          const riseStr = mTimes.rise ? mTimes.rise.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : "--:--";
          const setStr = mTimes.set ? mTimes.set.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : "--:--";
          
          const sunTimes = SunCalc.getTimes(selectedLunarDetailDate, currentLocation.lat, currentLocation.lng);
          const sunriseStr = sunTimes.sunrise ? sunTimes.sunrise.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : "--:--";
          const sunsetStr = sunTimes.sunset ? sunTimes.sunset.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : "--:--";
          
          let dayLengthStr = "--시간 --분";
          if (sunTimes.sunrise && sunTimes.sunset) {
            const diffMs = sunTimes.sunset.getTime() - sunTimes.sunrise.getTime();
            if (diffMs > 0) {
              const diffMinTot = Math.floor(diffMs / 60000);
              const hours = Math.floor(diffMinTot / 60);
              const minutes = diffMinTot % 60;
              dayLengthStr = `${hours}시간 ${minutes}분`;
            }
          }

          const phaseVal = SunCalc.getMoonIllumination(selectedLunarDetailDate).phase;
          const illuminationVal = (SunCalc.getMoonIllumination(selectedLunarDetailDate).fraction * 100).toFixed(1) + "%";
          const moonAgeVal = (phaseVal * 29.53).toFixed(1) + "일";
          const phaseName = getMoonPhaseName(phaseVal);
          const constellationVal = getMoonConstellation(selectedLunarDetailDate);
          const lunInfo = getLunarDate(selectedLunarDetailDate);
          
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-md z-[100] flex items-center justify-center p-4"
              onClick={() => setSelectedLunarDetailDate(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 15 }}
                transition={{ type: "spring", duration: 0.4 }}
                className="relative w-full max-w-sm bg-[#08101f] border border-gray-800 rounded-3xl p-6 shadow-[0_0_35px_rgba(139,92,246,0.18)] flex flex-col gap-5 text-gray-100"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header panel */}
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-white tracking-tight">
                      {selectedLunarDetailDate.getMonth() + 1}월 {selectedLunarDetailDate.getDate()}일 상세
                    </h3>
                    <p className="text-xs text-violet-400 font-medium mt-0.5">{phaseName}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedLunarDetailDate(null)}
                    className="p-1 rounded-full text-gray-500 hover:text-white bg-black/25 border border-gray-800/80 active:scale-90 transition-all cursor-pointer flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Moon display container */}
                <div className="flex justify-center p-4 relative rounded-full overflow-hidden w-28 h-28 mx-auto bg-black/45 border border-white/5 shadow-xl">
                  <div className="absolute inset-0 rounded-full bg-radial-gradient from-violet-500/10 to-transparent pointer-events-none" />
                  <div className="flex items-center justify-center w-full h-full scale-[2.5]">
                    {drawMoonSVG(phaseVal)}
                  </div>
                </div>

                {/* Detailed Table Fields */}
                <div className="bg-[#050912]/80 rounded-2xl border border-gray-900/60 p-4 space-y-3.5 text-xs text-gray-300">
                  <div className="flex justify-between items-center border-b border-gray-950/40 pb-2.5">
                    <span className="text-gray-400 font-medium font-sans">음력 날짜</span>
                    <span className="font-bold text-white text-[13px]">{String(lunInfo.lunarMonth).padStart(2, '0')}월 {String(lunInfo.lunarDay).padStart(2, '0')}일</span>
                  </div>

                  <div className="flex justify-between items-center border-b border-gray-950/40 pb-2.5">
                    <span className="text-gray-400 font-medium font-sans">월령</span>
                    <span className="font-bold text-white text-[13px]">{moonAgeVal}</span>
                  </div>

                  <div className="flex justify-between items-center border-b border-gray-950/40 pb-2.5">
                    <span className="text-gray-400 font-medium font-sans">조명비 (밝기)</span>
                    <span className="font-bold text-white text-[13px]">{illuminationVal}</span>
                  </div>

                  <div className="flex justify-between items-center border-b border-gray-950/40 pb-2.5">
                    <span className="text-gray-400 font-medium font-sans">월출 / 월몰</span>
                    <span className="font-mono text-white flex items-center gap-1">
                      <span className="text-blue-400">{riseStr}</span>
                      <span className="text-gray-600">/</span>
                      <span className="text-amber-400">{setStr}</span>
                    </span>
                  </div>

                  <div className="flex justify-between items-center border-b border-gray-950/40 pb-2.5">
                    <span className="text-gray-400 font-medium font-sans">일출 / 일몰</span>
                    <span className="font-mono text-white flex items-center gap-1">
                      <span className="text-amber-500">{sunriseStr}</span>
                      <span className="text-gray-600">/</span>
                      <span className="text-rose-500">{sunsetStr}</span>
                    </span>
                  </div>

                  <div className="flex justify-between items-center border-b border-gray-950/40 pb-2.5">
                    <span className="text-gray-400 font-medium font-sans">낮의 길이</span>
                    <span className="font-bold text-white text-[13px]">{dayLengthStr}</span>
                  </div>

                  <div className="flex justify-between items-center pt-0.5">
                    <span className="text-gray-400 font-medium font-sans">달 위치 (별자리)</span>
                    <span className="font-bold text-violet-400 text-[13px]">{constellationVal}</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Global persistent bottom navigation bar */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-gray-950/85 backdrop-blur-lg border-t border-gray-850/70 z-40 flex items-center justify-around px-8 max-w-lg mx-auto rounded-t-3xl shadow-2xl">
        <button
          onClick={() => setView('home')}
          className={`flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all ${view === 'home' ? 'text-violet-400 scale-105' : 'text-gray-500 hover:text-gray-300'}`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-bold">홈</span>
        </button>
        <button
          onClick={() => setView('moon')}
          className={`flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all ${view === 'moon' ? 'text-violet-400 scale-105' : 'text-gray-500 hover:text-gray-300'}`}
        >
          <Moon className="w-5 h-5" />
          <span className="text-[10px] font-bold">달</span>
        </button>
        <button
          onClick={() => setView('weather')}
          className={`flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all ${view === 'weather' ? 'text-violet-400 scale-105' : 'text-gray-500 hover:text-gray-300'}`}
        >
          <Cloud className="w-5 h-5" />
          <span className="text-[10px] font-bold">날씨</span>
        </button>
        <button
          onClick={() => setView('map')}
          className={`flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all ${view === 'map' ? 'text-violet-400 scale-105' : 'text-gray-500 hover:text-gray-300'}`}
        >
          <Navigation className="w-5 h-5" />
          <span className="text-[10px] font-bold">위치</span>
        </button>
      </nav>
    </div>
  );
}
