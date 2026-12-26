import type { GroupFeatureType } from "@/lib/groupFeatures";
import type { DocumentFileMeta } from "@/types/document";

export interface DashboardDueItem {
  key: string;
  id: number;
  module: GroupFeatureType;
  title: string;
  subtitle: string;
  primaryText: string;
  secondaryLabel: string;
  dueDateIso: string | null;
  daysUntilDue: number | null;
  imageUrl?: string | null;
  isPhotoBlend?: boolean;
  href: string;
  gradientBg: string;
  borderColor: string;
  rimColor: string;
  subMeta?: {
    name: string;
    merchant?: string | null;
    logoUrl?: string | null;
    websiteUrl?: string | null;
    categoryName?: string | null;
  };
  docMeta?: {
    documentId: number;
    file?: DocumentFileMeta | null;
    presetType: string;
    title: string;
  };
}

export interface ModuleVisualMeta {
  label: string;
  shortTag: string;
  dotColor: string;
  badgeClass: string;
  tagClass: string;
  addBtnClass: string;
  route: string;
  addRoute: string;
  artwork: string;
  title: string;
}

export const DASHBOARD_MODULE_META: Record<GroupFeatureType, ModuleVisualMeta> = {
  vehicle: {
    label: "Garage",
    shortTag: "Garage",
    dotColor: "#881337",
    badgeClass: "bg-[#FCEEF1] text-[#881337] border-[#ECCBD4]",
    tagClass: "bg-[#FCEEF1] text-[#881337] border-[#ECCBD4]",
    addBtnClass: "btn-gradient-maroon",
    route: "/vehicles",
    addRoute: "/vehicles/new",
    artwork: "/images/group-categories/garage-groups.webp",
    title: "Garage Management",
  },
  emi: {
    label: "EMI",
    shortTag: "EMI",
    dotColor: "#059669",
    badgeClass: "bg-[#E9F9EF] text-[#047857] border-[#A7F3D0]",
    tagClass: "bg-[#E9F9EF] text-[#047857] border-[#A7F3D0]",
    addBtnClass: "btn-gradient-glow",
    route: "/emis",
    addRoute: "/emis/new",
    artwork: "/images/group-categories/emi-groups.webp",
    title: "EMI Management",
  },
  subscription: {
    label: "Subscriptions",
    shortTag: "Sub",
    dotColor: "#7C3AED",
    badgeClass: "bg-[#F3EEFE] text-[#6D28D9] border-[#DDD2FB]",
    tagClass: "bg-[#F3EEFE] text-[#6D28D9] border-[#DDD2FB]",
    addBtnClass: "btn-gradient-violet",
    route: "/subscriptions",
    addRoute: "/subscriptions/new",
    artwork: "/images/group-categories/sub-groups.webp",
    title: "Subscriptions",
  },
  document: {
    label: "Documents",
    shortTag: "Doc",
    dotColor: "#EA580C",
    badgeClass: "bg-[#FFF6E2] text-[#C2410C] border-[#F8DFAC]",
    tagClass: "bg-[#FFF6E2] text-[#C2410C] border-[#F8DFAC]",
    addBtnClass: "btn-gradient-amber",
    route: "/documents",
    addRoute: "/documents/new",
    artwork: "/images/group-categories/doc-groups.webp",
    title: "Documents Vault",
  },
};

export function formatShortDueDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatCountdownPill(days: number | null | undefined): string {
  if (days === null || days === undefined) return "Pending";
  if (days < 0) {
    const abs = Math.abs(days);
    if (abs >= 365) return `${Math.floor(abs / 365)}y overdue`;
    if (abs >= 30) return `${Math.floor(abs / 30)}mo overdue`;
    return `${abs}d overdue`;
  }
  if (days === 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}
