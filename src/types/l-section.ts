import { z } from "zod";

// ============================================================================
// 1. Unified Categories & Auth Session Types
// ============================================================================

export type DrawingCategory =
  | "new-canal"
  | "revised-canal"
  | "new-drain"
  | "revised-drain";

export type ProjectCategory = DrawingCategory | "interval-calc";

export interface AuthSession {
  mode: "supabase" | "local-admin";
  username: string;
  email: string;
  provider?: "google" | "email" | "admin";
  signedInAt: string;
}

// ============================================================================
// 2. Interval Calculator & AI OCR Types (from L-Section Data Picker)
// ============================================================================

export const DESIGN_INPUT_COLUMNS = [
  "reach_no",
  "from_rd",
  "to_rd",
  "q_cusecs",
  "bed_level",
  "slope_per_1000ft",
  "bed_width",
  "fsd",
  "free_board",
  "bank_width",
  "side_slope",
] as const;

export type DesignInputColumn = (typeof DESIGN_INPUT_COLUMNS)[number];

export const CALCULATED_PREVIEW_COLUMNS = [
  "Reach",
  "RD",
  "Q",
  "Bed Level",
  "Full Supply Level",
  "Slope",
  "Bed Width",
  "FSD",
  "Free Board",
  "Bank Width",
  "Side Slope",
] as const;

export type SourceType =
  | "manual"
  | "ocr_pdf"
  | "ocr_image"
  | "excel_import"
  | "interval_calc";

export type CellConfidenceMap = Partial<Record<DesignInputColumn, number>>;

export interface LSectionReachInput {
  id: string;
  reach_no: number;
  from_rd: number;
  to_rd: number;
  q_cusecs: number;
  bed_level: number;
  slope_per_1000ft: number;
  bed_width: number;
  fsd: number;
  free_board: number;
  bank_width: string;
  side_slope: string;
  confidence_score?: number | null;
  cell_confidences?: CellConfidenceMap;
  sort_order: number;
}

export interface RdControlParameters {
  begin_rd: number;
  finish_rd: number;
  interval: number;
}

export interface CalPreviewRow {
  reach_no: number;
  rd: number;
  q_cusecs: number;
  bed_level: number;
  full_supply_level: number;
  slope_per_1000ft: number;
  bed_width: number;
  fsd: number;
  free_board: number;
  bank_width: string;
  side_slope: string;
  is_first_row: boolean;
  is_reach_transition: boolean;
  is_finish_row: boolean;
  is_reach_boundary: boolean;
  is_red_bold: boolean;
}

export type ValidationSeverity = "error" | "warning";

export interface ReachValidationIssue {
  id: string;
  reachIndex: number;
  reachNo: number;
  field?: DesignInputColumn;
  severity: ValidationSeverity;
  code:
    | "CONTINUITY_GAP"
    | "RANGE_OVERLAP"
    | "INVERTED_RANGE"
    | "INVALID_NUMBER"
    | "LOW_CONFIDENCE"
    | "CONTROL_OUT_OF_BOUNDS";
  message: string;
}

export const OcrReachSchema = z.object({
  reach_no: z.coerce.number().int().positive(),
  from_rd: z.coerce.number(),
  to_rd: z.coerce.number(),
  q_cusecs: z.coerce.number().nonnegative(),
  bed_level: z.coerce.number(),
  slope_per_1000ft: z.coerce.number(),
  bed_width: z.coerce.number().nonnegative(),
  fsd: z.coerce.number().nonnegative(),
  free_board: z.coerce.number().nonnegative(),
  bank_width: z.union([z.string(), z.number()]).transform((v) => String(v).trim()),
  side_slope: z.union([z.string(), z.number()]).transform((v) => String(v).trim()),
  confidence_score: z.coerce.number().min(0).max(1).optional().default(0.95),
  cell_confidences: z
    .record(z.string(), z.coerce.number().min(0).max(1))
    .optional()
    .default({}),
});

export const OcrExtractionResponseSchema = z.object({
  title: z.string().optional().default("Extracted L-Section Design"),
  channel_type: z.string().optional().default("Distributary"),
  begin_rd: z.coerce.number().optional(),
  finish_rd: z.coerce.number().optional(),
  default_interval: z.coerce.number().positive().optional().default(250),
  notes: z.string().optional().default(""),
  reaches: z.array(OcrReachSchema).min(1),
});

export type OcrExtractionResponse = z.infer<typeof OcrExtractionResponseSchema>;

// ============================================================================
// 3. CAD Drawing Studio Types (from Auto L-Section)
// ============================================================================

export interface DrawingRow {
  name: string;
  rd: string;
  nsl: number;
  q: number;
  fsl: number;
  bedLevel: number;
  bedWidth: number;
  fsd: number;
  slope: number;
  laceyF?: number;
  sideSlope: number;
  freeBoard: number;
  bankWidth: string;
  bankLevel: number;
  isBedLevelAuto?: boolean;
  isFslAuto?: boolean;
  // Revised design ("Last Sanctioned" vs "Proposed") fields
  hasLast?: boolean;
  hasProposed?: boolean;
  lastQ?: number;
  lastFsl?: number;
  lastBedLevel?: number;
  lastBedWidth?: number;
  lastFsd?: number;
  lastSlope?: number;
  lastLaceyF?: number;
  lastSideSlope?: number;
  lastFreeBoard?: number;
  lastBankWidth?: string;
  lastBankLevel?: number;
  isLastBedLevelAuto?: boolean;
  isLastFslAuto?: boolean;
}

export type StampBoxType =
  | "govt"
  | "consultant"
  | "scheme"
  | "credits"
  | "drawing"
  | "custom";

export interface StampBox {
  id: string;
  type: StampBoxType;
  width: number;
  height: number;
  enabled: boolean;
  textValue?: string;
  textValue2?: string;
  logoBase64?: string | null;
  fontFamily: string;
  fontSize: number;
}

export interface StampFields {
  govt: string;
  consultant: string;
  scheme: string;
  subtitle: string;
  drawing: string;
  drawn: string;
  checked: string;
  approved: string;
  drawingNo: string;
  date: string;
}

export interface FieldStyle {
  font?: string;
  size?: number;
  color?: string;
}

export type FieldStylesMap = Record<string, FieldStyle>;

export interface StampConfig {
  stampFields: StampFields;
  stampLayout: StampBox[];
  fieldStyles: FieldStylesMap;
  logoLeftBase64?: string | null;
  logoRightBase64?: string | null;
}

export interface DrawingProjectState {
  category: DrawingCategory;
  title: string;
  channelType: string;
  manningN: number;
  sheetData: DrawingRow[];
  stampConfig: StampConfig;
}

export interface UnifiedSavedProject {
  id: string;
  title: string;
  category: ProjectCategory;
  channel_type: string | null;
  begin_rd: number;
  finish_rd: number;
  default_interval: number;
  manning_n: number;
  source_type: SourceType | null;
  source_file_path?: string | null;
  drawing_rows: DrawingRow[];
  stamp_config: StampConfig | null;
  updated_at: string;
  l_section_reaches?: Array<
    Omit<LSectionReachInput, "cell_confidences"> & { id: string }
  >;
}

// ============================================================================
// 4. SaaS Paid Plans, Subscriptions & Payment Approval Types
// ============================================================================

export type PlanId = "1_day" | "3_day" | "5_day";

export interface PaidPlanOption {
  id: PlanId;
  name: string;
  durationDays: number;
  pricePkr: number;
  badge?: string;
  description: string;
}

export interface PaymentConfig {
  raast_id: string;
  raast_title: string;
  jazzcash_number: string;
  jazzcash_title: string;
  instructions: string;
}

export interface PaymentRequestRecord {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string | null;
  plan_id: PlanId;
  duration_days: number;
  amount_pkr: number;
  discount_percent?: number;
  payment_method: "raast" | "jazzcash";
  sender_account: string;
  transaction_id: string;
  receipt_path: string | null;
  receipt_url?: string | null;
  ip_address?: string | null;
  area_location?: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface CustomerProfileRecord {
  user_id: string;
  user_email: string;
  user_name: string | null;
  auth_provider: string;
  first_seen_at: string;
  last_seen_at: string;
  last_ip: string | null;
  last_area: string | null;
  sign_in_count: number;
  is_permanent: boolean;
  discount_percent: number;
  is_blocked?: boolean;
  blocked_reason?: string | null;
  blocked_at?: string | null;
  blocked_by?: string | null;
  admin_note: string | null;
  updated_at: string;
  total_payments_count?: number;
  total_approved_pkr?: number;
  active_expires_at?: string | null;
  active_starts_at?: string | null;
  active_plan_name?: string | null;
  active_amount_pkr?: number | null;
  active_approved_by?: string | null;
  grant_status?: "new" | "pending_payment" | "granted" | "expired";
  projects_count?: number;
  latest_project_title?: string | null;
  latest_payment_status?: string | null;
  latest_payment_tid?: string | null;
}

export interface AdminProjectBackupSummary {
  id: string;
  user_id: string;
  user_email?: string;
  title: string;
  category: string;
  channel_type: string | null;
  begin_rd: number;
  finish_rd: number;
  updated_at: string;
}

export interface SignInLogRecord {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string | null;
  auth_provider: string;
  ip_address: string | null;
  area_location: string | null;
  user_agent: string | null;
  signed_in_at: string;
}

export interface BackupSnapshotRecord {
  id: string;
  created_by: string;
  storage_path_xlsx: string | null;
  storage_path_json: string | null;
  emailed_to: string | null;
  email_status: string;
  users_count: number;
  signins_count: number;
  payments_count: number;
  total_revenue_pkr: number;
  created_at: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actor_email: string;
  action: string;
  target_user_email: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  area_location: string | null;
  created_at: string;
}

export interface AccessStatusResponse {
  authenticated: boolean;
  isAdmin: boolean;
  hasActiveAccess: boolean;
  isBlocked?: boolean;
  blockedReason?: string | null;
  userEmail: string | null;
  userName: string | null;
  loyalty?: {
    is_permanent: boolean;
    discount_percent: number;
    admin_note: string | null;
  } | null;
  subscription: {
    plan_id: string;
    plan_name: string;
    duration_days: number;
    amount_pkr: number;
    starts_at: string;
    expires_at: string;
  } | null;
  latestRequest: PaymentRequestRecord | null;
  paymentConfig: PaymentConfig;
  serverNow?: string;
}
