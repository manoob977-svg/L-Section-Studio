"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cloud,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { EngineeringShell, useAccessStatus } from "@/components/EngineeringShell";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { generateCadSvgInnerMarkup } from "@/lib/cad-svg";
import { createDefaultDrawingState, createDefaultStampConfig } from "@/lib/drawing-defaults";
import {
  getStoredCadTheme,
  loadGlobalStampConfig,
  saveGlobalStampConfig,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { StampBox, StampConfig } from "@/types/l-section";

const DEFAULT_PRESET_LOGOS = [
  {
    id: "punjab-govt",
    name: "Government of Punjab",
    subtitle: "Official Provincial Emblem",
    src: "/logos/punjab-govt.jpg",
  },
  {
    id: "irrigation-dept",
    name: "Irrigation Department",
    subtitle: "Punjab Irrigation (Crescat E Fluviis)",
    src: "/logos/irrigation-dept.jpg",
  },
  {
    id: "nespak",
    name: "NESPAK",
    subtitle: "National Engineering Services Pakistan",
    src: "/logos/nespak.jpg",
  },
  {
    id: "barqaab",
    name: "BARQAAB",
    subtitle: "Barqaab Consulting Services",
    src: "/logos/barqaab.jpg",
  },
] as const;

const FONT_FAMILIES = [
  { val: "Arial, Helvetica, sans-serif", label: "Arial" },
  { val: "'Century Gothic', 'Segoe UI', Arial, sans-serif", label: "Century Gothic" },
  { val: "'Times New Roman', Times, serif", label: "Times New Roman" },
  { val: "'Courier New', Courier, monospace", label: "Courier New" },
  { val: "Georgia, 'Times New Roman', serif", label: "Georgia" },
  { val: "Verdana, Geneva, sans-serif", label: "Verdana" },
];

function StampsContent() {
  const { accessStatus } = useAccessStatus();
  const [stampConfig, setStampConfig] = useState<StampConfig>(() =>
    createDefaultStampConfig("new-drain")
  );
  const [history, setHistory] = useState<StampBox[][]>([]);
  const [focusedField, setFocusedField] = useState<string>("drawn");
  const [cadTheme, setCadTheme] = useState<"light" | "dark">("light");
  const [savingCloud, setSavingCloud] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [dragArmedIdx, setDragArmedIdx] = useState<number | null>(null);

  const [targetLogoBoxIndex, setTargetLogoBoxIndex] = useState<number | null>(null);
  const [logoPickerBoxIndex, setLogoPickerBoxIndex] = useState<number | null>(null);
  const [applyingPresetLogo, setApplyingPresetLogo] = useState<string | null>(null);
  const boxLogoInputRef = useRef<HTMLInputElement>(null);

  const previewState = useMemo(() => createDefaultDrawingState("new-drain"), []);

  useEffect(() => {
    setStampConfig(loadGlobalStampConfig("new-drain"));
    setCadTheme(getStoredCadTheme());
    if (!isSupabaseConfigured() || !accessStatus.authenticated) return;
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const s = data?.settings;
        if (!s) return;
        if (s.stamp_fields || s.stamp_layout) {
          setStampConfig((prev) => {
            const merged: StampConfig = {
              ...prev,
              stampFields: s.stamp_fields || prev.stampFields,
              stampLayout:
                Array.isArray(s.stamp_layout) && s.stamp_layout.length > 0
                  ? s.stamp_layout
                  : prev.stampLayout,
              fieldStyles: s.field_styles || prev.fieldStyles,
              logoLeftBase64:
                s.logo_left_base64 !== undefined
                  ? s.logo_left_base64
                  : prev.logoLeftBase64,
              logoRightBase64:
                s.logo_right_base64 !== undefined
                  ? s.logo_right_base64
                  : prev.logoRightBase64,
            };
            saveGlobalStampConfig(merged);
            return merged;
          });
        }
      })
      .catch(() => {});
  }, [accessStatus.authenticated]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3500);
  };

  const commitConfig = (next: StampConfig) => {
    setStampConfig(next);
    saveGlobalStampConfig(next);
  };

  const pushHistory = () => {
    setHistory((prev) => [...prev.slice(-29), stampConfig.stampLayout]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevLayout = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    commitConfig({ ...stampConfig, stampLayout: prevLayout });
  };

  const moveStampBox = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= stampConfig.stampLayout.length ||
      toIdx >= stampConfig.stampLayout.length
    ) {
      return;
    }
    pushHistory();
    const nextLayout = [...stampConfig.stampLayout];
    const [moved] = nextLayout.splice(fromIdx, 1);
    nextLayout.splice(toIdx, 0, moved);
    commitConfig({ ...stampConfig, stampLayout: nextLayout });
  };

  const applyBoxLogoBase64 = (b64: string, boxIdx: number, label?: string) => {
    const targetBox = stampConfig.stampLayout[boxIdx];
    const nextLayout = stampConfig.stampLayout.map((b, i) =>
      i === boxIdx ? { ...b, logoBase64: b64 } : b
    );
    const next: StampConfig = {
      ...stampConfig,
      stampLayout: nextLayout,
      logoLeftBase64:
        targetBox?.type === "govt" ? b64 : stampConfig.logoLeftBase64,
      logoRightBase64:
        targetBox?.type === "consultant" ? b64 : stampConfig.logoRightBase64,
    };
    commitConfig(next);
    showToast(
      label
        ? `${label} logo applied to Field ${boxIdx + 1}.`
        : `Logo uploaded for Field ${boxIdx + 1}.`
    );
  };

  const handleBoxLogoUpload = (file: File, boxIdx: number) => {
    const reader = new FileReader();
    reader.onload = () => {
      const b64 = String(reader.result || "");
      applyBoxLogoBase64(b64, boxIdx);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPresetLogo = async (
    preset: (typeof DEFAULT_PRESET_LOGOS)[number],
    boxIdx: number
  ) => {
    setApplyingPresetLogo(preset.id);
    try {
      const res = await fetch(preset.src);
      if (!res.ok) throw new Error("Failed to load default logo.");
      const blob = await res.blob();
      const b64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read logo image."));
        reader.readAsDataURL(blob);
      });
      applyBoxLogoBase64(b64, boxIdx, preset.name);
      setLogoPickerBoxIndex(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to apply logo.");
    } finally {
      setApplyingPresetLogo(null);
    }
  };

  const handleClearBoxLogo = (boxIdx: number) => {
    const targetBox = stampConfig.stampLayout[boxIdx];
    const nextLayout = stampConfig.stampLayout.map((b, i) =>
      i === boxIdx ? { ...b, logoBase64: null } : b
    );
    commitConfig({
      ...stampConfig,
      stampLayout: nextLayout,
      logoLeftBase64:
        targetBox?.type === "govt" ? null : stampConfig.logoLeftBase64,
      logoRightBase64:
        targetBox?.type === "consultant" ? null : stampConfig.logoRightBase64,
    });
    showToast(`Logo removed from Field ${boxIdx + 1}.`);
  };

  const handleSyncCloud = async () => {
    if (!isSupabaseConfigured()) {
      showToast("Saved locally! Configure Supabase env keys for Cloud Sync.");
      return;
    }
    if (!accessStatus.authenticated) {
      saveGlobalStampConfig(stampConfig);
      showToast("Saved locally! Sign in with Gmail to sync stamps to Cloud.");
      return;
    }
    setSavingCloud(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stamp_fields: stampConfig.stampFields,
          stamp_layout: stampConfig.stampLayout,
          field_styles: stampConfig.fieldStyles,
          logo_left_base64: stampConfig.logoLeftBase64,
          logo_right_base64: stampConfig.logoRightBase64,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Sync failed");
      }
      showToast("Stamps & Logos synced to Supabase Cloud!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cloud sync failed.");
    } finally {
      setSavingCloud(false);
    }
  };

  const svgMarkup = useMemo(
    () =>
      generateCadSvgInnerMarkup({
        sheetData: previewState.sheetData,
        category: "new-drain",
        currentPage: 0,
        manningN: previewState.manningN,
        cadTheme,
        stampConfig,
      }),
    [previewState, cadTheme, stampConfig]
  );

  const activeFieldStyle = stampConfig.fieldStyles[focusedField] || {};

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-5">
      <PageHeaderBanner
        badge="TITLE BLOCK & STAMPS CONFIGURATION"
        title="Stamps, Seals & Engineering Credits Studio"
        subtitle="Customize Government & Consultant stamps, upload official logos, configure Drawn / Checked / Approved credits, fonts, box widths, and preview the live CAD title block."
        imageSrc="/images/stamps-config.webp"
        imageAlt="Title Block Stamps and Seals Digital Illustration"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Canal L-Section Software", href: "/dashboard" },
          { label: "Stamps & Title Block", href: "/stamps" },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                pushHistory();
                const def = createDefaultStampConfig("new-drain");
                commitConfig(def);
                showToast("Reset stamps to Punjab Irrigation default layout.");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>

            <button
              type="button"
              onClick={handleSyncCloud}
              disabled={savingCloud}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
            >
              {savingCloud ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Cloud className="h-3.5 w-3.5" />
              )}
              Save &amp; Sync Stamps
            </button>
          </>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[var(--ok-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--ok-fg)]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT: Stamp Box Editor & Design Credits */}
        <div className="space-y-5 xl:col-span-6">
          {/* Stamp Box Layout Editor */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-[var(--border-hairline)] bg-[var(--cal-header-bg)] px-4 py-3 text-white">
              <span className="text-xs font-bold uppercase tracking-wider">
                Stamp Box Layout Editor
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20 disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pushHistory();
                    const nextBox: StampBox = {
                      id: `box-custom-${Date.now()}`,
                      type: "custom",
                      width: 160,
                      height: 108,
                      enabled: true,
                      textValue: "CUSTOM STAMP",
                      fontFamily: "Arial, Helvetica, sans-serif",
                      fontSize: 10,
                    };
                    commitConfig({
                      ...stampConfig,
                      stampLayout: [...stampConfig.stampLayout, nextBox],
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Field
                </button>
              </div>
            </div>

            <input
              ref={boxLogoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f && targetLogoBoxIndex !== null) {
                  handleBoxLogoUpload(f, targetLogoBoxIndex);
                }
                e.target.value = "";
                setTargetLogoBoxIndex(null);
              }}
            />

            <div className="space-y-3 p-4">
              {stampConfig.stampLayout.map((box, idx) => (
                <div
                  key={box.id}
                  draggable={dragArmedIdx === idx}
                  onDragStart={(e) => {
                    setDraggedIdx(idx);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverIdx !== idx) setDragOverIdx(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedIdx !== null && draggedIdx !== idx) {
                      moveStampBox(draggedIdx, idx);
                    }
                    setDraggedIdx(null);
                    setDragOverIdx(null);
                    setDragArmedIdx(null);
                  }}
                  onDragEnd={() => {
                    setDraggedIdx(null);
                    setDragOverIdx(null);
                    setDragArmedIdx(null);
                  }}
                  className={`rounded-xl border p-3 transition ${
                    box.enabled
                      ? "border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                      : "border-dashed border-[var(--border-hairline)] opacity-60"
                  } ${
                    draggedIdx === idx ? "opacity-50 scale-[0.99]" : ""
                  } ${
                    dragOverIdx === idx && draggedIdx !== idx
                      ? "ring-2 ring-sky-500 border-sky-500"
                      : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onMouseDown={() => setDragArmedIdx(idx)}
                        onMouseUp={() => setDragArmedIdx(null)}
                        title="Drag corner handle up/down to reorder"
                        className="cursor-grab rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] active:cursor-grabbing"
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>
                      <label className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={box.enabled}
                          onChange={(e) => {
                            pushHistory();
                            const nextLayout = stampConfig.stampLayout.map((b, i) =>
                              i === idx ? { ...b, enabled: e.target.checked } : b
                            );
                            commitConfig({ ...stampConfig, stampLayout: nextLayout });
                          }}
                          className="h-4 w-4 rounded accent-[var(--brand-primary)]"
                        />
                        <span>
                          Field {idx + 1} ({box.type.toUpperCase()})
                        </span>
                      </label>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStampBox(idx, idx - 1)}
                        title="Move Up"
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === stampConfig.stampLayout.length - 1}
                        onClick={() => moveStampBox(idx, idx + 1)}
                        title="Move Down"
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {(box.logoBase64 ||
                        (box.type === "govt" && stampConfig.logoLeftBase64) ||
                        (box.type === "consultant" &&
                          stampConfig.logoRightBase64)) && (
                        <button
                          type="button"
                          onClick={() => handleClearBoxLogo(idx)}
                          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-400 hover:bg-amber-500/20"
                          title="Remove uploaded logo"
                        >
                          Clear Logo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setLogoPickerBoxIndex(idx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                      >
                        <ImagePlus className="h-3 w-3 text-sky-500" />
                        Upload Logo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          commitConfig({
                            ...stampConfig,
                            stampLayout: stampConfig.stampLayout.filter(
                              (_, i) => i !== idx
                            ),
                          });
                        }}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"
                        title="Remove Field"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {box.type !== "credits" && (
                    <div className="mt-2.5 space-y-2">
                      <input
                        type="text"
                        value={box.textValue || ""}
                        disabled={!box.enabled}
                        onChange={(e) => {
                          const val = e.target.value;
                          const nextLayout = stampConfig.stampLayout.map((b, i) =>
                            i === idx ? { ...b, textValue: val } : b
                          );
                          const nextFields = { ...stampConfig.stampFields };
                          if (box.type === "govt") nextFields.govt = val;
                          else if (box.type === "consultant")
                            nextFields.consultant = val;
                          else if (box.type === "scheme") nextFields.scheme = val;
                          else if (box.type === "drawing")
                            nextFields.drawing = val;
                          commitConfig({
                            ...stampConfig,
                            stampFields: nextFields,
                            stampLayout: nextLayout,
                          });
                        }}
                        placeholder="Primary stamp text..."
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
                      />
                      {box.type === "scheme" && (
                        <input
                          type="text"
                          value={box.textValue2 || ""}
                          disabled={!box.enabled}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nextLayout = stampConfig.stampLayout.map((b, i) =>
                              i === idx ? { ...b, textValue2: val } : b
                            );
                            commitConfig({
                              ...stampConfig,
                              stampFields: {
                                ...stampConfig.stampFields,
                                subtitle: val,
                              },
                              stampLayout: nextLayout,
                            });
                          }}
                          placeholder="Project subtitle..."
                          className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
                        />
                      )}
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                    <label className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      W:
                      <input
                        type="number"
                        value={box.width}
                        min={50}
                        max={1200}
                        step={10}
                        onChange={(e) => {
                          const nextLayout = stampConfig.stampLayout.map((b, i) =>
                            i === idx
                              ? { ...b, width: parseInt(e.target.value, 10) || 200 }
                              : b
                          );
                          commitConfig({ ...stampConfig, stampLayout: nextLayout });
                        }}
                        className="w-16 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      H:
                      <input
                        type="number"
                        value={box.height}
                        min={40}
                        max={108}
                        step={4}
                        onChange={(e) => {
                          const nextLayout = stampConfig.stampLayout.map((b, i) =>
                            i === idx
                              ? {
                                  ...b,
                                  height: Math.min(
                                    108,
                                    parseInt(e.target.value, 10) || 108
                                  ),
                                }
                              : b
                          );
                          commitConfig({ ...stampConfig, stampLayout: nextLayout });
                        }}
                        className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </label>
                    <select
                      value={box.fontFamily}
                      onChange={(e) => {
                        const nextLayout = stampConfig.stampLayout.map((b, i) =>
                          i === idx ? { ...b, fontFamily: e.target.value } : b
                        );
                        commitConfig({ ...stampConfig, stampLayout: nextLayout });
                      }}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                    >
                      {FONT_FAMILIES.map((f) => (
                        <option key={f.val} value={f.val}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      Pt:
                      <input
                        type="number"
                        value={box.fontSize}
                        min={5}
                        max={30}
                        onChange={(e) => {
                          const nextLayout = stampConfig.stampLayout.map((b, i) =>
                            i === idx
                              ? {
                                  ...b,
                                  fontSize: parseInt(e.target.value, 10) || 10,
                                }
                              : b
                          );
                          commitConfig({ ...stampConfig, stampLayout: nextLayout });
                        }}
                        className="w-12 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Design Credits & Drawing Identification */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Design Credits &amp; Drawing Identification
            </h2>

            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2.5 text-xs">
              <span className="font-bold text-[var(--brand-primary)]">
                Style ({focusedField}):
              </span>
              <select
                value={activeFieldStyle.font || FONT_FAMILIES[1].val}
                onChange={(e) => {
                  commitConfig({
                    ...stampConfig,
                    fieldStyles: {
                      ...stampConfig.fieldStyles,
                      [focusedField]: {
                        ...activeFieldStyle,
                        font: e.target.value,
                      },
                    },
                  });
                }}
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f.val} value={f.val}>
                    {f.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={activeFieldStyle.size || 10}
                min={5}
                max={24}
                onChange={(e) => {
                  commitConfig({
                    ...stampConfig,
                    fieldStyles: {
                      ...stampConfig.fieldStyles,
                      [focusedField]: {
                        ...activeFieldStyle,
                        size: parseInt(e.target.value, 10) || 10,
                      },
                    },
                  });
                }}
                className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-mono"
              />
              <input
                type="color"
                value={activeFieldStyle.color || "#000000"}
                onChange={(e) => {
                  commitConfig({
                    ...stampConfig,
                    fieldStyles: {
                      ...stampConfig.fieldStyles,
                      [focusedField]: {
                        ...activeFieldStyle,
                        color: e.target.value,
                      },
                    },
                  });
                }}
                className="h-7 w-8 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  { key: "drawn", label: "Drawn By" },
                  { key: "checked", label: "Checked By" },
                  { key: "approved", label: "Approved By" },
                  { key: "drawingNo", label: "Drawing No." },
                  { key: "date", label: "Drawing Date" },
                ] as const
              ).map((f) => (
                <div key={f.key}>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {f.label}
                  </label>
                  <input
                    type="text"
                    value={stampConfig.stampFields[f.key]}
                    onFocus={() => setFocusedField(f.key)}
                    onChange={(e) =>
                      commitConfig({
                        ...stampConfig,
                        stampFields: {
                          ...stampConfig.stampFields,
                          [f.key]: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-sky-500"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Live Title Block & Sheet Preview + Quick Guide */}
        <div className="space-y-5 xl:col-span-6">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Live CAD Title Block &amp; Sheet Preview
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Updates automatically across Canal &amp; Drain L-Section drawings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  saveGlobalStampConfig(stampConfig);
                  showToast("Stamps configuration saved!");
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Apply to Drawings
              </button>
            </div>

            <div className="overflow-auto rounded-xl border border-[var(--border-hairline)] bg-slate-200/60 p-3 dark:bg-slate-950">
              <svg
                viewBox="0 0 1400 1000"
                className="w-full rounded border border-slate-500/30 shadow-lg"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            </div>
          </div>

          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              How to Customize Your CAD Title Block
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { num: "1.", label: "Edit Boxes & Logos" },
                { num: "2.", label: "Resize & Reorder" },
                { num: "3.", label: "Add Drawing Credits" },
                { num: "4.", label: "Apply to All Drawings" },
              ].map((step) => (
                <div
                  key={step.num}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3"
                >
                  <p className="text-sm font-bold text-[var(--brand-primary)]">
                    {step.num}
                  </p>
                  <p className="mt-1 text-xs font-semibold leading-snug text-[var(--text-primary)]">
                    {step.label}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Default & Custom Logo Picker Modal */}
      {logoPickerBoxIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between rounded-t-2xl border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Select Default Logo or Upload Custom — Field {logoPickerBoxIndex + 1} (
                  {stampConfig.stampLayout[logoPickerBoxIndex]?.type.toUpperCase()})
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Choose a commonly used department/consultant logo or browse a custom image from your device.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogoPickerBoxIndex(null)}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Default Engineering Logos
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {DEFAULT_PRESET_LOGOS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={applyingPresetLogo !== null}
                      onClick={() =>
                        handleSelectPresetLogo(preset, logoPickerBoxIndex)
                      }
                      className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-left transition hover:border-sky-500 hover:bg-sky-500/10 disabled:opacity-60"
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white p-1">
                        <img
                          src={preset.src}
                          alt={preset.name}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                          <span>{preset.name}</span>
                          {applyingPresetLogo === preset.id && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-500" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {preset.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const idx = logoPickerBoxIndex;
                    setLogoPickerBoxIndex(null);
                    setTargetLogoBoxIndex(idx);
                    boxLogoInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
                >
                  <Upload className="h-4 w-4" />
                  Upload Custom Logo from Device
                </button>

                <button
                  type="button"
                  onClick={() => setLogoPickerBoxIndex(null)}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StampsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Stamps Studio...</div>}>
      <EngineeringShell allowPublicView>
        <StampsContent />
      </EngineeringShell>
    </Suspense>
  );
}
