import type { PaidPlanOption, PaymentConfig, PlanId } from "@/types/l-section";

export const PAID_PLANS: PaidPlanOption[] = [
  {
    id: "1_day",
    name: "1 Day Express Pass",
    durationDays: 1,
    pricePkr: 5000,
    description:
      "24 hours full access to Canal & Drain L-Sections, Interval Calculator, AI OCR, Stamps, DXF, PDF & Excel exports.",
  },
  {
    id: "3_day",
    name: "3 Days Project Pass",
    durationDays: 3,
    pricePkr: 12000,
    badge: "Most Popular • Save Rs. 3,000",
    description:
      "72 hours uninterrupted engineering drafting, multi-sheet Plotter PDFs, AutoCAD DXF & cloud project saves.",
  },
  {
    id: "5_day",
    name: "5 Days Studio Pass",
    durationDays: 5,
    pricePkr: 20000,
    badge: "Best Value • Save Rs. 5,000",
    description:
      "120 hours complete Canal & Drain suite access with priority verification and full export capabilities.",
  },
];

export const PLAN_MAP: Record<PlanId, PaidPlanOption> = {
  "1_day": PAID_PLANS[0],
  "3_day": PAID_PLANS[1],
  "5_day": PAID_PLANS[2],
};

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  raast_id: "PK00RAAST00000000000000",
  raast_title: "Auto L-Section Studio",
  jazzcash_number: "0300-0000000",
  jazzcash_title: "Auto L-Section Studio",
  instructions:
    "Send exact PKR package fee via Raast ID or JazzCash, then submit your Transaction ID (TID) and receipt screenshot for Admin verification.",
};

export function formatRemainingTime(
  expiresAtIso: string,
  referenceNow?: string | number | null
): string {
  const refMs =
    typeof referenceNow === "number"
      ? referenceNow
      : referenceNow
        ? new Date(referenceNow).getTime()
        : NaN;
  const nowMs = Number.isFinite(refMs) ? refMs : Date.now();
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return "Expired";
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}
