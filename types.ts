
export interface MaterialItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  confidence: number;
  supplierLink?: string;
  specifications?: string; // e.g., "Grade 43A Steel" or "Type II Cement"
}

export interface ComplianceItem {
  category: string; // e.g., "Structural", "Fire Safety", "Accessibility"
  status: 'pass' | 'warning' | 'fail';
  description: string;
  codeReference?: string; // e.g., "IBC 2021", "NBC 2016"
}

export interface WasteReductionTip {
  material: string;
  tip: string; // e.g., "Use brick off-cuts for internal filler"
  potentialSaving: number;
}

export interface RenovationSuggestion {
  id: string;
  title: string;
  description: string;
  addedValue: string; // e.g. "High - Increases natural light"
  estimatedCost: number;
  materials: string[];
  roi: string; // e.g. "15% value increase"
}

export interface EstimateResult {
  id: string;
  date: string; // ISO date string
  location?: string; // e.g., "San Francisco, CA" or coordinates
  images: string[]; // Array of base64 strings
  items: MaterialItem[];
  totalCost: number;
  currency: string; // Stores the currency code (USD, EUR) used for this specific estimate
  currencySymbol: string; // Stores the symbol ($, €) used for this specific estimate
  analysisNotes: string;
  dimensions?: {
    width: string;
    height: string;
    area: string;
  };
  compliance: ComplianceItem[]; // Replaces settingOut
  wasteReduction: {
    totalPotentialSaving: number;
    tips: WasteReductionTip[];
  };
  renovations?: RenovationSuggestion[];
}

export interface Contractor {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  distance: string;
  imageUrl: string;
  tags: string[];
  isVerified: boolean;
  email: string; // Added for simplified contact
}

export enum ViewState {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  CAMERA = 'CAMERA',
  PREVIEW = 'PREVIEW',
  ANALYZING = 'ANALYZING',
  RESULTS = 'RESULTS',
  AR_PREVIEW = 'AR_PREVIEW',
  PROFILE = 'PROFILE',
  SUPPLIERS = 'SUPPLIERS',
  AI_CHAT = 'AI_CHAT'
}

export interface UserProfile {
  name: string;
  email: string;
  xp: number;
  level: number;
  isPro: boolean;
  isGuest: boolean;
  scansUsed: number;
  maxFreeScans: number;
  projects: number;
  totalValue: number;
}

export interface UserSettings {
  country: string;
  region: string; // State or Province
  currencyCode: string;
  currencySymbol: string;
  theme: 'light' | 'dark';
  notifications: boolean;
}
