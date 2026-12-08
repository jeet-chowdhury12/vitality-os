export type PatientLang = 'EN' | 'BN';
export type PatientTheme = 'light' | 'dark';

const LANG_STORAGE_KEY = 'vitality_patient_lang';
const THEME_STORAGE_KEY = 'vitality_patient_theme';

export function loadSavedPatientLang(): PatientLang {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    return v === 'BN' ? 'BN' : 'EN';
  } catch {
    return 'EN';
  }
}

export function savePatientLang(lang: PatientLang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {}
}

export function loadSavedPatientTheme(): PatientTheme {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function savePatientTheme(theme: PatientTheme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {}
}

export function tx(lang: PatientLang, en: string, bn: string): string {
  return lang === 'BN' ? bn : en;
}

export interface PatientThemeTokens {
  isDark: boolean;
  pageBg: string;
  cardBgHex: string;
  subCardBg: string;
  inputBg: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  pillIdle: string;
  pillActive: string;
  modalBg: string;
  veilOpacity: string;
  bottomNavBg: string;
  glowIntensity: number;
}

export function getPatientTheme(theme: PatientTheme): PatientThemeTokens {
  const isDark = theme === 'dark';
  if (isDark) {
    return {
      isDark: true,
      pageBg: 'bg-[#060911] text-slate-100',
      cardBgHex: '#0b1120',
      subCardBg: 'bg-slate-950/90 border-slate-800',
      inputBg: 'bg-slate-950 border-slate-700 text-white placeholder-slate-500',
      border: 'border-slate-800',
      textPrimary: 'text-white',
      textSecondary: 'text-slate-300',
      textMuted: 'text-slate-400',
      pillIdle: 'bg-slate-950/80 text-slate-300 border-slate-800 hover:text-white',
      pillActive: 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 border-transparent shadow-md',
      modalBg: 'bg-slate-900 border-slate-700 text-slate-100',
      veilOpacity: 'opacity-45',
      bottomNavBg: 'bg-slate-950/95 border-slate-800 text-slate-300',
      glowIntensity: 0.55
    };
  }
  return {
    isDark: false,
    pageBg: 'bg-[#F3F8F7] text-slate-900',
    cardBgHex: '#ffffff',
    subCardBg: 'bg-slate-50 border-slate-200',
    inputBg: 'bg-white border-slate-300 text-slate-900 placeholder-slate-400',
    border: 'border-slate-200',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    pillIdle: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100',
    pillActive: 'bg-teal-600 text-white border-teal-600 shadow-md',
    modalBg: 'bg-white border-slate-200 text-slate-900',
    veilOpacity: 'opacity-10',
    bottomNavBg: 'bg-white/95 border-slate-200 text-slate-700 shadow-lg',
    glowIntensity: 0.15
  };
}

const FOOD_MAP: Record<string, string> = {
  before_food: 'খাবারের আগে',
  with_food: 'খাবারের সাথে',
  after_food: 'খাবারের পরে',
  empty_stomach: 'খালি পেটে'
};

const TIMING_MAP: Record<string, string> = {
  Morning: 'সকাল',
  Noon: 'দুপুর',
  Evening: 'বিকাল',
  Night: 'রাত',
  SOS: 'প্রয়োজনে (SOS)'
};

const STATUS_MAP: Record<string, string> = {
  ordered: 'অর্ডারকৃত',
  sample_collected: 'নমুনা সংগৃহীত',
  processing: 'পরীক্ষাধীন',
  verified: 'রিপোর্ট প্রস্তুত',
  confirmed: 'নিশ্চিত',
  in_progress: 'চলমান',
  completed: 'সম্পন্ন',
  cancelled: 'বাতিল',
  scheduled: 'নির্ধারিত',
  pending: 'বকেয়া',
  paid: 'পরিশোধিত'
};

const CATEGORY_MAP: Record<string, string> = {
  All: 'সবগুলো',
  'Heart & Vascular': 'হৃদরোগ ও রক্তনালী',
  'Surgery & Oncology': 'সার্জারি ও ক্যান্সার',
  'Brain & Spine': 'মস্তিষ্ক ও স্নায়ু',
  'Medicine & Organs': 'মেডিসিন ও অঙ্গ',
  'Women & Child': 'নারী ও শিশু',
  'Specialized Care': 'বিশেষায়িত চিকিৎসা',
  Male: 'পুরুষ',
  Female: 'নারী',
  Other: 'অন্যান্য',
  '18-35 Years': '১৮-৩৫ বছর',
  '35-55 Years': '৩৫-৫৫ বছর',
  '55+ Senior': '৫৫+ প্রবীণ',
  Mother: 'মা',
  Father: 'বাবা',
  Spouse: 'স্বামী / স্ত্রী',
  Child: 'সন্তান',
  Sibling: 'ভাই / বোন',
  prescription: 'প্রেসক্রিপশন',
  lab_report: 'ল্যাব রিপোর্ট',
  radiology: 'রেডিওলজি / স্ক্যান',
  external: 'বাইরের রেকর্ড',
  vaccination: 'টিকা সনদ'
};

const SPECIALTY_BN_MAP: Record<string, string> = {
  Cardiology: 'হৃদরোগ বিভাগ',
  'Cardiac Surgery': 'কার্ডিয়াক সার্জারি',
  Neurology: 'নিউরোলজি ও স্নায়ু',
  Neurosurgery: 'নিউরোসার্জারি',
  Nephrology: 'কিডনি রোগ',
  Endocrinology: 'হরমোন ও ডায়াবেটিস',
  Dermatology: 'চর্ম ও এলার্জি',
  Gastroenterology: 'পরিপাক ও লিভার',
  Pulmonology: 'বক্ষব্যাধি ও শ্বাসকষ্ট',
  Orthopedics: 'হাড় ও অর্থোপেডিকস',
  'Robotic Surgery': 'রোবোটিক সার্জারি',
  'Bone Marrow Transplant': 'বোন ম্যারো ট্রান্সপ্লান্ট',
  Oncology: 'ক্যান্সার বিভাগ',
  Hematology: 'রক্তরোগ বিভাগ',
  Pediatrics: 'শিশু বিভাগ',
  Gynecology: 'স্ত্রীরোগ ও প্রসূতি',
  'Internal Medicine': 'মেডিসিন বিশেষজ্ঞ',
  Rheumatology: 'বাত-ব্যথা বিভাগ',
  Urology: 'ইউরোলজি',
  ENT: 'নাক-কান-গলা',
  Ophthalmology: 'চক্ষু বিভাগ',
  Psychiatry: 'মানসিক স্বাস্থ্য',
  Dentistry: 'দন্ত বিভাগ',
  Emergency: 'জরুরি বিভাগ'
};

export function trFood(lang: PatientLang, val: string): string {
  if (lang === 'EN') return val.replace(/_/g, ' ');
  return FOOD_MAP[val] || val.replace(/_/g, ' ');
}

export function trTiming(lang: PatientLang, val: string): string {
  if (lang === 'EN') return val;
  return TIMING_MAP[val] || val;
}

export function trStatus(lang: PatientLang, val: string): string {
  if (lang === 'EN') return val.replace(/_/g, ' ');
  return STATUS_MAP[val] || val.replace(/_/g, ' ');
}

export function trCategory(lang: PatientLang, val: string): string {
  if (lang === 'EN') return val;
  return CATEGORY_MAP[val] || val;
}

export function trSpecialty(lang: PatientLang, val: string): string {
  if (lang === 'EN') return val;
  return SPECIALTY_BN_MAP[val] || val;
}
