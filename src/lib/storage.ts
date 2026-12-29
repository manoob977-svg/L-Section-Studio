import { createDefaultDrawingState, createDefaultStampConfig } from "@/lib/drawing-defaults";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AuthSession,
  DrawingCategory,
  DrawingProjectState,
  StampConfig,
} from "@/types/l-section";

const KEYS = {
  SESSION: "als_auth_session_v2",
  UI_THEME: "lsec-theme",
  CAD_THEME: "als_cad_theme_v2",
  DRAWING_PREFIX: "als_drawing_state_",
  STAMPS: "als_stamp_config_v2",
  MANNING_CANAL: "als_manning_canal_v2",
  MANNING_DRAIN: "als_manning_drain_v2",
  LACEY_CANAL: "als_lacey_f_canal_v2",
  CALC_TRANSFER: "als_calc_transfer_v2",
};

// ============================================================================
// Authentication Session Helpers (Admin/123 + Supabase Google/Email)
// ============================================================================

export function getLocalSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEYS.SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function setLocalSession(session: AuthSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (session) {
      localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
      document.cookie = `als_session=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    } else {
      localStorage.removeItem(KEYS.SESSION);
      document.cookie = "als_session=; path=/; max-age=0; SameSite=Lax";
    }
  } catch {
    // ignore storage limits
  }
}

export async function resolveActiveSession(): Promise<AuthSession | null> {
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/access-status", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          const session: AuthSession = {
            mode: data.isAdmin && !isSupabaseConfigured() ? "local-admin" : "supabase",
            username: data.userName || (data.isAdmin ? "Admin" : "Engineer"),
            email: data.userEmail || "",
            provider: data.isAdmin ? "admin" : "email",
            signedInAt: new Date().toISOString(),
          };
          setLocalSession(session);
          return session;
        }
      }
    } catch {
      // fall through
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const provider =
          user.app_metadata?.provider === "google" ? "google" : "email";
        const session: AuthSession = {
          mode: "supabase",
          username:
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Engineer",
          email: user.email || "",
          provider,
          signedInAt: new Date().toISOString(),
        };
        setLocalSession(session);
        return session;
      }
    } catch {
      // fall back
    }
  }
  return null;
}

export async function signOutEverywhere(): Promise<void> {
  try {
    await fetch("/api/admin/login", { method: "DELETE" });
  } catch {
    // ignore
  }
  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }
  setLocalSession(null);
}

// ============================================================================
// UI Theme & CAD Sheet Theme Helpers
// ============================================================================

const LIGHT_IMAGE_OVERRIDES = new Set([
  "/images/dashboard-banner.webp",
  "/images/canal-lsection.webp",
  "/images/drain-lsection.webp",
  "/images/interval-calc.webp",
  "/images/stamps-config.webp",
  "/images/settings-hydraulics.webp",
]);

export function getThemeImageSrc(
  darkImageSrc: string,
  theme: "light" | "dark"
): string {
  if (theme === "light" && LIGHT_IMAGE_OVERRIDES.has(darkImageSrc)) {
    return darkImageSrc.replace(/\.webp$/i, "-light.webp");
  }
  return darkImageSrc;
}

export function getStoredUiTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setStoredUiTheme(theme: "light" | "dark"): void {
  if (typeof window === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.removeItem(KEYS.UI_THEME);
    window.dispatchEvent(new CustomEvent("als-theme-change", { detail: theme }));
  } catch {
    // ignore
  }
}

export function getStoredCadTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    const val = localStorage.getItem(KEYS.CAD_THEME);
    if (val === "light" || val === "dark") return val;
  } catch {
    // ignore
  }
  return "light";
}

export function setStoredCadTheme(theme: "light" | "dark"): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEYS.CAD_THEME, theme);
  } catch {
    // ignore
  }
}

// ============================================================================
// Stamps & Engineering Constants Storage
// ============================================================================

export function loadGlobalStampConfig(
  fallbackCategory: DrawingCategory = "new-drain"
): StampConfig {
  if (typeof window === "undefined") {
    return createDefaultStampConfig(fallbackCategory);
  }
  try {
    const raw = localStorage.getItem(KEYS.STAMPS);
    if (raw) return JSON.parse(raw) as StampConfig;
  } catch {
    // ignore
  }
  return createDefaultStampConfig(fallbackCategory);
}

export function saveGlobalStampConfig(config: StampConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEYS.STAMPS, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function getStoredManningN(kind: "canal" | "drain"): number {
  if (typeof window === "undefined") return kind === "canal" ? 0.022 : 0.03;
  try {
    const key = kind === "canal" ? KEYS.MANNING_CANAL : KEYS.MANNING_DRAIN;
    const raw = localStorage.getItem(key);
    if (raw) {
      const n = parseFloat(raw);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    // ignore
  }
  return kind === "canal" ? 0.022 : 0.03;
}

export function setStoredManningN(kind: "canal" | "drain", value: number): void {
  if (typeof window === "undefined") return;
  try {
    const key = kind === "canal" ? KEYS.MANNING_CANAL : KEYS.MANNING_DRAIN;
    localStorage.setItem(key, String(value));
  } catch {
    // ignore
  }
}

export function getStoredLaceyF(): number {
  if (typeof window === "undefined") return 1.0;
  try {
    const raw = localStorage.getItem(KEYS.LACEY_CANAL);
    if (raw) {
      const f = parseFloat(raw);
      if (Number.isFinite(f) && f > 0) return f;
    }
  } catch {
    // ignore
  }
  return 1.0;
}

export function setStoredLaceyF(value: number): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEYS.LACEY_CANAL, String(value));
  } catch {
    // ignore
  }
}

// ============================================================================
// Drawing State Storage per Category
// ============================================================================

export function loadDrawingProjectState(
  category: DrawingCategory
): DrawingProjectState {
  if (typeof window === "undefined") return createDefaultDrawingState(category);
  try {
    const raw = localStorage.getItem(`${KEYS.DRAWING_PREFIX}${category}`);
    if (raw) {
      const parsed = JSON.parse(raw) as DrawingProjectState;
      if (parsed && Array.isArray(parsed.sheetData)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const def = createDefaultDrawingState(category);
  const kind = category.includes("canal") ? "canal" : "drain";
  def.manningN = getStoredManningN(kind);
  if (kind === "canal") {
    const defaultLacey = getStoredLaceyF();
    def.sheetData = def.sheetData.map((r) => ({
      ...r,
      laceyF: defaultLacey,
      ...(r.lastLaceyF !== undefined ? { lastLaceyF: defaultLacey } : {}),
    }));
  }
  return def;
}

export function saveDrawingProjectState(state: DrawingProjectState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      `${KEYS.DRAWING_PREFIX}${state.category}`,
      JSON.stringify(state)
    );
  } catch {
    // ignore
  }
}

export function stageCalculatorTransfer(payload: {
  targetCategory: DrawingCategory;
  title: string;
  rows: DrawingProjectState["sheetData"];
}): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEYS.CALC_TRANSFER, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function consumeCalculatorTransfer(
  category: DrawingCategory
): { title: string; rows: DrawingProjectState["sheetData"] } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEYS.CALC_TRANSFER);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      targetCategory: DrawingCategory;
      title: string;
      rows: DrawingProjectState["sheetData"];
    };
    if (parsed.targetCategory === category) {
      localStorage.removeItem(KEYS.CALC_TRANSFER);
      return { title: parsed.title, rows: parsed.rows };
    }
  } catch {
    // ignore
  }
  return null;
}
