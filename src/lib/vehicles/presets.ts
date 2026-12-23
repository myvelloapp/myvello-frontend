import type { VehicleClass, VehicleDocType } from "@/types/vehicle";

export interface VehicleClassMeta {
  key: VehicleClass;
  label: string;
  shortLabel: string;
  plateTheme: "white" | "yellow";
  description: string;
  mandatoryDocs: VehicleDocType[];
}

export interface VehicleDocTypeMeta {
  key: VehicleDocType;
  label: string;
  shortLabel: string;
  renewalHint: string;
}

export const VEHICLE_CLASS_META: Record<VehicleClass, VehicleClassMeta> = {
  private_car: {
    key: "private_car",
    label: "Private Car",
    shortLabel: "Car",
    plateTheme: "white",
    description: "White board non-transport personal car",
    mandatoryDocs: ["rc", "insurance", "puc"],
  },
  two_wheeler: {
    key: "two_wheeler",
    label: "Two-Wheeler",
    shortLabel: "Bike / Scooter",
    plateTheme: "white",
    description: "White board motorcycle or scooter",
    mandatoryDocs: ["rc", "insurance", "puc"],
  },
  commercial_taxi: {
    key: "commercial_taxi",
    label: "Commercial / Taxi",
    shortLabel: "Taxi (Yellow)",
    plateTheme: "yellow",
    description: "Yellow board passenger cab / tourist permit vehicle",
    mandatoryDocs: ["rc", "insurance", "puc", "fitness", "permit", "tax"],
  },
  commercial_goods: {
    key: "commercial_goods",
    label: "Commercial Goods",
    shortLabel: "Goods (Yellow)",
    plateTheme: "yellow",
    description: "Yellow board pickup, van, or truck",
    mandatoryDocs: ["rc", "insurance", "puc", "fitness", "permit", "tax"],
  },
};

export const VEHICLE_DOC_META: Record<VehicleDocType, VehicleDocTypeMeta> = {
  rc: {
    key: "rc",
    label: "Registration Certificate (RC)",
    shortLabel: "RC",
    renewalHint: "Private: 15 yrs then 5 yrs • Taxi: tied to Fitness",
  },
  insurance: {
    key: "insurance",
    label: "Motor Insurance Policy",
    shortLabel: "Insurance",
    renewalHint: "Annual renewal mandatory (Commercial TP for taxis)",
  },
  puc: {
    key: "puc",
    label: "Pollution Under Control (PUC)",
    shortLabel: "PUC",
    renewalHint: "Every 6 months (some states require 3 mo for taxis)",
  },
  fitness: {
    key: "fitness",
    label: "Fitness Certificate (FC)",
    shortLabel: "Fitness (FC)",
    renewalHint: "Mandatory for taxis: 2 yrs (age ≤ 8), then annual",
  },
  permit: {
    key: "permit",
    label: "Transport Permit (T-Permit)",
    shortLabel: "Permit",
    renewalHint: "State / All-India Tourist Permit (3 to 5 years)",
  },
  tax: {
    key: "tax",
    label: "Motor Vehicle Road Tax",
    shortLabel: "Road Tax",
    renewalHint: "Commercial: quarterly / half-yearly / annual",
  },
  service_bill: {
    key: "service_bill",
    label: "Service Bill / Maintenance",
    shortLabel: "Service",
    renewalHint: "Track workshop invoices & odometer history",
  },
  other: {
    key: "other",
    label: "Other Vehicle Record",
    shortLabel: "Other",
    renewalHint: "Warranty, loan NOC, invoice, or accessories bill",
  },
};

export const FUEL_TYPES = ["Petrol", "Diesel", "Electric (EV)", "CNG", "Hybrid"];

export function formatVehicleDate(ymd?: string | null): string {
  if (!ymd) return "—";
  const d = new Date(ymd.length === 10 ? `${ymd}T00:00:00` : ymd);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getVehicleDisplayTitle(v: {
  nickname?: string | null;
  maker?: string | null;
  model?: string | null;
  formatted_plate: string;
}): string {
  if (v.nickname?.trim()) return v.nickname.trim();
  const makeModel = [v.maker, v.model].filter(Boolean).join(" ").trim();
  return makeModel || v.formatted_plate;
}

export function formatPlateLocal(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = clean.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/);
  if (m) return `${m[1]} ${m[2].padStart(2, "0")} ${m[3]} ${m[4]}`;
  return clean;
}
