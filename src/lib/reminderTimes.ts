export const DEFAULT_REMINDER_TIME = "21:00";

export const QUICK_REMINDER_TIMES = [
  { value: "08:00", label: "8:00 AM" },
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "15:00", label: "3:00 PM" },
  { value: "18:00", label: "6:00 PM" },
  { value: "20:00", label: "8:00 PM" },
  { value: "21:00", label: "9:00 PM" },
] as const;

export function normalizeReminderTime(hhmm?: string | null): string | null {
  if (!hhmm || typeof hhmm !== "string") return null;
  const trimmed = hhmm.trim().slice(0, 5);
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(trimmed) ? trimmed : null;
}

export function formatReminderTimeDisplay(hhmm?: string | null): string {
  const normalized = normalizeReminderTime(hhmm);
  if (!normalized) return "Set Time";
  const [hStr, mStr] = normalized.split(":");
  const h24 = parseInt(hStr, 10);
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mStr} ${period}`;
}

export function formatReminderDaysSummary(days?: Array<number | string> | null): string {
  const rawList = Array.isArray(days) && days.length > 0 ? days : [7, 3, 1, 0];
  const numericList = rawList.map((d) => Number(d)).filter((d) => Number.isFinite(d) && d >= 0);
  const list = numericList.length > 0 ? numericList : [7, 3, 1, 0];
  const uniqueSorted = Array.from(new Set(list)).sort((a, b) => b - a);
  return uniqueSorted
    .map((d) => {
      if (d === 0) return "Due Date";
      if (d === 1) return "1 Day before";
      return `${d} Days before`;
    })
    .join(" • ");
}
