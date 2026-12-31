"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { AiScanProgressBar } from "@/components/common/AiScanProgressBar";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Clock, AlertTriangle, AlertCircle } from "lucide-react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Upload,
  Camera,
  Image as ImageIcon,
  RefreshCw,
  X,
  Sparkles,
  History,
  Minus,
  Plus,
} from "@/components/icons/SolarIcons";
import { useAuth } from "@/modules/authentication/AuthContext";
import { getCurrencySymbol } from "@/lib/currencyTimezoneData";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { cn } from "@/lib/utils";
import { emiService, type EmiListItem } from "@/services/emiService";
import { detectedEventService } from "@/services/detectedEventService";
import {
  omniParser,
  buildDraftFromExtractedEvent,
  readScannedEmiDraft,
  clearScannedEmiDraft,
  findDuplicateExistingEmi,
  type ScannedEmiDraft,
} from "@/lib/omniParser";
import { NewEmiSkeleton } from "@/components/emis/NewEmiSkeleton";
import { formatAmount } from "@/lib/formatters";
import { toLocalIsoDateString } from "@/lib/subscriptionBrands";
import { BankSelector } from "@/components/ui/BankSelector";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { TenureInput } from "@/components/ui/TenureInput";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAppNavigation } from "@/context/NavigationContext";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import { ReminderTimePickerPanel } from "@/components/common/ReminderTimePickerPanel";
import {
  GROUP_FEATURE_CONFIG,
  mergeGroupFeature,
  normalizeGroupFeatures,
  splitFamiliesByFeature,
} from "@/lib/groupFeatures";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { PAYMENT_METHOD_OPTIONS } from "@/lib/categoryConfig";
import { familyService, type FamilySummary } from "@/services/familyService";
import { CreateGroupModal } from "@/components/groups/CreateJoinGroupModals";
import { MyVelloSuccessOverlay } from "@/components/common/MyVelloSuccessOverlay";
import type { Emi, EmiFamilySummary, EmiSchedule } from "@/types";

const CameraScannerModal = dynamic(
  () => import("@/components/capture/CameraScannerModal").then((mod) => mod.CameraScannerModal),
  { ssr: false }
);

interface LoanTypeCardItem {
  value: string;
  shortLabel: string;
  imageUrl: string;
  gradient: string;
  rimBorder: string;
  isPhoto?: boolean;
}

const LOAN_TYPE_CARDS: LoanTypeCardItem[] = [
  {
    value: "Home Loan",
    shortLabel: "Home",
    imageUrl: "/images/emi-categories/home-loan.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #EAF7FF 52%, #C7E9FF 100%)",
    rimBorder: "rgba(40, 163, 234, 0.24)",
  },
  {
    value: "Vehicle Loan",
    shortLabel: "Vehicle",
    imageUrl: "/images/emi-categories/vehicle-car.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #EBFFF4 52%, #CCF9DF 100%)",
    rimBorder: "rgba(24, 223, 112, 0.24)",
    isPhoto: true,
  },
  {
    value: "Personal Loan",
    shortLabel: "Personal",
    imageUrl: "/images/emi-categories/personal-loan.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #FFF0F6 52%, #FFD6E8 100%)",
    rimBorder: "rgba(236, 72, 153, 0.24)",
  },
  {
    value: "Education Loan",
    shortLabel: "Education",
    imageUrl: "/images/emi-categories/education-loan.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #FFF7E0 52%, #FDE7B0 100%)",
    rimBorder: "rgba(245, 158, 11, 0.24)",
  },
  {
    value: "Consumer Durable",
    shortLabel: "Durable /..",
    imageUrl: "/images/emi-categories/consumer-durable.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #F3EEFF 52%, #E2D6FF 100%)",
    rimBorder: "rgba(122, 90, 248, 0.24)",
    isPhoto: true,
  },
  {
    value: "Gold Loan",
    shortLabel: "Gold",
    imageUrl: "/images/emi-categories/gold-loan.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #FEF6D8 52%, #FDE49B 100%)",
    rimBorder: "rgba(234, 179, 8, 0.24)",
  },
  {
    value: "Business Loan",
    shortLabel: "Business",
    imageUrl: "/images/emi-categories/business-loan.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #E0F7FF 52%, #BAE6FD 100%)",
    rimBorder: "rgba(14, 165, 233, 0.24)",
  },
  {
    value: "Other",
    shortLabel: "Other",
    imageUrl: "/images/emi-categories/other-loan.webp",
    gradient: "linear-gradient(180deg, #FFFFFF 8%, #F1F5F9 52%, #DCE4EF 100%)",
    rimBorder: "rgba(100, 116, 139, 0.22)",
  },
];

const standardRatesByCategory: Record<string, number> = {
  "Home Loan": 8.5,
  "Vehicle Loan": 8.85,
  "Personal Loan": 11.5,
  "Education Loan": 9.25,
  "Consumer Durable": 0.0,
  "Gold Loan": 9.0,
  "Business Loan": 12.0,
  Other: 10.0,
};

const QUICK_DUE_DAYS = ["5", "10", "15", "20", "25", "30"];

// Standard banking reducing-balance amortization formula
function calculateEmi(principal: number, annualRate: number, tenureMonths: number): number {
  if (!principal || principal <= 0 || !tenureMonths || tenureMonths <= 0) return 0;
  if (!annualRate || annualRate <= 0) {
    return Math.round(principal / tenureMonths);
  }
  const monthlyRate = annualRate / (12 * 100);
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const emi = (principal * monthlyRate * factor) / (factor - 1);
  return Math.round(emi);
}

// Local-timezone-safe YYYY-MM-DD helper
function getLocalTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

// Predict next monthly due date based on start date and chosen due day (no UTC shift)
function getNextDueDate(startDateStr: string, dueDayNum: number): string {
  try {
    const parts = (startDateStr || getLocalTodayIso()).split("-").map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return "";
    let year = parts[0];
    let month = parts[1] + 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    const daysInMonth = new Date(year, month, 0).getDate();
    const safeDay = Math.min(Math.max(1, dueDayNum || parts[2] || 10), daysInMonth);
    return `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

function extractDayFromIsoDate(isoDate?: string): string {
  if (!isoDate) return "";
  const dayNum = parseInt(isoDate.split("-")[2] || "", 10);
  if (!Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
    return String(dayNum);
  }
  return "";
}

function getDayOrdinalSuffix(dayStr: string | number): string {
  const n = parseInt(String(dayStr), 10);
  if (Number.isNaN(n)) return "th";
  if (n >= 11 && n <= 13) return "th";
  switch (n % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

function toCleanNumberString(val: string | number | null | undefined): string {
  if (val === null || val === undefined || val === "") return "";
  const num = Number(val);
  if (Number.isNaN(num)) return "";
  return String(num);
}

interface PreviewBreakdownBodyProps {
  compact?: boolean;
  sheetMode?: boolean;
  currency: string;
  currencySymbol: string;
  activeEmiNum: number;
  hasBrokenPeriod: boolean;
  firstMonthEmi: number;
  tenureNum: number;
  loanMode: "new" | "running";
  paidCountNum: number;
  runningProgressPct: number;
  remainingMonths: number;
  principalPct: number;
  interestPct: number;
  totalPayable: number;
  principalNum: number;
  feeNum: number;
  isFeeFinanced: boolean;
  effectivePrincipal: number;
  netDisbursedAmount: number;
  estimatedRemainingPrincipal: number;
  totalInterest: number;
  totalCostOfLoan: number;
  loanStartDate: string;
  firstEmiDate: string;
  maturityDateStr: string;
  reminderEnabled: boolean;
  reminderTime: string;
  isUsingDefaultReminderTime?: boolean;
}

function PreviewBreakdownBody({
  compact = false,
  sheetMode = false,
  currency,
  currencySymbol,
  activeEmiNum,
  hasBrokenPeriod,
  firstMonthEmi,
  tenureNum,
  loanMode,
  paidCountNum,
  runningProgressPct,
  remainingMonths,
  principalPct,
  interestPct,
  totalPayable,
  principalNum,
  feeNum,
  isFeeFinanced,
  effectivePrincipal,
  netDisbursedAmount,
  estimatedRemainingPrincipal,
  totalInterest,
  totalCostOfLoan,
  loanStartDate,
  firstEmiDate,
  maturityDateStr,
  reminderEnabled,
  reminderTime,
  isUsingDefaultReminderTime = false,
}: PreviewBreakdownBodyProps) {
  return (
    <>
      {/* Big Monthly EMI Display */}
      <div
        className={cn(
          "p-4 border text-center",
          sheetMode
            ? "bg-white border-[#D1FAE5] rounded-[18px]"
            : cn(
                "bg-gradient-to-b from-[#ECFDF5] to-[#F4FBF7] border-[#D1FAE5]",
                compact ? "rounded-xl" : "rounded-2xl"
              )
        )}
      >
        <span className="text-[10px] font-extrabold text-[#1B5E3A] block uppercase tracking-wider">
          Monthly Instalment
        </span>
        <div
          className={cn(
            "font-black text-[#02361B] tracking-tight mt-1",
            compact ? "text-[26px]" : "text-3xl"
          )}
        >
          {activeEmiNum > 0
            ? `${currencySymbol}${formatAmount(activeEmiNum, currency)}`
            : `${currencySymbol}0`}
        </div>
        {hasBrokenPeriod && tenureNum > 1 ? (
          <div className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#025E31] border border-[#A7F3D0]">
            1st Month: {currencySymbol}
            {formatAmount(firstMonthEmi, currency)} &bull; then {currencySymbol}
            {formatAmount(activeEmiNum, currency)}/mo
          </div>
        ) : (
          <span className="text-[11px] font-semibold text-[#5A7D6B] block mt-0.5">
            {tenureNum > 0
              ? `for ${tenureNum} consecutive months`
              : "Enter loan amount & tenure"}
          </span>
        )}
      </div>

      {/* Running Loan Progress */}
      {loanMode === "running" && (
        <div
          className={cn(
            "p-3 rounded-2xl border space-y-1.5",
            sheetMode
              ? "bg-white border-[#D1FAE5]"
              : "bg-[#ECFDF5]/70 border-[#A7F3D0]/80"
          )}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#02361B] flex items-center gap-1">
              <History className="w-3 h-3 text-[#0B8F3B]" />
              Completed EMIs
            </span>
            <span className="text-[#025E31]">
              {paidCountNum} of {tenureNum || 0} ({runningProgressPct}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#D1FAE5] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1C9E30] to-[#005E35] rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, runningProgressPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10.5px] text-[#1B5E3A] font-bold pt-0.5">
            <span>{remainingMonths} EMIs remaining</span>
            <span>Next due: #{paidCountNum + 1}</span>
          </div>
        </div>
      )}

      {/* Visual Principal vs Interest Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-[#1B5E3A] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0B8F3B] inline-block" />
            Principal: {principalPct}%
          </span>
          <span className="text-[#0D9488] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-teal-500 inline-block" />
            Interest: {interestPct}%
          </span>
        </div>

        <div className="w-full h-2 bg-[#D1FAE5] rounded-full overflow-hidden flex">
          {totalPayable > 0 ? (
            <>
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-700 transition-all duration-500 ease-out"
                style={{ width: `${principalPct}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500 ease-out"
                style={{ width: `${interestPct}%` }}
              />
            </>
          ) : (
            <div className="h-full bg-[#D1FAE5] w-full rounded-full" />
          )}
        </div>
      </div>

      {/* Summary Breakdown Rows */}
      <div
        className={cn(
          "divide-y divide-[#E6F6EE] text-xs",
          sheetMode && "bg-white rounded-[18px] border border-[#D1FAE5] px-3.5"
        )}
      >
        <div className="py-2.5 flex items-center justify-between">
          <span className="text-[#5A7D6B] font-semibold">Sanctioned Principal</span>
          <span className="font-bold text-[#02361B]">
            {principalNum > 0
              ? `${currencySymbol}${formatAmount(principalNum, currency)}`
              : `${currencySymbol}0`}
          </span>
        </div>

        {feeNum > 0 && (
          <>
            <div
              className={cn(
                "py-2.5 flex items-center justify-between",
                !compact && !sheetMode && "bg-[#F4FBF7] -mx-2 px-2 rounded"
              )}
            >
              <span className="text-[#5A7D6B] font-semibold">Processing Fee</span>
              <div className="text-right">
                <span className="font-bold text-[#02361B] block">
                  {currencySymbol}
                  {formatAmount(feeNum, currency)}
                </span>
                <span className="text-[10px] text-[#025E31] font-semibold block">
                  {isFeeFinanced ? "Financed into EMIs" : "Deducted upfront"}
                </span>
              </div>
            </div>

            {(!compact || sheetMode) && (
              <div
                className={cn(
                  "py-2.5 flex items-center justify-between",
                  !sheetMode && "bg-[#ECFDF5]/60 -mx-2 px-2 rounded"
                )}
              >
                <span className="text-[#1B5E3A] font-semibold">
                  {isFeeFinanced ? "Total Financed Loan" : "Net Disbursed to Account"}
                </span>
                <span className="font-extrabold text-[#025E31]">
                  {currencySymbol}
                  {formatAmount(
                    isFeeFinanced ? effectivePrincipal : netDisbursedAmount,
                    currency
                  )}
                </span>
              </div>
            )}
          </>
        )}

        {loanMode === "running" && paidCountNum > 0 && (
          <div
            className={cn(
              "py-2.5 flex items-center justify-between",
              !compact && !sheetMode && "bg-[#ECFDF5]/60 -mx-2 px-2 rounded"
            )}
          >
            <span className="text-[#1B5E3A] font-semibold">Est. Remaining Principal</span>
            <span className="font-extrabold text-[#025E31]">
              {currencySymbol}
              {formatAmount(estimatedRemainingPrincipal, currency)}
            </span>
          </div>
        )}

        <div className="py-2.5 flex items-center justify-between">
          <span className="text-[#5A7D6B] font-semibold">Total Interest</span>
          <span className="font-bold text-[#0D9488]">
            {totalInterest > 0
              ? `+${currencySymbol}${formatAmount(totalInterest, currency)}`
              : `${currencySymbol}0`}
          </span>
        </div>

        <div className="py-2.5 flex items-center justify-between">
          <span className="text-[#5A7D6B] font-semibold">Total Cost of Loan</span>
          <span className="font-extrabold text-[#02361B]">
            {totalCostOfLoan > 0
              ? `${currencySymbol}${formatAmount(totalCostOfLoan, currency)}`
              : `${currencySymbol}0`}
          </span>
        </div>

        {(!compact || sheetMode) && (
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-[#5A7D6B] font-semibold">
              {loanMode === "running" ? "Initial Start Date" : "First Due Date"}
            </span>
            <span className="font-bold text-[#02361B]">
              {loanMode === "running" ? loanStartDate || "—" : firstEmiDate || "—"}
            </span>
          </div>
        )}

        <div className="py-2.5 flex items-center justify-between">
          <span className="text-[#5A7D6B] font-semibold">Payoff / Maturity</span>
          <span className="font-bold text-[#0B8F3B]">
            {tenureNum > 0 ? maturityDateStr : "—"}
          </span>
        </div>

        {(!compact || sheetMode) && (
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-[#5A7D6B] font-semibold">Reminder Alerts</span>
            <span
              className={cn(
                "font-bold",
                reminderEnabled ? "text-[#0B8F3B]" : "text-[#5A7D6B]"
              )}
            >
              {!reminderEnabled
                ? "Off"
                : isUsingDefaultReminderTime
                ? `On • ${formatReminderTimeDisplay(reminderTime)}`
                : `On • ${formatReminderTimeDisplay(reminderTime)}`}
            </span>
          </div>
        )}
      </div>
    </>
  );
}

export interface EmiFormWizardProps {
  /** When set to a valid loan ID, runs the wizard in pre-filled "Edit EMI" mode. */
  editLoanId?: number;
}

/**
 * Shared 4-step popup wizard used for both "Add New EMI" and "Edit EMI".
 */
export function EmiFormWizard({ editLoanId }: EmiFormWizardProps) {
  const isEditMode = Boolean(editLoanId && !Number.isNaN(editLoanId) && editLoanId > 0);
  const backHref = isEditMode ? `/emis/${editLoanId}` : "/emis";

  const router = useRouter();
  const { goBack } = useAppNavigation();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { families: allFamilies, activeWorkspace, isLoading: isWorkspaceLoading, refreshWorkspaces } = useWorkspace();
  const { scoped: families, enableableOther: otherOwnedFamilies } = useMemo(
    () => splitFamiliesByFeature(allFamilies, "emi"),
    [allFamilies]
  );

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [autoCalculateEmi, setAutoCalculateEmi] = useState(!isEditMode);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);
  const [successOverlay, setSuccessOverlay] = useState<{
    headline: string;
    subtitle: string;
    caption: string;
    redirectTo: string;
  } | null>(null);

  // Edit pre-fill loading & fallback family info
  const [isEditLoading, setIsEditLoading] = useState<boolean>(isEditMode);
  const [editLoadError, setEditLoadError] = useState<string | null>(null);
  const [loadedFamilySummary, setLoadedFamilySummary] = useState<EmiFamilySummary | null>(null);

  // On-Device Scan -> Wizard Pre-fill State
  const wizardScanInputRef = useRef<HTMLInputElement>(null);
  const skipFirstEmiAutoSyncRef = useRef(false);
  const skipNextAutoEmiSyncRef = useRef(false);
  const [linkedDiscoveryId, setLinkedDiscoveryId] = useState<number | null>(null);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [scanEngine, setScanEngine] = useState<"gemini_vision" | "local_ocr" | null>(null);
  const [mixedConflictReason, setMixedConflictReason] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [existingEmis, setExistingEmis] = useState<EmiListItem[]>([]);
  const [allowDuplicateAnyway, setAllowDuplicateAnyway] = useState(false);

  // Step 3 Due Day Presets popover
  const [isDueDayPresetsOpen, setIsDueDayPresetsOpen] = useState(false);
  const dueDayPopoverRef = useRef<HTMLDivElement>(null);

  // Step 4 dropdowns & time picker
  const [isPaymentMenuOpen, setIsPaymentMenuOpen] = useState(false);
  const paymentMenuRef = useRef<HTMLDivElement>(null);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const [hasSelectedVault, setHasSelectedVault] = useState(true);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [showOtherGroups, setShowOtherGroups] = useState(false);
  const [enablingFamilyId, setEnablingFamilyId] = useState<number | null>(null);
  const [groupActionError, setGroupActionError] = useState<string | null>(null);
  const hasAppliedInitialScanRef = useRef(false);
  const [isReminderTimeOpen, setIsReminderTimeOpen] = useState(false);
  const [isUsingDefaultReminderTime, setIsUsingDefaultReminderTime] = useState(!isEditMode);
  const reminderTimeRef = useRef<HTMLDivElement>(null);

  const userDefaultReminderTime = useMemo(() => {
    return (
      normalizeReminderTime(user?.notification_preferences?.default_reminder_time) ||
      DEFAULT_REMINDER_TIME
    );
  }, [user?.notification_preferences?.default_reminder_time]);

  const isColdLoading = (isAuthLoading || isWorkspaceLoading) && !user;
  const vaultCurrency = user?.preferred_currency || "INR";

  const [hasBrokenPeriod, setHasBrokenPeriod] = useState(false);
  const [customDayInput, setCustomDayInput] = useState("");
  const [isDueDayManual, setIsDueDayManual] = useState(isEditMode);
  const [isEditingDueDayInline, setIsEditingDueDayInline] = useState(false);
  const [inlineDueDayDraft, setInlineDueDayDraft] = useState("");
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  const todayStr = useMemo(() => getLocalTodayIso(), []);
  const defaultFirstEmiDate = useMemo(
    () => getNextDueDate(todayStr, new Date().getDate()),
    [todayStr]
  );

  // Form State
  const [formData, setFormData] = useState({
    loanName: "",
    loanCategory: "",
    bankName: "",
    loanReference: "",
    description: "",
    ownershipType: "personal" as "personal" | "family_shared",
    familyId: null as number | null,
    // Step 2: Financials
    originalAmount: "",
    tenureMonths: "",
    interestRate: "",
    emiAmount: "",
    processingFee: "",
    processingFeeType: "deducted" as "deducted" | "financed",
    firstEmiAmount: "",
    firstEmiType: "bpi" as "bpi" | "reamortize",
    currency: vaultCurrency,
    // Step 3: Schedule
    loanStartDate: todayStr,
    firstEmiDate: defaultFirstEmiDate,
    dueDay: extractDayFromIsoDate(defaultFirstEmiDate),
    paidEmisCount: "0",
    // Step 4: Preferences
    paymentMethod: "",
    autoDebitEnabled: false,
    debitBankName: "",
    debitAccountNumber: "",
    reminder7Days: true,
    reminder3Days: true,
    reminder1Day: true,
    reminderDueDate: true,
    reminderTime: userDefaultReminderTime,
  });

  useEffect(() => {
    if (isUsingDefaultReminderTime) {
      setFormData((prev) =>
        prev.reminderTime === userDefaultReminderTime
          ? prev
          : { ...prev, reminderTime: userDefaultReminderTime }
      );
    }
  }, [isUsingDefaultReminderTime, userDefaultReminderTime]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stepParam = parseInt(new URLSearchParams(window.location.search).get("step") || "", 10);
    if (stepParam >= 1 && stepParam <= 4) {
      setCurrentStep(stepParam);
    }
  }, []);

  const [isCustomLoanName, setIsCustomLoanName] = useState(isEditMode);

  const activeCurrency = formData.currency || vaultCurrency;
  const activeCurrencySymbol = useMemo(() => getCurrencySymbol(activeCurrency), [activeCurrency]);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      goBack({ fallback: backHref });
      return;
    }
    setIsPopupExiting(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:popup_closing"));
    }
    setTimeout(() => {
      goBack({ fallback: backHref });
    }, 200);
  }, [isPopupExiting, goBack, backHref]);

  // Fetch existing EMIs (create duplicate detection) OR load target loan in Edit mode
  useEffect(() => {
    if (isAuthLoading || !user) return;
    let cancelled = false;
    router.prefetch(backHref);

    if (isEditMode && editLoanId) {
      setIsEditLoading(true);
      setEditLoadError(null);
      emiService
        .getEmi(editLoanId)
        .then((data: Emi & { schedules: EmiSchedule[]; family?: EmiFamilySummary | null }) => {
          if (cancelled) return;

          // Arm guards before populating formData so auto-sync hooks preserve stored DB values
          skipFirstEmiAutoSyncRef.current = true;
          setIsCustomLoanName(true);
          setIsDueDayManual(true);
          setHasSelectedVault(true);
          setLoadedFamilySummary(data.family ?? null);

          const schedules = data.schedules || [];
          const paidCount = schedules.filter((s) => s.status === "paid").length;

          const startIso = toLocalIsoDateString(data.loan_start_date, todayStr);
          const firstDueIso = toLocalIsoDateString(data.first_emi_date, defaultFirstEmiDate);
          const resolvedDueDay =
            data.due_day != null
              ? String(data.due_day)
              : extractDayFromIsoDate(firstDueIso) || "10";
          setCustomDayInput(QUICK_DUE_DAYS.includes(resolvedDueDay) ? "" : resolvedDueDay);

          const rawPrincipal = Number(data.original_loan_amount) || 0;
          const rawFee = Number(data.processing_fee) || 0;
          const feeType =
            (data.processing_fee_type as "deducted" | "financed") || "deducted";
          const effPrincipal = feeType === "financed" ? rawPrincipal + rawFee : rawPrincipal;
          const rawRate =
            data.interest_rate !== null &&
            data.interest_rate !== undefined &&
            data.interest_rate !== ""
              ? Number(data.interest_rate)
              : 0;
          const rawTenure = Number(data.loan_tenure_months || data.total_emis) || 0;
          const rawEmi = Number(data.emi_amount) || 0;

          const rawFirstEmi = Number(data.first_emi_amount) || 0;
          const broken = rawFirstEmi > 0 && Math.abs(rawFirstEmi - rawEmi) > 0.01;
          setHasBrokenPeriod(broken);

          // Enable auto-calculation only when stored EMI matches the standard formula
          const expectedFormulaEmi = calculateEmi(effPrincipal, rawRate, rawTenure);
          if (rawEmi > 0 && Math.abs(expectedFormulaEmi - rawEmi) < 0.5 && !broken) {
            setAutoCalculateEmi(true);
          } else {
            skipNextAutoEmiSyncRef.current = true;
            setAutoCalculateEmi(false);
          }

          const reminderDays = Array.isArray(data.reminder_days_before)
            ? data.reminder_days_before
            : null;
          const remEnabled = data.reminder_enabled !== false;
          const storedReminderTime = normalizeReminderTime(data.reminder_time);
          setIsUsingDefaultReminderTime(!storedReminderTime);

          setFormData({
            loanName: data.loan_name || "",
            loanCategory: data.loan_category || "Other",
            bankName: data.lender_name || "",
            loanReference: data.loan_reference || "",
            description: data.description || "",
            ownershipType: (data.ownership_type as "personal" | "family_shared") || "personal",
            familyId: data.family_id || data.family?.id || null,
            originalAmount: rawPrincipal > 0 ? toCleanNumberString(data.original_loan_amount) : "",
            tenureMonths: rawTenure > 0 ? String(rawTenure) : "",
            interestRate:
              data.interest_rate !== null &&
              data.interest_rate !== undefined &&
              data.interest_rate !== ""
                ? toCleanNumberString(data.interest_rate)
                : "",
            emiAmount: rawEmi > 0 ? toCleanNumberString(data.emi_amount) : "",
            processingFee: rawFee > 0 ? toCleanNumberString(data.processing_fee) : "",
            processingFeeType: feeType,
            firstEmiAmount: broken ? toCleanNumberString(data.first_emi_amount) : "",
            firstEmiType: (data.first_emi_type as "bpi" | "reamortize") || "bpi",
            currency: data.currency || vaultCurrency,
            loanStartDate: startIso,
            firstEmiDate: firstDueIso,
            dueDay: resolvedDueDay,
            paidEmisCount: String(paidCount),
            paymentMethod: data.payment_method || "Auto Debit",
            autoDebitEnabled: (data.payment_method || "Auto Debit") === "Auto Debit",
            debitBankName: data.debit_bank_name || "",
            debitAccountNumber: data.debit_account_number || "",
            reminder7Days: remEnabled ? (reminderDays ? reminderDays.includes(7) : true) : false,
            reminder3Days: remEnabled ? (reminderDays ? reminderDays.includes(3) : true) : false,
            reminder1Day: remEnabled ? (reminderDays ? reminderDays.includes(1) : true) : false,
            reminderDueDate: remEnabled ? (reminderDays ? reminderDays.includes(0) : true) : false,
            reminderTime: storedReminderTime || DEFAULT_REMINDER_TIME,
          });
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          const apiErr = err as { response?: { data?: { message?: string } } };
          setEditLoadError(
            apiErr?.response?.data?.message ||
              "Unable to load EMI details for editing. You may not have edit permission."
          );
        })
        .finally(() => {
          if (!cancelled) setIsEditLoading(false);
        });
    } else {
      emiService
        .getEmis({ family_id: "all" })
        .then((res) => {
          if (!cancelled) setExistingEmis(res.emis || []);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, user, router, isEditMode, editLoanId, backHref, todayStr, defaultFirstEmiDate, vaultCurrency]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPaymentMenuOpen) {
          setIsPaymentMenuOpen(false);
          return;
        }
        if (isShareMenuOpen) {
          setIsShareMenuOpen(false);
          setShowOtherGroups(false);
          return;
        }
        if (isDueDayPresetsOpen) {
          setIsDueDayPresetsOpen(false);
          return;
        }
        if (isReminderTimeOpen) {
          setIsReminderTimeOpen(false);
          return;
        }
        if (isMobilePreviewOpen) {
          setIsMobilePreviewOpen(false);
          return;
        }
        if (isCreateGroupOpen) {
          setIsCreateGroupOpen(false);
          return;
        }
        if (!isCameraScannerOpen) {
          handleClosePopup();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleClosePopup,
    isPaymentMenuOpen,
    isShareMenuOpen,
    isDueDayPresetsOpen,
    isReminderTimeOpen,
    isMobilePreviewOpen,
    isCreateGroupOpen,
    isCameraScannerOpen,
  ]);

  // Outside-click handlers for popovers
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dueDayPopoverRef.current && !dueDayPopoverRef.current.contains(e.target as Node)) {
        setIsDueDayPresetsOpen(false);
      }
      if (paymentMenuRef.current && !paymentMenuRef.current.contains(e.target as Node)) {
        setIsPaymentMenuOpen(false);
      }
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setIsShareMenuOpen(false);
        setShowOtherGroups(false);
      }
      if (reminderTimeRef.current && !reminderTimeRef.current.contains(e.target as Node)) {
        setIsReminderTimeOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const selectedFamily = useMemo((): FamilySummary | null => {
    if (!formData.familyId) return null;
    const match = families.find((f) => f.id === formData.familyId);
    if (match) return match;
    if (loadedFamilySummary && loadedFamilySummary.id === formData.familyId) {
      return {
        id: loadedFamilySummary.id,
        name: loadedFamilySummary.name,
        members_count: loadedFamilySummary.members?.length || 1,
        members_preview: loadedFamilySummary.members?.slice(0, 4).map((m) => ({
          id: m.user?.id || m.user_id,
          name: m.user?.name || "Member",
          profile_photo: m.user?.profile_photo || null,
        })),
      } as FamilySummary;
    }
    return null;
  }, [families, formData.familyId, loadedFamilySummary]);

  const selectedCategoryCard = useMemo(() => {
    return LOAN_TYPE_CARDS.find((c) => c.value === formData.loanCategory) || null;
  }, [formData.loanCategory]);

  // Keep form currency aligned with user's vault baseline during creation
  useEffect(() => {
    if (!isEditMode && user?.preferred_currency) {
      setFormData((prev) =>
        prev.currency === user.preferred_currency ? prev : { ...prev, currency: user.preferred_currency }
      );
    }
  }, [isEditMode, user?.preferred_currency]);

  // Auto-name helper when Bank or Category changes (if user hasn't manually edited Loan Name)
  useEffect(() => {
    if (!isCustomLoanName && formData.bankName) {
      const catPart = formData.loanCategory || "Loan";
      const autoName = `${formData.bankName} ${catPart}`;
      setFormData((prev) => (prev.loanName === autoName ? prev : { ...prev, loanName: autoName }));
    }
  }, [formData.bankName, formData.loanCategory, isCustomLoanName]);

  // Update firstEmiDate automatically when loanStartDate or dueDay changes
  useEffect(() => {
    if (skipFirstEmiAutoSyncRef.current) {
      skipFirstEmiAutoSyncRef.current = false;
      return;
    }
    if (!formData.loanStartDate) return;
    const fallbackDay = parseInt(formData.loanStartDate.split("-")[2] || "10", 10) || 10;
    const dueDayNum = parseInt(formData.dueDay, 10) || fallbackDay;
    const nextDue = getNextDueDate(formData.loanStartDate, dueDayNum);
    if (nextDue) {
      setFormData((prev) => (prev.firstEmiDate === nextDue ? prev : { ...prev, firstEmiDate: nextDue }));
    }
  }, [formData.loanStartDate, formData.dueDay]);

  const applyScannedDraft = useCallback(
    (draft: ScannedEmiDraft) => {
      setAllowDuplicateAnyway(false);
      if (draft.firstEmiDate) {
        skipFirstEmiAutoSyncRef.current = true;
      }
      if (draft.loanName) {
        setIsCustomLoanName(true);
      }
      if (draft.emiAmount && draft.emiAmount > 0) {
        skipNextAutoEmiSyncRef.current = true;
        setAutoCalculateEmi(false);
      }

      const resolvedDueDay =
        draft.dueDay != null
          ? String(draft.dueDay)
          : extractDayFromIsoDate(draft.firstEmiDate || draft.loanStartDate);
      setIsDueDayManual(draft.dueDay != null);
      if (resolvedDueDay && !QUICK_DUE_DAYS.includes(resolvedDueDay)) {
        setCustomDayInput(resolvedDueDay);
      } else if (resolvedDueDay) {
        setCustomDayInput("");
      }
      setLinkedDiscoveryId(draft.discoveryId ?? null);

      const resolveLoanCategory = (raw?: string, nameHint?: string): string => {
        const direct = (raw || "").trim();
        if (direct && LOAN_TYPE_CARDS.some((c) => c.value === direct)) return direct;
        const norm = `${direct} ${nameHint || ""}`.toLowerCase();
        if (/\b(home|housing|mortgage)\b/.test(norm)) return "Home Loan";
        if (/\b(vehicle|car|auto|bike|scooter|two[\s-]?wheeler|four[\s-]?wheeler)\b/.test(norm)) return "Vehicle Loan";
        if (/\b(education|student|tuition)\b/.test(norm)) return "Education Loan";
        if (/\b(consumer[_\s-]?durable|durable|gadget|appliance|electronics|phone|iphone|laptop)\b/.test(norm)) return "Consumer Durable";
        if (/\b(gold)\b/.test(norm)) return "Gold Loan";
        if (/\b(business|msme|sme|working capital)\b/.test(norm)) return "Business Loan";
        if (/\b(personal)\b/.test(norm)) return "Personal Loan";
        if (direct === "other") return "Other";
        return "";
      };

      const matchedCategory = resolveLoanCategory(draft.loanCategory, draft.loanName);

      setFormData((prev) => ({
        ...prev,
        bankName: draft.bankName || prev.bankName,
        loanName: draft.loanName || prev.loanName,
        loanCategory: matchedCategory || prev.loanCategory,
        loanReference: draft.loanReference || prev.loanReference,
        originalAmount:
          draft.originalAmount != null ? String(draft.originalAmount) : prev.originalAmount,
        tenureMonths:
          draft.tenureMonths != null ? String(draft.tenureMonths) : prev.tenureMonths,
        interestRate:
          draft.interestRate != null ? String(draft.interestRate) : prev.interestRate,
        emiAmount: draft.emiAmount != null ? String(draft.emiAmount) : prev.emiAmount,
        processingFee:
          draft.processingFee != null ? String(draft.processingFee) : prev.processingFee,
        loanStartDate: draft.loanStartDate || prev.loanStartDate,
        firstEmiDate: draft.firstEmiDate || prev.firstEmiDate,
        dueDay: resolvedDueDay || prev.dueDay,
        paidEmisCount:
          !isEditMode && draft.paidEmisCount != null
            ? String(draft.paidEmisCount)
            : prev.paidEmisCount,
        currency: isEditMode ? prev.currency : draft.currency || prev.currency,
        paymentMethod: draft.paymentMethod || prev.paymentMethod,
        autoDebitEnabled: draft.paymentMethod ? draft.paymentMethod === "Auto Debit" : prev.autoDebitEnabled,
        debitBankName: draft.debitBankName || prev.debitBankName,
        debitAccountNumber: draft.debitAccountNumber || prev.debitAccountNumber,
        ownershipType:
          !isEditMode && activeWorkspace?.type === "family"
            ? "family_shared"
            : !isEditMode && !hasSelectedVault
            ? "personal"
            : prev.ownershipType,
        familyId:
          !isEditMode && activeWorkspace?.type === "family"
            ? Number(activeWorkspace.id)
            : !isEditMode && !hasSelectedVault
            ? null
            : prev.familyId,
      }));

      if (!isEditMode) {
        setHasSelectedVault(true);
      }

      const parts: string[] = [];
      if (draft.loanName || draft.bankName) parts.push(draft.loanName || draft.bankName || "");
      if (draft.emiAmount) parts.push(`${activeCurrencySymbol}${Number(draft.emiAmount).toLocaleString("en-IN")}/mo`);
      if (draft.tenureMonths) parts.push(`${draft.tenureMonths} months`);
      setScanEngine(draft.source === "AI Vision" ? "gemini_vision" : "local_ocr");
      setScanBanner(
        parts.length > 0
          ? `Auto-filled (${parts.join(" • ")}) — verify fields across Steps 1–4.`
          : "Auto-filled from scanned document — verify details below."
      );
    },
    [activeWorkspace, activeCurrencySymbol, isEditMode, hasSelectedVault]
  );

  useEffect(() => {
    if (isEditMode || typeof window === "undefined" || hasAppliedInitialScanRef.current) return;
    if (!window.location.search.includes("from_scan=1")) return;
    const draft = readScannedEmiDraft();
    if (draft) {
      hasAppliedInitialScanRef.current = true;
      applyScannedDraft(draft);
    }
  }, [applyScannedDraft, isEditMode]);

  const handleWizardAutoFillFiles = async (
    incoming: File | FileList | File[],
    options?: {
      sourceApp?: string;
      enhanceDocument?: boolean;
      closeCameraOnSuccess?: boolean;
    }
  ) => {
    const fileList = incoming instanceof File ? [incoming] : Array.from(incoming);
    if (fileList.length === 0) return;

    setScanError(null);
    try {
      const defaultSource =
        fileList.length === 1 && fileList[0].name.toLowerCase().endsWith(".pdf")
          ? "pdf_dropzone"
          : fileList.length > 1
          ? "multi_image_ocr"
          : "image_ocr";

      const { parseFinancialFilesSmart } = await import(
        "@/services/detectedEventService"
      );
      const { parsed } = await parseFinancialFilesSmart(fileList, {
        mode: "emi",
        sourceApp: options?.sourceApp || defaultSource,
        enhanceDocument: options?.enhanceDocument,
        onProgress: setScanStatus,
      });
      setScanStatus(null);

      if (!parsed.accepted || !parsed.extracted_data) {
        setScanError(
          parsed.reject_reason === "otp_or_security_shield"
            ? "Blocked by Zero-OTP Security Shield: OTP/security alerts are never processed."
            : "Could not detect clear EMI/Loan details in the uploaded file(s). Please enter details manually."
        );
        return;
      }

      const draft = buildDraftFromExtractedEvent(parsed.extracted_data, {
        source:
          parsed.engine === "gemini_vision"
            ? "AI Vision"
            : parsed.source_app || defaultSource,
      });
      setMixedConflictReason(
        parsed.is_mixed_documents
          ? parsed.conflict_reason ||
              "Attached files appear to belong to different loans or receipts. Only the first document was used."
          : null
      );
      applyScannedDraft(draft);
      if (options?.closeCameraOnSuccess) {
        setIsCameraScannerOpen(false);
      }
    } catch (e: unknown) {
      setScanStatus(null);
      setScanError((e as { message?: string })?.message || "Failed to scan file(s).");
    }
  };

  // Live Financial & Amortization Calculations
  const principalNum = parseFloat(formData.originalAmount) || 0;
  const rateNum = parseFloat(formData.interestRate) || 0;
  const tenureNum = parseInt(formData.tenureMonths, 10) || 0;
  const feeNum = parseFloat(formData.processingFee) || 0;

  const isFeeFinanced = feeNum > 0 && formData.processingFeeType === "financed";
  const effectivePrincipal = isFeeFinanced ? principalNum + feeNum : principalNum;
  const netDisbursedAmount =
    feeNum > 0 && formData.processingFeeType === "deducted"
      ? Math.max(0, principalNum - feeNum)
      : principalNum;

  const standardEmi = useMemo(() => {
    return calculateEmi(effectivePrincipal, rateNum, tenureNum);
  }, [effectivePrincipal, rateNum, tenureNum]);

  const { estimatedBpi } = useMemo(() => {
    let days = 0;
    try {
      if (formData.loanStartDate && formData.firstEmiDate) {
        const d1 = new Date(formData.loanStartDate).getTime();
        const d2 = new Date(formData.firstEmiDate).getTime();
        const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
        days = Math.max(0, diff - 30);
      }
    } catch {}
    if (days <= 0) days = 15;
    const daily = rateNum / (365 * 100);
    const bpi = Math.round(effectivePrincipal * daily * days);
    return { estimatedBpi: bpi };
  }, [formData.loanStartDate, formData.firstEmiDate, rateNum, effectivePrincipal]);

  const { firstMonthEmi, subsequentMonthlyEmi } = useMemo(() => {
    if (!hasBrokenPeriod || tenureNum <= 1) {
      return { firstMonthEmi: standardEmi, subsequentMonthlyEmi: standardEmi };
    }
    const userTyped = parseFloat(formData.firstEmiAmount) || 0;
    if (formData.firstEmiType === "bpi") {
      const m1 = userTyped > 0 ? userTyped : standardEmi + estimatedBpi;
      return { firstMonthEmi: m1, subsequentMonthlyEmi: standardEmi };
    }
    const m1 = userTyped > 0 ? userTyped : Math.round(standardEmi * 1.5);
    return { firstMonthEmi: m1, subsequentMonthlyEmi: standardEmi };
  }, [hasBrokenPeriod, tenureNum, formData.firstEmiAmount, formData.firstEmiType, standardEmi, estimatedBpi]);

  useEffect(() => {
    if (skipNextAutoEmiSyncRef.current) {
      skipNextAutoEmiSyncRef.current = false;
      return;
    }
    if (autoCalculateEmi) {
      if (subsequentMonthlyEmi > 0) {
        const nextVal = subsequentMonthlyEmi.toString();
        setFormData((prev) => (prev.emiAmount === nextVal ? prev : { ...prev, emiAmount: nextVal }));
      } else if (!formData.originalAmount || !formData.tenureMonths) {
        setFormData((prev) => (prev.emiAmount === "" ? prev : { ...prev, emiAmount: "" }));
      }
    }
  }, [subsequentMonthlyEmi, autoCalculateEmi, formData.originalAmount, formData.tenureMonths]);

  // Derived Running Loan Progress from paidEmisCount
  const paidCountNum = useMemo(() => {
    const count = parseInt(formData.paidEmisCount, 10);
    return Number.isNaN(count) || count < 0 ? 0 : count;
  }, [formData.paidEmisCount]);

  const loanMode = paidCountNum > 0 ? "running" : "new";
  const remainingMonths = Math.max(0, tenureNum - paidCountNum);
  const runningProgressPct = tenureNum > 0 ? Math.round((paidCountNum / tenureNum) * 100) : 0;

  const estimatedRemainingPrincipal = useMemo(() => {
    if (paidCountNum <= 0 || tenureNum <= 0 || principalNum <= 0) return effectivePrincipal;
    const ratio = Math.max(0, (tenureNum - paidCountNum) / tenureNum);
    return Math.round(effectivePrincipal * ratio);
  }, [effectivePrincipal, paidCountNum, tenureNum, principalNum]);

  const activeEmiNum = parseFloat(formData.emiAmount) || subsequentMonthlyEmi || 0;
  const totalPayable = useMemo(() => {
    if (!tenureNum || tenureNum <= 0) return 0;
    if (hasBrokenPeriod && tenureNum > 1) {
      return firstMonthEmi + activeEmiNum * (tenureNum - 1);
    }
    return activeEmiNum * tenureNum;
  }, [tenureNum, hasBrokenPeriod, firstMonthEmi, activeEmiNum]);

  const totalInterest = Math.max(0, totalPayable - effectivePrincipal);
  const totalCostOfLoan =
    totalPayable + (feeNum > 0 && formData.processingFeeType === "deducted" ? feeNum : 0);
  const principalPct = totalPayable > 0 ? Math.round((effectivePrincipal / totalPayable) * 100) : 0;
  const interestPct = totalPayable > 0 ? 100 - principalPct : 0;

  const maturityDateStr = useMemo(() => {
    if (!tenureNum || tenureNum <= 0) return "—";
    try {
      const d = new Date(formData.loanStartDate || todayStr);
      d.setMonth(d.getMonth() + tenureNum);
      return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    } catch {
      return "—";
    }
  }, [formData.loanStartDate, tenureNum, todayStr]);

  const steps = [
    { id: 1, title: "Loan Details" },
    { id: 2, title: "Financials" },
    { id: 3, title: "Schedule" },
    { id: 4, title: "Preferences" },
  ];

  // Field Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateCurrentStep = (step: number): boolean => {
    const newErrors: Record<string, string> = { ...errors };

    if (step === 1) {
      delete newErrors.loanCategory;
      delete newErrors.bankName;
      delete newErrors.loanName;
      if (!formData.loanCategory.trim()) {
        newErrors.loanCategory = "Please select a loan type.";
      }
      if (!formData.bankName.trim()) {
        newErrors.bankName = "Please select or enter the lender / bank name.";
      }
      if (!formData.loanName.trim()) {
        newErrors.loanName = "Please enter the loan name.";
      }
    } else if (step === 2) {
      delete newErrors.originalAmount;
      delete newErrors.tenureMonths;
      delete newErrors.emiAmount;
      delete newErrors.firstEmiAmount;

      if (!principalNum || principalNum <= 0) {
        newErrors.originalAmount = "Please enter a valid original loan principal amount.";
      }
      if (!tenureNum || tenureNum <= 0) {
        newErrors.tenureMonths = "Please enter the loan tenure in months.";
      }
      if (!activeEmiNum || activeEmiNum <= 0) {
        newErrors.emiAmount = "Please enter or calculate a valid monthly EMI amount.";
      }
      if (hasBrokenPeriod && (!formData.firstEmiAmount || parseFloat(formData.firstEmiAmount) <= 0)) {
        newErrors.firstEmiAmount = "Please enter the actual 1st month EMI amount.";
      }
    } else if (step === 3) {
      delete newErrors.loanStartDate;
      delete newErrors.firstEmiDate;
      delete newErrors.paidEmisCount;
      delete newErrors.dueDay;

      if (!formData.loanStartDate) {
        newErrors.loanStartDate = "Please select the loan start date.";
      }
      if (!formData.firstEmiDate) {
        newErrors.firstEmiDate = "Please select the first EMI due date.";
      }
      if (!isEditMode && tenureNum > 0 && paidCountNum > tenureNum) {
        newErrors.paidEmisCount = "Paid EMIs cannot exceed the total loan tenure.";
      }
      const resolvedDay = parseInt(formData.dueDay, 10);
      if (Number.isNaN(resolvedDay) || resolvedDay < 1 || resolvedDay > 31) {
        newErrors.dueDay = "Please select or enter a monthly due day (1–31).";
      }
    } else if (step === 4) {
      delete newErrors.paymentMethod;
      delete newErrors.debitBankName;
      delete newErrors.vault;

      if (!formData.paymentMethod.trim()) {
        newErrors.paymentMethod = "Please select a payment method.";
      }
      if (formData.paymentMethod === "Auto Debit" && !formData.debitBankName.trim()) {
        newErrors.debitBankName = "Please select or enter the debit bank account.";
      }
      if (!hasSelectedVault) {
        newErrors.vault = "Please choose Personal Vault or a shared group.";
      }
    }

    setErrors(newErrors);

    if (step === 1) return !newErrors.loanCategory && !newErrors.bankName && !newErrors.loanName;
    if (step === 2)
      return (
        !newErrors.originalAmount &&
        !newErrors.tenureMonths &&
        !newErrors.emiAmount &&
        !newErrors.firstEmiAmount
      );
    if (step === 3)
      return !newErrors.loanStartDate && !newErrors.firstEmiDate && !newErrors.paidEmisCount && !newErrors.dueDay;
    if (step === 4) return !newErrors.paymentMethod && !newErrors.debitBankName && !newErrors.vault;
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep(currentStep)) {
      if (currentStep < 4) {
        setCurrentStep((prev) => Math.min(4, prev + 1));
      }
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => Math.max(1, prev - 1));
    }
  };

  const handleApplyStandardRate = (category: string) => {
    const rate = standardRatesByCategory[category] ?? 10.0;
    setFormData((prev) => ({ ...prev, interestRate: rate.toString() }));
  };

  const handleRegenerateLoanName = () => {
    setIsCustomLoanName(false);
    const bank = formData.bankName.trim();
    const cat = formData.loanCategory.trim();
    if (bank && cat) {
      setFormData((prev) => ({ ...prev, loanName: `${bank} ${cat}` }));
      clearError("loanName");
    } else if (cat) {
      setFormData((prev) => ({ ...prev, loanName: cat }));
      clearError("loanName");
    }
  };

  const handleSyncDueDayFromDate = () => {
    const sourceDate = formData.firstEmiDate || formData.loanStartDate;
    const dayStr = extractDayFromIsoDate(sourceDate);
    setIsDueDayManual(false);
    if (dayStr) {
      setFormData((prev) => ({ ...prev, dueDay: dayStr }));
      setCustomDayInput(QUICK_DUE_DAYS.includes(dayStr) ? "" : dayStr);
      clearError("dueDay");
    }
  };

  const handlePaidStepper = (delta: number) => {
    const maxCap = tenureNum > 0 ? tenureNum : 600;
    const nextVal = Math.max(0, Math.min(maxCap, paidCountNum + delta));
    setFormData((prev) => ({ ...prev, paidEmisCount: String(nextVal) }));
    clearError("paidEmisCount");
  };

  // Live duplicate check against user's existing loans (skip in Edit mode)
  const liveDuplicateMatch = useMemo(() => {
    if (isEditMode) return null;
    return findDuplicateExistingEmi(
      {
        loanReference: formData.loanReference,
        bankName: formData.bankName,
        loanName: formData.loanName,
        originalAmount: principalNum,
        emiAmount: activeEmiNum,
        tenureMonths: tenureNum,
      },
      existingEmis
    );
  }, [
    isEditMode,
    formData.loanReference,
    formData.bankName,
    formData.loanName,
    principalNum,
    activeEmiNum,
    tenureNum,
    existingEmis,
  ]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (currentStep < 4) {
      handleNext();
      return;
    }

    if (
      !validateCurrentStep(1) ||
      !validateCurrentStep(2) ||
      !validateCurrentStep(3) ||
      !validateCurrentStep(4)
    ) {
      if (!validateCurrentStep(1)) setCurrentStep(1);
      else if (!validateCurrentStep(2)) setCurrentStep(2);
      else if (!validateCurrentStep(3)) setCurrentStep(3);
      else if (!validateCurrentStep(4)) setCurrentStep(4);
      return;
    }

    if (!isEditMode && liveDuplicateMatch && !allowDuplicateAnyway) {
      setFormError(
        `Duplicate prevented: '${liveDuplicateMatch.emi.loan_name}' already exists in your wallet. View the existing loan or check "Add as separate duplicate" below the warning.`
      );
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    try {
      const activeReminderDays: number[] = [];
      if (formData.reminder7Days) activeReminderDays.push(7);
      if (formData.reminder3Days) activeReminderDays.push(3);
      if (formData.reminder1Day) activeReminderDays.push(1);
      if (formData.reminderDueDate) activeReminderDays.push(0);

      const sanitizeText = (val: string) => val.replace(/<[^>]*>?/gm, "").trim();
      const dueDayInt = parseInt(formData.dueDay, 10) || 10;
      const cleanLoanName =
        sanitizeText(formData.loanName) ||
        `${sanitizeText(formData.bankName)} ${formData.loanCategory || "Loan"}`;
      const cleanBankName = sanitizeText(formData.bankName) || "Financial Institution";
      const cleanReminderTime = isUsingDefaultReminderTime
        ? null
        : normalizeReminderTime(formData.reminderTime);

      if (isEditMode && editLoanId) {
        await emiService.updateEmi(editLoanId, {
          loan_name: cleanLoanName,
          loan_category: formData.loanCategory || "Other",
          lender_name: cleanBankName,
          loan_reference: formData.loanReference ? sanitizeText(formData.loanReference) : null,
          description: formData.description ? sanitizeText(formData.description) : null,
          original_loan_amount: principalNum,
          emi_amount: activeEmiNum,
          interest_rate: formData.interestRate !== "" ? rateNum : null,
          processing_fee: feeNum > 0 ? feeNum : null,
          processing_fee_type: feeNum > 0 ? formData.processingFeeType : "deducted",
          first_emi_amount: hasBrokenPeriod ? firstMonthEmi : null,
          first_emi_type: hasBrokenPeriod ? formData.firstEmiType : "bpi",
          net_disbursed_amount: netDisbursedAmount,
          loan_start_date: formData.loanStartDate || todayStr,
          first_emi_date: formData.firstEmiDate || defaultFirstEmiDate,
          due_day: dueDayInt,
          loan_tenure_months: tenureNum,
          payment_method: formData.paymentMethod || "Auto Debit",
          debit_bank_name:
            formData.paymentMethod === "Auto Debit"
              ? formData.debitBankName
                ? sanitizeText(formData.debitBankName)
                : null
              : null,
          debit_account_number:
            formData.paymentMethod === "Auto Debit"
              ? formData.debitAccountNumber
                ? sanitizeText(formData.debitAccountNumber)
                : null
              : null,
          reminder_enabled: activeReminderDays.length > 0,
          reminder_days_before: activeReminderDays,
          reminder_time: cleanReminderTime,
          ownership_type: formData.ownershipType,
          family_id:
            formData.ownershipType === "family_shared"
              ? formData.familyId || (families.length > 0 ? families[0].id : null)
              : null,
        });

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
          window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
        }

        setSuccessOverlay({
          headline: "EMI Updated!",
          subtitle: cleanLoanName,
          caption: `${activeCurrencySymbol}${formatAmount(activeEmiNum, activeCurrency)}/mo`,
          redirectTo: `/emis/${editLoanId}?saved=1`,
        });
        return;
      }

      await emiService.createEmi({
        loan_name: cleanLoanName,
        loan_category: formData.loanCategory || "Other",
        lender_name: cleanBankName,
        loan_reference: formData.loanReference ? sanitizeText(formData.loanReference) : undefined,
        description: formData.description ? sanitizeText(formData.description) : undefined,
        original_loan_amount: principalNum,
        emi_amount: activeEmiNum,
        interest_rate: formData.interestRate !== "" ? rateNum : undefined,
        processing_fee: feeNum > 0 ? feeNum : undefined,
        processing_fee_type: feeNum > 0 ? formData.processingFeeType : undefined,
        outstanding_principal:
          loanMode === "running" && paidCountNum > 0 ? estimatedRemainingPrincipal : undefined,
        currency: activeCurrency || "INR",
        loan_start_date: formData.loanStartDate || todayStr,
        first_emi_date: formData.firstEmiDate || todayStr,
        due_day: dueDayInt,
        loan_tenure_months: tenureNum,
        total_emis: tenureNum,
        paid_emis_count: paidCountNum > 0 ? paidCountNum : undefined,
        first_emi_amount: hasBrokenPeriod ? firstMonthEmi : undefined,
        first_emi_type: hasBrokenPeriod ? formData.firstEmiType : undefined,
        net_disbursed_amount: netDisbursedAmount,
        payment_method: formData.paymentMethod || "Auto Debit",
        debit_bank_name:
          formData.paymentMethod === "Auto Debit"
            ? formData.debitBankName
              ? sanitizeText(formData.debitBankName)
              : undefined
            : undefined,
        debit_account_number:
          formData.paymentMethod === "Auto Debit"
            ? formData.debitAccountNumber
              ? sanitizeText(formData.debitAccountNumber)
              : undefined
            : undefined,
        reminder_enabled: activeReminderDays.length > 0,
        reminder_days_before: activeReminderDays,
        reminder_time: cleanReminderTime,
        ownership_type: formData.ownershipType,
        family_id:
          formData.ownershipType === "family_shared"
            ? formData.familyId || (families.length > 0 ? families[0].id : undefined)
            : undefined,
        force_create: allowDuplicateAnyway || undefined,
      });

      clearScannedEmiDraft();
      if (linkedDiscoveryId) {
        await detectedEventService.deleteEvent(linkedDiscoveryId).catch(() => {});
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
        window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
        if (linkedDiscoveryId) {
          window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
        }
      }

      setSuccessOverlay({
        headline: "EMI Added!",
        subtitle: cleanLoanName,
        caption: `${activeCurrencySymbol}${formatAmount(activeEmiNum, activeCurrency)}/mo`,
        redirectTo: "/emis",
      });
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      setFormError(
        errorObj.response?.data?.message ||
          (isEditMode
            ? "Failed to save EMI changes. Please verify all fields."
            : "Failed to create EMI. Please verify all fields.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isColdLoading || isEditLoading) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <NewEmiSkeleton />
      </DashboardLayout>
    );
  }

  if (isEditMode && editLoadError) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="relative w-full max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#02361B] tracking-tight">
            Unable to Open Edit EMI
          </h1>
          <p className="text-xs sm:text-sm text-[#5A7D6B] max-w-md mx-auto mt-2 mb-6 leading-relaxed">
            {editLoadError}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href={backHref} className="w-full sm:w-auto">
              <button
                type="button"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-[#D1FAE5] bg-white hover:bg-[#F4FBF7] text-[#02361B] text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 touch-manipulation"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Loan Details</span>
              </button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const currentStepTitle = steps[currentStep - 1]?.title || "Loan Details";
  const currentPaymentOption = PAYMENT_METHOD_OPTIONS.find(
    (o) => o.value === formData.paymentMethod
  );
  const effectiveInterestPlaceholderRate =
    standardRatesByCategory[formData.loanCategory || "Home Loan"] ?? 8.5;

  const renderLoanThumbnail = (imgSizeClass: string, placeholderSizeClass: string) => {
    if (selectedCategoryCard) {
      return (
        <img
          src={selectedCategoryCard.imageUrl}
          alt={selectedCategoryCard.shortLabel}
          className={cn(
            imgSizeClass,
            "object-contain",
            selectedCategoryCard.isPhoto && "mix-blend-multiply"
          )}
        />
      );
    }

    return <ImageIcon className={cn(placeholderSizeClass, "text-[#13694B] stroke-[2.1]")} />;
  };

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Window-Level Top-Right Close Button */}
      <header
        className={cn(
          "hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none",
          isPopupExiting ? "animate-popup-exit" : "animate-popup-enter"
        )}
      >
        <button
          type="button"
          onClick={handleClosePopup}
          disabled={isPopupExiting}
          aria-label={
            isEditMode
              ? "Close popup and return to loan details"
              : "Close popup and return to EMIs"
          }
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-[#5A7D6B] hover:text-[#02361B] shadow-[0_4px_16px_-4px_rgba(2,54,27,0.1)] border border-[#D1FAE5] backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-[#A7F3D0]"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) {
            handleWizardAutoFillFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          "relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto",
          isPopupExiting ? "animate-popup-exit pointer-events-none" : "animate-popup-enter"
        )}
      >
        {/* Hidden Multi-File Picker (PDF / Images) */}
        <input
          ref={wizardScanInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              handleWizardAutoFillFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />

        {/* Two-Column Layout on Desktop, Single Column on Mobile/Tablet */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN COLUMN: Single-Row Top Bar, Summary Capsule, Progress Bar & Step Cards */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Back + Title + Upload & Camera Scan Buttons (Matches Loan Details & My Groups top bar) */}
            <div className="flex items-center justify-between gap-3 pb-1 lg:pb-0 animate-emi-stat-in">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleClosePopup}
                  disabled={isPopupExiting}
                  aria-label={isEditMode ? "Back to Loan Details" : "Back to EMI Management"}
                  title="Back (Esc)"
                  className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] flex items-center justify-center text-[#02361B] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                </button>

                <h1 className="text-[15px] sm:text-lg lg:text-[30px] font-black tracking-tight text-[#02361B] truncate">
                  {isEditMode ? "Edit EMI" : "Add New EMI"}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={Boolean(scanStatus)}
                  onClick={() => wizardScanInputRef.current?.click()}
                  aria-label="Upload PDF or Image to Auto-Fill"
                  title="Upload Loan PDF / Image"
                  className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#0B8F3B] hover:bg-[#097A32] text-white shadow-sm shadow-emerald-600/20 flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
                >
                  <Upload className="w-4.5 h-4.5 lg:w-5 lg:h-5 stroke-[2.2]" />
                </button>

                <button
                  type="button"
                  disabled={Boolean(scanStatus)}
                  onClick={() => {
                    setScanError(null);
                    setIsCameraScannerOpen(true);
                  }}
                  aria-label="Scan Loan Document with Camera"
                  title="Scan Document with Camera"
                  className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#024D27] hover:bg-[#02361B] text-white shadow-sm shadow-emerald-950/20 flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
                >
                  <Camera className="w-4.5 h-4.5 lg:w-5 lg:h-5 stroke-[2.2]" />
                </button>
              </div>
            </div>

            {/* Mobile/Tablet Live EMI Summary Capsule */}
            <div
              style={{ animationDelay: "40ms" }}
              className="lg:hidden bg-white rounded-2xl border border-[#D1FAE5] p-3 shadow-[0_2px_14px_-4px_rgba(2,54,27,0.06)] flex items-center justify-between gap-3 animate-emi-stat-in"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  key={formData.loanCategory || "empty"}
                  style={
                    selectedCategoryCard
                      ? {
                          background: selectedCategoryCard.gradient,
                          borderColor: selectedCategoryCard.rimBorder,
                        }
                      : undefined
                  }
                  className={cn(
                    "w-11 h-11 rounded-xl border flex items-center justify-center overflow-hidden shrink-0 animate-emi-thumb-pop",
                    !selectedCategoryCard && "bg-[#EDF8F2] border-[#D1FAE5]"
                  )}
                >
                  {renderLoanThumbnail("w-8 h-8", "w-5 h-5")}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#5A7D6B] block truncate">
                    {formData.loanName ||
                      (formData.bankName
                        ? `${formData.bankName} ${formData.loanCategory || "Loan"}`
                        : formData.loanCategory || "Loan Name")}
                  </span>
                  <div className="flex items-baseline gap-0.5 leading-tight mt-0.5">
                    <span className="text-lg font-black text-[#02361B]">
                      {activeEmiNum > 0
                        ? `${activeCurrencySymbol}${formatAmount(activeEmiNum, activeCurrency)}`
                        : `${activeCurrencySymbol}0`}
                    </span>
                    <span className="text-sm font-semibold text-[#5A7D6B]">/mo</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobilePreviewOpen(true)}
                className="h-9 px-3 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5]/70 border border-[#A7F3D0] text-xs font-bold text-[#025E31] inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all shrink-0 touch-manipulation"
              >
                <span>Breakdown</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 4-Step Continuous Progress Track */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#025E31]">
                  Step {currentStep} of 4: {currentStepTitle}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#D1FAE5] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#025E31] rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${(currentStep / 4) * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-4 gap-1 pt-0.5">
                {steps.map((s) => {
                  const isActiveOrPassed = s.id <= currentStep;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        if (s.id <= currentStep) {
                          setCurrentStep(s.id);
                        } else {
                          let ok = true;
                          for (let i = 1; i < s.id; i++) {
                            if (!validateCurrentStep(i)) {
                              ok = false;
                              setCurrentStep(i);
                              break;
                            }
                          }
                          if (ok) setCurrentStep(s.id);
                        }
                      }}
                      className={cn(
                        "text-left text-[11px] truncate transition-colors cursor-pointer py-0.5",
                        s.id === 2 && "text-center sm:text-left",
                        s.id === 3 && "text-center sm:text-left",
                        s.id === 4 && "text-right sm:text-left",
                        isActiveOrPassed
                          ? "font-bold text-[#025E31]"
                          : "font-medium text-[#5A7D6B] hover:text-[#1B5E3A]"
                      )}
                    >
                      {s.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto-Fill Scan Status / Banner / Error */}
            {scanStatus && !scanError ? (
              <AiScanProgressBar theme="emerald" label={scanStatus} />
            ) : (scanBanner || scanError) ? (
              <div
                className={cn(
                  "rounded-2xl border px-3.5 py-2.5 flex items-start justify-between gap-2.5 text-xs",
                  scanError
                    ? "bg-rose-50 border-rose-200 text-rose-800"
                    : "bg-emerald-50/90 border-emerald-200 text-[#02361B]"
                )}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {scanError ? (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  )}
                  <span className="font-semibold leading-snug flex items-center gap-1.5 flex-wrap">
                    <span>{scanError || scanBanner}</span>
                    {!scanError && scanEngine === "gemini_vision" && (
                      <span className="text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-700 text-white">
                        AI Vision
                      </span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScanBanner(null);
                    setScanEngine(null);
                    setScanError(null);
                  }}
                  className="p-0.5 text-[#5A7D6B] hover:text-[#02361B] cursor-pointer shrink-0"
                  aria-label="Dismiss scan message"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}

            {/* Mixed-Document Conflict Guard Card */}
            {mixedConflictReason && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 space-y-2.5 shadow-2xs text-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-black text-amber-950">
                      Different Loan / Document Detected
                    </p>
                    <p className="text-[11px] font-medium text-amber-800 mt-0.5 leading-snug">
                      {mixedConflictReason} To keep repayment schedules accurate, add each loan separately.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMixedConflictReason(null)}
                    className="h-7 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer active:scale-95"
                  >
                    Keep First Loan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMixedConflictReason(null);
                      setScanBanner(null);
                      setScanEngine(null);
                      setScanError(null);
                      setFormError(null);
                      setLinkedDiscoveryId(null);
                      setAllowDuplicateAnyway(false);
                      setHasSelectedVault(isEditMode);
                      setIsCustomLoanName(false);
                      setAutoCalculateEmi(true);
                      setFormData((prev) => ({
                        ...prev,
                        bankName: "",
                        loanName: "",
                        loanCategory: "",
                        loanReference: "",
                        originalAmount: "",
                        tenureMonths: "",
                        interestRate: "",
                        emiAmount: "",
                        processingFee: "",
                        loanStartDate: "",
                        firstEmiDate: "",
                        dueDay: "",
                        paidEmisCount: "0",
                        debitBankName: "",
                        debitAccountNumber: "",
                      }));
                    }}
                    className="h-7 px-3 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold cursor-pointer active:scale-95"
                  >
                    Replace with New
                  </button>
                </div>
              </div>
            )}

            {liveDuplicateMatch && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs sm:text-sm font-black text-amber-950">
                        Duplicate Loan Already Tracked
                      </p>
                      <p className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                        Matches existing <strong>{liveDuplicateMatch.emi.loan_name}</strong> (
                        {liveDuplicateMatch.emi.lender_name}) &bull; {activeCurrencySymbol}
                        {Number(liveDuplicateMatch.emi.emi_amount).toLocaleString("en-IN")}/mo &bull;{" "}
                        {liveDuplicateMatch.emi.paid_emis}/{liveDuplicateMatch.emi.total_emis} EMIs
                        {liveDuplicateMatch.emi.loan_reference
                          ? ` • Ref: ${liveDuplicateMatch.emi.loan_reference}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/emis/${liveDuplicateMatch.emi.id}`}
                    className="shrink-0 inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    Open Existing Loan &rarr;
                  </Link>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-amber-900 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowDuplicateAnyway}
                    onChange={(e) => {
                      setAllowDuplicateAnyway(e.target.checked);
                      if (e.target.checked) setFormError(null);
                    }}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  Create a separate duplicate EMI anyway
                </label>
              </div>
            )}

            {/* Global Form Error Banner */}
            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* MAIN STEP FORM */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (currentStep < 4) handleNext();
                else handleSubmit(e);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
                  e.preventDefault();
                  if (currentStep < 4) handleNext();
                  else handleSubmit();
                }
              }}
              className="space-y-4"
            >
              {/* ==================== STEP 1: LOAN DETAILS ==================== */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  {/* Loan Type Visual 4x2 Grid */}
                  <div className="space-y-2 animate-emi-loan-in">
                    <h2 className="text-[15px] font-black text-[#02361B]">Loan Type</h2>

                    <div className="bg-white rounded-[22px] border border-[#D1FAE5] p-3 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]">
                      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                        {LOAN_TYPE_CARDS.map((item, idx) => {
                          const isSelected = formData.loanCategory === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, loanCategory: item.value }));
                                clearError("loanCategory");
                              }}
                              style={{
                                background: item.gradient,
                                borderColor: isSelected ? "#0B8F3B" : item.rimBorder,
                                animationDelay: `${idx * 25}ms`,
                              }}
                              className={cn(
                                "rounded-2xl p-1.5 pt-2 pb-1.5 flex flex-col items-center justify-between gap-1 border transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-xs active:scale-95 touch-manipulation animate-emi-thumb-pop",
                                isSelected
                                  ? "ring-2 ring-[#0B8F3B]/25 shadow-sm scale-[1.02]"
                                  : "hover:brightness-[0.99]"
                              )}
                            >
                              <div className="w-full h-11 sm:h-13 flex items-center justify-center overflow-hidden">
                                <img
                                  src={item.imageUrl}
                                  alt={item.shortLabel}
                                  className={cn(
                                    "max-h-full max-w-full object-contain pointer-events-none select-none",
                                    item.isPhoto && "mix-blend-multiply scale-105"
                                  )}
                                  loading="eager"
                                  decoding="async"
                                />
                              </div>
                              <span
                                className={cn(
                                  "text-[9.5px] sm:text-[10.5px] leading-tight text-center line-clamp-1 w-full text-[#111827] tracking-[-0.01em]",
                                  isSelected ? "font-extrabold" : "font-bold"
                                )}
                              >
                                {item.shortLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {errors.loanCategory && (
                        <p className="text-[11px] font-semibold text-rose-500 mt-2 flex items-center gap-1 px-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.loanCategory}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Loan Details Grouped Card */}
                  <div className="space-y-2 animate-emi-loan-in" style={{ animationDelay: "55ms" }}>
                    <h2 className="text-[15px] font-black text-[#02361B]">Loan Details</h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: Lender / Bank / Institution * */}
                      <div>
                        <BankSelector
                          variant="grouped"
                          value={formData.bankName}
                          onChange={(bank) => {
                            setFormData((prev) => ({ ...prev, bankName: bank }));
                            clearError("bankName");
                          }}
                          currency={activeCurrency}
                          required
                          hasError={!!errors.bankName}
                          placeholder="Lender / Bank / Institution"
                        />
                        {errors.bankName && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.bankName}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 2: Loan Name * + Refresh Icon */}
                      <div>
                        <div className="px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <label
                              htmlFor="emi-loan-name"
                              className="text-[10.5px] font-bold text-[#5A7D6B] block leading-none mb-1"
                            >
                              Loan Name <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="emi-loan-name"
                              type="text"
                              inputMode="text"
                              autoCapitalize="words"
                              required
                              placeholder="e.g. HDFC Home Loan"
                              value={formData.loanName}
                              onChange={(e) => {
                                setIsCustomLoanName(true);
                                setFormData({ ...formData, loanName: e.target.value });
                                clearError("loanName");
                              }}
                              className={cn(
                                "w-full bg-transparent border-0 p-0 text-[14px] sm:text-sm font-bold placeholder:font-medium placeholder:text-[#5A7D6B]/65 focus:outline-none select-text touch-manipulation",
                                errors.loanName ? "text-rose-900" : "text-[#02361B]"
                              )}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleRegenerateLoanName}
                            title="Auto-fill loan name from bank & type"
                            aria-label="Auto-fill loan name"
                            className="w-8 h-8 rounded-full hover:bg-[#ECFDF5] text-[#5A7D6B] hover:text-[#0B8F3B] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        </div>
                        {errors.loanName && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.loanName}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 3: Loan Account / Reference No. (Optional) */}
                      <div className="relative">
                        <input
                          type="text"
                          autoCapitalize="characters"
                          placeholder="Loan Account / Reference No. (Optional)"
                          value={formData.loanReference}
                          onChange={(e) =>
                            setFormData({ ...formData, loanReference: e.target.value })
                          }
                          className="w-full h-13 min-h-[52px] px-4 bg-transparent border-0 text-[14px] sm:text-sm font-semibold text-[#02361B] placeholder:font-medium placeholder:text-[#5A7D6B]/80 focus:outline-none touch-manipulation"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== STEP 2: FINANCIALS ==================== */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  {/* Section 1: Amount & Interest */}
                  <div className="space-y-2 animate-emi-loan-in">
                    <h2 className="text-[15px] font-black text-[#02361B]">Amount &amp; Interest</h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: Original Loan Principal Amount * */}
                      <div>
                        <div className="px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <label
                              htmlFor="emi-original-amount"
                              className="text-[10.5px] font-bold text-[#5A7D6B] block leading-none mb-1"
                            >
                              Original Loan Principal Amount <span className="text-rose-500">*</span>
                            </label>
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-bold text-[#5A7D6B] select-none">
                                {activeCurrencySymbol}
                              </span>
                              <input
                                id="emi-original-amount"
                                type="number"
                                inputMode="decimal"
                                min="1"
                                required
                                placeholder="0"
                                value={formData.originalAmount}
                                onChange={(e) => {
                                  setFormData({ ...formData, originalAmount: e.target.value });
                                  clearError("originalAmount");
                                }}
                                className={cn(
                                  "w-full bg-transparent border-0 p-0 text-[14px] sm:text-sm font-bold placeholder:font-medium placeholder:text-[#5A7D6B]/65 focus:outline-none select-text touch-manipulation",
                                  errors.originalAmount ? "text-rose-900" : "text-[#02361B]"
                                )}
                              />
                            </div>
                          </div>
                        </div>
                        {errors.originalAmount && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.originalAmount}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 2: Interest Rate (% p.a.) (Optional) + Standard (X%) */}
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          max="100"
                          placeholder="Interest Rate (% p.a.)"
                          value={formData.interestRate}
                          onChange={(e) =>
                            setFormData({ ...formData, interestRate: e.target.value })
                          }
                          className="w-full h-13 min-h-[52px] pl-4 pr-32 bg-transparent border-0 text-[15px] sm:text-sm font-bold text-[#02361B] placeholder:font-medium placeholder:text-[#5A7D6B]/80 focus:outline-none touch-manipulation"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleApplyStandardRate(formData.loanCategory || "Home Loan")
                          }
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#025E31] hover:text-[#02361B] hover:underline cursor-pointer py-1 px-1.5 rounded-lg active:scale-95 touch-manipulation"
                        >
                          Standard ({effectiveInterestPlaceholderRate}%)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Tenure */}
                  <div className="space-y-2 animate-emi-loan-in" style={{ animationDelay: "45ms" }}>
                    <h2 className="text-[15px] font-black text-[#02361B]">Tenure</h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: Loan Tenure (Months) * + Presets v */}
                      <div>
                        <TenureInput
                          variant="grouped"
                          value={formData.tenureMonths}
                          onChange={(val) => {
                            setFormData((prev) => ({ ...prev, tenureMonths: val }));
                            clearError("tenureMonths");
                          }}
                          hasError={!!errors.tenureMonths}
                          required
                          placeholder="Loan Tenure (Months)"
                        />
                        {errors.tenureMonths && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.tenureMonths}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 2: Monthly EMI Amount * + Auto/Manual Refresh Icon */}
                      <div>
                        <div className="relative px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0 pr-20">
                            <label
                              htmlFor="emi-monthly-amount"
                              className="text-[10.5px] font-bold text-[#5A7D6B] block leading-none mb-1"
                            >
                              Monthly EMI Amount <span className="text-rose-500">*</span>
                            </label>
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-black text-[#025E31] select-none">
                                {activeCurrencySymbol}
                              </span>
                              <input
                                id="emi-monthly-amount"
                                type="number"
                                inputMode="decimal"
                                required
                                min="1"
                                placeholder="0"
                                value={formData.emiAmount}
                                onChange={(e) => {
                                  setAutoCalculateEmi(false);
                                  setFormData({ ...formData, emiAmount: e.target.value });
                                  clearError("emiAmount");
                                }}
                                className={cn(
                                  "w-full bg-transparent border-0 p-0 text-[14px] sm:text-sm font-black placeholder:font-medium placeholder:text-[#5A7D6B]/65 focus:outline-none select-text touch-manipulation",
                                  errors.emiAmount ? "text-rose-900" : "text-[#02361B]"
                                )}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const nextAuto = !autoCalculateEmi;
                              setAutoCalculateEmi(nextAuto);
                              if (nextAuto && subsequentMonthlyEmi > 0) {
                                setFormData((prev) => ({
                                  ...prev,
                                  emiAmount: subsequentMonthlyEmi.toString(),
                                }));
                                clearError("emiAmount");
                              }
                            }}
                            title={
                              autoCalculateEmi
                                ? "Auto-calculated from Principal, Rate & Tenure (tap to switch manual)"
                                : "Manual EMI (tap to auto-calculate)"
                            }
                            className={cn(
                              "absolute right-3 top-1/2 -translate-y-1/2 h-8 px-2 rounded-full flex items-center gap-1 text-[10px] font-bold transition-colors cursor-pointer",
                              autoCalculateEmi
                                ? "text-[#025E31] hover:bg-[#ECFDF5]"
                                : "text-[#1B5E3A] bg-[#ECFDF5] border border-[#D1FAE5] hover:bg-[#D1FAE5]/60"
                            )}
                          >
                            {!autoCalculateEmi && <span>Manual</span>}
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        </div>
                        {errors.emiAmount && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.emiAmount}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Others */}
                  <div className="space-y-2 animate-emi-loan-in" style={{ animationDelay: "90ms" }}>
                    <h2 className="text-[15px] font-black text-[#02361B]">Others</h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: Processing Fee (Optional) + Finance into EMIs */}
                      <div className="relative flex items-center justify-between gap-2 px-4 min-h-[52px]">
                        <div className="flex items-center flex-1 min-w-0">
                          {formData.processingFee && (
                            <span className="pr-1 text-sm font-bold text-[#5A7D6B] select-none">
                              {activeCurrencySymbol}
                            </span>
                          )}
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            placeholder="Processing Fee (Optional)"
                            value={formData.processingFee}
                            onChange={(e) =>
                              setFormData({ ...formData, processingFee: e.target.value })
                            }
                            className="w-full h-13 bg-transparent border-0 text-[14px] sm:text-sm font-bold text-[#02361B] placeholder:font-medium placeholder:text-[#5A7D6B]/80 focus:outline-none touch-manipulation"
                          />
                        </div>

                        <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer select-none py-1.5">
                          <span
                            className={cn(
                              "w-5 h-5 rounded-md border flex items-center justify-center transition-colors",
                              formData.processingFeeType === "financed"
                                ? "bg-[#0B8F3B] border-[#0B8F3B] text-white"
                                : "bg-[#ECFDF5] border-[#A7F3D0] text-transparent"
                            )}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={formData.processingFeeType === "financed"}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                processingFeeType: e.target.checked ? "financed" : "deducted",
                              }))
                            }
                          />
                          <span className="text-xs font-bold text-[#025E31]">
                            Finance into EMIs
                          </span>
                        </label>
                      </div>

                      {/* Row 2: First Month EMI is different? Toggle Switch */}
                      <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-[13.5px] sm:text-sm font-bold text-[#02361B] block">
                            First Month EMI is different?
                          </span>
                          <span className="text-[10.5px] text-[#5A7D6B] block mt-0.5 leading-snug">
                            If odd-days simple interest was clubbed into the 1st installment upon loan disbursement.
                          </span>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={hasBrokenPeriod}
                          aria-label="Toggle different first month EMI"
                          onClick={() => {
                            const nextVal = !hasBrokenPeriod;
                            setHasBrokenPeriod(nextVal);
                            if (!nextVal) {
                              setFormData((prev) => ({ ...prev, firstEmiAmount: "" }));
                              clearError("firstEmiAmount");
                            }
                          }}
                          className={cn(
                            "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none touch-manipulation",
                            hasBrokenPeriod ? "bg-[#0B8F3B]" : "bg-[#D1FAE5]"
                          )}
                        >
                          <span
                            className={cn(
                              "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                              hasBrokenPeriod ? "translate-x-5" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>

                      {/* Row 3 (Expanded when switch ON): Actual 1st Month EMI Amount * */}
                      {hasBrokenPeriod && (
                        <div className="px-4 py-3 space-y-1 animate-in fade-in duration-150">
                          <div className="relative flex items-center">
                            {!formData.firstEmiAmount && (
                              <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center text-[13.5px] sm:text-sm font-medium text-[#5A7D6B]">
                                <span>Actual 1st Month EMI Amount</span>
                                <span className="text-rose-500 font-bold ml-1">*</span>
                              </div>
                            )}
                            {formData.firstEmiAmount && (
                              <span className="pr-1 text-sm font-extrabold text-[#02361B] select-none">
                                {activeCurrencySymbol}
                              </span>
                            )}
                            <input
                              type="number"
                              inputMode="decimal"
                              min="1"
                              required={hasBrokenPeriod}
                              value={formData.firstEmiAmount}
                              onChange={(e) => {
                                setFormData({ ...formData, firstEmiAmount: e.target.value });
                                clearError("firstEmiAmount");
                              }}
                              className={cn(
                                "w-full h-10 bg-transparent border-0 text-[15px] sm:text-sm font-black focus:outline-none touch-manipulation",
                                errors.firstEmiAmount ? "text-rose-900" : "text-[#02361B]"
                              )}
                            />
                          </div>

                          <p className="text-[10.5px] text-[#5A7D6B] leading-snug">
                            Enter the 1st installment amount. Subsequent months remain standard{" "}
                            <strong className="text-[#025E31] font-bold">
                              {activeCurrencySymbol}
                              {formatAmount(activeEmiNum, activeCurrency)}
                            </strong>
                            .
                          </p>

                          {errors.firstEmiAmount && (
                            <p className="text-[11px] font-semibold text-rose-500 pt-0.5 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{errors.firstEmiAmount}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== STEP 3: SCHEDULE ==================== */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div className="space-y-2 animate-emi-loan-in">
                    <h2 className="text-[15px] font-black text-[#02361B]">Date &amp; Progress</h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: Loan Start Date * */}
                      <div>
                        <CustomDatePicker
                          variant="grouped"
                          label="Loan Start Date"
                          required
                          value={formData.loanStartDate}
                          onChange={(val) => {
                            setFormData((prev) => {
                              const nextDueDay =
                                !isDueDayManual && !prev.firstEmiDate
                                  ? extractDayFromIsoDate(val)
                                  : prev.dueDay;
                              return { ...prev, loanStartDate: val, dueDay: nextDueDay };
                            });
                            clearError("loanStartDate");
                          }}
                          hasError={!!errors.loanStartDate}
                          placeholder="Select date"
                        />
                        {errors.loanStartDate && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.loanStartDate}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 2: First EMI Due Date * */}
                      <div>
                        <CustomDatePicker
                          variant="grouped"
                          label="First EMI Due Date"
                          required
                          value={formData.firstEmiDate}
                          onChange={(val) => {
                            const autoDay = !isDueDayManual
                              ? extractDayFromIsoDate(val || formData.loanStartDate)
                              : "";
                            setFormData((prev) => ({
                              ...prev,
                              firstEmiDate: val,
                              dueDay: autoDay || prev.dueDay,
                            }));
                            if (autoDay) {
                              setCustomDayInput(QUICK_DUE_DAYS.includes(autoDay) ? "" : autoDay);
                              clearError("dueDay");
                            }
                            clearError("firstEmiDate");
                          }}
                          hasError={!!errors.firstEmiDate}
                          placeholder="Select date"
                        />
                        {errors.firstEmiDate && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.firstEmiDate}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 3: EMI Already Paid */}
                      <div>
                        <div className="px-4 min-h-[52px] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[13.5px] sm:text-sm font-medium text-[#1B5E3A] block">
                              EMI Already Paid
                            </span>
                            {isEditMode ? (
                              <span className="text-[10px] font-semibold text-[#5A7D6B] block">
                                Managed via Payment Schedule
                              </span>
                            ) : (
                              paidCountNum > 0 && (
                                <span className="text-[10px] font-bold text-[#025E31]">
                                  Running loan &bull; next due #{paidCountNum + 1}
                                </span>
                              )
                            )}
                          </div>

                          {isEditMode ? (
                            <span className="px-3 py-1.5 rounded-xl border border-[#D1FAE5] bg-[#F4FBF7] text-xs font-black text-[#02361B] shrink-0">
                              {paidCountNum} paid
                            </span>
                          ) : (
                            <div className="inline-flex items-center rounded-xl border border-[#D1FAE5] bg-[#F4FBF7] p-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handlePaidStepper(-1)}
                                aria-label="Decrease paid EMIs"
                                className="w-8 h-8 rounded-lg hover:bg-white text-[#025E31] flex items-center justify-center transition-colors cursor-pointer active:scale-95 select-none touch-manipulation"
                              >
                                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>

                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                placeholder="0"
                                aria-label="Number of EMIs already paid"
                                value={formData.paidEmisCount}
                                onFocus={(e) => {
                                  if (e.target.value === "0") {
                                    setFormData((prev) => ({ ...prev, paidEmisCount: "" }));
                                  } else {
                                    e.target.select();
                                  }
                                }}
                                onChange={(e) => {
                                  const digitsOnly = e.target.value.replace(/\D/g, "");
                                  if (digitsOnly === "") {
                                    setFormData((prev) => ({ ...prev, paidEmisCount: "" }));
                                    return;
                                  }
                                  const parsed = Math.min(600, Math.max(0, parseInt(digitsOnly, 10) || 0));
                                  setFormData((prev) => ({
                                    ...prev,
                                    paidEmisCount: String(parsed),
                                  }));
                                  clearError("paidEmisCount");
                                }}
                                onBlur={() => {
                                  if (formData.paidEmisCount === "") {
                                    setFormData((prev) => ({ ...prev, paidEmisCount: "0" }));
                                  }
                                }}
                                className="w-11 h-8 text-center bg-transparent border-0 text-[15px] sm:text-sm font-black text-[#02361B] placeholder:text-[#5A7D6B] select-text focus:outline-none touch-manipulation"
                              />

                              <button
                                type="button"
                                onClick={() => handlePaidStepper(1)}
                                aria-label="Increase paid EMIs"
                                className="w-8 h-8 rounded-lg hover:bg-white text-[#025E31] flex items-center justify-center transition-colors cursor-pointer active:scale-95 select-none touch-manipulation"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            </div>
                          )}
                        </div>
                        {errors.paidEmisCount && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.paidEmisCount}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 4: Monthly Due Day * + Presets v + Sync Icon */}
                      <div ref={dueDayPopoverRef} className="relative">
                        <div className="px-4 min-h-[52px] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[13.5px] sm:text-sm font-medium text-[#1B5E3A] truncate">
                              Monthly Due Day
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </span>

                            {isEditingDueDayInline ? (
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                autoFocus
                                placeholder={formData.dueDay || "Day"}
                                aria-label="Enter custom monthly due day (1 to 31)"
                                value={inlineDueDayDraft}
                                onChange={(e) => {
                                  const digitsOnly = e.target.value.replace(/\D/g, "");
                                  if (digitsOnly === "") {
                                    setInlineDueDayDraft("");
                                    return;
                                  }
                                  const parsed = parseInt(digitsOnly, 10);
                                  if (parsed >= 1 && parsed <= 31) {
                                    const nextStr = String(parsed);
                                    setInlineDueDayDraft(nextStr);
                                    setIsDueDayManual(true);
                                    setCustomDayInput(
                                      QUICK_DUE_DAYS.includes(nextStr) ? "" : nextStr
                                    );
                                    setFormData((prev) => ({ ...prev, dueDay: nextStr }));
                                    clearError("dueDay");
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === "Escape") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setIsEditingDueDayInline(false);
                                  }
                                }}
                                onBlur={() => setIsEditingDueDayInline(false)}
                                className="w-10 py-0.5 bg-transparent border-0 border-b border-[#0B8F3B] text-center text-[14px] sm:text-sm font-black text-[#02361B] placeholder:text-[#5A7D6B] select-text focus:outline-none touch-manipulation shrink-0"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setInlineDueDayDraft("");
                                  setIsEditingDueDayInline(true);
                                }}
                                title="Tap to type due day (1–31)"
                                aria-label="Tap to edit monthly due day"
                                className="text-[14px] sm:text-sm font-black text-[#02361B] hover:text-[#025E31] tracking-tight transition-colors cursor-text shrink-0 touch-manipulation"
                              >
                                {formData.dueDay
                                  ? `${formData.dueDay}${getDayOrdinalSuffix(formData.dueDay)}`
                                  : "Day"}
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setIsDueDayPresetsOpen((prev) => !prev)}
                              className={cn(
                                "h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition-all cursor-pointer active:scale-95 touch-manipulation",
                                isDueDayPresetsOpen
                                  ? "bg-[#025E31] text-white border-transparent"
                                  : "bg-[#ECFDF5] hover:bg-[#D1FAE5]/70 text-[#025E31] border-[#A7F3D0]"
                              )}
                            >
                              <span>Presets</span>
                              <ChevronDown
                                className={cn(
                                  "w-3.5 h-3.5 transition-transform",
                                  isDueDayPresetsOpen && "rotate-180"
                                )}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={handleSyncDueDayFromDate}
                              title="Auto-detect due day from First EMI Due Date"
                              aria-label="Auto-detect due day from First EMI Due Date"
                              className="w-8 h-8 rounded-full hover:bg-[#ECFDF5] text-[#5A7D6B] hover:text-[#0B8F3B] flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {isDueDayPresetsOpen && (
                          <div className="px-4 pb-3.5 pt-2.5 border-t border-[#E6F6EE] bg-[#F4FBF7] rounded-b-[20px] space-y-2.5 animate-in fade-in duration-150">
                            <div className="grid grid-cols-6 gap-1.5">
                              {QUICK_DUE_DAYS.map((day) => {
                                const isSelected =
                                  !customDayInput && String(formData.dueDay) === String(day);
                                return (
                                  <button
                                    key={day}
                                    type="button"
                                    onClick={() => {
                                      setCustomDayInput("");
                                      setIsDueDayManual(true);
                                      setFormData((prev) => ({ ...prev, dueDay: day }));
                                      clearError("dueDay");
                                      setIsDueDayPresetsOpen(false);
                                    }}
                                    className={cn(
                                      "h-9 text-xs font-bold rounded-xl border transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                      isSelected
                                        ? "bg-[#0B8F3B] text-white border-[#0B8F3B] shadow-2xs"
                                        : "bg-white text-[#02361B] border-[#D1FAE5] hover:border-[#0B8F3B]/50 hover:bg-[#ECFDF5]/60"
                                    )}
                                  >
                                    {day}
                                    {getDayOrdinalSuffix(day)}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#5A7D6B]">
                                Or custom day (1–31):
                              </span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min="1"
                                  max="31"
                                  placeholder="Day"
                                  value={customDayInput}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === "" || (Number(val) >= 1 && Number(val) <= 31)) {
                                      setCustomDayInput(val);
                                      if (val !== "") {
                                        setIsDueDayManual(true);
                                        setFormData((prev) => ({ ...prev, dueDay: val }));
                                        clearError("dueDay");
                                      }
                                    }
                                  }}
                                  className="w-20 h-8 px-2.5 rounded-lg border border-[#D1FAE5] bg-white text-xs font-bold text-[#02361B] placeholder:text-[#5A7D6B]/70 text-center focus:outline-none focus:border-[#0B8F3B]"
                                />
                                <button
                                  type="button"
                                  onClick={() => setIsDueDayPresetsOpen(false)}
                                  className="h-8 px-3 rounded-lg bg-[#025E31] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {errors.dueDay && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.dueDay}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== STEP 4: PREFERENCES ==================== */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  {/* Section 1: Payment Method */}
                  <div className="space-y-2 animate-emi-loan-in" ref={paymentMenuRef}>
                    <h2 className="text-[15px] font-black text-[#02361B]">Payment Method</h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: Payment Type Selector Trigger */}
                      <button
                        type="button"
                        onClick={() => setIsPaymentMenuOpen((prev) => !prev)}
                        className={cn(
                          "w-full min-h-[52px] px-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#F4FBF7]/60 transition-colors",
                          isPaymentMenuOpen || formData.paymentMethod === "Auto Debit"
                            ? "rounded-t-[20px]"
                            : "rounded-[20px]"
                        )}
                      >
                        {formData.paymentMethod ? (
                          <>
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="shrink-0">{currentPaymentOption?.icon}</span>
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#02361B] truncate">
                                {currentPaymentOption?.label || formData.paymentMethod}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {formData.paymentMethod === "Auto Debit" && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-bold text-[#025E31]">
                                  Auto-Debit
                                </span>
                              )}
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#5A7D6B] transition-transform",
                                  isPaymentMenuOpen && "rotate-180 text-[#0B8F3B]"
                                )}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="text-[13.5px] sm:text-sm font-medium text-[#5A7D6B]">
                              Select Payment Type
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-[#5A7D6B] transition-transform shrink-0",
                                isPaymentMenuOpen && "rotate-180 text-[#0B8F3B]"
                              )}
                            />
                          </>
                        )}
                      </button>

                      {/* Payment Options List */}
                      {isPaymentMenuOpen && (
                        <div className="p-2 space-y-1 bg-[#F4FBF7] animate-in fade-in duration-150">
                          {PAYMENT_METHOD_OPTIONS.map((opt) => {
                            const isSelected = formData.paymentMethod === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                  const isAuto = opt.value === "Auto Debit";
                                  setFormData((prev) => ({
                                    ...prev,
                                    paymentMethod: opt.value,
                                    autoDebitEnabled: isAuto,
                                  }));
                                  clearError("paymentMethod");
                                  if (!isAuto) clearError("debitBankName");
                                  setIsPaymentMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer",
                                  isSelected
                                    ? "bg-[#ECFDF5] text-[#02361B] font-bold border border-[#A7F3D0]"
                                    : "hover:bg-white text-[#1B5E3A]"
                                )}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {opt.icon}
                                  <span className="truncate">{opt.label}</span>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#0B8F3B] shrink-0 stroke-[2.5]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Auto-Debit Bank & Account Rows */}
                      {formData.paymentMethod === "Auto Debit" && (
                        <>
                          <div>
                            <BankSelector
                              variant="grouped"
                              value={formData.debitBankName}
                              onChange={(bank) => {
                                setFormData((prev) => ({ ...prev, debitBankName: bank }));
                                clearError("debitBankName");
                              }}
                              currency={activeCurrency}
                              required
                              hasError={!!errors.debitBankName}
                              placeholder="Deduct From Bank (Debit Account)"
                            />
                            {errors.debitBankName && (
                              <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{errors.debitBankName}</span>
                              </p>
                            )}
                          </div>

                          <div>
                            <input
                              type="text"
                              inputMode="text"
                              placeholder="Debit Account No. / Last 4 Digits (Optional)"
                              value={formData.debitAccountNumber}
                              onChange={(e) =>
                                setFormData({ ...formData, debitAccountNumber: e.target.value })
                              }
                              className="w-full h-13 min-h-[52px] px-4 bg-transparent border-0 text-[14px] sm:text-sm font-bold text-[#02361B] placeholder:font-medium placeholder:text-[#5A7D6B]/80 focus:outline-none touch-manipulation"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    {errors.paymentMethod && (
                      <p className="text-[11px] font-semibold text-rose-500 px-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.paymentMethod}</span>
                      </p>
                    )}
                  </div>

                  {/* Section 2: Loan Share With */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "45ms" }}
                    ref={shareMenuRef}
                  >
                    <h2 className="text-[15px] font-black text-[#02361B]">Loan Share With</h2>

                    <div
                      className={cn(
                        "bg-white rounded-[20px] border shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]",
                        errors.vault ? "border-rose-300" : "border-[#D1FAE5]"
                      )}
                    >
                      {/* Trigger Row */}
                      <button
                        type="button"
                        onClick={() =>
                          setIsShareMenuOpen((prev) => {
                            if (prev) setShowOtherGroups(false);
                            return !prev;
                          })
                        }
                        className={cn(
                          "w-full min-h-[52px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F4FBF7]/60 transition-colors",
                          isShareMenuOpen ? "rounded-t-[20px]" : "rounded-[20px]"
                        )}
                      >
                        {!hasSelectedVault ? (
                          <>
                            <span className="text-[13.5px] sm:text-sm font-medium text-[#5A7D6B]">
                              Select Private or groups
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-[#5A7D6B] transition-transform shrink-0",
                                isShareMenuOpen && "rotate-180 text-[#0B8F3B]"
                              )}
                            />
                          </>
                        ) : formData.ownershipType === "personal" ? (
                          <>
                            <div className="min-w-0">
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#02361B] block truncate">
                                Personal Vault
                              </span>
                              <span className="text-[10.5px] text-[#5A7D6B] block">
                                Private &bull; Only you
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <MemberAvatarStack type="personal" size="sm" />
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#5A7D6B] transition-transform",
                                  isShareMenuOpen && "rotate-180 text-[#0B8F3B]"
                                )}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#02361B] block truncate">
                                {selectedFamily?.name || "Group Vault"}
                              </span>
                              <span className="text-[10.5px] text-[#5A7D6B] block">
                                Group Vault &bull; {selectedFamily?.members_count || 1}{" "}
                                {(selectedFamily?.members_count || 1) === 1 ? "Member" : "Members"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <MemberAvatarStack
                                members={selectedFamily?.members_preview}
                                count={selectedFamily?.members_count}
                                type="family"
                                size="sm"
                              />
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#5A7D6B] transition-transform",
                                  isShareMenuOpen && "rotate-180 text-[#0B8F3B]"
                                )}
                              />
                            </div>
                          </>
                        )}
                      </button>

                      {/* Inline Vault Selection List */}
                      {isShareMenuOpen && (
                        <div className="p-2 space-y-1 bg-[#F4FBF7] rounded-b-[20px] animate-in fade-in duration-150">
                          {(() => {
                            const isPersonalSelected =
                              hasSelectedVault && formData.ownershipType === "personal";
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setHasSelectedVault(true);
                                  setFormData((prev) => ({
                                    ...prev,
                                    ownershipType: "personal",
                                    familyId: null,
                                  }));
                                  clearError("vault");
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer touch-manipulation",
                                  isPersonalSelected
                                    ? "bg-[#ECFDF5] text-[#02361B] font-bold border border-[#A7F3D0]"
                                    : "hover:bg-white text-[#1B5E3A]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#02361B] block truncate">
                                    Personal Vault
                                  </span>
                                  <span className="text-[10.5px] font-medium text-[#5A7D6B] block">
                                    Private &bull; Only you
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack type="personal" size="sm" />
                                  {isPersonalSelected && (
                                    <Check className="w-4 h-4 text-[#0B8F3B] shrink-0 stroke-[2.5]" />
                                  )}
                                </div>
                              </button>
                            );
                          })()}

                          {families.map((fam) => {
                            const isSelected =
                              hasSelectedVault &&
                              formData.ownershipType === "family_shared" &&
                              formData.familyId === fam.id;
                            return (
                              <button
                                key={fam.id}
                                type="button"
                                onClick={() => {
                                  setHasSelectedVault(true);
                                  setFormData((prev) => ({
                                    ...prev,
                                    ownershipType: "family_shared",
                                    familyId: fam.id,
                                  }));
                                  clearError("vault");
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer touch-manipulation",
                                  isSelected
                                    ? "bg-[#ECFDF5] text-[#02361B] font-bold border border-[#A7F3D0]"
                                    : "hover:bg-white text-[#1B5E3A]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#02361B] block truncate">
                                    {fam.name}
                                  </span>
                                  <span className="text-[10.5px] font-medium text-[#5A7D6B] block">
                                    Group Vault &bull; {fam.members_count || 1}{" "}
                                    {(fam.members_count || 1) === 1 ? "Member" : "Members"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack
                                    members={fam.members_preview}
                                    count={fam.members_count}
                                    type="family"
                                    size="sm"
                                  />
                                  {isSelected && (
                                    <Check className="w-4 h-4 text-[#0B8F3B] shrink-0 stroke-[2.5]" />
                                  )}
                                </div>
                              </button>
                            );
                          })}

                          {otherOwnedFamilies.length > 0 && (
                            <div className="pt-1 mt-1 border-t border-[#E6F6EE]">
                              <button
                                type="button"
                                onClick={() => setShowOtherGroups((prev) => !prev)}
                                aria-expanded={showOtherGroups}
                                className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-white transition-colors cursor-pointer touch-manipulation"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[11px] font-bold text-[#1B5E3A] truncate">
                                    Existing Sub / Doc / Garage Groups
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-[#D1FAE5] text-[#02361B] text-[10px] font-extrabold leading-none shrink-0">
                                    {otherOwnedFamilies.length}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 text-[10.5px] font-bold text-[#025E31]">
                                  <span>{showOtherGroups ? "Hide" : "Show"}</span>
                                  <ChevronDown
                                    className={cn(
                                      "w-3.5 h-3.5 transition-transform duration-150",
                                      showOtherGroups && "rotate-180"
                                    )}
                                  />
                                </div>
                              </button>

                              {showOtherGroups && (
                                <div className="mt-1 space-y-1 max-h-44 overflow-y-auto pr-0.5 animate-in fade-in duration-150">
                                  {otherOwnedFamilies.map((fam) => {
                                    const isBusy = enablingFamilyId === fam.id;
                                    const existingScopeLabels = normalizeGroupFeatures(fam.features)
                                      .map((f) => GROUP_FEATURE_CONFIG[f].rowBadgeLabel)
                                      .join(", ");
                                    return (
                                      <button
                                        key={fam.id}
                                        type="button"
                                        disabled={enablingFamilyId !== null}
                                        onClick={async () => {
                                          if (enablingFamilyId !== null) return;
                                          setEnablingFamilyId(fam.id);
                                          setGroupActionError(null);
                                          try {
                                            const nextFeatures = mergeGroupFeature(fam.features, "emi");
                                            await familyService.updateFamily(fam.id, { features: nextFeatures });
                                            await refreshWorkspaces(true);
                                            setHasSelectedVault(true);
                                            setFormData((prev) => ({
                                              ...prev,
                                              ownershipType: "family_shared",
                                              familyId: fam.id,
                                            }));
                                            clearError("vault");
                                            setShowOtherGroups(false);
                                            setIsShareMenuOpen(false);
                                          } catch (err: unknown) {
                                            const errObj = err as { response?: { data?: { message?: string } } };
                                            setGroupActionError(
                                              errObj.response?.data?.message || "Could not enable EMI for this group."
                                            );
                                          } finally {
                                            setEnablingFamilyId(null);
                                          }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left bg-white/85 hover:bg-white border border-[#D1FAE5] hover:border-[#A7F3D0] text-[#1B5E3A] transition-colors cursor-pointer touch-manipulation disabled:opacity-60"
                                      >
                                        <div className="min-w-0">
                                          <span className="text-xs font-bold text-[#02361B] block truncate">
                                            {fam.name}
                                          </span>
                                          <span className="text-[10px] font-medium text-[#5A7D6B] block truncate">
                                            {existingScopeLabels} &bull; {fam.members_count || 1}{" "}
                                            {(fam.members_count || 1) === 1 ? "Member" : "Members"}
                                          </span>
                                        </div>
                                        <span className="px-2 py-1 rounded-lg bg-[#0B8F3B]/10 text-[#024D27] text-[10.5px] font-bold shrink-0">
                                          {isBusy ? "Adding..." : "+ Use for EMI"}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="px-2 pt-2 mt-1 border-t border-[#E6F6EE] flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#5A7D6B] text-[11px] font-medium">
                              {families.length === 0 ? "Need a shared EMI group?" : "Share with a new group?"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setGroupActionError(null);
                                setShowOtherGroups(false);
                                setIsShareMenuOpen(false);
                                setIsCreateGroupOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#0B8F3B]/10 hover:bg-[#0B8F3B]/15 font-bold text-[#024D27] inline-flex items-center gap-1 transition-colors cursor-pointer active:scale-95 touch-manipulation"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Create EMI Group</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {errors.vault && (
                      <p className="text-[11px] font-semibold text-rose-500 px-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.vault}</span>
                      </p>
                    )}

                    {groupActionError && (
                      <p className="text-[11px] font-semibold text-rose-500 px-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{groupActionError}</span>
                      </p>
                    )}
                  </div>

                  {/* Section 3: Automated Reminder Alerts */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "90ms" }}
                    ref={reminderTimeRef}
                  >
                    <h2 className="text-[15px] font-black text-[#02361B]">
                      Automated Reminder Alerts
                    </h2>

                    <div className="bg-white rounded-[20px] border border-[#D1FAE5] shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-[#E6F6EE]">
                      {/* Row 1: 4 Compact Cadence Checkboxes */}
                      <div className="px-3.5 py-3.5 grid grid-cols-4 gap-1.5 sm:gap-2">
                        {[
                          { key: "reminder7Days" as const, label: "7 Days" },
                          { key: "reminder3Days" as const, label: "3 Days" },
                          { key: "reminder1Day" as const, label: "1 Day" },
                          { key: "reminderDueDate" as const, label: "Due Date" },
                        ].map((item) => {
                          const checked = formData[item.key];
                          return (
                            <label
                              key={item.key}
                              className="flex items-center justify-center sm:justify-start gap-1.5 py-1 rounded-xl cursor-pointer select-none touch-manipulation"
                            >
                              <span
                                className={cn(
                                  "w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                                  checked
                                    ? "bg-[#0B8F3B] border-[#0B8F3B] text-white"
                                    : "bg-[#ECFDF5] border-[#A7F3D0] text-transparent"
                                )}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={checked}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    [item.key]: e.target.checked,
                                  }))
                                }
                              />
                              <span className="text-[11px] sm:text-xs font-semibold text-[#1B5E3A] truncate">
                                {item.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {/* Row 2: Reminder Time */}
                      {(() => {
                        const hasActiveReminderDays =
                          formData.reminder7Days ||
                          formData.reminder3Days ||
                          formData.reminder1Day ||
                          formData.reminderDueDate;
                        const displayTime = isUsingDefaultReminderTime
                          ? userDefaultReminderTime
                          : formData.reminderTime;

                        return (
                          <div>
                            <div className="px-4 min-h-[52px] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                disabled={!hasActiveReminderDays}
                                onClick={() => {
                                  if (!hasActiveReminderDays) return;
                                  setIsReminderTimeOpen((prev) => !prev);
                                }}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer py-2 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Clock className="w-4 h-4 text-[#02361B] shrink-0" />
                                <span className="text-[13.5px] sm:text-sm font-medium text-[#1B5E3A] truncate">
                                  Reminder Time
                                </span>
                              </button>

                              {hasActiveReminderDays ? (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setIsReminderTimeOpen((prev) => !prev)}
                                    className="px-2 py-1 rounded-lg hover:bg-[#ECFDF5] inline-flex items-center gap-1.5 text-sm font-black text-[#02361B] cursor-pointer transition-colors"
                                  >
                                    <span>{formatReminderTimeDisplay(displayTime)}</span>
                                    <span
                                      className={cn(
                                        "px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                                        isUsingDefaultReminderTime
                                          ? "bg-[#F4FBF7] text-[#5A7D6B] border-[#D1FAE5]"
                                          : "bg-[#ECFDF5] text-[#025E31] border-[#A7F3D0]"
                                      )}
                                    >
                                      {isUsingDefaultReminderTime ? "Default" : "Custom"}
                                    </span>
                                  </button>

                                  {!isUsingDefaultReminderTime && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsUsingDefaultReminderTime(true);
                                        setFormData((prev) => ({
                                          ...prev,
                                          reminderTime: userDefaultReminderTime,
                                        }));
                                      }}
                                      title={`Reset to Reminder Settings default (${formatReminderTimeDisplay(userDefaultReminderTime)})`}
                                      aria-label="Reset to default reminder time"
                                      className="p-1 rounded-md hover:bg-[#ECFDF5] text-[#5A7D6B] hover:text-[#02361B] cursor-pointer transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs font-semibold text-[#5A7D6B]">
                                  Alerts Off
                                </span>
                              )}
                            </div>

                            {isReminderTimeOpen && hasActiveReminderDays && (
                              <div className="px-4 pb-3.5 pt-2.5 border-t border-[#E6F6EE] bg-[#F4FBF7] rounded-b-[20px] animate-in fade-in duration-150">
                                <ReminderTimePickerPanel
                                  theme="emerald"
                                  value={
                                    isUsingDefaultReminderTime
                                      ? null
                                      : normalizeReminderTime(formData.reminderTime)
                                  }
                                  defaultTime={userDefaultReminderTime}
                                  allowUseDefault
                                  onSelect={(nextTime) => {
                                    if (!nextTime) {
                                      setIsUsingDefaultReminderTime(true);
                                      setFormData((prev) => ({
                                        ...prev,
                                        reminderTime: userDefaultReminderTime,
                                      }));
                                    } else {
                                      setIsUsingDefaultReminderTime(false);
                                      setFormData((prev) => ({
                                        ...prev,
                                        reminderTime: nextTime,
                                      }));
                                    }
                                    setIsReminderTimeOpen(false);
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Navigation Buttons */}
              <div className="pt-2 flex items-center gap-3">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous Step"
                    className="w-12 h-12 min-h-[48px] rounded-2xl bg-white hover:bg-emerald-50/70 border border-emerald-100/90 shadow-xs flex items-center justify-center text-[#02361B] transition-all cursor-pointer active:scale-95 shrink-0 touch-manipulation"
                  >
                    <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                  </button>
                )}

                {currentStep < 4 ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleNext();
                    }}
                    className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-glow text-white text-sm font-extrabold shadow-md shadow-emerald-600/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.99] touch-manipulation"
                  >
                    <span>Next Step</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSubmit();
                    }}
                    className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-glow text-white text-sm font-extrabold shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 touch-manipulation"
                  >
                    <span>
                      {isEditMode
                        ? isSubmitting
                          ? "Saving Changes..."
                          : "Save Changes"
                        : isSubmitting
                        ? "Saving EMI..."
                        : "Save EMI"}
                    </span>
                    <Check className="w-4 h-4 stroke-[2.8]" />
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN (DESKTOP lg+): Live Amortization & Smart Preview Card */}
          <div
            style={{ animationDelay: "80ms" }}
            className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4 animate-emi-calendar-in"
          >
            <div className="bg-white rounded-[22px] border border-[#D1FAE5] p-5 shadow-[0_4px_24px_-4px_rgba(2,54,27,0.07)] space-y-5">
              {/* Header Badge */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    key={formData.loanCategory || "empty"}
                    style={
                      selectedCategoryCard
                        ? {
                            background: selectedCategoryCard.gradient,
                            borderColor: selectedCategoryCard.rimBorder,
                          }
                        : undefined
                    }
                    className={cn(
                      "w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden shadow-2xs animate-emi-thumb-pop",
                      !selectedCategoryCard && "bg-[#EDF8F2] border-[#A7F3D0]"
                    )}
                  >
                    {renderLoanThumbnail("w-7 h-7", "w-5 h-5")}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#5A7D6B] uppercase tracking-wider block truncate">
                      {formData.bankName || "Loan Preview"}
                    </span>
                    <h4 className="text-xs font-black text-[#02361B] truncate">
                      {formData.loanName ||
                        (formData.bankName
                          ? `${formData.bankName} ${formData.loanCategory || "Loan"}`
                          : isEditMode
                          ? "Edit Loan"
                          : "New Loan")}
                    </h4>
                  </div>
                </div>

                {loanMode === "running" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 shrink-0">
                    <History className="w-2.5 h-2.5 text-emerald-700" />
                    <span>
                      Running ({paidCountNum}/{tenureNum || "?"})
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 shrink-0">
                    Auto-Schedule
                  </span>
                )}
              </div>

              {/* Group Vault Banner */}
              {hasSelectedVault && formData.ownershipType === "family_shared" && selectedFamily && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-teal-50/70 border border-teal-200/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MemberAvatarStack
                      members={selectedFamily.members_preview}
                      count={selectedFamily.members_count}
                      type="family"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-teal-950 truncate block">
                        {selectedFamily.name}
                      </span>
                      <span className="text-[10px] font-medium text-teal-700 block">
                        Shared Group &bull; {selectedFamily.members_count || 1} members
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-extrabold text-teal-800 bg-white px-2 py-0.5 rounded-full border border-teal-200 shrink-0">
                    Group Vault
                  </span>
                </div>
              )}

              <PreviewBreakdownBody
                currency={activeCurrency}
                currencySymbol={activeCurrencySymbol}
                activeEmiNum={activeEmiNum}
                hasBrokenPeriod={hasBrokenPeriod}
                firstMonthEmi={firstMonthEmi}
                tenureNum={tenureNum}
                loanMode={loanMode}
                paidCountNum={paidCountNum}
                runningProgressPct={runningProgressPct}
                remainingMonths={remainingMonths}
                principalPct={principalPct}
                interestPct={interestPct}
                totalPayable={totalPayable}
                principalNum={principalNum}
                feeNum={feeNum}
                isFeeFinanced={isFeeFinanced}
                effectivePrincipal={effectivePrincipal}
                netDisbursedAmount={netDisbursedAmount}
                estimatedRemainingPrincipal={estimatedRemainingPrincipal}
                totalInterest={totalInterest}
                totalCostOfLoan={totalCostOfLoan}
                loanStartDate={formData.loanStartDate}
                firstEmiDate={formData.firstEmiDate}
                maturityDateStr={maturityDateStr}
                reminderEnabled={
                  formData.reminder7Days ||
                  formData.reminder3Days ||
                  formData.reminder1Day ||
                  formData.reminderDueDate
                }
                reminderTime={
                  isUsingDefaultReminderTime ? userDefaultReminderTime : formData.reminderTime
                }
                isUsingDefaultReminderTime={isUsingDefaultReminderTime}
              />
            </div>
          </div>
        </div>

        {/* Mobile Live Amortization Bottom Sheet Modal (1:1 MarkAsPaid Emerald Standard — Portaled to body) */}
        {isMobilePreviewOpen &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-amortization-sheet-title"
              className="fixed inset-0 z-[120] flex items-end justify-center lg:hidden bg-[#02361B]/45 backdrop-blur-xs animate-popup-backdrop"
              onClick={() => setIsMobilePreviewOpen(false)}
            >
            <div
              className="w-full max-h-[86vh] bg-[#EDF8F2] rounded-t-[28px] shadow-[0_-10px_32px_rgba(2,54,27,0.2)] flex flex-col overflow-hidden animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle */}
              <div className="pt-2.5 pb-2 flex justify-center shrink-0">
                <div className="w-10 h-1 bg-[#C2D6CC] rounded-full" />
              </div>

              {/* Clean Header (Borderless, No X on Mobile — 1:1 Mobile Standard) */}
              <div className="px-4.5 pb-3 flex items-center gap-3 shrink-0">
                <div
                  style={
                    selectedCategoryCard
                      ? {
                          background: selectedCategoryCard.gradient,
                          borderColor: selectedCategoryCard.rimBorder,
                        }
                      : undefined
                  }
                  className={cn(
                    "w-10.5 h-10.5 rounded-[13px] border flex items-center justify-center shrink-0 overflow-hidden",
                    !selectedCategoryCard && "bg-white border-[#A7F3D0]"
                  )}
                >
                  {renderLoanThumbnail("w-7.5 h-7.5", "w-5 h-5")}
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="mobile-amortization-sheet-title"
                    className="text-[15.5px] font-black text-[#02361B] truncate leading-tight"
                  >
                    {formData.loanName ||
                      (formData.bankName
                        ? `${formData.bankName} ${formData.loanCategory || "Loan"}`
                        : "EMI Breakdown")}
                  </h3>
                  <span className="text-[11.5px] font-semibold text-[#5A7D6B] block truncate mt-0.5">
                    {formData.bankName
                      ? `${formData.bankName} • ${formData.loanCategory || "Loan"}`
                      : "Live Amortization Preview"}
                  </span>
                </div>
              </div>

              {/* Scrollable Sheet Body */}
              <div className="flex-1 overflow-y-auto px-4.5 pb-4 space-y-3">
                <PreviewBreakdownBody
                  compact
                  sheetMode
                  currency={activeCurrency}
                  currencySymbol={activeCurrencySymbol}
                  activeEmiNum={activeEmiNum}
                  hasBrokenPeriod={hasBrokenPeriod}
                  firstMonthEmi={firstMonthEmi}
                  tenureNum={tenureNum}
                  loanMode={loanMode}
                  paidCountNum={paidCountNum}
                  runningProgressPct={runningProgressPct}
                  remainingMonths={remainingMonths}
                  principalPct={principalPct}
                  interestPct={interestPct}
                  totalPayable={totalPayable}
                  principalNum={principalNum}
                  feeNum={feeNum}
                  isFeeFinanced={isFeeFinanced}
                  effectivePrincipal={effectivePrincipal}
                  netDisbursedAmount={netDisbursedAmount}
                  estimatedRemainingPrincipal={estimatedRemainingPrincipal}
                  totalInterest={totalInterest}
                  totalCostOfLoan={totalCostOfLoan}
                  loanStartDate={formData.loanStartDate}
                  firstEmiDate={formData.firstEmiDate}
                  maturityDateStr={maturityDateStr}
                  reminderEnabled={
                    formData.reminder7Days ||
                    formData.reminder3Days ||
                    formData.reminder1Day ||
                    formData.reminderDueDate
                  }
                  reminderTime={
                    isUsingDefaultReminderTime ? userDefaultReminderTime : formData.reminderTime
                  }
                  isUsingDefaultReminderTime={isUsingDefaultReminderTime}
                />
              </div>

              {/* Sticky White Footer Done CTA */}
              <div className="bg-white border-t border-[#D1FAE5] px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0">
                <button
                  type="button"
                  onClick={() => setIsMobilePreviewOpen(false)}
                  className="w-full h-11.5 min-h-[46px] rounded-[14px] btn-gradient-glow text-white text-sm font-extrabold shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center touch-manipulation"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Compact Unified Success Overlay (1:1 Mobile Standard) */}
      {successOverlay && (
        <MyVelloSuccessOverlay
          theme="emerald"
          headline={successOverlay.headline}
          subtitle={successOverlay.subtitle}
          caption={successOverlay.caption}
          onComplete={() => router.replace(successOverlay.redirectTo)}
        />
      )}

      {/* Multi-Page Camera Document Scanner Modal — loaded on demand */}
      {isCameraScannerOpen && (
        <CameraScannerModal
          isOpen={isCameraScannerOpen}
          onClose={() => setIsCameraScannerOpen(false)}
          scanStatus={scanStatus}
          scanError={scanError}
          onScanPages={async (files) => {
            await handleWizardAutoFillFiles(files, {
              sourceApp: "camera_scan",
              enhanceDocument: true,
              closeCameraOnSuccess: true,
            });
          }}
        />
      )}

      {/* Inline Create EMI Group Modal — preserves in-progress wizard fields */}
      {isCreateGroupOpen && (
        <CreateGroupModal
          isOpen={isCreateGroupOpen}
          defaultFeature="emi"
          onClose={() => setIsCreateGroupOpen(false)}
          onCreated={async (created) => {
            await refreshWorkspaces(true);
            if (normalizeGroupFeatures(created.features).includes("emi")) {
              setHasSelectedVault(true);
              setFormData((prev) => ({
                ...prev,
                ownershipType: "family_shared",
                familyId: created.id,
              }));
              clearError("vault");
              setIsShareMenuOpen(false);
            }
          }}
        />
      )}
    </DashboardLayout>
  );
}
