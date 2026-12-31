import React from "react";
import {
  Home,
  Car,
  User,
  GraduationCap,
  Smartphone,
  Coins,
  Briefcase,
  CreditCard,
  RefreshCw,
  Zap,
  Globe,
  Layers,
  Bike,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DropdownOption } from "@/components/ui/CustomDropdown";

export interface CategoryMetadata {
  value: string;
  label: string;
  icon: React.ReactNode;
  bgClass: string;
  badgeClass: string;
}

export const LOAN_CATEGORY_OPTIONS: DropdownOption[] = [
  {
    value: "Home Loan",
    label: "Home Loan",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
        <Home className="w-3 h-3 text-teal-700" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Vehicle Loan",
    label: "Vehicle Loan (Car / Bike)",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
        <Car className="w-3 h-3 text-blue-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Personal Loan",
    label: "Personal Loan",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-pink-50 border border-pink-100 flex items-center justify-center shrink-0">
        <User className="w-3 h-3 text-pink-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Education Loan",
    label: "Education Loan",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
        <GraduationCap className="w-3 h-3 text-amber-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Consumer Durable",
    label: "Consumer Durable / Gadget",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
        <Smartphone className="w-3 h-3 text-purple-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Gold Loan",
    label: "Gold Loan",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
        <Coins className="w-3 h-3 text-amber-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Business Loan",
    label: "Business Loan",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
        <Briefcase className="w-3 h-3 text-emerald-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Other",
    label: "Other Loan",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
        <CreditCard className="w-3 h-3 text-slate-600" strokeWidth={2} />
      </div>
    ),
  },
];

export const PAYMENT_METHOD_OPTIONS: DropdownOption[] = [
  {
    value: "Auto Debit",
    label: "Auto Debit (Bank Mandate / NACH)",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
        <RefreshCw className="w-3 h-3 text-emerald-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "UPI",
    label: "UPI (GPay / PhonePe / Paytm)",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
        <Zap className="w-3 h-3 text-emerald-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Credit Card",
    label: "Credit Card",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
        <CreditCard className="w-3 h-3 text-purple-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Debit Card",
    label: "Debit Card",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
        <CreditCard className="w-3 h-3 text-orange-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "NetBanking",
    label: "NetBanking / NEFT",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
        <Globe className="w-3 h-3 text-blue-600" strokeWidth={2} />
      </div>
    ),
  },
  {
    value: "Cash / Cheque",
    label: "Cash / Cheque",
    icon: (
      <div className="w-5 h-5 rounded-[6px] bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
        <Coins className="w-3 h-3 text-amber-600" strokeWidth={2} />
      </div>
    ),
  },
];

export const CURRENCY_OPTIONS: DropdownOption[] = [
  {
    value: "INR",
    label: "INR (₹) - Indian Rupee",
    icon: (
      <span className="w-5 h-5 rounded-[6px] bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-black text-[11px] flex items-center justify-center shrink-0">
        ₹
      </span>
    ),
  },
  {
    value: "USD",
    label: "USD ($) - US Dollar",
    icon: (
      <span className="w-5 h-5 rounded-[6px] bg-blue-50 text-blue-700 border border-blue-200/70 font-black text-[11px] flex items-center justify-center shrink-0">
        $
      </span>
    ),
  },
  {
    value: "AED",
    label: "AED (د.إ) - UAE Dirham",
    icon: (
      <span className="w-5 h-5 rounded-[6px] bg-amber-50 text-amber-700 border border-amber-200/70 font-black text-[9px] flex items-center justify-center shrink-0">
        د.إ
      </span>
    ),
  },
];

export const CATEGORY_FILTER_OPTIONS: DropdownOption[] = [
  {
    value: "All",
    label: "All Categories",
    icon: (
      <div className="w-4 h-4 rounded-[5px] bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
        <Layers className="w-2.5 h-2.5" strokeWidth={2.2} />
      </div>
    ),
  },
  ...LOAN_CATEGORY_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.value,
    icon: opt.icon,
  })),
];

/**
 * Centralized category icon resolver
 */
export function getCategoryIcon(categoryName: string, iconClassName = "w-5 h-5"): React.ReactNode {
  const lower = (categoryName || "").toLowerCase();

  if (lower.includes("bike") || lower.includes("two wheeler")) {
    return <Bike className={cn(iconClassName, "text-emerald-600")} />;
  }
  if (
    lower.includes("vehicle") ||
    lower.includes("car") ||
    lower.includes("auto") ||
    lower.includes("motor")
  ) {
    return <Car className={cn(iconClassName, "text-blue-600")} />;
  }
  if (lower.includes("home") || lower.includes("hous") || lower.includes("mortgage")) {
    return <Home className={cn(iconClassName, "text-teal-700")} />;
  }
  if (
    lower.includes("phone") ||
    lower.includes("consumer") ||
    lower.includes("durable") ||
    lower.includes("gadget") ||
    lower.includes("laptop") ||
    lower.includes("mobile") ||
    lower.includes("electronics")
  ) {
    return <Smartphone className={cn(iconClassName, "text-purple-600")} />;
  }
  if (lower.includes("edu") || lower.includes("grad") || lower.includes("student") || lower.includes("school")) {
    return <GraduationCap className={cn(iconClassName, "text-amber-600")} />;
  }
  if (lower.includes("person")) {
    return <User className={cn(iconClassName, "text-pink-600")} />;
  }
  if (lower.includes("gold") || lower.includes("jewel")) {
    return <Coins className={cn(iconClassName, "text-amber-600")} />;
  }
  if (lower.includes("business") || lower.includes("commercial") || lower.includes("msme") || lower.includes("enterprise")) {
    return <Briefcase className={cn(iconClassName, "text-emerald-600")} />;
  }
  // Default / Other
  return <CreditCard className={cn(iconClassName, "text-slate-600")} />;
}

/**
 * Centralized category background class resolver
 */
export function getCategoryBgClass(categoryName: string): string {
  const lower = (categoryName || "").toLowerCase();

  if (lower.includes("bike") || lower.includes("two wheeler")) {
    return "bg-emerald-50 border-emerald-100 text-emerald-600";
  }
  if (
    lower.includes("vehicle") ||
    lower.includes("car") ||
    lower.includes("auto") ||
    lower.includes("motor")
  ) {
    return "bg-blue-50 border-blue-100 text-blue-600";
  }
  if (lower.includes("home") || lower.includes("hous") || lower.includes("mortgage")) {
    return "bg-teal-50 border-teal-100 text-teal-700";
  }
  if (
    lower.includes("phone") ||
    lower.includes("consumer") ||
    lower.includes("durable") ||
    lower.includes("gadget") ||
    lower.includes("laptop") ||
    lower.includes("mobile") ||
    lower.includes("electronics")
  ) {
    return "bg-purple-50 border-purple-100 text-purple-600";
  }
  if (lower.includes("edu") || lower.includes("grad") || lower.includes("student") || lower.includes("school")) {
    return "bg-amber-50 border-amber-100 text-amber-600";
  }
  if (lower.includes("person")) {
    return "bg-pink-50 border-pink-100 text-pink-600";
  }
  if (lower.includes("gold") || lower.includes("jewel")) {
    return "bg-amber-50 border-amber-200 text-amber-600";
  }
  if (lower.includes("business") || lower.includes("commercial") || lower.includes("msme") || lower.includes("enterprise")) {
    return "bg-emerald-50 border-emerald-100 text-emerald-600";
  }
  // Default / Other
  return "bg-slate-100 border-slate-200 text-slate-600";
}

export interface CategoryVisualTheme {
  imageUrl: string;
  isPhoto: boolean;
  heroGradient: string;
  thumbGradient: string;
  accentBorder: string;
  rimColor: string;
  shortLabel: string;
}

/**
 * Unified Category Photo + Gradient Registry for 3D Carousel & Active Loans cards.
 */
export function getCategoryVisualTheme(
  categoryName: string,
  loanName?: string
): CategoryVisualTheme {
  const catLower = (categoryName || "").toLowerCase();
  const titleLower = (loanName || "").toLowerCase();
  const combined = `${titleLower} ${catLower}`;

  if (
    titleLower.includes("bike") ||
    titleLower.includes("two wheeler") ||
    titleLower.includes("scooter") ||
    titleLower.includes("motorcycle") ||
    catLower.includes("bike")
  ) {
    return {
      imageUrl: "/images/emi-categories/vehicle-bike.webp",
      isPhoto: false,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #ECFFF4 52%, #CCF7DE 100%)",
      thumbGradient: "linear-gradient(145deg, #E3FFEF 0%, #F4FFF9 100%)",
      accentBorder: "border-emerald-200/80",
      rimColor: "#14D46E",
      shortLabel: "Two Wheeler",
    };
  }

  if (
    titleLower.includes("laptop") ||
    titleLower.includes("macbook") ||
    titleLower.includes("iphone") ||
    titleLower.includes("phone") ||
    titleLower.includes("gadget") ||
    catLower.includes("consumer") ||
    catLower.includes("durable") ||
    catLower.includes("gadget") ||
    catLower.includes("electronics")
  ) {
    return {
      imageUrl: "/images/emi-categories/consumer-durable.webp",
      isPhoto: true,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F3EEFF 52%, #E2D6FF 100%)",
      thumbGradient: "linear-gradient(145deg, #EFEAFF 0%, #F8F6FF 100%)",
      accentBorder: "border-violet-200/80",
      rimColor: "#7A5AF8",
      shortLabel: "Laptop / Gadget",
    };
  }

  if (
    catLower.includes("home") ||
    catLower.includes("hous") ||
    catLower.includes("mortgage") ||
    titleLower.includes("home loan")
  ) {
    return {
      imageUrl: "/images/emi-categories/home-loan.webp",
      isPhoto: false,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EAF7FF 52%, #C7E9FF 100%)",
      thumbGradient: "linear-gradient(145deg, #E2F4FF 0%, #F5FAFF 100%)",
      accentBorder: "border-sky-200/80",
      rimColor: "#28A3EA",
      shortLabel: "Home Loan",
    };
  }

  if (
    catLower.includes("vehicle") ||
    catLower.includes("car") ||
    catLower.includes("auto") ||
    catLower.includes("motor")
  ) {
    return {
      imageUrl: "/images/emi-categories/vehicle-car.webp",
      isPhoto: true,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #EBFFF4 52%, #CCF9DF 100%)",
      thumbGradient: "linear-gradient(145deg, #E4FFF1 0%, #F5FFFA 100%)",
      accentBorder: "border-emerald-200/80",
      rimColor: "#18DF70",
      shortLabel: "Vehicle Loan",
    };
  }

  if (
    combined.includes("edu") ||
    combined.includes("grad") ||
    combined.includes("student") ||
    combined.includes("school")
  ) {
    return {
      imageUrl: "/images/emi-categories/education-loan.webp",
      isPhoto: false,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF7E0 52%, #FDE7B0 100%)",
      thumbGradient: "linear-gradient(145deg, #FEF4D6 0%, #FFFDF5 100%)",
      accentBorder: "border-amber-200/80",
      rimColor: "#F59E0B",
      shortLabel: "Education Loan",
    };
  }

  if (combined.includes("gold") || combined.includes("jewel")) {
    return {
      imageUrl: "/images/emi-categories/gold-loan.webp",
      isPhoto: false,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FEF6D8 52%, #FDE49B 100%)",
      thumbGradient: "linear-gradient(145deg, #FEF3C7 0%, #FFFBEB 100%)",
      accentBorder: "border-amber-300/80",
      rimColor: "#EAB308",
      shortLabel: "Gold Loan",
    };
  }

  if (
    combined.includes("business") ||
    combined.includes("commercial") ||
    combined.includes("msme") ||
    combined.includes("enterprise")
  ) {
   return {
  imageUrl: "/images/emi-categories/business-loan.webp",
  isPhoto: false,

  heroGradient:
    "linear-gradient(175deg, #FFFFFF 8%, #E0F7FF 52%, #BAE6FD 100%)",

  thumbGradient:
    "linear-gradient(145deg, #E0F2FE 0%, #F0F9FF 100%)",

  accentBorder: "border-sky-200/80",

  rimColor: "#0EA5E9",

  shortLabel: "Business Loan",
};
  }

  if (catLower.includes("person") || titleLower.includes("personal")) {
    return {
      imageUrl: "/images/emi-categories/personal-loan.webp",
      isPhoto: false,
      heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #FFF0F6 52%, #FFD6E8 100%)",
      thumbGradient: "linear-gradient(145deg, #FFECF4 0%, #FFF7FA 100%)",
      accentBorder: "border-pink-200/80",
      rimColor: "#EC4899",
      shortLabel: "Personal Loan",
    };
  }

  return {
    imageUrl: "/images/emi-categories/other-loan.webp",
    isPhoto: false,
    heroGradient: "linear-gradient(175deg, #FFFFFF 8%, #F1F5F9 52%, #DCE4EF 100%)",
    thumbGradient: "linear-gradient(145deg, #E8EEF5 0%, #F8FAFC 100%)",
    accentBorder: "border-slate-200/80",
    rimColor: "#64748B",
    shortLabel: "EMI Loan",
  };
}
