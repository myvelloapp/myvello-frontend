"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { AiScanProgressBar } from "@/components/common/AiScanProgressBar";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Image as ImageIcon, AlertTriangle, AlertCircle } from "lucide-react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  RefreshCw,
  Upload,
  Camera,
  Sparkles,
  X,
  ChevronDown,
  Plus,
} from "@/components/icons/SolarIcons";
import { MyVelloSuccessOverlay } from "@/components/common/MyVelloSuccessOverlay";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SubscriptionServiceSelector } from "@/components/subscriptions/SubscriptionServiceSelector";
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { BankSelector } from "@/components/ui/BankSelector";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { CreateGroupModal } from "@/components/groups/CreateJoinGroupModals";
import { NewSubscriptionSkeleton } from "@/components/subscriptions/NewSubscriptionSkeleton";
import { ReminderTimePickerPanel } from "@/components/common/ReminderTimePickerPanel";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import {
  subscriptionService,
  type SubscriptionCategory,
} from "@/services/subscriptionService";
import { detectedEventService } from "@/services/detectedEventService";
import { familyService } from "@/services/familyService";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { PAYMENT_METHOD_OPTIONS } from "@/lib/categoryConfig";
import {
  GROUP_FEATURE_CONFIG,
  mergeGroupFeature,
  normalizeGroupFeatures,
  splitFamiliesByFeature,
} from "@/lib/groupFeatures";
import {
  computeMonthlyEquivalent,
  formatSubscriptionDate,
  getBillingCycleLabel,
  getSubscriptionVisualTheme,
  toLocalIsoDateString,
} from "@/lib/subscriptionBrands";
import {
  findSubscriptionCatalogItem,
  type SubscriptionCatalogItem,
} from "@/lib/subscriptionCatalog";
import {
  buildSubscriptionDraftFromEvent,
  clearScannedSubscriptionDraft,
  readScannedSubscriptionDraft,
  type ScannedSubscriptionDraft,
} from "@/lib/omniParser";
import { formatCurrency } from "@/lib/formatters";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";
import type { BillingCycle, Subscription } from "@/types/subscription";

const CameraScannerModal = dynamic(
  () =>
    import("@/components/capture/CameraScannerModal").then(
      (mod) => mod.CameraScannerModal
    ),
  { ssr: false }
);

const CURRENCY_OPTIONS = [
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
  { code: "AED", symbol: "AED", label: "AED" },
] as const;

const BILLING_CYCLE_PILLS: Array<{ value: BillingCycle; label: string }> = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "half_yearly", label: "6 Mos" },
  { value: "weekly", label: "Weekly" },
];

function addBillingCycleToIso(startDateStr: string, cycle: BillingCycle): string {
  const base = startDateStr ? new Date(`${startDateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return new Date().toISOString().split("T")[0];

  const next = new Date(base.getTime());
  switch (cycle) {
    case "daily":
      next.setDate(next.getDate() + 1);
      break;
    case "weekly":
      next.setDate(next.getDate() + 7);
      break;
    case "quarterly":
      next.setMonth(next.getMonth() + 3);
      break;
    case "half_yearly":
      next.setMonth(next.getMonth() + 6);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + 1);
      break;
    case "monthly":
    default:
      next.setMonth(next.getMonth() + 1);
      break;
  }

  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface SubscriptionFormWizardProps {
  editSubscriptionId?: number;
}

/**
 * Dedicated minimal 2-step popup wizard for Add / Edit Subscription,
 * mirroring EmiFormWizard's layout and grouped card patterns in Violet.
 */
export function SubscriptionFormWizard({
  editSubscriptionId,
}: SubscriptionFormWizardProps) {
  const router = useRouter();
  const { goBack } = useAppNavigation();
  const { user } = useAuth();
  const {
    activeWorkspace,
    families: allFamilies,
    refreshWorkspaces,
  } = useWorkspace();

  const { scoped: subFamilies, enableableOther: otherOwnedFamilies } = useMemo(
    () => splitFamiliesByFeature(allFamilies, "subscription"),
    [allFamilies]
  );

  const isEditMode = Boolean(editSubscriptionId);
  const [loadedEditId, setLoadedEditId] = useState<number | null>(null);
  const isBooting = Boolean(editSubscriptionId) && loadedEditId !== editSubscriptionId;
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [isPopupExiting, setIsPopupExiting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successOverlay, setSuccessOverlay] = useState<{
    name: string;
    priceCaption: string;
    isEdit: boolean;
    redirectTo: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Catalog & categories
  const [categories, setCategories] = useState<SubscriptionCategory[]>([]);
  const [linkedDiscoveryId, setLinkedDiscoveryId] = useState<number | null>(null);

  // Core minimal state
  const todayIso = useMemo(() => new Date().toISOString().split("T")[0], []);
  const [merchant, setMerchant] = useState("");
  const [name, setName] = useState("");
  const [isCustomName, setIsCustomName] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<string>(
    user?.preferred_currency || "INR"
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [autoRenewal, setAutoRenewal] = useState(true);
  const [startDate, setStartDate] = useState(todayIso);
  const [nextPaymentDate, setNextPaymentDate] = useState(() =>
    addBillingCycleToIso(todayIso, "monthly")
  );
  const [isManualNextDate, setIsManualNextDate] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [debitBankName, setDebitBankName] = useState("");
  const [debitAccountNumber, setDebitAccountNumber] = useState("");
  const [ownershipType, setOwnershipType] = useState<"personal" | "family_shared">(
    "personal"
  );
  const [familyId, setFamilyId] = useState<number | null>(null);
  const [hasSelectedVault, setHasSelectedVault] = useState(true);
  const [reminder7Days, setReminder7Days] = useState(true);
  const [reminder3Days, setReminder3Days] = useState(true);
  const [reminder1Day, setReminder1Day] = useState(true);
  const [reminderDueDate, setReminderDueDate] = useState(true);

  const userDefaultReminderTime = useMemo(
    () =>
      normalizeReminderTime(user?.notification_preferences?.default_reminder_time) ||
      DEFAULT_REMINDER_TIME,
    [user?.notification_preferences?.default_reminder_time]
  );
  const [reminderTime, setReminderTime] = useState<string>(DEFAULT_REMINDER_TIME);
  const [isReminderTimeOpen, setIsReminderTimeOpen] = useState(false);
  const [isUsingDefaultReminderTime, setIsUsingDefaultReminderTime] = useState(
    !isEditMode
  );

  // Interactive UI panels
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isPaymentMenuOpen, setIsPaymentMenuOpen] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [showOtherGroups, setShowOtherGroups] = useState(false);
  const [enablingFamilyId, setEnablingFamilyId] = useState<number | null>(null);
  const [groupActionError, setGroupActionError] = useState<string | null>(null);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);

  // On-device upload / camera receipt auto-fill
  const wizardScanInputRef = useRef<HTMLInputElement>(null);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [scanEngine, setScanEngine] = useState<"gemini_vision" | "local_ocr" | null>(null);
  const [mixedConflictReason, setMixedConflictReason] = useState<string | null>(null);
  const [existingSubscriptions, setExistingSubscriptions] = useState<Subscription[]>([]);
  const [allowDuplicateAnyway, setAllowDuplicateAnyway] = useState(false);

  // Load existing active/paused subscriptions for live duplicate prevention (create mode only)
  useEffect(() => {
    if (isEditMode) return;
    let active = true;
    subscriptionService
      .getSubscriptions({ status: "all" })
      .then((res) => {
        if (!active) return;
        const list = (res.subscriptions || []).filter(
          (s) => s.status === "active" || s.status === "paused"
        );
        setExistingSubscriptions(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEditMode]);

  const liveDuplicateMatch = useMemo(() => {
    if (isEditMode || existingSubscriptions.length === 0) return null;
    const norm = (s?: string | null) =>
      (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const mKey = norm(merchant);
    const nKey = norm(name);
    const amt = Number(amount) || 0;
    if (!mKey && !nKey) return null;

    for (const sub of existingSubscriptions) {
      if (sub.billing_cycle !== billingCycle) continue;
      if (sub.ownership_type !== ownershipType) continue;
      if (ownershipType === "family_shared" && (sub.family_id ?? null) !== (familyId ?? null)) {
        continue;
      }
      const exM = norm(sub.merchant);
      const exN = norm(sub.name);
      const sameNameAndMerchant =
        Boolean(nKey && exN === nKey && mKey && exM === mKey);
      const sameMerchant = Boolean(mKey && exM && exM === mKey);
      const amtClose =
        amt > 0 && Math.abs(Number(sub.amount) - amt) <= Math.max(5, amt * 0.01);
      if ((sameNameAndMerchant && amtClose) || (sameMerchant && amtClose) || sameNameAndMerchant) {
        return sub;
      }
    }
    return null;
  }, [isEditMode, existingSubscriptions, merchant, name, billingCycle, amount, ownershipType, familyId]);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const hasAppliedDraftRef = useRef(false);

  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const paymentMenuRef = useRef<HTMLDivElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const reminderTimeRef = useRef<HTMLDivElement>(null);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Fetch subscription categories
  useEffect(() => {
    subscriptionService
      .getCategories()
      .then((list) => {
        setCategories(list || []);
        setCategoryId((prev) => (prev === "" && list?.[0]?.id ? list[0].id : prev));
      })
      .catch(() => {});
  }, []);

  // Load existing subscription in Edit mode
  useEffect(() => {
    if (!editSubscriptionId) return;

    let cancelled = false;
    subscriptionService
      .getSubscription(editSubscriptionId)
      .then((sub) => {
        if (cancelled) return;
        setMerchant(sub.merchant || sub.name);
        setName(sub.name);
        setIsCustomName(true);
        setWebsiteUrl(sub.website_url || "");
        if (sub.category_id) setCategoryId(sub.category_id);
        setAmount(String(sub.amount));
        setCurrency(sub.currency || "INR");
        setBillingCycle(sub.billing_cycle || "monthly");
        setAutoRenewal(Boolean(sub.auto_renewal));
        setStartDate(toLocalIsoDateString(sub.start_date, todayIso));
        setNextPaymentDate(toLocalIsoDateString(sub.next_payment_date, todayIso));
        setIsManualNextDate(true);
        setPaymentMethod(sub.payment_method || "Auto Debit");
        setDebitBankName(sub.debit_bank_name || "");
        setDebitAccountNumber(sub.debit_account_number || "");
        setOwnershipType(sub.ownership_type || "personal");
        setFamilyId(sub.family_id || null);
        setHasSelectedVault(true);

        const days = Array.isArray(sub.reminder_days_before)
          ? sub.reminder_days_before
          : [7, 3, 1, 0];
        const remEnabled = sub.reminder_enabled !== false;
        setReminder7Days(remEnabled ? days.includes(7) : false);
        setReminder3Days(remEnabled ? days.includes(3) : false);
        setReminder1Day(remEnabled ? days.includes(1) : false);
        setReminderDueDate(remEnabled ? days.includes(0) : false);

        const storedReminderTime = normalizeReminderTime(sub.reminder_time);
        setIsUsingDefaultReminderTime(!storedReminderTime);
        setReminderTime(storedReminderTime || userDefaultReminderTime);
      })
      .catch(() => {
        if (!cancelled) {
          setFormError("Unable to load subscription details for editing.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadedEditId(editSubscriptionId);
      });

    return () => {
      cancelled = true;
    };
  }, [editSubscriptionId, todayIso, userDefaultReminderTime]);

  const applyScannedDraft = useCallback(
    (draft: ScannedSubscriptionDraft) => {
      const m = (draft.merchant || draft.name || "").trim();
      const catalogItem = findSubscriptionCatalogItem(m);

      if (draft.discoveryId) setLinkedDiscoveryId(draft.discoveryId);
      if (catalogItem) {
        setMerchant(catalogItem.merchant);
        setName(draft.name || catalogItem.name);
        setWebsiteUrl(`https://${catalogItem.domain}`);
      } else if (m) {
        setMerchant(m);
        setName(draft.name || m);
      }

      if (draft.amount && draft.amount > 0) {
        setAmount(String(draft.amount));
      }
      if (draft.currency) setCurrency(draft.currency);
      const nextCycle = (draft.billingCycle as BillingCycle) || "monthly";
      setBillingCycle(nextCycle);

      if (draft.startDate) {
        setStartDate(draft.startDate);
        setNextPaymentDate(addBillingCycleToIso(draft.startDate, nextCycle));
      }

      const targetSlug = draft.categorySlug || catalogItem?.categorySlug;
      if (targetSlug && categories.length > 0) {
        const foundCat = categories.find((c) => c.slug === targetSlug);
        if (foundCat) setCategoryId(foundCat.id);
      }

      if (!isEditMode && activeWorkspace?.type === "family" && Number(activeWorkspace.id) > 0) {
        setOwnershipType("family_shared");
        setFamilyId(Number(activeWorkspace.id));
        setHasSelectedVault(true);
      } else if (!isEditMode && !hasSelectedVault) {
        setOwnershipType("personal");
        setFamilyId(null);
        setHasSelectedVault(true);
      }

      setScanEngine(draft.source === "AI Vision" ? "gemini_vision" : "local_ocr");
      setScanBanner(
        draft.source === "AI Vision"
          ? "Auto-filled with AI Vision — verify plan details below."
          : draft.source === "receipt_ocr"
          ? "Scanned locally — verify plan details below."
          : "Auto-filled from scanned receipt or alert."
      );
    },
    [categories, isEditMode, activeWorkspace, hasSelectedVault]
  );

  // Hydrate scanned discovery draft from ?from_scan=1
  useEffect(() => {
    if (isEditMode || typeof window === "undefined" || hasAppliedDraftRef.current) {
      return;
    }
    if (!window.location.search.includes("from_scan=1")) return;
    const draft = readScannedSubscriptionDraft();
    if (draft) {
      hasAppliedDraftRef.current = true;
      queueMicrotask(() => {
        applyScannedDraft(draft);
      });
    }
  }, [applyScannedDraft, isEditMode]);

  // Outside click handlers for inline dropdowns
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(target)) {
        setIsCategoryMenuOpen(false);
      }
      if (paymentMenuRef.current && !paymentMenuRef.current.contains(target)) {
        setIsPaymentMenuOpen(false);
      }
      if (shareMenuRef.current && !shareMenuRef.current.contains(target)) {
        setIsShareMenuOpen(false);
        setShowOtherGroups(false);
      }
      if (reminderTimeRef.current && !reminderTimeRef.current.contains(target)) {
        setIsReminderTimeOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    setIsPopupExiting(true);
    setTimeout(() => {
      goBack({
        fallback: editSubscriptionId
          ? `/subscriptions/${editSubscriptionId}`
          : "/subscriptions",
      });
    }, 220);
  }, [goBack, isPopupExiting, editSubscriptionId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
        if (isReminderTimeOpen) {
          setIsReminderTimeOpen(false);
          return;
        }
        if (isMobilePreviewOpen) setIsMobilePreviewOpen(false);
        else if (!isCameraScannerOpen && !isCreateGroupOpen) handleClosePopup();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleClosePopup,
    isPaymentMenuOpen,
    isShareMenuOpen,
    isReminderTimeOpen,
    isMobilePreviewOpen,
    isCameraScannerOpen,
    isCreateGroupOpen,
  ]);

  const handleSelectCatalogItem = (item: SubscriptionCatalogItem) => {
    setMerchant(item.merchant);
    if (!isCustomName || !name.trim()) {
      setName(item.name);
      setIsCustomName(false);
    }
    setWebsiteUrl(`https://${item.domain}`);
    clearError("merchant");
    clearError("name");

    const matchedCat = categories.find((c) => c.slug === item.categorySlug);
    if (matchedCat) {
      setCategoryId(matchedCat.id);
    }

    // Apply primary preset plan if amount hasn't been entered yet
    if (!amount && item.plans && item.plans.length > 0) {
      const firstPlan = item.plans[0];
      setAmount(String(firstPlan.amount));
      setBillingCycle(firstPlan.cycle);
      if (firstPlan.currency) setCurrency(firstPlan.currency);
      if (!isManualNextDate) {
        setNextPaymentDate(addBillingCycleToIso(startDate, firstPlan.cycle));
      }
      clearError("amount");
    }
  };

  const handleWizardAutoFillFiles = async (fileList: FileList | File[]) => {
    setScanError(null);
    setScanBanner(null);
    try {
      const { parseFinancialFilesSmart } = await import(
        "@/services/detectedEventService"
      );
      const { parsed: result } = await parseFinancialFilesSmart(
        Array.from(fileList),
        {
          mode: "subscription",
          sourceApp: "receipt_upload",
          onProgress: (status) => setScanStatus(status),
        }
      );
      setScanStatus(null);
      if (!result.accepted || !result.extracted_data) {
        setScanError(
          result.reject_reason === "otp_or_security_shield"
            ? "Blocked by Zero-OTP Security Shield: OTP/security alerts are never processed."
            : "Could not extract a clear subscription amount from that file. Please enter details manually."
        );
        return;
      }
      setMixedConflictReason(
        result.is_mixed_documents
          ? result.conflict_reason ||
              "Attached files appear to belong to different subscriptions or receipts. Only the first receipt was used."
          : null
      );
      applyScannedDraft(
        buildSubscriptionDraftFromEvent(result.extracted_data, {
          source: result.engine === "gemini_vision" ? "AI Vision" : "receipt_ocr",
        })
      );
      setIsCameraScannerOpen(false);
    } catch (e: unknown) {
      setScanStatus(null);
      setScanError(
        (e as { message?: string })?.message || "Failed to scan file."
      );
    }
  };

  const matchedCatalog = useMemo(
    () => findSubscriptionCatalogItem(merchant),
    [merchant]
  );

  const currentPaymentOption = useMemo(
    () => PAYMENT_METHOD_OPTIONS.find((opt) => opt.value === paymentMethod) || null,
    [paymentMethod]
  );

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId]
  );

  const selectedFamily = useMemo(
    () => subFamilies.find((f) => f.id === familyId) || null,
    [subFamilies, familyId]
  );

  const brandTheme = useMemo(
    () =>
      getSubscriptionVisualTheme({
        name: name || merchant,
        merchant,
        websiteUrl: matchedCatalog ? `https://${matchedCatalog.domain}` : websiteUrl,
        categoryName: selectedCategoryObj?.name,
      }),
    [name, merchant, matchedCatalog, websiteUrl, selectedCategoryObj]
  );

  const numericAmount = Number(amount) || 0;
  const monthlyEquivalent = computeMonthlyEquivalent(numericAmount, billingCycle);
  const annualProjected = monthlyEquivalent * 12;

  const activeCurrencyMeta =
    CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0];

  const validateStep1 = () => {
    const nextErrs: Record<string, string> = {};
    if (!merchant.trim()) {
      nextErrs.merchant = "Select or enter a service / platform.";
    }
    if (!name.trim()) {
      nextErrs.name = "Enter a subscription plan name.";
    }
    if (!amount || numericAmount <= 0) {
      nextErrs.amount = "Enter a valid billing amount.";
    }
    setErrors((prev) => ({ ...prev, ...nextErrs }));
    return Object.keys(nextErrs).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setCurrentStep(2);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validateStep1()) {
      setCurrentStep(1);
      return;
    }
    const step2Errors: Record<string, string> = {};
    if (!nextPaymentDate) {
      step2Errors.nextPaymentDate = "Please select the next renewal date.";
    }
    if (!paymentMethod.trim()) {
      step2Errors.paymentMethod = "Please select a payment method.";
    }
    if (paymentMethod === "Auto Debit" && !debitBankName.trim()) {
      step2Errors.debitBankName = "Please select or enter the bank account for Auto Debit.";
    }
    if (!hasSelectedVault) {
      step2Errors.vault = "Please choose Personal Vault or a shared group.";
    }
    if (Object.keys(step2Errors).length > 0) {
      setErrors((prev) => ({ ...prev, ...step2Errors }));
      return;
    }

    if (!isEditMode && liveDuplicateMatch && !allowDuplicateAnyway) {
      setFormError(
        `Duplicate prevented: '${liveDuplicateMatch.name}' is already tracked in your subscriptions. Check the box above to create a separate entry anyway.`
      );
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const reminderDaysBefore: number[] = [];
    if (reminder7Days) reminderDaysBefore.push(7);
    if (reminder3Days) reminderDaysBefore.push(3);
    if (reminder1Day) reminderDaysBefore.push(1);
    if (reminderDueDate) reminderDaysBefore.push(0);

    const cleanReminderTime = isUsingDefaultReminderTime
      ? null
      : normalizeReminderTime(reminderTime);

    const resolvedDomain = matchedCatalog?.domain
      ? `https://${matchedCatalog.domain}`
      : websiteUrl || null;

    const payload: Partial<Subscription> & { force_create?: boolean } = {
      name: name.trim(),
      merchant: merchant.trim(),
      category_id: categoryId ? Number(categoryId) : null,
      website_url: resolvedDomain,
      amount: Number(numericAmount.toFixed(2)),
      currency,
      billing_cycle: billingCycle,
      start_date: startDate || todayIso,
      next_payment_date: nextPaymentDate,
      payment_method: paymentMethod.trim() || "Auto Debit",
      debit_bank_name:
        paymentMethod === "Auto Debit" && debitBankName.trim()
          ? debitBankName.trim()
          : null,
      debit_account_number:
        paymentMethod === "Auto Debit" && debitAccountNumber.trim()
          ? debitAccountNumber.trim()
          : null,
      auto_renewal: autoRenewal,
      reminder_enabled: reminderDaysBefore.length > 0,
      reminder_days_before: reminderDaysBefore,
      reminder_time: cleanReminderTime,
      ownership_type: ownershipType,
      family_id: ownershipType === "family_shared" ? familyId : null,
      force_create: allowDuplicateAnyway || undefined,
    };

    try {
      if (editSubscriptionId) {
        await subscriptionService.updateSubscription(editSubscriptionId, payload);
      } else {
        await subscriptionService.createSubscription(payload);
      }

      clearScannedSubscriptionDraft();
      if (linkedDiscoveryId) {
        await detectedEventService
          .ignore(linkedDiscoveryId)
          .catch(() => {});
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
        if (linkedDiscoveryId) {
          window.dispatchEvent(new CustomEvent("myvello:refresh_notifications"));
        }
      }

      setSuccessOverlay({
        name: name.trim() || merchant.trim(),
        priceCaption: `${formatCurrency(numericAmount, currency)}${getBillingCycleLabel(billingCycle, true)}`,
        isEdit: Boolean(editSubscriptionId),
        redirectTo: editSubscriptionId
          ? `/subscriptions/${editSubscriptionId}?saved=1`
          : "/subscriptions",
      });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save subscription.";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isBooting) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <NewSubscriptionSkeleton />
      </DashboardLayout>
    );
  }

  const reminderChipsLabel = [
    reminder7Days ? "7d" : null,
    reminder3Days ? "3d" : null,
    reminder1Day ? "1d" : null,
    reminderDueDate ? "Due Date" : null,
  ]
    .filter(Boolean)
    .join(", ");

  const renderPreviewCardBody = () => (
    <div className="space-y-4">
      {hasSelectedVault && ownershipType === "family_shared" && selectedFamily && (
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
          <div className="flex items-center gap-2 min-w-0">
            <MemberAvatarStack
              members={selectedFamily.members_preview}
              count={selectedFamily.members_count}
              type="family"
              size="xs"
            />
            <div className="min-w-0">
              <span className="text-xs font-bold text-[#1E1042] truncate block">
                {selectedFamily.name}
              </span>
              <span className="text-[10px] font-medium text-indigo-700 block">
                Shared Group &bull; {selectedFamily.members_count || 1} members
              </span>
            </div>
          </div>
          <span className="text-[10px] font-extrabold text-indigo-800 bg-white px-2 py-0.5 rounded-full border border-indigo-200 shrink-0">
            Group
          </span>
        </div>
      )}

      {/* Hero Price Box — shown only once an amount is entered */}
      {numericAmount > 0 && (
        <div className="bg-[#F7F4FD] rounded-2xl p-4 text-center border border-[#EDE9FE] animate-in fade-in duration-150">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7B6B9B] block">
            {getBillingCycleLabel(billingCycle)} Payment
          </span>
          <div className="text-3xl font-black text-[#1E1042] tracking-tight mt-1">
            {formatCurrency(numericAmount, currency)}
          </div>
          <p className="text-[11px] font-semibold text-[#7B6B9B] mt-1">
            {billingCycle !== "monthly"
              ? `~${formatCurrency(monthlyEquivalent, currency)} / month`
              : `~${formatCurrency(annualProjected, currency)} projected / yr`}
          </p>
        </div>
      )}

      {/* Minimal Summary Breakdown — shown live once user enters content */}
      {!merchant.trim() && !name.trim() && numericAmount <= 0 && !paymentMethod ? (
        <div className="rounded-2xl border border-dashed border-[#DDD6FE] bg-[#F8F5FF]/70 px-4 py-7 text-center">
          <p className="text-xs font-bold text-[#1E1042]/80">Live preview</p>
          <p className="text-[11px] font-medium text-[#7B6B9B] mt-1 leading-snug">
            Enter subscription details to preview payment, renewal, and reminders here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 text-xs pt-1 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7B6B9B] font-medium">Category</span>
            <span className="font-bold text-[#1E1042] truncate">
              {selectedCategoryObj?.name || brandTheme.shortLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7B6B9B] font-medium">Billing Cycle</span>
            <span className="font-bold text-[#1E1042]">
              {getBillingCycleLabel(billingCycle)}
            </span>
          </div>
          {nextPaymentDate && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#7B6B9B] font-medium">Next Renewal</span>
              <span className="font-bold text-[#1E1042]">
                {formatSubscriptionDate(nextPaymentDate)}
              </span>
            </div>
          )}
          {paymentMethod && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#7B6B9B] font-medium">Payment Method</span>
              <span className="font-bold text-[#1E1042] truncate">
                {paymentMethod === "Auto Debit" && debitBankName.trim()
                  ? `Auto Debit • ${debitBankName.trim()}`
                  : paymentMethod}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7B6B9B] font-medium">Reminders</span>
            <span className="font-bold text-[#5B21B6] truncate">
              {reminderChipsLabel || "Off"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7B6B9B] font-medium">Reminder Time</span>
            <span
              className={cn(
                "font-bold",
                reminderChipsLabel ? "text-[#1E1042]" : "text-[#7B6B9B]"
              )}
            >
              {!reminderChipsLabel
                ? "Disabled"
                : isUsingDefaultReminderTime
                ? `${formatReminderTimeDisplay(userDefaultReminderTime)} (Default)`
                : formatReminderTimeDisplay(reminderTime)}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Top-Right Close Button (Exact mirror of /emis/new) */}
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
          aria-label="Close popup and return to Subscriptions"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-[#7B6B9B] hover:text-[#1E1042] shadow-[0_4px_16px_-4px_rgba(46,16,101,0.12)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-[#DDD6FE]"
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
          isPopupExiting
            ? "animate-popup-exit pointer-events-none"
            : "animate-popup-enter"
        )}
      >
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN COLUMN */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Top Bar: Back + Title + Quick Receipt/Camera Auto-Fill */}
            <div className="flex items-center justify-between gap-3 pb-1 lg:pb-0 animate-emi-stat-in">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleClosePopup}
                  disabled={isPopupExiting}
                  aria-label="Back to Subscriptions"
                  className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.14)] flex items-center justify-center text-[#1E1042] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                </button>

                <h1 className="text-[16px] sm:text-lg lg:text-[30px] font-black tracking-tight text-[#1E1042] truncate">
                  {isEditMode ? "Edit Subscription" : "Add New Subscription"}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={Boolean(scanStatus)}
                  onClick={() => wizardScanInputRef.current?.click()}
                  aria-label="Upload Receipt or Invoice to Auto-Fill"
                  title="Upload Receipt / Invoice"
                  className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-sm shadow-violet-600/25 flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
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
                  aria-label="Scan Subscription Receipt with Camera"
                  title="Scan Receipt with Camera"
                  className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#2E1065] hover:bg-[#1E1042] text-white shadow-sm shadow-violet-950/25 flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
                >
                  <Camera className="w-4.5 h-4.5 lg:w-5 lg:h-5 stroke-[2.2]" />
                </button>
              </div>
            </div>

            {/* Mobile Summary Capsule */}
            <div
              style={{ animationDelay: "40ms" }}
              className="lg:hidden bg-white rounded-2xl border border-[#EDE9FE] p-3 shadow-[0_2px_14px_-4px_rgba(46,16,101,0.07)] flex items-center justify-between gap-3 animate-emi-stat-in"
            >
              <div className="flex items-center gap-3 min-w-0">
                {name.trim() || merchant.trim() || matchedCatalog || websiteUrl.trim() ? (
                  <SubscriptionLogo
                    name={name || merchant}
                    merchant={merchant}
                    websiteUrl={
                      matchedCatalog ? `https://${matchedCatalog.domain}` : websiteUrl
                    }
                    categoryName={selectedCategoryObj?.name}
                    size="md"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-[13px] bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center shrink-0 shadow-2xs">
                    <ImageIcon className="w-5 h-5 text-[#6D28D9]" strokeWidth={2} />
                  </div>
                )}
                <div className="min-w-0">
                  <span
                    className={cn(
                      "text-xs font-bold block truncate",
                      name.trim() || merchant.trim() ? "text-[#4C3A73]" : "text-[#7B6B9B]"
                    )}
                  >
                    {name || merchant || "Subscription Name"}
                  </span>
                  <div className="flex items-baseline gap-1 leading-tight mt-0.5">
                    <span className="text-lg font-black text-[#1E1042] tabular-nums">
                      {numericAmount > 0
                        ? formatCurrency(numericAmount, currency)
                        : `${activeCurrencyMeta.symbol}0`}
                    </span>
                    <span className="text-xs font-semibold text-[#7B6B9B]">
                      {getBillingCycleLabel(billingCycle, true)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobilePreviewOpen(true)}
                className="h-9 px-3 rounded-xl bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-xs font-bold text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all shrink-0 touch-manipulation"
              >
                <span>Preview</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Minimal 2-Step Continuous Progress Track */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#5B21B6]">
                  Step {currentStep} of 2:{" "}
                  {currentStep === 1 ? "Service & Plan" : "Schedule & Alerts"}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#E9E2FF] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${(currentStep / 2) * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1 pt-0.5">
                {[
                  { id: 1 as const, label: "Service & Plan" },
                  { id: 2 as const, label: "Schedule & Alerts" },
                ].map((step) => {
                  const activeOrDone = step.id <= currentStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        if (step.id === 1 || validateStep1()) {
                          setCurrentStep(step.id);
                        }
                      }}
                      className={cn(
                        "text-[11px] truncate transition-colors cursor-pointer py-0.5",
                        step.id === 1 ? "text-left" : "text-right sm:text-left",
                        activeOrDone
                          ? "font-bold text-[#5B21B6]"
                          : "font-medium text-[#7B6B9B]/75 hover:text-[#4C3A73]"
                      )}
                    >
                      {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Uniform Single-Row Scan Status / Error Banner (Exact Garage & Documents Standard) */}
            {scanStatus && !scanError ? (
              <AiScanProgressBar theme="violet" label={scanStatus} />
            ) : (scanBanner || scanError) ? (
              <div
                className={cn(
                  "px-3.5 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2",
                  scanError
                    ? "bg-rose-50 border-rose-200 text-rose-700 font-semibold"
                    : "bg-[#F5F3FF] border-[#DDD6FE] text-[#4C1D95]"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {scanError ? (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#6D28D9] shrink-0" />
                  )}
                  <span className="truncate">
                    {scanError ||
                      (scanEngine === "gemini_vision"
                        ? "Auto-detected details with Gemini Vision AI"
                        : scanBanner)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setScanBanner(null);
                    setScanEngine(null);
                    setScanError(null);
                  }}
                  className={cn(
                    "p-0.5 cursor-pointer shrink-0",
                    scanError
                      ? "text-rose-400 hover:text-rose-700"
                      : "text-[#7B6B9B] hover:text-[#1E1042]"
                  )}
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
                      Different Receipt / Subscription Detected
                    </p>
                    <p className="text-[11px] font-medium text-amber-800 mt-0.5 leading-snug">
                      {mixedConflictReason} To keep renewal reminders accurate, add each subscription separately.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMixedConflictReason(null)}
                    className="h-7 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer active:scale-95"
                  >
                    Keep First Receipt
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
                      setMerchant("");
                      setName("");
                      setAmount("");
                      setCategoryId("");
                      setWebsiteUrl("");
                    }}
                    className="h-7 px-3 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold cursor-pointer active:scale-95"
                  >
                    Replace with New
                  </button>
                </div>
              </div>
            )}

            {/* Duplicate Subscription Guard Banner (Creation only) */}
            {liveDuplicateMatch && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs sm:text-sm font-black text-amber-950">
                        Duplicate Subscription Already Tracked
                      </p>
                      <p className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                        Matches existing <strong>{liveDuplicateMatch.name}</strong> (
                        {liveDuplicateMatch.merchant}) &bull; {liveDuplicateMatch.currency}{" "}
                        {Number(liveDuplicateMatch.amount).toLocaleString("en-IN")} /{" "}
                        {liveDuplicateMatch.billing_cycle}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/subscriptions/${liveDuplicateMatch.id}`}
                    className="shrink-0 inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    Open Existing &rarr;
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
                  Create a separate duplicate subscription anyway
                </label>
              </div>
            )}

            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* FORM BODY */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (currentStep === 1) handleNext();
                else handleSubmit(e);
              }}
              className="space-y-4"
            >
              {/* ==================== STEP 1: SERVICE & PLAN ==================== */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  {/* Card 1: Service & Category */}
                  <div className="space-y-2 animate-emi-loan-in">
                    <h2 className="text-[15px] font-black text-[#1E1042]">
                      Service Details
                    </h2>

                    <div className="bg-white rounded-[20px] border border-[#EDE9FE] shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-[#F3EEFF]">
                      {/* Row 1: Searchable Subscription Catalog Selector */}
                      <div>
                        <SubscriptionServiceSelector
                          value={merchant}
                          websiteUrl={websiteUrl}
                          onChange={(val) => {
                            setMerchant(val);
                            if (!isCustomName) setName(val);
                            clearError("merchant");
                            clearError("name");
                          }}
                          onSelectCatalogItem={handleSelectCatalogItem}
                          required
                          hasError={!!errors.merchant}
                        />
                        {errors.merchant && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.merchant}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 2: Plan / Subscription Name * */}
                      <div>
                        <div className="px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <label
                              htmlFor="sub-plan-name"
                              className="text-[10.5px] font-bold text-[#7B6B9B] block leading-none mb-1"
                            >
                              Plan / Display Name <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="sub-plan-name"
                              type="text"
                              autoCapitalize="words"
                              required
                              placeholder="e.g. Netflix Premium"
                              value={name}
                              onChange={(e) => {
                                setIsCustomName(true);
                                setName(e.target.value);
                                clearError("name");
                              }}
                              className={cn(
                                "w-full bg-transparent border-0 p-0 text-[14px] sm:text-sm font-bold placeholder:font-medium placeholder:text-[#7B6B9B]/60 focus:outline-none select-text touch-manipulation",
                                errors.name ? "text-rose-900" : "text-[#1E1042]"
                              )}
                            />
                          </div>
                          {merchant.trim() && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsCustomName(false);
                                setName(matchedCatalog?.name || merchant.trim());
                              }}
                              title="Reset name from service"
                              className="w-8 h-8 rounded-full hover:bg-[#F3EEFF] text-[#7B6B9B] hover:text-[#6D28D9] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        {errors.name && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.name}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 3: Category Accordion */}
                      <div ref={categoryMenuRef}>
                        <button
                          type="button"
                          onClick={() => setIsCategoryMenuOpen((p) => !p)}
                          className="w-full min-h-[52px] px-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FAF8FF] transition-colors"
                        >
                          <span className="text-[13.5px] sm:text-sm font-semibold text-[#4C3A73]">
                            Category
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13.5px] sm:text-sm font-bold text-[#1E1042]">
                              {selectedCategoryObj?.name || "Select Category"}
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-[#7B6B9B] transition-transform",
                                isCategoryMenuOpen && "rotate-180 text-[#6D28D9]"
                              )}
                            />
                          </div>
                        </button>

                        {isCategoryMenuOpen && (
                          <div className="p-2.5 border-t border-[#F3EEFF] bg-[#FAF8FF] flex flex-wrap gap-1.5 animate-in fade-in duration-150">
                            {categories.map((cat) => {
                              const isSelected = categoryId === cat.id;
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => {
                                    setCategoryId(cat.id);
                                    setIsCategoryMenuOpen(false);
                                  }}
                                  className={cn(
                                    "shrink-0 whitespace-nowrap px-2.5 py-1 rounded-xl text-[11.5px] border transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                    isSelected
                                      ? "bg-[#6D28D9] text-white border-[#6D28D9] font-bold shadow-2xs"
                                      : "bg-white border-[#DDD6FE] text-[#4C3A73] font-semibold hover:border-[#7C3AED] hover:text-[#1E1042]"
                                  )}
                                >
                                  {cat.name}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Pricing & Billing Cycle */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "55ms" }}
                  >
                    <h2 className="text-[15px] font-black text-[#1E1042]">
                      Plan &amp; Billing
                    </h2>

                    {/* Preset Official Plans Bar (only if matched service has plans) */}
                    {matchedCatalog?.plans && matchedCatalog.plans.length > 0 && (
                      <ScrollFadeRow className="flex items-center gap-1.5 pb-1">
                        {matchedCatalog.plans.map((plan) => {
                          const planCurr = plan.currency || "INR";
                          const sym = planCurr === "USD" ? "$" : "₹";
                          const isSelected =
                            Number(amount) === plan.amount &&
                            billingCycle === plan.cycle &&
                            currency === planCurr;
                          return (
                            <button
                              key={plan.label}
                              type="button"
                              onClick={() => {
                                setAmount(String(plan.amount));
                                setBillingCycle(plan.cycle);
                                setCurrency(planCurr);
                                if (!isCustomName) {
                                  setName(`${matchedCatalog.merchant} ${plan.label}`);
                                }
                                if (!isManualNextDate) {
                                  setNextPaymentDate(
                                    addBillingCycleToIso(startDate, plan.cycle)
                                  );
                                }
                                clearError("amount");
                              }}
                              className={cn(
                                "shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-xl border transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                isSelected
                                  ? "bg-[#6D28D9] text-white border-[#6D28D9] font-bold shadow-2xs"
                                  : "bg-white border-[#DDD6FE] text-[#5B21B6] font-semibold hover:border-[#7C3AED] hover:bg-[#F5F3FF]"
                              )}
                            >
                              {plan.label} &bull; {sym}
                              {plan.amount}
                            </button>
                          );
                        })}
                      </ScrollFadeRow>
                    )}

                    <div className="bg-white rounded-[20px] border border-[#EDE9FE] shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-[#F3EEFF]">
                      {/* Row 1: Amount * + Currency Pill */}
                      <div>
                        <div className="px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <label
                              htmlFor="sub-billing-amount"
                              className="text-[10.5px] font-bold text-[#7B6B9B] block leading-none mb-1"
                            >
                              Billing Amount <span className="text-rose-500">*</span>
                            </label>
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-bold text-[#7B6B9B] select-none">
                                {activeCurrencyMeta.symbol}
                              </span>
                              <input
                                id="sub-billing-amount"
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0.01"
                                required
                                placeholder="0.00"
                                value={amount}
                                onChange={(e) => {
                                  setAmount(e.target.value);
                                  clearError("amount");
                                }}
                                className={cn(
                                  "flex-1 bg-transparent border-0 p-0 text-[14px] sm:text-sm font-bold placeholder:font-medium placeholder:text-[#7B6B9B]/60 focus:outline-none select-text touch-manipulation",
                                  errors.amount ? "text-rose-900" : "text-[#1E1042]"
                                )}
                              />
                            </div>
                          </div>

                          <select
                            aria-label="Currency"
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className="h-8 px-2.5 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-xs font-bold text-[#5B21B6] cursor-pointer focus:outline-none shrink-0"
                          >
                            {CURRENCY_OPTIONS.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        {errors.amount && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.amount}</span>
                          </p>
                        )}
                      </div>

                      {/* Row 2: Compact Billing Cycle Pills */}
                      <div className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#7B6B9B]">
                            Billing Cycle
                          </span>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={autoRenewal}
                              onChange={(e) => setAutoRenewal(e.target.checked)}
                              className="sr-only"
                            />
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition-colors",
                                autoRenewal
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-[#F8F5FF] text-[#7B6B9B] border-[#DDD6FE]"
                              )}
                            >
                              {autoRenewal ? "Auto-Renew On" : "Manual Renew"}
                            </span>
                          </label>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {BILLING_CYCLE_PILLS.map((opt) => {
                            const isSelected = billingCycle === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                  setBillingCycle(opt.value);
                                  if (!isManualNextDate) {
                                    setNextPaymentDate(
                                      addBillingCycleToIso(startDate, opt.value)
                                    );
                                  }
                                }}
                                className={cn(
                                  "shrink-0 whitespace-nowrap px-2.5 py-1 rounded-xl text-[11.5px] border transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                  isSelected
                                    ? "bg-[#6D28D9] text-white border-[#6D28D9] font-bold shadow-2xs"
                                    : "bg-[#F8F5FF] text-[#4C3A73] border-[#EDE9FE] font-semibold hover:bg-[#F3EEFF] hover:text-[#5B21B6]"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== STEP 2: SCHEDULE & ALERTS ==================== */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  {/* Card 1: Billing Dates */}
                  <div className="space-y-2 animate-emi-loan-in">
                    <h2 className="text-[15px] font-black text-[#1E1042]">
                      Billing Dates
                    </h2>

                    <div className="bg-white rounded-[20px] border border-[#EDE9FE] shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-[#F3EEFF]">
                      <CustomDatePicker
                        variant="grouped"
                        theme="violet"
                        label="Start Date"
                        value={startDate}
                        onChange={(val) => {
                          setStartDate(val);
                          if (!isManualNextDate && val) {
                            setNextPaymentDate(addBillingCycleToIso(val, billingCycle));
                          }
                        }}
                        placeholder="Select date"
                      />

                      <div>
                        <CustomDatePicker
                          variant="grouped"
                          theme="violet"
                          label="Next Renewal Date"
                          required
                          value={nextPaymentDate}
                          onChange={(val) => {
                            setIsManualNextDate(true);
                            setNextPaymentDate(val);
                            clearError("nextPaymentDate");
                          }}
                          hasError={!!errors.nextPaymentDate}
                          placeholder="Select date"
                        />
                        {errors.nextPaymentDate && (
                          <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.nextPaymentDate}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Payment Method (Exact mirror of EMI Step 4) */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "45ms" }}
                    ref={paymentMenuRef}
                  >
                    <h2 className="text-[15px] font-black text-[#1E1042]">
                      Payment Method
                    </h2>

                    <div
                      className={cn(
                        "bg-white rounded-[20px] border shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-[#F3EEFF]",
                        errors.paymentMethod || errors.debitBankName
                          ? "border-rose-300"
                          : "border-[#EDE9FE]"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setIsPaymentMenuOpen((prev) => !prev)}
                        className={cn(
                          "w-full min-h-[52px] px-4 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FAF8FF] transition-colors",
                          isPaymentMenuOpen || paymentMethod === "Auto Debit"
                            ? "rounded-t-[20px]"
                            : "rounded-[20px]"
                        )}
                      >
                        {paymentMethod ? (
                          <>
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="shrink-0">{currentPaymentOption?.icon}</span>
                              <span className="text-[13px] sm:text-sm font-extrabold text-[#1E1042] truncate leading-tight">
                                {currentPaymentOption?.label || paymentMethod}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {paymentMethod === "Auto Debit" && (
                                <span className="px-2 py-0.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[10.5px] font-bold text-[#5B21B6]">
                                  Auto-Debit
                                </span>
                              )}
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#7B6B9B] transition-transform",
                                  isPaymentMenuOpen && "rotate-180 text-[#6D28D9]"
                                )}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="text-[13.5px] sm:text-sm font-medium text-[#7B6B9B]">
                              Select Payment Type
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-[#7B6B9B] transition-transform shrink-0",
                                isPaymentMenuOpen && "rotate-180 text-[#6D28D9]"
                              )}
                            />
                          </>
                        )}
                      </button>

                      {isPaymentMenuOpen && (
                        <div
                          className={cn(
                            "p-2 space-y-1 bg-[#FAF8FF] animate-in fade-in duration-150",
                            paymentMethod !== "Auto Debit" && "rounded-b-[20px]"
                          )}
                        >
                          {PAYMENT_METHOD_OPTIONS.map((opt) => {
                            const isSelected = paymentMethod === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                  setPaymentMethod(opt.value);
                                  clearError("paymentMethod");
                                  if (opt.value !== "Auto Debit") {
                                    clearError("debitBankName");
                                  }
                                  setIsPaymentMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer border",
                                  isSelected
                                    ? "bg-[#F3EEFF] text-[#1E1042] font-bold border-[#DDD6FE]"
                                    : "border-transparent hover:bg-white text-[#4C3A73]"
                                )}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {opt.icon}
                                  <span className="truncate">{opt.label}</span>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#6D28D9] shrink-0 stroke-[2.5]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Auto-Debit Bank & Account Rows (Exact mirror of EMI Step 4 in Violet) */}
                      {paymentMethod === "Auto Debit" && (
                        <>
                          <div>
                            <BankSelector
                              variant="grouped"
                              theme="violet"
                              value={debitBankName}
                              onChange={(bank) => {
                                setDebitBankName(bank);
                                clearError("debitBankName");
                              }}
                              currency={currency}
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
                              value={debitAccountNumber}
                              onChange={(e) => setDebitAccountNumber(e.target.value)}
                              className="w-full h-13 min-h-[52px] px-4 bg-transparent border-0 text-[14px] sm:text-sm font-bold text-[#1E1042] placeholder:font-medium placeholder:text-[#7B6B9B]/70 focus:outline-none touch-manipulation"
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

                  {/* Section 3: Subscription Share With (Exact mirror of Garage & Documents in Violet) */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "70ms" }}
                    ref={shareMenuRef}
                  >
                    <h2 className="text-[15px] font-black text-[#1E1042]">
                      Subscription Share With
                    </h2>

                    <div
                      className={cn(
                        "bg-white rounded-[20px] border shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-[#F3EEFF]",
                        errors.vault ? "border-rose-300" : "border-[#EDE9FE]"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setIsShareMenuOpen((prev) => {
                            if (prev) setShowOtherGroups(false);
                            return !prev;
                          })
                        }
                        className={cn(
                          "w-full min-h-[52px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FAF8FF] transition-colors",
                          isShareMenuOpen ? "rounded-t-[20px]" : "rounded-[20px]"
                        )}
                      >
                        {!hasSelectedVault ? (
                          <>
                            <span className="text-[13.5px] sm:text-sm font-semibold text-[#4C3A73]">
                              Select Private or groups
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-[#7B6B9B] transition-transform shrink-0",
                                isShareMenuOpen && "rotate-180 text-[#6D28D9]"
                              )}
                            />
                          </>
                        ) : ownershipType === "personal" ? (
                          <>
                            <div className="min-w-0">
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#1E1042] block truncate">
                                Personal Vault
                              </span>
                              <span className="text-[10.5px] font-medium text-[#7B6B9B] block">
                                Private &bull; Only you
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <MemberAvatarStack
                                type="personal"
                                size="sm"
                                theme="violet"
                              />
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#7B6B9B] transition-transform",
                                  isShareMenuOpen && "rotate-180 text-[#6D28D9]"
                                )}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#1E1042] block truncate">
                                {selectedFamily?.name || "Group Vault"}
                              </span>
                              <span className="text-[10.5px] font-medium text-[#7B6B9B] block">
                                Group Vault &bull; {selectedFamily?.members_count || 1}{" "}
                                {(selectedFamily?.members_count || 1) === 1
                                  ? "Member"
                                  : "Members"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <MemberAvatarStack
                                members={selectedFamily?.members_preview}
                                count={selectedFamily?.members_count}
                                type="family"
                                size="sm"
                                theme="violet"
                              />
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#7B6B9B] transition-transform",
                                  isShareMenuOpen && "rotate-180 text-[#6D28D9]"
                                )}
                              />
                            </div>
                          </>
                        )}
                      </button>

                      {isShareMenuOpen && (
                        <div className="p-2 space-y-1 bg-[#FAF8FF] rounded-b-[20px] animate-in fade-in duration-150">
                          {(() => {
                            const isPersonalSelected =
                              hasSelectedVault && ownershipType === "personal";
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setHasSelectedVault(true);
                                  setOwnershipType("personal");
                                  setFamilyId(null);
                                  clearError("vault");
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer touch-manipulation border",
                                  isPersonalSelected
                                    ? "bg-[#F3EEFF] text-[#1E1042] font-bold border-[#DDD6FE]"
                                    : "border-transparent hover:bg-white text-[#4C3A73]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#1E1042] block truncate">
                                    Personal Vault
                                  </span>
                                  <span className="text-[10.5px] font-medium text-[#7B6B9B] block">
                                    Private &bull; Only you
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack
                                    type="personal"
                                    size="sm"
                                    theme="violet"
                                  />
                                  {isPersonalSelected && (
                                    <Check className="w-4 h-4 text-[#6D28D9] shrink-0 stroke-[2.5]" />
                                  )}
                                </div>
                              </button>
                            );
                          })()}

                          {subFamilies.map((fam) => {
                            const isSelected =
                              hasSelectedVault &&
                              ownershipType === "family_shared" &&
                              familyId === fam.id;
                            return (
                              <button
                                key={fam.id}
                                type="button"
                                onClick={() => {
                                  setHasSelectedVault(true);
                                  setOwnershipType("family_shared");
                                  setFamilyId(fam.id);
                                  clearError("vault");
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer touch-manipulation border",
                                  isSelected
                                    ? "bg-[#F3EEFF] text-[#1E1042] font-bold border-[#DDD6FE]"
                                    : "border-transparent hover:bg-white text-[#4C3A73]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#1E1042] block truncate">
                                    {fam.name}
                                  </span>
                                  <span className="text-[10.5px] font-medium text-[#7B6B9B] block">
                                    Group Vault &bull; {fam.members_count || 1}{" "}
                                    {(fam.members_count || 1) === 1
                                      ? "Member"
                                      : "Members"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack
                                    members={fam.members_preview}
                                    count={fam.members_count}
                                    type="family"
                                    size="sm"
                                    theme="violet"
                                  />
                                  {isSelected && (
                                    <Check className="w-4 h-4 text-[#6D28D9] shrink-0 stroke-[2.5]" />
                                  )}
                                </div>
                              </button>
                            );
                          })}

                          {otherOwnedFamilies.length > 0 && (
                            <div className="pt-1 mt-1 border-t border-[#F3EEFF]">
                              <button
                                type="button"
                                onClick={() => setShowOtherGroups((prev) => !prev)}
                                aria-expanded={showOtherGroups}
                                className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-white transition-colors cursor-pointer touch-manipulation"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[11px] font-bold text-[#4C3A73] truncate">
                                    Existing EMI / Doc / Garage Groups
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-[#F3EEFF] border border-[#DDD6FE] text-[#5B21B6] text-[10px] font-extrabold leading-none shrink-0">
                                    {otherOwnedFamilies.length}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 text-[10.5px] font-bold text-[#5B21B6]">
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
                                    const existingScopeLabels =
                                      normalizeGroupFeatures(fam.features)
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
                                            const nextFeatures = mergeGroupFeature(
                                              fam.features,
                                              "subscription"
                                            );
                                            await familyService.updateFamily(fam.id, {
                                              features: nextFeatures,
                                            });
                                            await refreshWorkspaces(true);
                                            setHasSelectedVault(true);
                                            setOwnershipType("family_shared");
                                            setFamilyId(fam.id);
                                            clearError("vault");
                                            setShowOtherGroups(false);
                                            setIsShareMenuOpen(false);
                                          } catch (err: unknown) {
                                            const errObj = err as {
                                              response?: { data?: { message?: string } };
                                            };
                                            setGroupActionError(
                                              errObj.response?.data?.message ||
                                                "Could not enable Subscriptions for this group."
                                            );
                                          } finally {
                                            setEnablingFamilyId(null);
                                          }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left bg-white/85 hover:bg-white border border-[#EDE9FE] hover:border-[#DDD6FE] text-[#1E1042] transition-colors cursor-pointer touch-manipulation disabled:opacity-60"
                                      >
                                        <div className="min-w-0">
                                          <span className="text-xs font-bold text-[#1E1042] block truncate">
                                            {fam.name}
                                          </span>
                                          <span className="text-[10px] font-medium text-[#7B6B9B] block truncate">
                                            {existingScopeLabels} &bull; {fam.members_count || 1}{" "}
                                            {(fam.members_count || 1) === 1
                                              ? "Member"
                                              : "Members"}
                                          </span>
                                        </div>
                                        <span className="px-2 py-1 rounded-lg bg-[#F3EEFF] border border-[#DDD6FE] text-[#5B21B6] text-[10.5px] font-bold shrink-0">
                                          {isBusy ? "Adding..." : "+ Use for Sub"}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="px-2 pt-2 mt-1 border-t border-[#F3EEFF] flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#7B6B9B] text-[11px] font-medium">
                              {subFamilies.length === 0
                                ? "Need a shared Sub group?"
                                : "Share with a new group?"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setGroupActionError(null);
                                setShowOtherGroups(false);
                                setIsShareMenuOpen(false);
                                setIsCreateGroupOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#F3EEFF] hover:bg-[#EDE9FE] border border-[#DDD6FE] font-bold text-[#5B21B6] inline-flex items-center gap-1 transition-colors cursor-pointer active:scale-95 touch-manipulation"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Create Sub Group</span>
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

                  {/* Section 4: Automated Reminder Alerts */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "90ms" }}
                    ref={reminderTimeRef}
                  >
                    <h2 className="text-[15px] font-black text-[#1E1042]">
                      Automated Reminder Alerts
                    </h2>

                    <div className="bg-white rounded-[20px] border border-[#EDE9FE] shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)] divide-y divide-[#F3EEFF]">
                      {/* Row 1: 4 Compact Cadence Checkboxes */}
                      <div className="px-3.5 py-3.5 grid grid-cols-4 gap-1.5 sm:gap-2">
                        {[
                          { checked: reminder7Days, set: setReminder7Days, label: "7 Days" },
                          { checked: reminder3Days, set: setReminder3Days, label: "3 Days" },
                          { checked: reminder1Day, set: setReminder1Day, label: "1 Day" },
                          {
                            checked: reminderDueDate,
                            set: setReminderDueDate,
                            label: "Due Date",
                          },
                        ].map((item) => (
                          <label
                            key={item.label}
                            className="flex items-center justify-center sm:justify-start gap-1.5 py-1 rounded-xl cursor-pointer select-none touch-manipulation"
                          >
                            <span
                              className={cn(
                                "w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                                item.checked
                                  ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                                  : "bg-[#F8F5FF] border-[#DDD6FE] text-transparent"
                              )}
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={item.checked}
                              onChange={(e) => item.set(e.target.checked)}
                            />
                            <span className="text-[11px] sm:text-xs font-semibold text-[#4C3A73] truncate">
                              {item.label}
                            </span>
                          </label>
                        ))}
                      </div>

                      {/* Row 2: Reminder Time */}
                      {(() => {
                        const hasActiveReminderDays =
                          reminder7Days ||
                          reminder3Days ||
                          reminder1Day ||
                          reminderDueDate;
                        const displayTime = isUsingDefaultReminderTime
                          ? userDefaultReminderTime
                          : reminderTime;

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
                                <Clock className="w-4 h-4 text-[#6D28D9] shrink-0" />
                                <span className="text-[13.5px] sm:text-sm font-semibold text-[#4C3A73] truncate">
                                  Reminder Time
                                </span>
                              </button>

                              {hasActiveReminderDays ? (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setIsReminderTimeOpen((prev) => !prev)}
                                    className="px-2 py-1 rounded-lg hover:bg-[#F5F3FF] inline-flex items-center gap-1.5 text-sm font-black text-[#1E1042] cursor-pointer transition-colors"
                                  >
                                    <span>{formatReminderTimeDisplay(displayTime)}</span>
                                    <span
                                      className={cn(
                                        "px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                                        isUsingDefaultReminderTime
                                          ? "bg-[#FAF8FF] text-[#7B6B9B] border-[#EDE9FE]"
                                          : "bg-[#F3EEFF] text-[#5B21B6] border-[#DDD6FE]"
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
                                        setReminderTime(userDefaultReminderTime);
                                      }}
                                      title={`Reset to Reminder Settings default (${formatReminderTimeDisplay(userDefaultReminderTime)})`}
                                      aria-label="Reset to default reminder time"
                                      className="p-1 rounded-md hover:bg-[#F3EEFF] text-[#7B6B9B] hover:text-[#1E1042] cursor-pointer transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs font-semibold text-[#7B6B9B]">
                                  Alerts Off
                                </span>
                              )}
                            </div>

                            {isReminderTimeOpen && hasActiveReminderDays && (
                              <div className="px-4 pb-3.5 pt-2.5 border-t border-[#F3EEFF] bg-[#FAF8FF] rounded-b-[20px] animate-in fade-in duration-150">
                                <ReminderTimePickerPanel
                                  theme="violet"
                                  value={
                                    isUsingDefaultReminderTime
                                      ? null
                                      : normalizeReminderTime(reminderTime)
                                  }
                                  defaultTime={userDefaultReminderTime}
                                  allowUseDefault
                                  onSelect={(nextTime) => {
                                    if (!nextTime) {
                                      setIsUsingDefaultReminderTime(true);
                                      setReminderTime(userDefaultReminderTime);
                                    } else {
                                      setIsUsingDefaultReminderTime(false);
                                      setReminderTime(nextTime);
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
                {currentStep === 2 && (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    aria-label="Previous Step"
                    className="w-12 h-12 min-h-[48px] rounded-2xl bg-white hover:bg-violet-50/70 border border-violet-100/90 shadow-xs flex items-center justify-center text-[#1E1042] transition-all cursor-pointer active:scale-95 shrink-0 touch-manipulation"
                  >
                    <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                  </button>
                )}

                {currentStep === 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-violet text-white text-sm font-extrabold shadow-md shadow-violet-600/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.99] touch-manipulation"
                  >
                    <span>Next Step</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSubmit()}
                    className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-violet text-white text-sm font-extrabold shadow-md shadow-violet-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 touch-manipulation"
                  >
                    <span>
                      {isEditMode
                        ? isSubmitting
                          ? "Saving Changes..."
                          : "Save Changes"
                        : isSubmitting
                        ? "Saving Subscription..."
                        : "Save Subscription"}
                    </span>
                    <Check className="w-4 h-4 stroke-[2.8]" />
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN (DESKTOP lg+): Minimal Live Summary Card */}
          <div
            style={{ animationDelay: "80ms" }}
            className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4 animate-emi-calendar-in"
          >
            <div className="bg-white rounded-[22px] border border-violet-100/90 p-5 shadow-[0_4px_24px_-4px_rgba(46,16,101,0.08)] space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {name.trim() || merchant.trim() || matchedCatalog || websiteUrl.trim() ? (
                    <SubscriptionLogo
                      name={name || merchant}
                      merchant={merchant}
                      websiteUrl={
                        matchedCatalog ? `https://${matchedCatalog.domain}` : websiteUrl
                      }
                      categoryName={selectedCategoryObj?.name}
                      size="md"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-[13px] bg-violet-50 border border-violet-200/80 flex items-center justify-center shrink-0 shadow-2xs">
                      <ImageIcon className="w-5 h-5 text-[#6D28D9]" strokeWidth={2} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#7B6B9B] uppercase tracking-wider block truncate">
                      {merchant || "Subscription Preview"}
                    </span>
                    <h4 className="text-xs font-black text-[#1E1042] truncate">
                      {name || (isEditMode ? "Edit Subscription" : "New Subscription")}
                    </h4>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F5F3FF] text-[#5B21B6] border border-[#DDD6FE] shrink-0">
                  {autoRenewal ? "Auto-Renew" : "Manual"}
                </span>
              </div>

              {renderPreviewCardBody()}
            </div>
          </div>
        </div>

        {/* Mobile Live Preview Bottom Sheet (MarkAsPaid-Standard Violet Sheet) */}
        {isMobilePreviewOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end justify-center lg:hidden bg-[#1E1042]/45 backdrop-blur-xs animate-popup-backdrop"
            onClick={() => setIsMobilePreviewOpen(false)}
          >
            <div
              className="w-full max-h-[85vh] bg-[#F3EFFC] rounded-t-[28px] border-t border-[#DDD6FE] p-5 shadow-2xl overflow-y-auto space-y-4 animate-sheet-up pb-[max(1.25rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-[#1E1042]/20 rounded-full mx-auto -mt-1 mb-1" />
              <div className="flex items-center justify-between pb-3 border-b border-[#EDE9FE]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {name.trim() || merchant.trim() || matchedCatalog || websiteUrl.trim() ? (
                    <SubscriptionLogo
                      name={name || merchant}
                      merchant={merchant}
                      websiteUrl={
                        matchedCatalog ? `https://${matchedCatalog.domain}` : websiteUrl
                      }
                      categoryName={selectedCategoryObj?.name}
                      size="sm"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-[11px] bg-white border border-[#DDD6FE] flex items-center justify-center shrink-0 shadow-2xs">
                      <ImageIcon className="w-4.5 h-4.5 text-[#6D28D9]" strokeWidth={2} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#7B6B9B] uppercase tracking-wider block truncate">
                      {merchant || "Subscription Preview"}
                    </span>
                    <h3 className="text-sm font-black text-[#1E1042] truncate max-w-[200px]">
                      {name || "New Subscription"}
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white text-[#5B21B6] border border-[#DDD6FE] shrink-0">
                  {autoRenewal ? "Auto-Renew" : "Manual"}
                </span>
              </div>

              <div className="bg-white rounded-[20px] border border-[#EDE9FE] p-4 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]">
                {renderPreviewCardBody()}
              </div>
            </div>
          </div>
        )}

        {isCameraScannerOpen && (
          <CameraScannerModal
            isOpen={isCameraScannerOpen}
            onClose={() => setIsCameraScannerOpen(false)}
            scanStatus={scanStatus}
            scanError={scanError}
            onScanPages={async (files) => {
              await handleWizardAutoFillFiles(files);
            }}
          />
        )}

        {isCreateGroupOpen && (
          <CreateGroupModal
            isOpen={isCreateGroupOpen}
            onClose={() => setIsCreateGroupOpen(false)}
            defaultFeature="subscription"
            onCreated={async (createdFam) => {
              await refreshWorkspaces(true);
              if (normalizeGroupFeatures(createdFam.features).includes("subscription")) {
                setHasSelectedVault(true);
                setOwnershipType("family_shared");
                setFamilyId(createdFam.id);
                clearError("vault");
                setIsShareMenuOpen(false);
              }
              setIsCreateGroupOpen(false);
            }}
          />
        )}
        {/* Unified Refined Violet Success Overlay */}
        {successOverlay && (
          <MyVelloSuccessOverlay
            theme="violet"
            headline={
              successOverlay.isEdit
                ? "Subscription Updated!"
                : "Subscription Added!"
            }
            subtitle={successOverlay.name}
            caption={successOverlay.priceCaption}
            durationMs={1900}
            onComplete={() => {
              const target = successOverlay.redirectTo;
              setSuccessOverlay(null);
              router.replace(target);
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
