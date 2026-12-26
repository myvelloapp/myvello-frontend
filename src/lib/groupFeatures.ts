export type GroupFeatureType = "emi" | "subscription" | "document" | "vehicle";

export interface GroupFeatureMeta {
  key: GroupFeatureType;
  cardTitle: string;
  cardSubtitle: string;
  mobileTabLabel: string;
  desktopTabLabel: string;
  rowBadgeLabel: string;
  shortLabel: string;
  itemSingular: string;
  itemPlural: string;
  metricLabel: string;
  artwork: string;
  routePrefix: string;
  cardBgClass: string;
  cardBorderClass: string;
  cardHoverBorderClass: string;
  badgeClass: string;
  iconBgClass: string;
  activeTabClass: string;
}

export const GROUP_FEATURE_ORDER: GroupFeatureType[] = [
  "vehicle",
  "emi",
  "subscription",
  "document",
];

/**
 * Rich, feature-tailored name suggestions shown when creating a group.
 */
export const GROUP_NAME_SUGGESTIONS: Record<GroupFeatureType, string[]> = {
  emi: [
    "Family Loans",
    "Home Loan",
    "Car Co-owners",
    "Parents EMIs",
    "Joint EMIs",
  ],
  subscription: [
    "Family Plans",
    "Streaming Squad",
    "Roommates Split",
    "Shared Apps",
    "OTT Bundle",
  ],
  document: [
    "Family Vault",
    "Property & Deeds",
    "ID & Passports",
    "Insurance & Tax",
    "Medical Records",
  ],
  vehicle: [
    "Family Garage",
    "Commercial Fleet",
    "Taxi Partners",
    "Company Vehicles",
    "Home Cars & Bikes",
  ],
};

export const GROUP_FEATURE_CONFIG: Record<GroupFeatureType, GroupFeatureMeta> = {
  emi: {
    key: "emi",
    cardTitle: "EMI Groups",
    cardSubtitle: "Manage loan & EMI groups",
    mobileTabLabel: "EMI Management Groups",
    desktopTabLabel: "EMI Groups",
    rowBadgeLabel: "EMI Group",
    shortLabel: "EMI",
    itemSingular: "Loan",
    itemPlural: "Loans",
    metricLabel: "Total Shared Debt",
    artwork: "/images/group-categories/emi-groups.webp",
    routePrefix: "/emis",
    cardBgClass: "bg-gradient-to-br from-[#F1FBF5] via-[#EAF9F0] to-[#E2F6EA]",
    cardBorderClass: "border-[#CBEFE0]",
    cardHoverBorderClass: "hover:border-emerald-300",
    badgeClass: "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]",
    iconBgClass: "bg-[#E4F7EC] text-[#0E6A39] border-[#C4EBDA]",
    activeTabClass: "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8]",
  },
  subscription: {
    key: "subscription",
    cardTitle: "Sub Groups",
    cardSubtitle: "Manage your subscriptions",
    mobileTabLabel: "Subscriptions Groups",
    desktopTabLabel: "Subscription Groups",
    rowBadgeLabel: "Sub Group",
    shortLabel: "Subscriptions",
    itemSingular: "Subscription",
    itemPlural: "Subscriptions",
    metricLabel: "Total Monthly Cost",
    artwork: "/images/group-categories/sub-groups.webp",
    routePrefix: "/subscriptions",
    cardBgClass: "bg-gradient-to-br from-[#F7F3FF] via-[#F2ECFE] to-[#ECE4FD]",
    cardBorderClass: "border-[#E3D7FC]",
    cardHoverBorderClass: "hover:border-violet-300",
    badgeClass: "bg-[#F3EEFE] text-[#6B3FA0] border-[#DFD2FB]",
    iconBgClass: "bg-[#EFE7FE] text-[#6B3FA0] border-[#DBC9FA]",
    activeTabClass: "bg-[#F3EEFE] text-[#3B1E66] border-[#C9B3F6]",
  },
  document: {
    key: "document",
    cardTitle: "Doc Groups",
    cardSubtitle: "Manage your documents",
    mobileTabLabel: "Doc Groups",
    desktopTabLabel: "Document Groups",
    rowBadgeLabel: "Doc Group",
    shortLabel: "Documents",
    itemSingular: "Document",
    itemPlural: "Documents",
    metricLabel: "Stored Docs",
    artwork: "/images/group-categories/doc-groups.webp",
    routePrefix: "/documents",
    cardBgClass: "bg-gradient-to-br from-[#FFFBF0] via-[#FFF6E2] to-[#FEF0D2]",
    cardBorderClass: "border-[#FCE8B8]",
    cardHoverBorderClass: "hover:border-amber-300",
    badgeClass: "bg-[#FFF6E2] text-[#946010] border-[#F8DFAC]",
    iconBgClass: "bg-[#FEF0CE] text-[#946010] border-[#F6D794]",
    activeTabClass: "bg-[#FFF6E2] text-[#663F08] border-[#F1CD83]",
  },
  vehicle: {
    key: "vehicle",
    cardTitle: "Garage Groups",
    cardSubtitle: "Manage shared vehicles",
    mobileTabLabel: "Garage Groups",
    desktopTabLabel: "Garage Groups",
    rowBadgeLabel: "Garage Group",
    shortLabel: "Garage",
    itemSingular: "Vehicle",
    itemPlural: "Vehicles",
    metricLabel: "Shared Vehicles",
    artwork: "/images/group-categories/garage-groups.webp",
    routePrefix: "/vehicles",
    cardBgClass: "bg-gradient-to-br from-[#FFF8F9] via-[#FCEEF1] to-[#F7DCE2]",
    cardBorderClass: "border-[#F5D5DC]",
    cardHoverBorderClass: "hover:border-[#881337]/45",
    badgeClass: "bg-[#FCEEF1] text-[#881337] border-[#F5D5DC]",
    iconBgClass: "bg-[#FCEEF1] text-[#881337] border-[#E5A4B4]",
    activeTabClass: "bg-[#FCEEF1] text-[#4A0D1D] border-[#D98CA0]",
  },
};

export function normalizeGroupFeatures(features?: string[] | null): GroupFeatureType[] {
  if (!features || features.length === 0) {
    return ["emi"];
  }
  const normalized = GROUP_FEATURE_ORDER.filter((f) => features.includes(f));
  return normalized.length > 0 ? normalized : ["emi"];
}

export function resolveFeatureFromPathname(pathname?: string | null): GroupFeatureType | null {
  if (!pathname) return null;
  if (pathname.startsWith("/emis") || pathname.startsWith("/payment-history")) {
    return "emi";
  }
  if (pathname.startsWith("/subscriptions")) {
    return "subscription";
  }
  if (pathname.startsWith("/documents")) {
    return "document";
  }
  if (pathname.startsWith("/vehicles")) {
    return "vehicle";
  }
  return null;
}

export function formatGroupCountLabel(count: number): string {
  return `${count} ${count === 1 ? "Group" : "Groups"}`;
}

/**
 * Partition all user groups into:
 * - scoped: already enabled for `feature`
 * - enableableOther: owned by the user and currently lacking `feature` (safe for 1-tap enable)
 */
export function splitFamiliesByFeature<
  T extends { features?: string[] | null; is_owner?: boolean }
>(
  families: T[],
  feature: GroupFeatureType
): { scoped: T[]; enableableOther: T[] } {
  const scoped: T[] = [];
  const enableableOther: T[] = [];

  for (const fam of families) {
    if (normalizeGroupFeatures(fam.features).includes(feature)) {
      scoped.push(fam);
    } else if (fam.is_owner) {
      enableableOther.push(fam);
    }
  }

  return { scoped, enableableOther };
}

/**
 * Merge an additional feature scope into a group's feature array in canonical order.
 */
export function mergeGroupFeature(
  existing: string[] | null | undefined,
  featureToAdd: GroupFeatureType
): GroupFeatureType[] {
  const current = normalizeGroupFeatures(existing);
  return GROUP_FEATURE_ORDER.filter(
    (f) => current.includes(f) || f === featureToAdd
  );
}
