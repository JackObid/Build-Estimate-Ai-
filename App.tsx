
import * as React from 'react';
import {
  Camera, Zap, Upload, ChevronLeft, Share2, ShoppingCart,
  CheckCircle, Layers, Crown, Volume2, MapPin, Loader2, X,
  Settings, LogOut, Phone, Navigation, Star, Plus, Trash2, Calendar,
  Image as ImageIcon, FileText, Globe, Check, RefreshCw, Mail, Lock, User as UserIcon,
  Moon, Sun, Bell, AlertCircle, CreditCard, Wallet, Box, Hammer, Mic, Ruler, Video, ArrowRight, Construction,
  MoreVertical, Filter, Sliders, MessageSquare, Send, Lightbulb, Database, ClipboardList, PenTool,
  ShieldCheck, AlertTriangle, Recycle, Leaf, DollarSign
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { NavBar } from './components/NavBar';
import { ViewState, EstimateResult, UserProfile, UserSettings, Contractor, RenovationSuggestion } from './types';
import { analyzeConstructionImage, askSiteAssistant, suggestImprovements } from './services/geminiService';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        poster?: string;
        alt?: string;
        'shadow-intensity'?: string;
        'camera-controls'?: boolean;
        'auto-rotate'?: boolean;
        ar?: boolean;
        'ar-modes'?: string;
        'environment-image'?: string;
        exposure?: string;
        loading?: string;
        scale?: string;
        slot?: string;
      };
    }
  }
}

const { useState, useRef, useEffect } = React;

// --- Mock Data ---
const GUEST_USER: UserProfile = {
  name: "Guest Builder",
  email: "",
  xp: 0,
  level: 1,
  isPro: false,
  isGuest: true,
  scansUsed: 0,
  maxFreeScans: 3,
  projects: 0,
  totalValue: 0
};

const DEFAULT_SETTINGS: UserSettings = {
  country: "India", // Changed default for emerging market context
  region: "Maharashtra",
  currencyCode: "INR",
  currencySymbol: "₹",
  theme: 'light',
  notifications: true
};

const CURRENCY_OPTIONS = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
  { code: 'NGN', symbol: '₦', label: 'Nigerian Naira (₦)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'ZAR', symbol: 'R', label: 'South African Rand (R)' },
];

const COUNTRY_DATA: Record<string, string[]> = {
  "India": ["Delhi", "Maharashtra", "Karnataka", "Tamil Nadu", "Uttar Pradesh", "Gujarat"],
  "Nigeria": ["Lagos", "Abuja", "Kano", "Rivers", "Oyo", "Enugu", "Kaduna", "Delta"],
  "United States": ["California", "Texas", "New York", "Florida"],
  "United Kingdom": ["England", "Scotland", "Wales", "Northern Ireland"],
  "South Africa": ["Gauteng", "Western Cape", "KwaZulu-Natal"],
};

// --- Country-Specific Suppliers Database ---
const COUNTRY_SUPPLIERS: Record<string, Array<{ name: string; type: string; rating?: number; email: string }>> = {
  "India": [
    { name: "UltraTech Cement", type: "Cement", rating: 4.7, email: "sales@ultratech.com" },
    { name: "Tata Steel", type: "Steel", rating: 4.5, email: "connect@tatasteel.com" },
    { name: "Asian Paints", type: "Finishes", rating: 4.4, email: "sales@asianpaints.com" }
  ],
  "Nigeria": [
    { name: "Dangote Cement", type: "Cement", rating: 4.8, email: "sales@dangote.com" },
    { name: "Julius Berger", type: "General", rating: 4.6, email: "info@julius-berger.com" },
    { name: "Lafarge Africa", type: "Cement", rating: 4.5, email: "customerservice@lafarge.com" }
  ],
  "United States": [
    { name: "Home Depot Pro", type: "General", rating: 4.5, email: "pro@homedepot.com" },
    { name: "White Cap", type: "Materials", rating: 4.1, email: "sales@whitecap.com" }
  ]
};

// --- Helper Functions ---
const isPdf = (dataUri?: string) => typeof dataUri === 'string' && dataUri.startsWith('data:application/pdf');

// --- Helper Components ---

const Header = ({ title, backAction, points, guestMode }: { title: string, backAction?: () => void, points?: number, guestMode?: boolean }) => (
  <header className="bg-primary-600 dark:bg-primary-900 text-white p-4 shadow-md sticky top-0 z-40 flex items-center justify-between shrink-0 transition-colors">
    <div className="flex items-center gap-3">
      {backAction && (
        <button onClick={backAction} className="hover:bg-primary-500 p-1 rounded-full">
          <ChevronLeft size={24} />
        </button>
      )}
      <h1 className="text-lg font-semibold tracking-wide truncate max-w-[200px]">{title}</h1>
    </div>
    {guestMode ? (
       <div className="flex items-center gap-1 bg-yellow-500/20 border border-yellow-400/50 px-2 py-1 rounded-full text-xs font-bold text-yellow-100">
         <span>Guest Mode</span>
       </div>
    ) : (
      points !== undefined && (
        <div className="flex items-center gap-1 bg-primary-800 dark:bg-black/40 px-2 py-1 rounded-full text-xs font-bold">
          <Zap size={12} className="text-yellow-400 fill-yellow-400" />
          <span>{points} XP</span>
        </div>
      )
    )}
  </header>
);

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, type = 'button' }: any) => {
  const base = "w-full py-3 rounded-xl font-medium transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: any = {
    primary: "bg-primary-600 dark:bg-primary-500 text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 dark:hover:bg-primary-400",
    secondary: "bg-white dark:bg-gray-800 text-primary-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700",
    terracotta: "bg-terracotta-500 text-white shadow-lg shadow-terracotta-500/30 hover:bg-terracotta-600",
    danger: "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30",
    black: "bg-gray-900 text-white hover:bg-black",
    ghost: "bg-transparent hover:bg-black/10 text-white"
  };
  return (
    <button onClick={onClick} type={type} className={`${base} ${variants[variant]} ${className}`} disabled={disabled}>
      {children}
    </button>
  );
};

// --- Views ---

const AuthModal = ({ onClose, onLogin, onSwitchToSignup }: any) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      onLogin(name || "Builder", email);
      setIsLoading(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
       <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-400"><X size={24} /></button>
          
          <div className="text-center mb-6">
             <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center mx-auto mb-3 text-primary-600">
                <Lock size={28} />
             </div>
             <h2 className="text-xl font-bold text-gray-900 dark:text-white">{isLogin ? "Pro Access" : "Create Account"}</h2>
             <p className="text-sm text-gray-500">Save unlimited estimates & get specialized support.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
             {!isLogin && (
               <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none outline-none" required />
             )}
             <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none outline-none" required />
             <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none outline-none" required />
             
             <Button type="submit" variant="primary">
                {isLoading ? <Loader2 className="animate-spin" /> : (isLogin ? "Sign In" : "Create Free Account")}
             </Button>
          </form>
          
          <div className="mt-4 text-center">
             <button onClick={() => setIsLogin(!isLogin)} className="text-sm text-primary-600 font-medium">
                {isLogin ? "Need an account? Sign Up" : "Have an account? Sign In"}
             </button>
          </div>
       </div>
    </div>
  );
};

const Dashboard = ({
  user,
  recentEstimates,
  onCameraClick,
  onUploadClick,
  onSuppliersClick,
  onEstimateClick,
  onClearHistory,
  onOpenChat,
  onTriggerAuth,
  onDemo
}: any) => (
  <div className="p-4 space-y-6 animate-fade-in pb-24">
    <div className="flex justify-between items-end px-2">
      <div>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Hello,</p>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h2>
      </div>
      {user.isGuest && (
        <button onClick={onTriggerAuth} className="text-xs bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 px-3 py-1 rounded-full font-bold">
          Sign In
        </button>
      )}
    </div>

    {/* Scan Limit / Status Card */}
    <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-10">
        <Zap size={120} />
      </div>
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
           <div>
             <h2 className="text-2xl font-bold">{user.isGuest ? "Free Plan" : "Pro Builder"}</h2>
             <p className="text-primary-200 text-sm">{user.isGuest ? `${user.maxFreeScans - user.scansUsed} free scans remaining` : "Unlimited Access"}</p>
           </div>
           {user.isGuest && (
             <button onClick={onTriggerAuth} className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold hover:bg-white/30">
               Upgrade
             </button>
           )}
        </div>
        
        {user.isGuest && (
           <div className="w-full bg-primary-900/50 h-2 rounded-full mb-2">
             <div className="bg-yellow-400 h-2 rounded-full transition-all duration-500" style={{ width: `${(user.scansUsed / user.maxFreeScans) * 100}%` }}></div>
           </div>
        )}
        
        <div className="flex gap-2 mt-4">
           <button onClick={onDemo} className="flex-1 bg-white text-primary-800 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-gray-100 flex items-center justify-center gap-1">
              <Zap size={14} /> Try Demo
           </button>
           <button onClick={onCameraClick} className="flex-1 bg-primary-900/50 text-white py-2 rounded-lg text-sm font-bold backdrop-blur-md hover:bg-primary-900/70 border border-white/10 flex items-center justify-center gap-1">
              <Camera size={14} /> New Scan
           </button>
        </div>
      </div>
    </div>

    {/* Quick Actions */}
    <div className="grid grid-cols-2 gap-4">
      <button onClick={onCameraClick} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-full flex items-center justify-center">
          <Camera size={20} />
        </div>
        <span className="font-medium text-sm text-gray-800 dark:text-gray-200">Take Photo</span>
      </button>
      <button onClick={onUploadClick} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 text-orange-600 rounded-full flex items-center justify-center">
          <Upload size={20} />
        </div>
        <span className="font-medium text-sm text-gray-800 dark:text-gray-200">Upload PDF</span>
      </button>
    </div>

    {/* Recent Estimates */}
    <div>
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-gray-800 dark:text-gray-200 font-bold flex items-center gap-2">
          <Layers size={18} /> Recent Estimates
        </h3>
        {recentEstimates.length > 0 && (
          <button onClick={onClearHistory} className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1">
            <Trash2 size={12} /> Clear
          </button>
        )}
      </div>

      <div className="space-y-3">
        {(!recentEstimates || recentEstimates.length === 0) ? (
          <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-400 text-sm">No estimates yet.</p>
          </div>
        ) : (
          (recentEstimates || []).map((est: any) => (
            <div
              key={est.id}
              onClick={() => onEstimateClick(est)}
              className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex gap-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              {(est.images && est.images[0] && isPdf(est.images[0])) ? (
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center shrink-0 border border-gray-200 dark:border-gray-600">
                  <FileText size={24} className="text-red-400" />
                </div>
              ) : (
                <div
                  className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-lg bg-cover bg-center shrink-0"
                  style={{ backgroundImage: `url(${est.images ? est.images[0] : ''})` }}
                ></div>
              )}

              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-800 dark:text-white truncate">Estimate {new Date(est.date).toLocaleDateString()}</h4>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-2">
                  <MapPin size={10} />
                  <span>{est.location || "Unknown Location"}</span>
                </div>
                <span className="text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-md font-bold">
                  {est.currencySymbol}{(est.totalCost || 0).toLocaleString()}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);

const ResultsView = ({ data, onBack, onReAnalyze, settings }: { data: EstimateResult, onBack: () => void, onReAnalyze: (image: string) => void, settings: UserSettings }) => {
  const [activeTab, setActiveTab] = useState<'list' | 'compliance' | 'waste' | 'enhance'>('list');
  const [renovations, setRenovations] = useState<RenovationSuggestion[]>(data.renovations || []);
  const [loadingRenovations, setLoadingRenovations] = useState(false);

  const sym = data.currencySymbol || '$';
  const coverImage = data.images && data.images.length > 0 ? data.images[0] : '';

  const handleFetchRenovations = async () => {
    setLoadingRenovations(true);
    try {
      const suggestions = await suggestImprovements(data.images, settings);
      setRenovations(suggestions);
    } catch (e: any) {
      if (e?.toString().includes("429") || e?.message?.includes("429") || JSON.stringify(e).includes("RESOURCE_EXHAUSTED")) {
         alert("⚠️ Quota Exceeded\n\nYou've reached the free limit for AI improvements. Please try again in a few minutes.");
      } else {
         alert("Failed to get suggestions. Please try again.");
      }
    }
    setLoadingRenovations(false);
  };

  const handleEmailSuppliers = () => {
     const supplier = COUNTRY_SUPPLIERS[settings.country]?.[0] || { email: "sales@example.com" };
     const subject = `Material Quote Request - ${data.id}`;
     const body = `Hi,\n\nI need a quote for the following materials:\n\n${(data.items || []).map(i => `- ${i.name}: ${i.quantity} ${i.unit}`).join('\n')}\n\nPlease provide pricing and availability.\n\nThanks.`;
     window.open(`mailto:${supplier.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full pb-6 transition-colors">
      <Header title="Estimate Results" backAction={onBack} />
      
      {/* Cover Image */}
      <div className="relative h-48 w-full bg-gray-800">
        {isPdf(coverImage) ? (
           <div className="w-full h-full flex flex-col items-center justify-center text-white/50">
             <FileText size={48} />
             <span className="text-sm mt-2">Blueprint Analysis</span>
           </div>
        ) : (
           <img src={coverImage} alt="Analyzed" className="w-full h-full object-cover opacity-80" />
        )}
        <div className="absolute top-4 right-4 z-20">
          <button 
            onClick={() => onReAnalyze(coverImage)} 
            className="bg-black/50 hover:bg-black/70 text-white px-3 py-1 rounded-full text-xs font-medium backdrop-blur-md flex items-center gap-1 transition-colors"
          >
            <RefreshCw size={12} /> Re-analyze
          </button>
        </div>
        <div className="absolute bottom-4 left-4 text-white">
           <h2 className="text-2xl font-bold flex items-baseline gap-1">
             {sym}{(data.totalCost || 0).toLocaleString()}
             <span className="text-sm font-normal opacity-80">est. total</span>
           </h2>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex px-2 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 sticky top-[60px] z-30 overflow-x-auto no-scrollbar">
        <button className={`flex-1 py-3 px-2 font-medium text-xs whitespace-nowrap ${activeTab === 'list' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-400'}`} onClick={() => setActiveTab('list')}>Materials</button>
        <button className={`flex-1 py-3 px-2 font-medium text-xs whitespace-nowrap ${activeTab === 'compliance' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-400'}`} onClick={() => setActiveTab('compliance')}>Compliance</button>
        <button className={`flex-1 py-3 px-2 font-medium text-xs whitespace-nowrap ${activeTab === 'waste' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-400'}`} onClick={() => setActiveTab('waste')}>Waste Savings</button>
        <button className={`flex-1 py-3 px-2 font-medium text-xs whitespace-nowrap ${activeTab === 'enhance' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-400'}`} onClick={() => setActiveTab('enhance')}>Enhance</button>
      </div>

      <div className="p-4">
        {activeTab === 'list' && (
          <div className="space-y-4 animate-fade-in">
             <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-100 dark:border-blue-800 text-sm text-blue-800 dark:text-blue-300">
                <p className="font-bold mb-1">AI Summary:</p>
                {data.analysisNotes}
             </div>

             <div className="flex justify-between items-center">
               <h3 className="font-bold text-gray-700 dark:text-gray-300">Material Breakdown</h3>
               <span className="text-xs text-gray-400">{(data.items || []).length} items</span>
             </div>

             {(data.items || []).map((item) => (
              <div key={item.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm flex justify-between items-center border border-gray-100 dark:border-gray-700">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{item.name}</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.specifications || item.category}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-1">
                     <span className="bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">{item.quantity} {item.unit}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900 dark:text-white">{sym}{(item.totalPrice || 0).toLocaleString()}</p>
                  <p className="text-[10px] text-gray-400">{sym}{item.unitPrice}/{item.unit}</p>
                </div>
              </div>
            ))}

            <div className="pt-4">
              <Button onClick={handleEmailSuppliers} variant="terracotta">
                 <Mail size={18} /> Email Suppliers for Quote
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'compliance' && (
          <div className="space-y-4 animate-fade-in">
             <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl border border-yellow-100 dark:border-yellow-800 flex items-start gap-3">
               <ShieldCheck className="text-yellow-600 shrink-0 mt-1" size={24} />
               <div>
                 <h4 className="font-bold text-yellow-800 dark:text-yellow-400 text-sm">Regulatory Compliance Checker</h4>
                 <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">Analysis based on {settings.country} building codes. This is an AI estimate and does not replace a physical inspection.</p>
               </div>
             </div>

             <div className="space-y-3">
               {(data.compliance || []).map((item, i) => (
                 <div key={i} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                   <div className="flex justify-between items-start mb-2">
                     <h5 className="font-bold text-gray-900 dark:text-white text-sm">{item.category}</h5>
                     {item.status === 'pass' && <span className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1"><CheckCircle size={10} /> Pass</span>}
                     {item.status === 'warning' && <span className="bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1"><AlertTriangle size={10} /> Check</span>}
                     {item.status === 'fail' && <span className="bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1"><X size={10} /> Fail</span>}
                   </div>
                   <p className="text-sm text-gray-600 dark:text-gray-300">{item.description}</p>
                   {item.codeReference && <p className="text-[10px] text-gray-400 mt-2">Ref: {item.codeReference}</p>}
                 </div>
               ))}
               {(!data.compliance || data.compliance.length === 0) && (
                 <p className="text-center text-gray-400 text-sm py-4">No specific compliance issues flagged.</p>
               )}
             </div>
          </div>
        )}

        {activeTab === 'waste' && (
          <div className="space-y-4 animate-fade-in">
             <div className="bg-green-600 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
               <div className="relative z-10">
                  <p className="text-green-100 text-sm font-medium mb-1">Potential Savings</p>
                  <h3 className="text-3xl font-bold flex items-center gap-1">
                    {sym}{(data.wasteReduction?.totalPotentialSaving || 0).toLocaleString()}
                  </h3>
                  <p className="text-xs text-green-100 mt-2 opacity-90">By implementing waste reduction strategies.</p>
               </div>
               <Recycle className="absolute -bottom-4 -right-4 text-green-500 opacity-50" size={100} />
             </div>

             <h4 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 mt-2">
               <Leaf size={18} className="text-green-500" /> Waste Reduction Advisor
             </h4>

             <div className="space-y-3">
               {(data.wasteReduction?.tips || []).map((tip, i) => (
                 <div key={i} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 shrink-0">
                      <DollarSign size={16} />
                    </div>
                    <div>
                      <h5 className="font-bold text-gray-900 dark:text-white text-sm">{tip.material}</h5>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{tip.tip}</p>
                      <p className="text-xs text-green-600 dark:text-green-400 font-medium mt-1">Save approx. {sym}{tip.potentialSaving}</p>
                    </div>
                 </div>
               ))}
             </div>
          </div>
        )}

        {activeTab === 'enhance' && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 p-4 rounded-xl text-white shadow-lg">
               <div className="flex items-center gap-2 mb-2">
                  <Lightbulb size={20} className="text-yellow-300" />
                  <h3 className="font-bold">Value Engineering</h3>
               </div>
               <p className="text-sm opacity-90">AI-suggested improvements to increase property value and functionality.</p>
            </div>

            {renovations.length === 0 && !loadingRenovations && (
               <div className="text-center py-8 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                  <p className="text-gray-500 text-sm mb-4">See how you can improve this build.</p>
                  <Button onClick={handleFetchRenovations} className="mx-auto w-auto px-6">
                     <Zap size={18} /> Generate Improvements
                  </Button>
               </div>
            )}

            {loadingRenovations && (
               <div className="flex flex-col items-center justify-center py-10">
                  <Loader2 className="animate-spin text-primary-600 mb-2" size={32} />
                  <p className="text-sm font-medium text-gray-500">Architect AI is analyzing...</p>
               </div>
            )}

            {renovations.map((renov) => (
               <div key={renov.id} className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border-l-4 border-green-500">
                  <div className="flex justify-between items-start mb-2">
                     <h4 className="font-bold text-lg text-gray-900 dark:text-white">{renov.title}</h4>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{renov.description}</p>
                  
                  <div className="grid grid-cols-2 gap-2 mb-3">
                     <div className="bg-gray-50 dark:bg-gray-700 p-2 rounded-lg">
                        <p className="text-[10px] text-gray-400 uppercase">Est. Cost</p>
                        <p className="font-bold text-gray-800 dark:text-white text-sm">+{sym}{(renov.estimatedCost || 0).toLocaleString()}</p>
                     </div>
                     <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
                        <p className="text-[10px] text-green-600 dark:text-green-400 uppercase">ROI / Value</p>
                        <p className="font-bold text-green-700 dark:text-green-300 text-sm">{renov.roi}</p>
                     </div>
                  </div>

                  <div className="mb-2">
                     <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Materials Required</span>
                     <div className="flex flex-wrap gap-2 mt-1">
                        {(renov.materials || []).map((mat, i) => (
                           <span key={i} className="text-xs border border-gray-200 dark:border-gray-600 px-2 py-1 rounded text-gray-600 dark:text-gray-300">{mat}</span>
                        ))}
                     </div>
                  </div>
               </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const AiChatView = ({ onBack }: { onBack: () => void }) => {
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
    {role: 'ai', text: "Hi! I'm your site assistant. Ask me about unit conversions, mixing ratios, or building codes."}
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
  useEffect(scrollToBottom, [messages]);

  const handleSend = async () => {
    if(!input.trim()) return;
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, {role: 'user', text: userMsg}]);
    setLoading(true);
    try {
       const answer = await askSiteAssistant(userMsg);
       setMessages(prev => [...prev, {role: 'ai', text: answer || "I couldn't answer that."}]);
    } catch(e: any) {
       let msg = "Network error. Try again.";
       if (e?.toString().includes("429") || e?.message?.includes("429") || JSON.stringify(e).includes("RESOURCE_EXHAUSTED")) {
          msg = "⚠️ Quota Exceeded. I'm busy right now, please ask again in a minute.";
       }
       setMessages(prev => [...prev, {role: 'ai', text: msg}]);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900 animate-fade-in">
       <Header title="Site Assistant" backAction={onBack} />
       <div className="flex-1 overflow-y-auto p-4 space-y-4">
         {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
               <div className={`max-w-[85%] p-3 rounded-2xl text-sm shadow-sm ${m.role === 'user' ? 'bg-primary-600 text-white rounded-br-none' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-bl-none'}`}>
                 {m.text}
               </div>
            </div>
         ))}
         {loading && (
           <div className="flex justify-start">
             <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl rounded-bl-none border border-gray-200 dark:border-gray-700">
               <Loader2 size={16} className="animate-spin text-primary-500" />
             </div>
           </div>
         )}
         <div ref={messagesEndRef} />
       </div>
       <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex gap-2">
         <input
           value={input}
           onChange={e => setInput(e.target.value)}
           placeholder="Ask a question..."
           className="flex-1 bg-gray-100 dark:bg-gray-900 border-none rounded-full px-4 py-3 text-sm focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
           onKeyPress={e => e.key === 'Enter' && handleSend()}
         />
         <button onClick={handleSend} disabled={loading || !input.trim()} className="p-3 bg-primary-600 rounded-full text-white hover:bg-primary-700 disabled:opacity-50">
           <Send size={20} />
         </button>
       </div>
    </div>
  );
}

const SuppliersView = ({ onBack, settings }: { onBack: () => void, settings: UserSettings }) => {
  const suppliers = COUNTRY_SUPPLIERS[settings.country] || COUNTRY_SUPPLIERS["United States"];
  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full pb-6 transition-colors">
      <Header title={`Suppliers in ${settings.country}`} backAction={onBack} />
      <div className="p-4 space-y-4">
        {suppliers.map((s, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm flex items-center gap-4 transition-colors">
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center text-orange-600 dark:text-orange-400 font-bold text-lg shrink-0">
              {s.name[0]}
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-gray-900 dark:text-white">{s.name}</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">{s.type}</p>
            </div>
            <a href={`mailto:${s.email}`} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-primary-50 hover:text-primary-600 transition-colors">
              <Mail size={20} />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};

const PreviewView = ({ image, onAnalyze, onCancel }: { image: string | null, onAnalyze: () => void, onCancel: () => void }) => {
  if (!image) return null;
  return (
      <div className="h-full bg-black flex flex-col relative animate-fade-in">
        {isPdf(image) ? (
          <div className="h-full flex flex-col items-center justify-center text-white bg-gray-800">
            <FileText size={64} className="opacity-75 mb-4" />
            <p className="font-medium text-lg">Drawing Captured</p>
            <p className="text-sm text-gray-400">PDF Ready for Analysis</p>
          </div>
        ) : (
          <img src={image} alt="Captured" className="h-full object-contain" />
        )}
        <div className="absolute bottom-0 w-full p-6 flex gap-4 bg-gradient-to-t from-black/80 to-transparent">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" onClick={onAnalyze}>Analyze Now</Button>
        </div>
        <button onClick={onCancel} className="absolute top-4 left-4 p-2 bg-black/50 rounded-full text-white"><X size={24} /></button>
      </div>
  );
};

const CameraView = ({ onCapture, onCancel }: { onCapture: (image: string) => void, onCancel: () => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { startCamera(); return () => stopCamera(); }, []);

  const startCamera = async () => {
    setPermissionDenied(false);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (e) { 
      console.warn("Environment camera failed/denied, trying fallback...", e);
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true });
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      } catch (err) {
        console.error("All camera access denied", err);
        setPermissionDenied(true);
      }
    }
  };

  const stopCamera = () => { if (stream) stream.getTracks().forEach(t => t.stop()); };

  const takePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
      onCapture(canvas.toDataURL('image/jpeg'));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { onCapture(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  if (permissionDenied) {
      return (
        <div className="h-full bg-black flex flex-col items-center justify-center p-8 text-center animate-fade-in relative">
           <div className="bg-red-500/20 p-6 rounded-full mb-6">
             <Camera size={48} className="text-red-500" />
           </div>
           <h3 className="text-white text-xl font-bold mb-2">Camera Access Denied</h3>
           <p className="text-gray-400 mb-8 max-w-xs text-sm">
             We couldn't access your camera. Please check your browser permissions.
           </p>
           
           <div className="w-full space-y-3 max-w-xs">
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                 <ImageIcon size={20} /> Pick from Gallery
              </Button>
              <Button variant="ghost" onClick={onCancel}>
                 Cancel
              </Button>
           </div>
           <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </div>
      );
  }

  return (
    <div className="h-full bg-black relative flex flex-col">
      <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
      <button onClick={onCancel} className="absolute top-4 left-4 p-2 bg-black/50 rounded-full text-white"><X size={24} /></button>
      
      <div className="absolute bottom-0 w-full p-8 pb-12 flex justify-between items-center bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
           <div className="p-3 bg-white/20 rounded-full text-white backdrop-blur-md hover:bg-white/30">
             <ImageIcon size={24} />
           </div>
           <span className="text-[10px] text-white/80 font-medium">Gallery</span>
           <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </div>
        
        <button onClick={takePhoto} className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-transparent hover:bg-white/20 transition-all active:scale-95">
          <div className="w-16 h-16 bg-white rounded-full"></div>
        </button>
        
        {/* Placeholder for symmetry, or add flash toggle later */}
        <div className="w-12"></div>
      </div>
    </div>
  );
};

const AnalyzingView = ({ locationName, settings }: { locationName?: string, settings: UserSettings }) => (
  <div className="h-full bg-white dark:bg-gray-900 flex flex-col items-center justify-center p-8 text-center animate-fade-in transition-colors">
    <div className="relative mb-8">
      <div className="absolute inset-0 bg-primary-500 blur-xl opacity-20 animate-pulse rounded-full"></div>
      <Loader2 size={64} className="text-primary-600 animate-spin relative z-10" />
      <Zap size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary-600 animate-pulse" />
    </div>
    
    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Analyzing Structure</h2>
    <p className="text-gray-500 dark:text-gray-400 max-w-xs mx-auto mb-8">
      Identifying materials, checking compliance with {settings.country} codes, and calculating waste reduction...
    </p>
  </div>
);

const RegionSettingsModal = ({ settings, onClose, onSave }: any) => {
  const [localSettings, setLocalSettings] = useState(settings);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
       <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-slide-up">
         <div className="flex justify-between items-center mb-6">
           <h3 className="text-lg font-bold text-gray-900 dark:text-white">Region Settings</h3>
           <button onClick={onClose}><X size={24} className="text-gray-400" /></button>
         </div>
         <div className="space-y-4">
            <div>
               <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Country</label>
               <select 
                 className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none outline-none"
                 value={localSettings.country}
                 onChange={e => setLocalSettings({...localSettings, country: e.target.value, region: COUNTRY_DATA[e.target.value]?.[0] || ''})}
               >
                 {Object.keys(COUNTRY_DATA).map(c => <option key={c} value={c}>{c}</option>)}
               </select>
            </div>
            <div>
               <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Region / State</label>
               <select 
                 className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none outline-none"
                 value={localSettings.region}
                 onChange={e => setLocalSettings({...localSettings, region: e.target.value})}
               >
                 {(COUNTRY_DATA[localSettings.country] || []).map(r => <option key={r} value={r}>{r}</option>)}
               </select>
            </div>
            <div>
               <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Currency</label>
               <select 
                 className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none outline-none"
                 value={localSettings.currencyCode}
                 onChange={e => {
                    const opt = CURRENCY_OPTIONS.find(o => o.code === e.target.value);
                    setLocalSettings({...localSettings, currencyCode: opt?.code, currencySymbol: opt?.symbol});
                 }}
               >
                 {CURRENCY_OPTIONS.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
               </select>
            </div>
            <Button onClick={() => onSave(localSettings)} className="mt-6">Save Changes</Button>
         </div>
       </div>
    </div>
  );
};

const ProfileView = ({ user, settings, onOpenRegionSettings, onLogout, onToggleTheme }: any) => (
  <div className="bg-gray-50 dark:bg-gray-900 min-h-full pb-24 transition-colors animate-fade-in">
    <div className="bg-primary-600 dark:bg-primary-900 text-white p-6 pt-10 rounded-b-3xl shadow-lg mb-6">
       <div className="flex items-center gap-4 mb-6">
         <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-2xl font-bold border-2 border-white/30">
           {user.name[0]}
         </div>
         <div>
           <h2 className="text-xl font-bold">{user.name}</h2>
           <div className="flex items-center gap-2 mt-2">
             <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1">
               <Crown size={10} /> {user.isPro ? "Pro Member" : "Guest Plan"}
             </span>
           </div>
         </div>
       </div>
    </div>

    <div className="px-4 space-y-3">
       <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden transition-colors space-y-1">
         <button onClick={onOpenRegionSettings} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg"><Globe size={20} /></div>
               <div className="text-left">
                 <p className="font-medium text-gray-900 dark:text-white">Region & Currency</p>
                 <p className="text-xs text-gray-500 dark:text-gray-400">{settings.country}, {settings.currencyCode}</p>
               </div>
            </div>
            <ChevronLeft size={20} className="rotate-180 text-gray-400" />
         </button>

         <button onClick={onToggleTheme} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg">
                 {settings.theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
               </div>
               <div className="text-left">
                 <p className="font-medium text-gray-900 dark:text-white">Appearance</p>
                 <p className="text-xs text-gray-500 dark:text-gray-400">{settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
               </div>
            </div>
             <div className={`relative w-11 h-6 rounded-full transition-colors duration-200 ease-in-out ${settings.theme === 'dark' ? 'bg-primary-600' : 'bg-gray-200'}`}>
                <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full shadow transition-transform duration-200 ease-in-out ${settings.theme === 'dark' ? 'translate-x-5' : 'translate-x-0'}`}></div>
             </div>
         </button>
       </div>
       
       <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 p-4 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-colors font-medium">
         <LogOut size={20} /> Sign Out / Reset Guest
       </button>
    </div>
  </div>
);

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [user, setUser] = useState<UserProfile>(GUEST_USER);
  const [estimateData, setEstimateData] = useState<EstimateResult | null>(null);
  const [savedEstimates, setSavedEstimates] = useState<EstimateResult[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showRegionSettings, setShowRegionSettings] = useState(false);
  const [analyzingLocation, setAnalyzingLocation] = useState<string | undefined>(undefined);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // Initialize App
  useEffect(() => {
    // Load User
    const storedUser = localStorage.getItem('buildEstimateUser');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    } else {
      localStorage.setItem('buildEstimateUser', JSON.stringify(GUEST_USER));
    }

    // Load History
    const saved = localStorage.getItem('estimates');
    if (saved) { try { setSavedEstimates(JSON.parse(saved)); } catch (e) { } }
  }, []);

  // Theme Effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Save User State changes
  useEffect(() => {
    localStorage.setItem('buildEstimateUser', JSON.stringify(user));
  }, [user]);

  const handleLogin = (name: string, email: string) => {
    setUser(prev => ({ ...prev, name, email, isGuest: false, isPro: true, scansUsed: 0 })); // Reset limits for pro
  };

  const handleLogout = () => {
    if(confirm("Resetting will clear your Guest history. Continue?")) {
       localStorage.removeItem('buildEstimateUser');
       localStorage.removeItem('estimates');
       setUser(GUEST_USER);
       setSavedEstimates([]);
       setCurrentView(ViewState.DASHBOARD);
    }
  };

  const checkLimit = () => {
    if (user.isGuest && user.scansUsed >= user.maxFreeScans) {
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  const handleCameraClick = () => {
    if (!checkLimit()) return;
    setCurrentView(ViewState.CAMERA);
  };

  const handleUploadClick = () => {
    if (!checkLimit()) return;
    uploadInputRef.current?.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
        setCurrentView(ViewState.PREVIEW);
      };
      reader.readAsDataURL(file);
    }
    // Reset value so same file can be selected again
    if (e.target) e.target.value = '';
  };

  const handleCameraCapture = (image: string) => {
    setPreviewImage(image);
    setCurrentView(ViewState.PREVIEW);
  };

  const handleThemeToggle = () => {
    setSettings(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const handleDemo = async () => {
    // Quick load demo data
    const demoData: EstimateResult = {
      id: "demo-123",
      date: new Date().toISOString(),
      images: [],
      location: "Demo Site, India",
      items: [
         { id: "1", name: "Grade 43A Steel Rebar", category: "Steel", quantity: 500, unit: "kg", unitPrice: 65, totalPrice: 32500, confidence: 0.9 },
         { id: "2", name: "OPC Cement (50kg bags)", category: "Concrete", quantity: 50, unit: "bags", unitPrice: 380, totalPrice: 19000, confidence: 0.95 },
         { id: "3", name: "Red Bricks", category: "Masonry", quantity: 2000, unit: "pcs", unitPrice: 8, totalPrice: 16000, confidence: 0.88 }
      ],
      totalCost: 67500,
      currency: "INR",
      currencySymbol: "₹",
      analysisNotes: "Demo analysis of a residential foundation structure.",
      compliance: [
        { category: "Structural", status: "pass", description: "Rebar sizing appears consistent with residential load standards." },
        { category: "Fire Safety", status: "warning", description: "Ensure brick masonry meets 2-hour fire resistance rating." },
        { category: "Zoning", status: "pass", description: "Setbacks appear adequate for standard residential plot." }
      ],
      wasteReduction: {
        totalPotentialSaving: 12500,
        tips: [
          { material: "Steel Rebar", tip: "Use 12m standard lengths to minimize off-cuts. Use cut pieces for lintels.", potentialSaving: 8000 },
          { material: "Cement", tip: "Ensure dry storage to prevent setting. Use exact water ratios.", potentialSaving: 4500 }
        ]
      },
      renovations: [
         { id: "r1", title: "Add Solar Integration", description: "Roof structure suitable for 5kW solar array.", estimatedCost: 150000, materials: ["Solar Panels", "Inverter", "Mounts"], addedValue: "High", roi: "Payback in 3 years" }
      ]
    };
    setEstimateData(demoData);
    setCurrentView(ViewState.RESULTS);
  };

  const handleAnalysis = async () => {
    if (!previewImage) return;
    setCurrentView(ViewState.ANALYZING);
    let locationCoords: { lat: number, lng: number } | undefined;
    
    // Attempt Geo
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => { 
         navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000 }); 
      });
      locationCoords = { lat: position.coords.latitude, lng: position.coords.longitude };
    } catch (e) { console.log("Geo skipped"); }

    try {
      const resultData = await analyzeConstructionImage([previewImage], locationCoords, settings);
      const fullResult: EstimateResult = {
        ...resultData,
        id: Date.now().toString(),
        date: new Date().toISOString(),
        images: [previewImage],
        location: `${settings.region}, ${settings.country}`
      };
      
      setEstimateData(fullResult);
      
      // Update History & Limits
      const newHistory = [fullResult, ...savedEstimates].slice(0, 3); // Keep max 3 offline
      setSavedEstimates(newHistory);
      localStorage.setItem('estimates', JSON.stringify(newHistory));
      
      if (user.isGuest) {
         setUser(prev => ({ ...prev, scansUsed: prev.scansUsed + 1 }));
      }
      
      setCurrentView(ViewState.RESULTS);
    } catch (error: any) {
      console.error("Analysis failed", error);
      let msg = "Analysis failed. Please try again.";
      // Check for 429 Quota Exceeded error
      if (
        error?.toString().includes("429") || 
        error?.message?.includes('429') || 
        JSON.stringify(error).includes('RESOURCE_EXHAUSTED')
      ) {
        msg = "⚠️ High Traffic / Quota Exceeded\n\nThe AI service is currently busy or you have hit the free tier limit. Please wait a minute before scanning again.";
      }
      alert(msg); 
      setCurrentView(ViewState.DASHBOARD);
    }
  };

  const handleReAnalyze = (image: string) => {
    setPreviewImage(image);
    setCurrentView(ViewState.PREVIEW);
  };

  const renderView = () => {
    switch (currentView) {
      case ViewState.DASHBOARD: return <Dashboard user={user} recentEstimates={savedEstimates} onCameraClick={handleCameraClick} onUploadClick={handleUploadClick} onSuppliersClick={() => setCurrentView(ViewState.SUPPLIERS)} onEstimateClick={(est: any) => { setEstimateData(est); setCurrentView(ViewState.RESULTS); }} onClearHistory={() => setSavedEstimates([])} onOpenChat={() => setCurrentView(ViewState.AI_CHAT)} onTriggerAuth={() => setShowAuthModal(true)} onDemo={handleDemo} />;
      case ViewState.PROFILE: return <ProfileView user={user} settings={settings} onOpenRegionSettings={() => setShowRegionSettings(true)} onLogout={handleLogout} onToggleTheme={handleThemeToggle} />;
      case ViewState.SUPPLIERS: return <SuppliersView onBack={() => setCurrentView(ViewState.DASHBOARD)} settings={settings} />;
      case ViewState.CAMERA: return <CameraView onCapture={handleCameraCapture} onCancel={() => setCurrentView(ViewState.DASHBOARD)} />;
      case ViewState.PREVIEW: return <PreviewView image={previewImage} onAnalyze={handleAnalysis} onCancel={() => setCurrentView(ViewState.DASHBOARD)} />;
      case ViewState.ANALYZING: return <AnalyzingView locationName={analyzingLocation} settings={settings} />;
      case ViewState.RESULTS: return estimateData ? <ResultsView data={estimateData} onBack={() => setCurrentView(ViewState.DASHBOARD)} onReAnalyze={handleReAnalyze} settings={settings} /> : null;
      case ViewState.AI_CHAT: return <AiChatView onBack={() => setCurrentView(ViewState.DASHBOARD)} />;
      default: return null;
    }
  };

  const isFullScreen = [ViewState.CAMERA, ViewState.PREVIEW, ViewState.ANALYZING, ViewState.AI_CHAT].includes(currentView);

  return (
    <div className={`bg-primary-50 dark:bg-gray-950 h-screen font-sans text-gray-900 dark:text-gray-100 max-w-md mx-auto relative shadow-2xl flex flex-col overflow-hidden transition-colors`}>
      {currentView === ViewState.DASHBOARD && <Header title="BuildEstimate AI" guestMode={user.isGuest} />}
      <main className="flex-1 overflow-y-auto scrollbar-hide relative">{renderView()}</main>
      {!isFullScreen && <NavBar currentView={currentView} setView={setCurrentView} />}

      {!isFullScreen && (
        <button
          onClick={() => setCurrentView(ViewState.AI_CHAT)}
          className="absolute bottom-24 right-4 bg-terracotta-500 text-white p-4 rounded-full shadow-xl hover:scale-105 active:scale-95 transition-transform z-40"
        >
          <MessageSquare size={24} />
        </button>
      )}

      {/* Hidden File Input for Dashboard Upload Action */}
      <input ref={uploadInputRef} type="file" accept="application/pdf,image/*" className="hidden" onChange={handleFileUpload} />

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} onLogin={handleLogin} />}
      {showRegionSettings && <RegionSettingsModal settings={settings} onClose={() => setShowRegionSettings(false)} onSave={(s: any) => { setSettings(s); setShowRegionSettings(false); }} />}
    </div>
  );
}
