"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { X, Upload, FileText, Sparkles, AlertCircle, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import {
  omniParser,
  buildDraftFromExtractedEvent,
  saveScannedEmiDraft,
  findDuplicateExistingEmi,
  type ParsedFinancialEvent,
  type TargetModule,
} from "@/lib/omniParser";
import { detectedEventService, parseFinancialFilesSmart } from "@/services/detectedEventService";
import { emiService, type EmiListItem } from "@/services/emiService";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

interface ReceiptDropzoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  theme?: "emerald" | "violet" | "obsidian";
  defaultModule?: "subscription" | "emi" | "auto";
}

export function ReceiptDropzoneModal({
  isOpen,
  onClose,
  onSuccess,
  theme = "emerald",
  defaultModule = "subscription",
}: ReceiptDropzoneModalProps) {
  const router = useRouter();
  const { activeWorkspace } = useWorkspace();
  const isViolet = theme === "violet";
  const isObsidian = theme === "obsidian";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState("");
  const [extractingStatus, setExtractingStatus] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedFinancialEvent | null>(null);
  const [moduleOverride, setModuleOverride] = useState<"subscription" | "emi">(
    defaultModule === "emi" ? "emi" : "subscription"
  );
  const [merchantEdit, setMerchantEdit] = useState("");
  const [amountEdit, setAmountEdit] = useState("");
  const [cycleEdit, setCycleEdit] = useState("monthly");
  const [loanAmountEdit, setLoanAmountEdit] = useState("");
  const [tenureEdit, setTenureEdit] = useState("");
  const [interestRateEdit, setInterestRateEdit] = useState("");
  const [firstEmiDateEdit, setFirstEmiDateEdit] = useState("");
  const [paidEmisEdit, setPaidEmisEdit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [existingEmis, setExistingEmis] = useState<EmiListItem[]>([]);
  const [allowDuplicateAnyway, setAllowDuplicateAnyway] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      setAllowDuplicateAnyway(false);
      setModuleOverride(defaultModule === "emi" ? "emi" : "subscription");
    });
    const familyParam =
      activeWorkspace.type === "family" && activeWorkspace.id
        ? activeWorkspace.id
        : "personal";
    emiService
      .getEmis({ family_id: familyParam })
      .then((res) => setExistingEmis(res.emis || []))
      .catch(() => {});
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, defaultModule, activeWorkspace.type, activeWorkspace.id]);

  const duplicateEmiMatch = useMemo(() => {
    if (!parsed?.extracted_data || moduleOverride !== "emi") return null;
    return findDuplicateExistingEmi(
      {
        loanReference: parsed.extracted_data.emi_hint?.loan_reference,
        bankName: merchantEdit.trim() || parsed.extracted_data.merchant_name,
        loanName:
          parsed.extracted_data.emi_hint?.loan_name ||
          merchantEdit.trim() ||
          parsed.extracted_data.merchant_name,
        originalAmount: loanAmountEdit
          ? Number(loanAmountEdit)
          : parsed.extracted_data.emi_hint?.original_loan_amount,
        emiAmount: amountEdit ? Number(amountEdit) : parsed.extracted_data.amount,
        tenureMonths: tenureEdit
          ? parseInt(tenureEdit, 10)
          : parsed.extracted_data.emi_hint?.tenure_months,
      },
      existingEmis
    );
  }, [
    parsed,
    moduleOverride,
    merchantEdit,
    amountEdit,
    loanAmountEdit,
    tenureEdit,
    existingEmis,
  ]);

  if (!isOpen) return null;

  const runOnDeviceParser = (text: string, sourceApp: string) => {
    setErrorMsg(null);
    setAllowDuplicateAnyway(false);
    const result = omniParser.parse(
      {
        source: "receipt_ocr",
        source_app: sourceApp,
        text,
        timestamp: new Date(),
      },
      true
    );

    if (!result.accepted || !result.extracted_data) {
      setParsed(null);
      setErrorMsg(
        result.reject_reason === "otp_or_security_shield"
          ? "Blocked by Zero-OTP Security Shield: OTP/security messages are never processed."
          : "No clear subscription or EMI amount found. You can paste a receipt/SMS line or enter details manually."
      );
      return;
    }

    setParsed(result);
    setModuleOverride(
      result.suggested_module === "emi"
        ? "emi"
        : result.suggested_module === "subscription"
        ? "subscription"
        : defaultModule === "emi"
        ? "emi"
        : "subscription"
    );
    setMerchantEdit(result.extracted_data.merchant_name);
    setAmountEdit(String(result.extracted_data.amount));
    setCycleEdit(result.extracted_data.billing_cycle || "monthly");
    const hint = result.extracted_data.emi_hint;
    setLoanAmountEdit(hint?.original_loan_amount ? String(hint.original_loan_amount) : "");
    setTenureEdit(hint?.tenure_months ? String(hint.tenure_months) : "");
    setInterestRateEdit(hint?.interest_rate != null ? String(hint.interest_rate) : "");
    setFirstEmiDateEdit(hint?.first_emi_date || "");
    setPaidEmisEdit(hint?.paid_emis_count != null ? String(hint.paid_emis_count) : "0");
  };

  const applyParsedEventResult = (result: ParsedFinancialEvent) => {
    if (!result.accepted || !result.extracted_data) {
      setErrorMsg(
        result.reject_reason === "otp_or_security_shield"
          ? "Blocked by Zero-OTP Security Shield: OTPs, PINs & login alerts are never processed."
          : "No clear EMI or subscription amount found. Try pasting the receipt text or uploading a clearer screenshot."
      );
      return;
    }

    setParsed(result);
    setModuleOverride(
      result.suggested_module === "emi"
        ? "emi"
        : result.suggested_module === "subscription"
        ? "subscription"
        : defaultModule === "emi"
        ? "emi"
        : "subscription"
    );
    setMerchantEdit(result.extracted_data.merchant_name);
    setAmountEdit(String(result.extracted_data.amount));
    setCycleEdit(result.extracted_data.billing_cycle || "monthly");
    const hint = result.extracted_data.emi_hint;
    setLoanAmountEdit(hint?.original_loan_amount ? String(hint.original_loan_amount) : "");
    setTenureEdit(hint?.tenure_months ? String(hint.tenure_months) : "");
    setInterestRateEdit(hint?.interest_rate != null ? String(hint.interest_rate) : "");
    setFirstEmiDateEdit(hint?.first_emi_date || "");
    setPaidEmisEdit(hint?.paid_emis_count != null ? String(hint.paid_emis_count) : "0");
  };

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    setParsed(null);
    try {
      const mode =
        defaultModule === "emi"
          ? "emi"
          : defaultModule === "subscription"
          ? "subscription"
          : "auto";
      const { parsed: result, rawText: localText } = await parseFinancialFilesSmart([file], {
        mode,
        sourceApp: file.name.toLowerCase().endsWith(".pdf") ? "pdf_dropzone" : "image_ocr",
        onProgress: setExtractingStatus,
      });
      setExtractingStatus(null);
      if (localText) {
        setRawText(localText.slice(0, 6000));
      }
      applyParsedEventResult(result);
    } catch (e: any) {
      setExtractingStatus(null);
      setErrorMsg(e?.message || "Failed to read file.");
    }
  };

  const handleSubmit = async (approveImmediately: boolean) => {
    if (!parsed?.extracted_data || !merchantEdit.trim() || !amountEdit) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const parsedLoanAmt = loanAmountEdit ? Number(loanAmountEdit) : undefined;
      const parsedTenure = tenureEdit ? parseInt(tenureEdit, 10) : undefined;
      const parsedRate = interestRateEdit !== "" ? Number(interestRateEdit) : undefined;
      const parsedPaidEmis =
        paidEmisEdit !== "" ? Math.max(0, parseInt(paidEmisEdit, 10) || 0) : undefined;
      const dueDay = firstEmiDateEdit
        ? parseInt(firstEmiDateEdit.split("-")[2] || "", 10) || undefined
        : parsed.extracted_data.emi_hint?.due_day;

      const updatedEmiHint =
        moduleOverride === "emi"
          ? {
              ...(parsed.extracted_data.emi_hint || {}),
              lender: merchantEdit.trim(),
              tenure_months: parsedTenure,
              original_loan_amount: parsedLoanAmt,
              interest_rate: parsedRate,
              first_emi_date: firstEmiDateEdit || undefined,
              due_day: dueDay,
              ...(parsedPaidEmis != null ? { paid_emis_count: parsedPaidEmis } : {}),
            }
          : parsed.extracted_data.emi_hint ?? null;

      const res = await detectedEventService.ingest({
        source: "receipt_ocr",
        source_app: parsed.source_app || "receipt_dropzone",
        suggested_module: moduleOverride as TargetModule,
        confidence_score: Math.max(0.85, parsed.confidence_score),
        auto_approve: approveImmediately,
        force_create: allowDuplicateAnyway || undefined,
        extracted_data: {
          ...parsed.extracted_data,
          merchant_name: merchantEdit.trim(),
          amount: Number(amountEdit),
          billing_cycle: cycleEdit as any,
          emi_hint: updatedEmiHint,
        },
      });

      if (approveImmediately && res.queued.length > 0 && res.auto_approved.length === 0) {
        const workspaceOverrides =
          activeWorkspace.type === "family" && Number(activeWorkspace.id) > 0
            ? {
                ownership_type: "family_shared",
                family_id: Number(activeWorkspace.id),
              }
            : { ownership_type: "personal" };

        await detectedEventService.approve(res.queued[0].id, {
          target_module: moduleOverride,
          ...workspaceOverrides,
          ...(moduleOverride === "emi"
            ? {
                lender_name: merchantEdit.trim(),
                loan_name: parsed.extracted_data.emi_hint?.loan_name || `${merchantEdit.trim()} EMI`,
                emi_amount: Number(amountEdit),
                ...(parsedLoanAmt ? { original_loan_amount: parsedLoanAmt } : {}),
                ...(parsedTenure ? { loan_tenure_months: parsedTenure } : {}),
                ...(parsedRate != null ? { interest_rate: parsedRate } : {}),
                ...(firstEmiDateEdit ? { first_emi_date: firstEmiDateEdit } : {}),
                ...(dueDay ? { due_day: dueDay } : {}),
                ...(parsedPaidEmis != null ? { paid_emis_count: parsedPaidEmis } : {}),
                ...(parsed.extracted_data.emi_hint?.debit_bank_name
                  ? { debit_bank_name: parsed.extracted_data.emi_hint.debit_bank_name }
                  : {}),
                ...(parsed.extracted_data.emi_hint?.debit_account_number
                  ? { debit_account_number: parsed.extracted_data.emi_hint.debit_account_number }
                  : {}),
                ...(allowDuplicateAnyway ? { force_create: true } : {}),
              }
            : {}),
        });
      }

      onSuccess();
      onClose();
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.message || "Failed to save detected event.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenInEmiWizard = () => {
    if (!parsed?.extracted_data) return;
    const parsedLoanAmt = loanAmountEdit ? Number(loanAmountEdit) : undefined;
    const parsedTenure = tenureEdit ? parseInt(tenureEdit, 10) : undefined;
    const parsedRate = interestRateEdit !== "" ? Number(interestRateEdit) : undefined;
    const parsedPaidEmis =
      paidEmisEdit !== "" ? Math.max(0, parseInt(paidEmisEdit, 10) || 0) : undefined;
    const dueDay = firstEmiDateEdit
      ? parseInt(firstEmiDateEdit.split("-")[2] || "", 10) || undefined
      : parsed.extracted_data.emi_hint?.due_day;

    const mergedData = {
      ...parsed.extracted_data,
      merchant_name: merchantEdit.trim() || parsed.extracted_data.merchant_name,
      amount: Number(amountEdit) || parsed.extracted_data.amount,
      emi_hint: {
        ...(parsed.extracted_data.emi_hint || {}),
        lender: merchantEdit.trim() || parsed.extracted_data.emi_hint?.lender,
        original_loan_amount: parsedLoanAmt,
        tenure_months: parsedTenure,
        interest_rate: parsedRate,
        first_emi_date: firstEmiDateEdit || parsed.extracted_data.emi_hint?.first_emi_date,
        due_day: dueDay,
        paid_emis_count: parsedPaidEmis,
      },
    };

    const draft = buildDraftFromExtractedEvent(mergedData, {
      source: parsed.source_app || "receipt_ocr",
    });
    saveScannedEmiDraft(draft);
    onClose();
    router.push("/emis/new?from_scan=1");
  };

  return (
    <div
      onClick={onClose}
      onPaste={(e) => {
        const items = e.clipboardData?.items;
        if (items) {
          for (const item of Array.from(items)) {
            if (item.kind === "file" && item.type.startsWith("image/")) {
              const file = item.getAsFile();
              if (file) {
                e.preventDefault();
                void handleFileSelected(file);
                return;
              }
            }
          }
        }
      }}
      className={cn(
        "fixed inset-0 z-[105] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-popup-backdrop",
        isObsidian ? "bg-[#141210]/45" : isViolet ? "bg-[#1E1042]/45" : "bg-[#02361B]/45"
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "rounded-t-[28px] sm:rounded-[28px] border-t sm:border max-w-lg w-full max-h-[90dvh] overflow-y-auto px-5 sm:px-6 pt-2.5 sm:pt-5 pb-6 shadow-2xl relative animate-sheet-up sm:animate-popup-enter",
          isObsidian
            ? "bg-[#FDFBF7] border-[#ECE2CB]"
            : isViolet
            ? "bg-[#F3EFFC] border-violet-200/80"
            : "bg-[#EDF8F2] border-emerald-200/80"
        )}
      >
        <div
          className={cn(
            "w-10 h-1 rounded-full mx-auto mb-3.5 sm:hidden",
            isObsidian ? "bg-stone-900/15" : isViolet ? "bg-violet-950/15" : "bg-emerald-950/15"
          )}
        />

        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                "w-10 h-10 rounded-[13px] border flex items-center justify-center shrink-0 bg-white",
                isObsidian
                  ? "border-[#ECE2CB] text-[#B45309]"
                  : isViolet
                  ? "border-violet-200 text-[#6D28D9]"
                  : "border-emerald-200 text-emerald-700"
              )}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                className={cn(
                  "text-[17px] font-black leading-tight",
                  isObsidian ? "text-[#141210]" : isViolet ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Scan Receipt or Paste SMS
              </h3>
              <p
                className={cn(
                  "text-[11.5px] font-medium truncate mt-0.5",
                  isObsidian ? "text-[#786852]" : isViolet ? "text-[#64597E]" : "text-[#4D7260]"
                )}
              >
                Upload PDF/image, press Ctrl+V, or paste a bank/UPI alert.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className={cn(
              "w-10 h-10 rounded-[14px] bg-white hover:bg-white/95 border border-white flex items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0",
              isObsidian
                ? "text-[#141210] hover:text-[#B45309] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.16)]"
                : isViolet
                ? "text-[#1E1042] hover:text-violet-700 shadow-[0_4px_14px_-4px_rgba(46,16,101,0.16)]"
                : "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.16)]"
            )}
          >
            <X className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
        </div>

        {/* Drag and Drop Area */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleFileSelected(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors bg-white",
            isObsidian
              ? "border-[#E3D5BA] hover:border-[#B45309]"
              : isViolet
              ? "border-violet-200 hover:border-violet-400"
              : "border-emerald-200 hover:border-emerald-400"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.eml"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileSelected(f);
            }}
          />
          <Upload
            className={cn(
              "w-7 h-7 mx-auto mb-2",
              isObsidian ? "text-[#B45309]" : isViolet ? "text-[#6D28D9]" : "text-emerald-600"
            )}
          />
          <p
            className={cn(
              "text-xs font-bold",
              isObsidian ? "text-[#141210]" : isViolet ? "text-[#1E1042]" : "text-[#02361B]"
            )}
          >
            {extractingStatus || "Drop PDF / Screenshot here, Ctrl+V, or click to browse"}
          </p>
          <p
            className={cn(
              "text-[11px] mt-1",
              isObsidian ? "text-[#8C7A63]" : isViolet ? "text-[#64597E]/80" : "text-[#5A7D6B]"
            )}
          >
            Supports PDF, PNG, JPG, TXT &bull; AI Vision with local OCR fallback
          </p>
        </div>

        {/* Paste SMS / Payment text */}
        <div className="mt-4">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Or Paste Payment SMS / Confirmation Text
          </label>
          <div className="flex gap-2">
            <textarea
              rows={2}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                defaultModule === "emi"
                  ? "e.g. HDFC Personal Loan EMI of Rs.9,091 for 24 months debited via Auto-Debit..."
                  : "e.g. UPI AutoPay of Rs.649.00 debited towards Netflix Monthly Subscription..."
              }
              className={cn(
                "flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs",
                isViolet ? "focus:outline-violet-600" : "focus:outline-emerald-600"
              )}
            />
            <button
              type="button"
              onClick={() => runOnDeviceParser(rawText, "pasted_sms")}
              disabled={!rawText.trim()}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-40 cursor-pointer shrink-0",
                isViolet
                  ? "btn-gradient-violet"
                  : "bg-[#02361B] hover:bg-emerald-900"
              )}
            >
              <Sparkles className="w-3.5 h-3.5 inline mr-1" />
              Parse
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Parsed Preview */}
        {parsed && parsed.extracted_data && (
          <div
            className={cn(
              "mt-4 p-4 rounded-2xl bg-slate-50 border space-y-3",
              isViolet ? "border-violet-200" : "border-emerald-200"
            )}
          >
            <div className="flex items-center justify-between text-xs">
              <span
                className={cn(
                  "font-bold flex items-center gap-1.5 flex-wrap",
                  isViolet ? "text-[#5B21B6]" : "text-emerald-800"
                )}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Structured Event Ready ({Math.round(parsed.confidence_score * 100)}% confidence)
                </span>
                {parsed.engine === "gemini_vision" && (
                  <span
                    className={cn(
                      "text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md text-white",
                      isViolet ? "bg-violet-700" : "bg-emerald-700"
                    )}
                  >
                    AI Vision
                  </span>
                )}
              </span>
              <div className="flex gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                {(["subscription", "emi"] as const).map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setModuleOverride(mod)}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-bold capitalize cursor-pointer",
                      moduleOverride === mod
                        ? isViolet
                          ? "bg-[#6D28D9] text-white"
                          : "bg-emerald-600 text-white"
                        : "text-slate-600"
                    )}
                  >
                    {mod}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Merchant</label>
                <input
                  type="text"
                  value={merchantEdit}
                  onChange={(e) => setMerchantEdit(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                  {moduleOverride === "emi" ? `Monthly EMI (${parsed.extracted_data.currency})` : `Amount (${parsed.extracted_data.currency})`}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={amountEdit}
                  onChange={(e) => setAmountEdit(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Cycle</label>
                <select
                  value={cycleEdit}
                  onChange={(e) => setCycleEdit(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
            </div>

            {moduleOverride === "emi" && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      Loan Amount ({parsed.extracted_data.currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Auto"
                      value={loanAmountEdit}
                      onChange={(e) => setLoanAmountEdit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Tenure (Months)</label>
                    <input
                      type="number"
                      min="1"
                      max="600"
                      placeholder="12"
                      value={tenureEdit}
                      onChange={(e) => setTenureEdit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Interest (% p.a.)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Optional"
                      value={interestRateEdit}
                      onChange={(e) => setInterestRateEdit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">First EMI Date</label>
                    <input
                      type="date"
                      value={firstEmiDateEdit}
                      onChange={(e) => setFirstEmiDateEdit(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Already Paid EMIs</label>
                    <input
                      type="number"
                      min="0"
                      max={tenureEdit || "600"}
                      placeholder="0"
                      value={paidEmisEdit}
                      onChange={(e) => setPaidEmisEdit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                    />
                  </div>
                </div>
                {(parsed.extracted_data.emi_hint?.loan_category ||
                  parsed.extracted_data.emi_hint?.loan_reference ||
                  parsed.extracted_data.emi_hint?.processing_fee != null) && (
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600">
                    {parsed.extracted_data.emi_hint?.loan_category && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200">
                        Category: {parsed.extracted_data.emi_hint.loan_category}
                      </span>
                    )}
                    {parsed.extracted_data.emi_hint?.loan_reference && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200">
                        Ref: {parsed.extracted_data.emi_hint.loan_reference}
                      </span>
                    )}
                    {parsed.extracted_data.emi_hint?.processing_fee != null && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200">
                        Fee: {parsed.extracted_data.currency}{" "}
                        {parsed.extracted_data.emi_hint.processing_fee.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                )}

                {Number(paidEmisEdit) > 0 && (
                  <p className="text-[11px] text-emerald-700 bg-emerald-50/70 border border-emerald-100 rounded-lg px-2.5 py-1">
                    {paidEmisEdit} completed EMI(s) will be marked as paid automatically and remaining principal adjusted. You can edit this number if needed.
                  </p>
                )}

                {duplicateEmiMatch && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-black text-amber-950">
                            Already Tracked in Wallet (Duplicate Prevented)
                          </p>
                          <p className="text-[11px] text-amber-800 mt-0.5">
                            Matches <strong>{duplicateEmiMatch.emi.loan_name}</strong> ({duplicateEmiMatch.emi.lender_name}) &bull; ₹
                            {Number(duplicateEmiMatch.emi.emi_amount).toLocaleString("en-IN")}/mo &bull;{" "}
                            {duplicateEmiMatch.emi.paid_emis}/{duplicateEmiMatch.emi.total_emis} EMIs
                            {duplicateEmiMatch.emi.loan_reference ? ` • Ref: ${duplicateEmiMatch.emi.loan_reference}` : ""}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push(`/emis/${duplicateEmiMatch.emi.id}`);
                        }}
                        className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                      >
                        View Loan
                      </button>
                    </div>
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-amber-900 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allowDuplicateAnyway}
                        onChange={(e) => setAllowDuplicateAnyway(e.target.checked)}
                        className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                      />
                      Add as a separate duplicate loan anyway
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting || Boolean(duplicateEmiMatch && !allowDuplicateAnyway)}
                onClick={() => handleSubmit(false)}
                className="px-3.5 py-2 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                Queue in Discoveries
              </button>
              <button
                type="button"
                disabled={submitting || Boolean(duplicateEmiMatch && !allowDuplicateAnyway)}
                onClick={() => handleSubmit(true)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold disabled:opacity-40 cursor-pointer",
                  moduleOverride === "emi"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                    : isViolet
                    ? "btn-gradient-violet text-white"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {submitting ? "Saving..." : moduleOverride === "emi" ? "Quick Save" : "Add to Wallet Now"}
              </button>
              {moduleOverride === "emi" && (
                <button
                  type="button"
                  disabled={submitting || Boolean(duplicateEmiMatch && !allowDuplicateAnyway)}
                  onClick={handleOpenInEmiWizard}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#02361B] text-white hover:bg-emerald-900 disabled:opacity-40 cursor-pointer shadow-xs"
                >
                  <span>Complete Setup in Wizard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
