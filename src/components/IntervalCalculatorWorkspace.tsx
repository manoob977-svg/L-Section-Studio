"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  FileSpreadsheet,
  FileText,
  FileUp,
  Filter,
  Info,
  Link2,
  Loader2,
  Play,
  Printer,
  Redo2,
  Save,
  Search,
  Sparkles,
  Undo2,
  UploadCloud,
} from "lucide-react";
import { exportLSectionToExcel, parseExcelOrCsvFile } from "@/lib/excel";
import {
  calRowsToDrawingRows,
  generateCalPreview,
  syncReachContinuity,
  validateReaches,
} from "@/lib/hydraulics";
import { exportCalPreviewToPdf } from "@/lib/pdf";
import {
  SAMPLE_NOISY_OCR_STAGING,
  SAMPLE_PUNJAB_PROJECT,
} from "@/lib/sample-data";
import { stageCalculatorTransfer } from "@/lib/storage";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type {
  CalPreviewRow,
  DrawingCategory,
  LSectionReachInput,
  RdControlParameters,
  SourceType,
  UnifiedSavedProject,
} from "@/types/l-section";
import { AdSlot } from "./AdSlot";
import { CalPreviewGrid } from "./CalPreviewGrid";
import { CloudProjectsModal } from "./CloudProjectsModal";
import { DesignReachGrid } from "./DesignReachGrid";
import { PageHeaderBanner } from "./PageHeaderBanner";

const PRESET_INTERVALS = [100, 250, 500, 1000] as const;

interface HistoryState {
  past: LSectionReachInput[][];
  present: LSectionReachInput[];
  future: LSectionReachInput[][];
}

export function IntervalCalculatorWorkspace() {
  const router = useRouter();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [targetCadCategory, setTargetCadCategory] =
    useState<DrawingCategory>("new-canal");
  const [title, setTitle] = useState(SAMPLE_PUNJAB_PROJECT.title);
  const [channelType, setChannelType] = useState(
    SAMPLE_PUNJAB_PROJECT.channelType
  );
  const [sourceType, setSourceType] = useState<SourceType>("manual");
  const [sourceFilePath, setSourceFilePath] = useState<string | null>(null);

  const [controls, setControls] = useState<RdControlParameters>(
    SAMPLE_PUNJAB_PROJECT.controls
  );

  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: SAMPLE_PUNJAB_PROJECT.reaches,
    future: [],
  });

  const [calRows, setCalRows] = useState<CalPreviewRow[]>(() =>
    generateCalPreview(
      SAMPLE_PUNJAB_PROJECT.reaches,
      SAMPLE_PUNJAB_PROJECT.controls
    )
  );
  const [isDirtyPreview, setIsDirtyPreview] = useState(false);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [paperSize, setPaperSize] = useState<"a4" | "legal">("a4");
  const [searchRd, setSearchRd] = useState("");
  const [milestonesOnly, setMilestonesOnly] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const ocrInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const reaches = history.present;
  const issues = useMemo(
    () => validateReaches(reaches, controls),
    [reaches, controls]
  );

  const commitReaches = useCallback((nextReaches: LSectionReachInput[]) => {
    setHistory((prev) => ({
      past: [...prev.past.slice(-49), prev.present],
      present: nextReaches,
      future: [],
    }));
    setIsDirtyPreview(true);
  }, []);

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
    setIsDirtyPreview(true);
  };

  const handleRedo = () => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past, prev.present],
        present: next,
        future: prev.future.slice(1),
      };
    });
    setIsDirtyPreview(true);
  };

  const handleGeneratePreview = (
    overrideControls?: RdControlParameters,
    overrideReaches?: LSectionReachInput[]
  ) => {
    const rows = generateCalPreview(
      overrideReaches ?? reaches,
      overrideControls ?? controls
    );
    setCalRows(rows);
    setIsDirtyPreview(false);
  };

  const handleIntervalChange = (interval: number) => {
    const nextControls = { ...controls, interval };
    setControls(nextControls);
    const rows = generateCalPreview(reaches, nextControls);
    setCalRows(rows);
    setIsDirtyPreview(false);
  };

  const handleSyncContinuity = () => {
    const synced = syncReachContinuity(reaches);
    commitReaches(synced);
    setBanner({
      type: "success",
      text: "Reach From/To RD continuity synchronized sequentially.",
    });
  };

  const handleOcrUpload = async (file: File) => {
    setOcrLoading(true);
    setBanner(null);

    try {
      let uploadedPath: string | null = null;
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
          const path = `${user.id}/${Date.now()}_${safeName}`;
          const { error: uploadErr } = await supabase.storage
            .from("l-section-uploads")
            .upload(path, file, { upsert: false });
          if (!uploadErr) uploadedPath = path;
        }
      }

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/ocr-extract", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "OCR extraction failed.");

      const nextControls: RdControlParameters = {
        begin_rd: data.begin_rd,
        finish_rd: data.finish_rd,
        interval: data.default_interval || 250,
      };
      setProjectId(null);
      setTitle(data.title || file.name.replace(/\.[^/.]+$/, ""));
      setChannelType(data.channel_type || "Distributary");
      setSourceType(data.source_type);
      setSourceFilePath(uploadedPath);
      setControls(nextControls);
      commitReaches(data.reaches);
      handleGeneratePreview(nextControls, data.reaches);

      setBanner({
        type: "info",
        text: `Extracted ${data.reaches.length} reaches via AI Vision OCR. Review amber-flagged cells and generate preview.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "OCR upload failed.",
      });
    } finally {
      setOcrLoading(false);
    }
  };

  const handleExcelImport = async (file: File) => {
    setBanner(null);
    try {
      const imported = await parseExcelOrCsvFile(file);
      const nextControls: RdControlParameters = {
        begin_rd: imported.controls?.begin_rd ?? imported.reaches[0].from_rd,
        finish_rd:
          imported.controls?.finish_rd ??
          imported.reaches[imported.reaches.length - 1].to_rd,
        interval: imported.controls?.interval ?? controls.interval,
      };
      setProjectId(null);
      if (imported.title) setTitle(imported.title);
      if (imported.channelType) setChannelType(imported.channelType);
      setSourceType("excel_import");
      setControls(nextControls);
      commitReaches(imported.reaches);
      handleGeneratePreview(nextControls, imported.reaches);
      setBanner({
        type: "success",
        text: `Imported ${imported.reaches.length} reaches from ${file.name}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Excel import failed.",
      });
    }
  };

  const handleLoadOcrDemo = () => {
    setProjectId(null);
    setTitle(SAMPLE_NOISY_OCR_STAGING.title);
    setChannelType(SAMPLE_NOISY_OCR_STAGING.channelType);
    setSourceType("ocr_image");
    setControls(SAMPLE_NOISY_OCR_STAGING.controls);
    commitReaches(SAMPLE_NOISY_OCR_STAGING.reaches);
    handleGeneratePreview(
      SAMPLE_NOISY_OCR_STAGING.controls,
      SAMPLE_NOISY_OCR_STAGING.reaches
    );
    setBanner({
      type: "info",
      text: "Loaded simulated noisy OCR staging table with a continuity gap (6235 → 6250) and amber cells (< 85% confidence).",
    });
  };

  const handleSaveCloud = async () => {
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title,
          category: "interval-calc",
          channel_type: channelType,
          begin_rd: controls.begin_rd,
          finish_rd: controls.finish_rd,
          default_interval: controls.interval,
          source_type: sourceType,
          source_file_path: sourceFilePath,
          reaches: reaches.map((r, i) => ({
            reach_no: r.reach_no,
            from_rd: r.from_rd,
            to_rd: r.to_rd,
            q_cusecs: r.q_cusecs,
            bed_level: r.bed_level,
            slope_per_1000ft: r.slope_per_1000ft,
            bed_width: r.bed_width,
            fsd: r.fsd,
            free_board: r.free_board,
            bank_width: r.bank_width,
            side_slope: r.side_slope,
            confidence_score: r.confidence_score ?? 1,
            sort_order: i + 1,
          })),
          snapshot_rows: calRows,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cloud save failed.");
      setProjectId(data.projectId);
      setBanner({
        type: "success",
        text: "Saved interval calculation project & reaches to Supabase Cloud.",
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save to cloud.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLoadCloudProject = (project: UnifiedSavedProject) => {
    setProjectId(project.id);
    setTitle(project.title);
    setChannelType(project.channel_type || "Distributary");
    setSourceType((project.source_type as SourceType) || "manual");
    const nextControls: RdControlParameters = {
      begin_rd: Number(project.begin_rd),
      finish_rd: Number(project.finish_rd),
      interval: Number(project.default_interval) || 250,
    };
    setControls(nextControls);
    const loadedReaches: LSectionReachInput[] = (
      project.l_section_reaches ?? []
    ).map((r, idx) => ({
      ...r,
      from_rd: Number(r.from_rd),
      to_rd: Number(r.to_rd),
      q_cusecs: Number(r.q_cusecs),
      bed_level: Number(r.bed_level),
      slope_per_1000ft: Number(r.slope_per_1000ft),
      bed_width: Number(r.bed_width),
      fsd: Number(r.fsd),
      free_board: Number(r.free_board),
      sort_order: r.sort_order ?? idx + 1,
    }));
    if (loadedReaches.length > 0) {
      commitReaches(loadedReaches);
      handleGeneratePreview(nextControls, loadedReaches);
    }
  };

  const handlePushToCadStudio = () => {
    if (calRows.length === 0) return;
    const rows = calRowsToDrawingRows(calRows, targetCadCategory);
    stageCalculatorTransfer({
      targetCategory: targetCadCategory,
      title: title || "Calculated L-Section",
      rows,
    });
    const domain = targetCadCategory.includes("canal") ? "canal" : "drain";
    const mode = targetCadCategory.includes("revised") ? "revised" : "new";
    router.push(`/${domain}?mode=${mode}`);
  };

  const redBoldCount = useMemo(
    () => calRows.filter((r) => r.is_red_bold).length,
    [calRows]
  );

  const netBedDrop = useMemo(() => {
    if (calRows.length < 2) return "0.000";
    const first = calRows[0].bed_level;
    const last = calRows[calRows.length - 1].bed_level;
    return (first - last).toFixed(3);
  }, [calRows]);

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return (
    <div className="print-container mx-auto max-w-[1600px] space-y-5 p-3 sm:p-5">
      <AdSlot slotId="top_banner" />
      <PageHeaderBanner
        badge="ONLINE ENGINEERING TOOL • RD & AI OCR"
        title="RD Interval Calculator & AI OCR for L-Sections"
        subtitle="Calculate canal and drain RD intervals online at 100, 250, 500, or 1,000 ft. Extract survey tables from scanned PDF, JPG, or PNG files with AI OCR and send directly to Canal or Drain CAD Studio."
        imageSrc="/images/interval-calc.webp"
        imageAlt="Hydraulic Interval Calculation and AI OCR Blueprint Scanner"
        rightMediaOverlay={
          <button
            type="button"
            onClick={() =>
              setBanner({
                type: "info",
                text: "Tutorial video link will be added soon — YouTube channel: @irfansbe",
              })
            }
            title="Watch 2-Min Tutorial • Quick Walkthrough"
            aria-label="Watch 2-Min Tutorial"
            className="group/yt flex flex-col items-center justify-center gap-1.5 rounded-xl p-2 transition duration-200 hover:scale-105 focus:outline-none"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/75 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-xs transition group-hover/yt:bg-slate-900/90">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </span>
            <span className="rounded-md bg-slate-950/70 px-2 py-0.5 text-[10px] font-semibold tracking-tight text-white shadow-xs backdrop-blur-xs">
              Watch 2-Min Tutorial • Quick Walkthrough
            </span>
          </button>
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "L-Section Software", href: "/dashboard" },
          { label: "RD Interval Calculator", href: "/calculator" },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={handleLoadOcrDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Try Sample OCR
            </button>

            <button
              type="button"
              onClick={() => setCloudModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Cloud className="h-3.5 w-3.5 text-sky-500" />
              Cloud Projects
            </button>

            <button
              type="button"
              onClick={handleSaveCloud}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save
            </button>
          </>
        }
      />

      {banner && (
        <div
          className={`no-print flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
            banner.type === "error"
              ? "border-red-500/40 bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
              : banner.type === "success"
                ? "border-emerald-500/40 bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                : "border-sky-500/40 bg-sky-500/10 text-sky-400"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-4 font-bold opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Channel Metadata & OCR Ingestion */}
      <section className="no-print grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Channel Details &amp; RD Range
            </h2>
            <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              Source: {sourceType}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Channel / Project Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Channel Type
              </label>
              <select
                value={channelType}
                onChange={(e) => setChannelType(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-sky-500"
              >
                <option value="Distributary">Distributary</option>
                <option value="Minor">Minor</option>
                <option value="Branch Canal">Branch Canal</option>
                <option value="Main Canal">Main Canal</option>
                <option value="Surface Drain">Surface Drain</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Begin RD (ft)
              </label>
              <input
                type="number"
                value={controls.begin_rd}
                onChange={(e) => {
                  setControls((p) => ({
                    ...p,
                    begin_rd: Number(e.target.value) || 0,
                  }));
                  setIsDirtyPreview(true);
                }}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-right font-mono text-sm tabular-nums text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Finish RD (ft)
              </label>
              <input
                type="number"
                value={controls.finish_rd}
                onChange={(e) => {
                  setControls((p) => ({
                    ...p,
                    finish_rd: Number(e.target.value) || 0,
                  }));
                  setIsDirtyPreview(true);
                }}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-right font-mono text-sm tabular-nums text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* OCR & Excel Ingestion */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Upload Scanned Drawing (AI OCR) or Excel
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              ref={ocrInputRef}
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleOcrUpload(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={ocrLoading}
              onClick={() => ocrInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-sky-500/40 bg-sky-500/10 px-3 py-2.5 text-xs font-semibold text-sky-600 transition hover:bg-sky-500/15 disabled:opacity-60 dark:text-sky-400"
            >
              <span className="inline-flex items-center gap-2">
                {ocrLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4" />
                )}
                <span>{ocrLoading ? "Extracting..." : "Upload PDF / Image OCR"}</span>
              </span>
              <span className="text-[10px] font-medium text-[var(--text-muted)]">
                PDF / JPEG / PNG
              </span>
            </button>

            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleExcelImport(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/10 px-3 py-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-400"
            >
              <FileUp className="h-4 w-4" />
              Import Excel / CSV (.xlsx)
            </button>
          </div>
        </div>
      </section>

      {/* Design Reaches Grid */}
      <section className="no-print space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Hydraulic Design Reaches &amp; OCR Check
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Define hydraulic parameters per reach (e.g. 0 → 11400 → 13884 → 15000).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.past.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={history.future.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
            >
              <Redo2 className="h-3.5 w-3.5" />
              Redo
            </button>
            <button
              type="button"
              onClick={handleSyncContinuity}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Link2 className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              Sync From/To Continuity
            </button>
          </div>
        </div>

        {(errorCount > 0 || warningCount > 0) && (
          <div className="rounded-xl border border-amber-500/30 bg-[var(--warn-bg)] px-4 py-2.5 text-xs text-[var(--warn-fg)]">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {errorCount} Error(s) and {warningCount} Warning(s) detected:
              </span>
            </div>
            <ul className="mt-1 list-disc space-y-0.5 pl-6">
              {issues.slice(0, 4).map((issue) => (
                <li key={issue.id}>{issue.message}</li>
              ))}
            </ul>
          </div>
        )}

        <DesignReachGrid
          reaches={reaches}
          issues={issues}
          onChange={commitReaches}
        />
      </section>

      {/* Interval Selector + Bridge to CAD Studio + Calculated Preview */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xs">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Station-by-Station RD Interval Table
              </h2>
              {isDirtyPreview ? (
                <span className="rounded-full bg-[var(--warn-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--warn-fg)]">
                  Click Generate Preview to update
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ok-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ok-fg)]">
                  <CheckCircle2 className="h-3 w-3" />
                  Synchronized ({calRows.length} stations)
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Exact reach boundary splits • Odd-ending round-figure snapping • Red-bold transitions
            </p>
          </div>

          {/* Interval Quick Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              <span className="px-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Interval
              </span>
              {PRESET_INTERVALS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleIntervalChange(val)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-mono font-semibold transition ${
                    controls.interval === val
                      ? "bg-[var(--brand-primary)] text-white"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  {val}
                </button>
              ))}
              <input
                type="number"
                min={1}
                value={controls.interval}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 250);
                  handleIntervalChange(val);
                }}
                className="w-16 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-right font-mono text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={() => handleGeneratePreview()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cal-header-bg)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Generate Preview
            </button>
          </div>
        </div>

        {/* Image 1 Style: Stats + Find RD + All Rows + Export XLSX/PDF + Print */}
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
            <span>
              Stations:{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {calRows.length}
              </strong>
            </span>
            <span>
              Red-Bold Milestones:{" "}
              <strong className="font-mono text-[var(--milestone-fg)]">
                {redBoldCount}
              </strong>
            </span>
            <span>
              Net Bed Drop:{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {netBedDrop} ft
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchRd}
                onChange={(e) => setSearchRd(e.target.value)}
                placeholder="Find RD..."
                className="w-36 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setMilestonesOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                milestonesOnly
                  ? "border-[var(--milestone-border)] bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              {milestonesOnly ? "Milestones Only" : "All Rows"}
            </button>

            <button
              type="button"
              onClick={() =>
                exportLSectionToExcel({
                  title,
                  channelType,
                  controls,
                  reaches,
                  calRows,
                })
              }
              disabled={calRows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-400"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export .XLSX
            </button>

            <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
              <select
                value={paperSize}
                onChange={(e) =>
                  setPaperSize(e.target.value as "a4" | "legal")
                }
                className="bg-transparent px-2 py-1 text-xs font-medium text-[var(--text-primary)] outline-none"
              >
                <option value="a4">A4</option>
                <option value="legal">Legal</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  exportCalPreviewToPdf({
                    title,
                    channelType,
                    controls,
                    calRows,
                    paperSize,
                  })
                }
                disabled={calRows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                Export PDF
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>

            <div className="inline-flex items-center rounded-lg border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-0.5">
              <select
                value={targetCadCategory}
                onChange={(e) =>
                  setTargetCadCategory(e.target.value as DrawingCategory)
                }
                className="bg-transparent px-2 py-1 text-xs font-semibold text-[var(--text-primary)] outline-none"
              >
                <option value="new-canal">New Canal CAD</option>
                <option value="revised-canal">Revised Canal CAD</option>
                <option value="new-drain">New Drain CAD</option>
                <option value="revised-drain">Revised Drain CAD</option>
              </select>
              <button
                type="button"
                onClick={handlePushToCadStudio}
                disabled={calRows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-3 py-1 text-xs font-bold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50"
              >
                <span>Open in CAD</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <CalPreviewGrid
          rows={calRows}
          searchRd={searchRd}
          milestonesOnly={milestonesOnly}
          hideToolbar
        />
      </section>

      {/* Step-by-Step Guide Card */}
      <section className="no-print rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Info className="h-4 w-4 text-[var(--brand-primary)]" />
          <h2>How to Calculate RD Intervals Online</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              1. Upload PDF or Enter Reaches
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Upload scanned survey PDF/images for AI OCR or input design reaches manually.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              2. Choose RD Interval
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Select 100, 250, 500, or 1,000 ft station intervals for canal or drain cross-sections.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              3. Verify Levels &amp; Slopes
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Check generated station elevations, bed levels, slopes, and transition markers.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              4. Export or Open in CAD
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Download Excel/PDF or open directly in Canal CAD Studio for instant L-section drawing.
            </p>
          </div>
        </div>
      </section>

      <CloudProjectsModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        filterCategory="interval-calc"
        onLoadProject={handleLoadCloudProject}
      />

      <AdSlot slotId="bottom_banner" />
    </div>
  );
}
