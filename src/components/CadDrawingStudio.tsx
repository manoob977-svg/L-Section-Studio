"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Cloud,
  Copy,
  Database,
  Download,
  FileCode,
  FileDown,
  FileSpreadsheet,
  FolderOpen,
  Hand,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Star,
  Sun,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  buildFullStandaloneSvg,
  generateCadSvgInnerMarkup,
  getCadSheetDimensions,
  getTotalCadPages,
} from "@/lib/cad-svg";
import {
  createDefaultDrawingState,
  getDrawingColumns,
  STRUCTURE_OPTIONS,
} from "@/lib/drawing-defaults";
import { exportAllPagesToDxf } from "@/lib/dxf-writer";
import { exportCadDrawingToExcel } from "@/lib/excel";
import {
  calculateDrawingEquations,
  formatRD,
  parseRD,
  processExcelTabSeparatedText,
  roundTo,
} from "@/lib/hydraulics";
import { exportCadSheetsToPdf } from "@/lib/pdf";
import {
  consumeCalculatorTransfer,
  getStoredCadTheme,
  loadDrawingProjectState,
  loadGlobalStampConfig,
  saveDrawingProjectState,
  setStoredCadTheme,
} from "@/lib/storage";
import type {
  DrawingCategory,
  DrawingProjectState,
  DrawingRow,
  StampConfig,
  UnifiedSavedProject,
} from "@/types/l-section";
import { AdSlot } from "./AdSlot";
import { CloudProjectsModal } from "./CloudProjectsModal";
import { useAccessStatus } from "./EngineeringShell";
import { PageHeaderBanner } from "./PageHeaderBanner";

interface CadDrawingStudioProps {
  domain: "canal" | "drain";
  defaultMode?: "new" | "revised";
}

function syncStampDrawingTitle(
  cfg: StampConfig,
  drawingTitle: string
): StampConfig {
  return {
    ...cfg,
    stampFields: {
      ...cfg.stampFields,
      drawing: drawingTitle,
    },
    stampLayout: cfg.stampLayout.map((box) =>
      box.type === "drawing" ? { ...box, textValue: drawingTitle } : box
    ),
  };
}

export function CadDrawingStudio({
  domain,
  defaultMode = "new",
}: CadDrawingStudioProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { accessStatus } = useAccessStatus();
  const isPaidLocked = !accessStatus.hasActiveAccess;
  const modeQuery = searchParams.get("mode");
  const modeParam: "new" | "revised" =
    modeQuery === "revised"
      ? "revised"
      : modeQuery === "new"
        ? "new"
        : defaultMode;
  const category: DrawingCategory = `${modeParam}-${domain}` as DrawingCategory;
  const isRevised = modeParam === "revised";
  const isCanal = domain === "canal";

  const [projectState, setProjectState] = useState<DrawingProjectState>(() =>
    createDefaultDrawingState(category)
  );
  const [stampConfig, setStampConfig] = useState<StampConfig>(() =>
    createDefaultDrawingState(category).stampConfig
  );
  const [cadTheme, setCadTheme] = useState<"light" | "dark">("light");
  const [activeSubTab, setActiveSubTab] = useState<"last" | "proposed">("last");
  const [activeRowIndex, setActiveRowIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const [fullPreview, setFullPreview] = useState(false);
  const [fullSheetMode, setFullSheetMode] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState("");
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [cloudProjectId, setCloudProjectId] = useState<string | null>(null);
  const [savingCloud, setSavingCloud] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err" | "info"; text: string } | null>(null);

  const csvInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const bulkPasteRef = useRef<HTMLTextAreaElement>(null);

  const activeLaceyF =
    projectState.sheetData[0]?.laceyF ??
    projectState.sheetData[0]?.lastLaceyF ??
    1.0;

  const handleLaceyFChange = (val: number) => {
    if (!guardPaidAction()) return;
    const clean = Number.isFinite(val) && val > 0 ? val : 1.0;
    setProjectState((prev) => {
      const updatedRows = prev.sheetData.map((r) => ({
        ...r,
        laceyF: clean,
        ...(r.lastLaceyF !== undefined ? { lastLaceyF: clean } : {}),
      }));
      const next = { ...prev, sheetData: updatedRows };
      saveDrawingProjectState(next);
      return next;
    });
  };

  const handleCopyTsvTable = () => {
    if (!guardPaidAction()) return;
    const tsv = projectState.sheetData
      .map((r) =>
        [
          r.name,
          r.rd,
          r.nsl,
          r.q,
          r.fsl,
          r.bedLevel,
          r.bedWidth,
          r.fsd,
          r.slope,
          r.sideSlope,
          r.freeBoard,
          r.bankWidth,
        ].join("\t")
      )
      .join("\n");
    navigator.clipboard
      .writeText(tsv)
      .then(() => showToast("Table rows copied for Excel!"))
      .catch(() => showToast("Could not access clipboard.", "err"));
  };

  const showToast = useCallback(
    (text: string, type: "ok" | "err" | "info" = "ok") => {
      setToast({ text, type });
      setTimeout(() => {
        setToast((prev) => (prev?.text === text ? null : prev));
      }, 3800);
    },
    []
  );

  const guardPaidAction = useCallback(() => {
    if (accessStatus.hasActiveAccess) return true;
    showToast(
      "Paid Package Required: Activate a PKR plan in Paid Plans to edit, save, or export Canal & Drain L-Sections.",
      "err"
    );
    return false;
  }, [accessStatus.hasActiveAccess, showToast]);

  // Load state when category changes & check for Calculator transfer
  useEffect(() => {
    setCadTheme(getStoredCadTheme());
    setActiveSubTab("last");
    setCurrentPage(0);
    setActiveRowIndex(0);
    setCloudProjectId(null);

    const loaded = loadDrawingProjectState(category);
    const globalStamps = loadGlobalStampConfig(category);

    const resolvedDrawingTitle =
      loaded.title ||
      loaded.stampConfig?.stampFields?.drawing ||
      globalStamps.stampFields.drawing;

    // Merge global stamps so user's logos & credits stay synced while keeping per-module drawing title
    const mergedStamps = syncStampDrawingTitle(
      globalStamps,
      resolvedDrawingTitle
    );

    const transfer = consumeCalculatorTransfer(category);
    if (transfer) {
      const transferredStamps = syncStampDrawingTitle(
        mergedStamps,
        transfer.title.toUpperCase()
      );
      const updated: DrawingProjectState = {
        ...loaded,
        title: transfer.title,
        sheetData: calculateDrawingEquations(transfer.rows, category),
        stampConfig: transferredStamps,
      };
      setProjectState(updated);
      setStampConfig(transferredStamps);
      saveDrawingProjectState(updated);
      showToast(
        `Imported ${transfer.rows.length} calculated stations from Interval Calculator!`,
        "info"
      );
      return;
    }

    const calculated = calculateDrawingEquations(loaded.sheetData, category);
    setProjectState({
      ...loaded,
      sheetData: calculated,
      stampConfig: mergedStamps,
    });
    setStampConfig(mergedStamps);
  }, [category, showToast]);

  const updateSheetData = useCallback(
    (nextRows: DrawingRow[]) => {
      const calculated = calculateDrawingEquations(nextRows, category);
      setProjectState((prev) => {
        const next = { ...prev, sheetData: calculated };
        saveDrawingProjectState(next);
        return next;
      });
    },
    [category]
  );

  const totalPages = useMemo(
    () => (fullSheetMode ? 1 : getTotalCadPages(projectState.sheetData)),
    [projectState.sheetData, fullSheetMode]
  );

  const { svgW, svgH } = useMemo(
    () => getCadSheetDimensions(projectState.sheetData, fullSheetMode),
    [projectState.sheetData, fullSheetMode]
  );

  useEffect(() => {
    if (currentPage >= totalPages) {
      setCurrentPage(Math.max(0, totalPages - 1));
    }
  }, [totalPages, currentPage]);

  const svgInnerMarkup = useMemo(
    () =>
      generateCadSvgInnerMarkup({
        sheetData: projectState.sheetData,
        category,
        currentPage,
        manningN: projectState.manningN,
        cadTheme,
        stampConfig,
        fullPreview: fullSheetMode,
      }),
    [
      projectState.sheetData,
      projectState.manningN,
      category,
      currentPage,
      cadTheme,
      stampConfig,
      fullSheetMode,
    ]
  );

  // All pages SVG markup for multi-page or continuous single-plotter print
  const allPagesSvgList = useMemo(() => {
    const pages: string[] = [];
    for (let p = 0; p < totalPages; p += 1) {
      pages.push(
        generateCadSvgInnerMarkup({
          sheetData: projectState.sheetData,
          category,
          currentPage: p,
          manningN: projectState.manningN,
          cadTheme: "light",
          stampConfig,
          fullPreview: fullSheetMode,
        })
      );
    }
    return pages;
  }, [
    projectState.sheetData,
    projectState.manningN,
    category,
    totalPages,
    stampConfig,
    fullSheetMode,
  ]);

  const columns = useMemo(
    () => getDrawingColumns(category, activeSubTab),
    [category, activeSubTab]
  );

  const handleCellChange = (
    rowIdx: number,
    key: keyof DrawingRow,
    rawVal: string,
    type: "text" | "number" | "datalist",
    autoKey?: keyof DrawingRow
  ) => {
    if (!guardPaidAction()) return;
    const next = projectState.sheetData.map((r, i) => {
      if (i !== rowIdx) return r;
      const updated = { ...r };
      const prevAutoBank =
        Math.abs((r.bankLevel || 0) - ((r.fsl || 0) + (r.freeBoard || 0))) <=
        0.02;
      const prevAutoLastBank =
        Math.abs(
          (r.lastBankLevel || 0) -
            ((r.lastFsl || 0) + (r.lastFreeBoard ?? r.freeBoard ?? 0))
        ) <= 0.02;
      if (autoKey) {
        (updated as Record<string, unknown>)[autoKey] = false;
      }
      if (type === "number") {
        (updated as Record<string, unknown>)[key] = parseFloat(rawVal) || 0;
      } else if (key === "name") {
        (updated as Record<string, unknown>)[key] =
          rawVal.trim().toUpperCase() || "NONE";
      } else {
        (updated as Record<string, unknown>)[key] = rawVal;
      }
      if (
        prevAutoBank &&
        (key === "fsd" ||
          key === "freeBoard" ||
          key === "bedLevel" ||
          key === "fsl" ||
          key === "slope")
      ) {
        updated.bankLevel = 0;
      }
      if (
        isRevised &&
        prevAutoLastBank &&
        (key === "lastFsd" ||
          key === "lastFreeBoard" ||
          key === "lastBedLevel" ||
          key === "lastFsl" ||
          key === "lastSlope")
      ) {
        updated.lastBankLevel = 0;
      }
      if (isRevised) {
        if (activeSubTab === "last") updated.hasLast = true;
        else updated.hasProposed = true;
      }
      return updated;
    });
    updateSheetData(next);
  };

  const addNewRow = () => {
    if (!guardPaidAction()) return;
    const rows = projectState.sheetData;
    const last = rows.length > 0 ? rows[rows.length - 1] : null;
    const prevToLast = rows.length > 1 ? rows[rows.length - 2] : null;
    const newRD = last ? parseRD(last.rd) + 500 : 0;
    const isDescendingProfile =
      Boolean(last && prevToLast) &&
      last!.bedLevel < prevToLast!.bedLevel &&
      (last!.slope ?? 0) > 0;
    const nextBedLevel = isDescendingProfile
      ? roundTo(
          last!.bedLevel - (newRD - parseRD(last!.rd)) * last!.slope,
          3
        )
      : 0;

    const newRow: DrawingRow = {
      name: "NONE",
      rd: formatRD(newRD),
      nsl: last ? last.nsl : 250.0,
      q: last ? last.q : isCanal ? 80.0 : 8.0,
      fsl: 0,
      bedLevel: nextBedLevel,
      bedWidth: last ? last.bedWidth : isCanal ? 12.0 : 3.0,
      fsd: last ? last.fsd : isCanal ? 3.5 : 1.52,
      slope: last ? last.slope : isCanal ? 0.0002 : 0.000333,
      laceyF: isCanal ? last?.laceyF || 1.0 : undefined,
      sideSlope: last ? last.sideSlope : isCanal ? 1.5 : 2.0,
      freeBoard: last ? last.freeBoard : isCanal ? 2.5 : 1.5,
      bankWidth: last ? last.bankWidth : isCanal ? "30/25" : "25/20",
      bankLevel: 0,
      isBedLevelAuto: !isDescendingProfile,
      isFslAuto: true,
    };

    if (isRevised) {
      const isDescendingLast =
        Boolean(last && prevToLast) &&
        (last!.lastBedLevel || 0) < (prevToLast!.lastBedLevel || 0) &&
        (last!.lastSlope ?? 0) > 0;
      newRow.lastQ = last?.lastQ || 0;
      newRow.lastFsl = 0;
      newRow.lastBedLevel = isDescendingLast
        ? roundTo(
            (last!.lastBedLevel || 0) -
              (newRD - parseRD(last!.rd)) * (last!.lastSlope || 0),
            3
          )
        : 0;
      newRow.lastBedWidth = last?.lastBedWidth || 0;
      newRow.lastFsd = last?.lastFsd || 0;
      newRow.lastSlope = last?.lastSlope || (isCanal ? 0.00025 : 0.0003);
      newRow.lastSideSlope = last?.lastSideSlope || (isCanal ? 1.5 : 2.0);
      newRow.lastFreeBoard = last?.lastFreeBoard || (isCanal ? 2.5 : 1.5);
      newRow.lastBankWidth = last?.lastBankWidth || (isCanal ? "30/25" : "25/20");
      if (isCanal) {
        newRow.lastLaceyF = last?.lastLaceyF || 1.0;
        newRow.lastBankLevel = 0;
      }
      newRow.isLastBedLevelAuto = !isDescendingLast;
      newRow.isLastFslAuto = true;
      newRow.hasLast = activeSubTab === "last";
      newRow.hasProposed = activeSubTab === "proposed";
    }

    updateSheetData([...rows, newRow]);
    setActiveRowIndex(rows.length);
  };

  const deleteActiveRow = () => {
    if (!guardPaidAction()) return;
    if (projectState.sheetData.length <= 1) return;
    const next = projectState.sheetData.filter((_, i) => i !== activeRowIndex);
    setActiveRowIndex(Math.min(activeRowIndex, next.length - 1));
    updateSheetData(next);
  };

  const handleBulkPaste = (text: string) => {
    if (!guardPaidAction()) return;
    if (!text.trim()) return;
    const { rows, count } = processExcelTabSeparatedText(
      text,
      projectState.sheetData,
      category,
      activeSubTab
    );
    updateSheetData(rows);
    setBulkPasteText("");
    showToast(`Excel paste processed (${count} rows updated).`, "ok");
  };

  const handleLoadSample = () => {
    if (!guardPaidAction()) return;
    const def = createDefaultDrawingState(category);
    const calculated = calculateDrawingEquations(def.sheetData, category);
    setProjectState((prev) => {
      const next = { ...prev, sheetData: calculated };
      saveDrawingProjectState(next);
      return next;
    });
    showToast("Sample Punjab dataset loaded.", "info");
  };

  const handleClearTable = () => {
    if (!guardPaidAction()) return;
    updateSheetData([]);
    showToast("Grid cleared.", "info");
  };

  const handleExportCsv = () => {
    if (!guardPaidAction()) return;
    const header = columns.map((c) => c.text).join(",");
    const lines = projectState.sheetData.map((r) =>
      columns
        .map((c) => `"${String(r[c.key] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stampConfig.stampFields.drawingNo || category}_Data.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (file: File) => {
    const text = await file.text();
    const tsv = text
      .split(/\r?\n/)
      .map((line) =>
        line
          .split(",")
          .map((cell) => cell.replace(/^"|"$/g, "").trim())
          .join("\t")
      )
      .join("\n");
    handleBulkPaste(tsv);
  };

  const handleSaveJson = () => {
    if (!guardPaidAction()) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            category,
            projectState,
            stampConfig,
            exportedAt: new Date().toISOString(),
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stampConfig.stampFields.drawingNo || category}_Project.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Project JSON saved locally.", "ok");
  };

  const handleLoadJson = async (file: File) => {
    if (!guardPaidAction()) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.projectState?.sheetData) {
        const loadedStamps = parsed.stampConfig || parsed.projectState.stampConfig || stampConfig;
        const nextState: DrawingProjectState = {
          ...parsed.projectState,
          category,
          sheetData: calculateDrawingEquations(
            parsed.projectState.sheetData,
            category
          ),
          stampConfig: loadedStamps,
        };
        setProjectState(nextState);
        saveDrawingProjectState(nextState);
        setStampConfig(loadedStamps);
        showToast("Project JSON loaded successfully.", "ok");
      }
    } catch {
      showToast("Invalid JSON project file.", "err");
    }
  };

  const handleDownloadDxf = () => {
    if (!guardPaidAction()) return;
    if (projectState.sheetData.length === 0) {
      showToast("Add data rows before exporting DXF.", "err");
      return;
    }
    const { dxfString, totalPages: exportedPages } = exportAllPagesToDxf({
      sheetData: projectState.sheetData,
      category,
      manningN: projectState.manningN,
      stampConfig,
      fullPreview: fullSheetMode,
    });
    const blob = new Blob([dxfString], { type: "application/dxf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stampConfig.stampFields.drawingNo || category}${fullSheetMode ? "_FullPlotter" : "_LSection"}.dxf`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      fullSheetMode
        ? "Exported single continuous plotter sheet to AutoCAD DXF!"
        : `Exported all ${exportedPages} sheet(s) to AutoCAD DXF!`,
      "ok"
    );
  };

  const handleDownloadPdf = async () => {
    if (!guardPaidAction()) return;
    if (projectState.sheetData.length === 0) {
      showToast("Add data rows before exporting PDF.", "err");
      return;
    }
    setExportingPdf(true);
    try {
      const svgStrings: string[] = [];
      for (let p = 0; p < totalPages; p += 1) {
        svgStrings.push(
          buildFullStandaloneSvg({
            sheetData: projectState.sheetData,
            category,
            currentPage: p,
            manningN: projectState.manningN,
            cadTheme: "light",
            stampConfig,
            fullPreview: fullSheetMode,
          })
        );
      }
      await exportCadSheetsToPdf({
        svgStrings,
        svgW,
        svgH,
        title: stampConfig.stampFields.drawingNo || projectState.title || category,
        fullPreview: fullSheetMode,
      });
      showToast(
        fullSheetMode
          ? "Downloaded single continuous Plotter PDF!"
          : `Downloaded ${totalPages}-sheet PDF!`,
        "ok"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "PDF export failed.",
        "err"
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    if (!guardPaidAction()) return;
    if (projectState.sheetData.length === 0) {
      showToast("Add data rows before exporting Excel.", "err");
      return;
    }
    try {
      await exportCadDrawingToExcel({
        title: projectState.title || stampConfig.stampFields.drawing,
        category,
        manningN: projectState.manningN,
        sheetData: projectState.sheetData,
        stampConfig,
        fullPreview: fullSheetMode,
      });
      showToast(
        "Exported 2-sheet Excel (.xlsx): Sheet 1 Data + Sheet 2 L-Section Drawing!",
        "ok"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Excel export failed.",
        "err"
      );
    }
  };

  const handleDownloadSvg = () => {
    if (!guardPaidAction()) return;
    const svg = buildFullStandaloneSvg({
      sheetData: projectState.sheetData,
      category,
      currentPage,
      manningN: projectState.manningN,
      cadTheme: "light",
      stampConfig,
      fullPreview: fullSheetMode,
    });
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stampConfig.stampFields.drawingNo || category}${fullSheetMode ? "_FullSheet" : `_Sheet${currentPage + 1}`}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveCloud = async () => {
    if (!guardPaidAction()) return;
    setSavingCloud(true);
    try {
      const rds = projectState.sheetData.map((r) => parseRD(r.rd));
      const beginRd = rds.length > 0 ? Math.min(...rds) : 0;
      const finishRd = rds.length > 0 ? Math.max(...rds) : 0;

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: cloudProjectId,
          title:
            projectState.title.trim() ||
            stampConfig.stampFields.drawing ||
            "Untitled L-Section",
          category,
          channel_type: projectState.channelType,
          begin_rd: beginRd,
          finish_rd: finishRd,
          default_interval: 500,
          manning_n: projectState.manningN,
          source_type: "manual",
          drawing_rows: projectState.sheetData,
          stamp_config: stampConfig,
          reaches: [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cloud save failed.");
      setCloudProjectId(data.projectId);
      showToast("Saved drawing project to Supabase Cloud!", "ok");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Cloud save failed.",
        "err"
      );
    } finally {
      setSavingCloud(false);
    }
  };

  const handleLoadCloudProject = (proj: UnifiedSavedProject) => {
    setCloudProjectId(proj.id);
    const rows = Array.isArray(proj.drawing_rows) ? proj.drawing_rows : [];
    const nextStamps = proj.stamp_config || stampConfig;
    const nextState: DrawingProjectState = {
      ...projectState,
      title: proj.title,
      channelType: proj.channel_type || projectState.channelType,
      manningN: proj.manning_n || projectState.manningN,
      sheetData: calculateDrawingEquations(rows, category),
      stampConfig: nextStamps,
    };
    setProjectState(nextState);
    saveDrawingProjectState(nextState);
    if (proj.stamp_config) setStampConfig(proj.stamp_config);
    showToast(`Loaded "${proj.title}" from Supabase Cloud.`, "ok");
  };

  const toggleCadSheetTheme = () => {
    const next = cadTheme === "light" ? "dark" : "light";
    setCadTheme(next);
    setStoredCadTheme(next);
  };

  const absMinRD =
    projectState.sheetData.length > 0
      ? Math.min(...projectState.sheetData.map((r) => parseRD(r.rd)))
      : 0;
  const absMaxRD =
    projectState.sheetData.length > 0
      ? Math.max(...projectState.sheetData.map((r) => parseRD(r.rd)))
      : 10000;
  const pageRDStart = fullSheetMode
    ? formatRD(absMinRD)
    : formatRD(currentPage * 10000);
  const pageRDEnd = fullSheetMode
    ? formatRD(absMaxRD)
    : formatRD(Math.min((currentPage + 1) * 10000, absMaxRD));

  return (
    <>
      <div className="no-print mx-auto max-w-[1680px] space-y-4 p-3 sm:p-5">
        {/* Page Digital Image Header Banner */}
        <PageHeaderBanner
          badge={
            isCanal
              ? isRevised
                ? "ONLINE CAD TOOL • REVISED & REMODELING"
                : "ONLINE CAD TOOL • NEW CANAL"
              : isRevised
                ? "ONLINE CAD TOOL • REVISED DRAIN & REMODELING"
                : "ONLINE CAD TOOL • SURFACE & SUB-DRAIN"
          }
          title={
            isCanal
              ? isRevised
                ? "Revised Canal L-Section Design Software Online"
                : "Canal L-Section Design Software Online"
              : isRevised
                ? "Revised Drain L-Section Design Software Online"
                : "Drain L-Section Design Software Online"
          }
          subtitle={
            isCanal
              ? isRevised
                ? "Compare sanctioned (existing) vs. proposed canal design online. Import Excel survey data, check old vs. new FSL, Discharge (Q) & Bed Level, and export AutoCAD DXF, PDF & SVG drawings."
                : "Create accurate canal longitudinal section drawings online. Import Excel survey data, calculate Bed Level, FSL & Bank Level, and export AutoCAD DXF, PDF & SVG files."
              : isRevised
                ? "Compare sanctioned (existing) vs. proposed drain design online. Import Excel survey data, review old vs. new outfall levels, Discharge (Q), FSL & Bed Level, and export AutoCAD DXF, PDF & SVG drawings."
                : "Create surface and sub-drain longitudinal section drawings online. Import Excel survey data, map outfalls, culverts & NSL profiles, check Manning's n velocity, and export AutoCAD DXF, PDF & SVG files."
          }
          imageSrc={
            isCanal
              ? "/images/canal-lsection.webp"
              : "/images/drain-lsection.webp"
          }
          imageAlt={
            isCanal
              ? "Canal L-Section Engineering Blueprint"
              : "Drain L-Section Engineering Blueprint"
          }
          rightMediaOverlay={
            isCanal ? (
              <button
                type="button"
                onClick={() =>
                  showToast(
                    "Tutorial video link will be added soon — YouTube channel: @irfansbe",
                    "info"
                  )
                }
                title="Watch Tutorial on YouTube"
                aria-label="YouTube Tutorial"
                className="group/yt flex items-center justify-center rounded-2xl p-2 transition duration-200 hover:scale-110 focus:outline-none"
              >
                <svg
                  viewBox="0 0 68 48"
                  className="h-12 w-16 drop-shadow-xl"
                  aria-hidden="true"
                >
                  <path
                    d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z"
                    fill="#FF0000"
                  />
                  <path d="M 45,24 27,14 27,34" fill="#FFFFFF" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  showToast(
                    "Tutorial video link will be added soon — YouTube channel: @irfansbe",
                    "info"
                  )
                }
                title="Watch 2-Min Tutorial"
                aria-label="Watch 2-Min Tutorial"
                className="group/yt flex flex-col items-center justify-center gap-1.5 rounded-xl p-2 transition duration-200 hover:scale-105 focus:outline-none"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/75 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-xs transition group-hover/yt:bg-slate-900/90">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
                <span className="rounded-md bg-slate-950/65 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-white shadow-xs backdrop-blur-xs">
                  Watch 2-Min Tutorial
                </span>
              </button>
            )
          }
          breadcrumbs={[
            { label: "Home", href: "/" },
            {
              label: isCanal
                ? "Canal L-Section Software"
                : "Drain L-Section Software",
              href: "/dashboard",
            },
            {
              label: isCanal
                ? `${isRevised ? "Revised" : "New"} Canal L-Section`
                : `${isRevised ? "Revised" : "New"} Drain L-Section`,
              href: isCanal
                ? isRevised
                  ? "/revised-canal-l-section"
                  : "/canal-l-section-software"
                : isRevised
                  ? "/revised-drain-l-section"
                  : "/drain-l-section-software",
            },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => router.push(`/${domain}?mode=new`)}
                className={`inline-flex whitespace-nowrap items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  !isRevised
                    ? "bg-[var(--brand-primary)] text-white shadow-xs"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                }`}
              >
                <Plus className="h-3 w-3" />
                New L-Section
              </button>
              <button
                type="button"
                onClick={() => router.push(`/${domain}?mode=revised`)}
                className={`inline-flex whitespace-nowrap items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  isRevised
                    ? "bg-amber-600 text-white shadow-xs"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                }`}
              >
                <Star className="h-3 w-3" />
                Revised L-Section
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!guardPaidAction()) return;
                  setCloudModalOpen(true);
                }}
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
              >
                <Cloud className="h-3.5 w-3.5 text-sky-500" />
                Cloud Projects
              </button>

              <button
                type="button"
                onClick={handleSaveCloud}
                disabled={savingCloud}
                className={
                  isCanal || isRevised
                    ? "inline-flex whitespace-nowrap items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
                    : "inline-flex whitespace-nowrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] disabled:opacity-60"
                }
              >
                {savingCloud ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save
              </button>

              <button
                type="button"
                onClick={handleDownloadDxf}
                className={
                  isCanal || isRevised
                    ? "inline-flex whitespace-nowrap items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-700"
                    : "inline-flex whitespace-nowrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                }
              >
                <FileCode className="h-3.5 w-3.5" />
                Download DXF
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exportingPdf}
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
                Download PDF
              </button>

              <button
                type="button"
                onClick={handleExportExcel}
                className={
                  isCanal
                    ? "inline-flex whitespace-nowrap items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    : isRevised
                      ? "inline-flex whitespace-nowrap items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                      : "inline-flex whitespace-nowrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                }
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Export Excel
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!guardPaidAction()) return;
                  window.print();
                }}
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          }
        />

        {toast && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              toast.type === "err"
                ? "border-red-500/40 bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
                : toast.type === "info"
                  ? "border-sky-500/40 bg-sky-500/10 text-sky-400"
                  : "border-emerald-500/40 bg-[var(--ok-bg)] text-[var(--ok-fg)]"
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Project Title & Local JSON Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1 sm:min-w-[220px]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Drawing Title
              </label>
              <input
                type="text"
                readOnly={isPaidLocked}
                value={projectState.title}
                onClick={() => {
                  if (isPaidLocked) guardPaidAction();
                }}
                onChange={(e) => {
                  if (!guardPaidAction()) return;
                  const val = e.target.value;
                  setStampConfig((prev) => {
                    const updatedStamps = syncStampDrawingTitle(prev, val);
                    setProjectState((pState) => {
                      const next = {
                        ...pState,
                        title: val,
                        stampConfig: updatedStamps,
                      };
                      saveDrawingProjectState(next);
                      return next;
                    });
                    return updatedStamps;
                  });
                }}
                className="mt-0.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <div className="w-28 sm:w-32">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Manning&apos;s n
              </label>
              <input
                type="number"
                step="0.001"
                readOnly={isPaidLocked}
                value={projectState.manningN}
                onClick={() => {
                  if (isPaidLocked) guardPaidAction();
                }}
                onChange={(e) => {
                  if (!guardPaidAction()) return;
                  const val = parseFloat(e.target.value) || (isCanal ? 0.022 : 0.03);
                  setProjectState((prev) => {
                    const next = { ...prev, manningN: val };
                    saveDrawingProjectState(next);
                    return next;
                  });
                }}
                className="mt-0.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            {isCanal && (
              <div className="w-24 sm:w-28">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Lacey&apos;s f
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  readOnly={isPaidLocked}
                  value={activeLaceyF}
                  onClick={() => {
                    if (isPaidLocked) guardPaidAction();
                  }}
                  onChange={(e) =>
                    handleLaceyFChange(parseFloat(e.target.value) || 1.0)
                  }
                  className="mt-0.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-sky-500"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleLoadJson(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (!guardPaidAction()) return;
                jsonInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Load JSON
            </button>
            <button
              type="button"
              onClick={handleSaveJson}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <FileDown className="h-3.5 w-3.5" />
              Save JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export SVG
            </button>
          </div>
        </div>

        {/* Split Studio Workspace: Left Spreadsheet + Right Live CAD Sheet */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* LEFT PANE: Spreadsheet & Excel Copy-Paste Engine */}
          <div className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] xl:col-span-6">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 rounded-t-2xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={addNewRow}
                  title="Add Row"
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Row
                </button>
                <button
                  type="button"
                  onClick={deleteActiveRow}
                  title="Delete Active Row"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                >
                  <Minus className="h-3.5 w-3.5" />
                  Del
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImportCsv(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={handleCopyTsvTable}
                  title="Copy Table Data for Excel"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!guardPaidAction()) return;
                    bulkPasteRef.current?.focus();
                  }}
                  title="Paste from Excel"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <ClipboardPaste className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  title="Export CSV"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!guardPaidAction()) return;
                    csvInputRef.current?.click();
                  }}
                  title="Import CSV"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Upload className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  title="Load Sample Data"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Database className="h-3.5 w-3.5" />
                  Sample
                </button>
                <button
                  type="button"
                  onClick={handleClearTable}
                  title="Clear Table"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Revised Subtabs */}
            {isRevised && (
              <div className="flex border-b border-[var(--border-hairline)] bg-[var(--bg-muted)]/60 p-1.5 gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveSubTab("last")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                    activeSubTab === "last"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Last Design Data (Sanctioned)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("proposed")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                    activeSubTab === "proposed"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Proposed Design Data
                </button>
              </div>
            )}

            {/* Spreadsheet Data Grid */}
            <datalist id="structures-datalist">
              {STRUCTURE_OPTIONS.map((opt) => (
                <option key={opt} value={opt} />
              ))}
            </datalist>

            <div className="max-h-[430px] overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[var(--cal-header-bg)] text-white">
                  <tr>
                    <th className="w-10 border-b border-r border-[var(--cal-header-border)] px-2 py-2 text-center font-semibold">
                      #
                    </th>
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        style={{ minWidth: col.minWidth }}
                        className="border-b border-r border-[var(--cal-header-border)] px-2 py-2 text-left font-semibold whitespace-nowrap"
                      >
                        {col.text}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {projectState.sheetData.map((row, rIdx) => (
                    <tr
                      key={`${row.rd}-${rIdx}`}
                      onClick={() => setActiveRowIndex(rIdx)}
                      className={`${
                        rIdx === activeRowIndex
                          ? "bg-[var(--brand-primary)]/10"
                          : "hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <td className="border-r border-[var(--border-hairline)] px-2 py-1 text-center font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                        {isRevised && activeSubTab === "proposed"
                          ? `${rIdx + 1} (${row.rd})`
                          : rIdx + 1}
                      </td>
                      {columns.map((col) => {
                        const rawVal = row[col.key];
                        const isAuto = col.autoKey ? Boolean(row[col.autoKey]) : false;
                        const formatted =
                          col.type === "number"
                            ? col.key === "slope" || col.key === "lastSlope"
                              ? Number(rawVal ?? 0).toFixed(6)
                              : Number(rawVal ?? 0).toFixed(2)
                            : String(rawVal ?? "");

                        return (
                          <td
                            key={col.key}
                            className="border-r border-[var(--border-hairline)] p-0.5"
                          >
                            <input
                              type={col.type === "number" ? "number" : "text"}
                              step={col.step}
                              readOnly={isPaidLocked}
                              list={
                                col.type === "datalist"
                                  ? "structures-datalist"
                                  : undefined
                              }
                              defaultValue={formatted}
                              key={`${rIdx}-${col.key}-${formatted}`}
                              onClick={() => {
                                if (isPaidLocked) guardPaidAction();
                              }}
                              onBlur={(e) =>
                                handleCellChange(
                                  rIdx,
                                  col.key,
                                  e.target.value,
                                  col.type,
                                  col.autoKey
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.currentTarget.blur();
                                }
                              }}
                              className={`w-full rounded px-1.5 py-1 font-mono text-xs outline-none focus:ring-1 focus:ring-sky-500 ${
                                isAuto
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
                                  : "bg-transparent text-[var(--text-primary)]"
                              }`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Excel Copy-Paste Engine */}
            <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 rounded-b-2xl">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <ClipboardPaste className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                <span>
                  {isRevised
                    ? isCanal
                      ? "Import Sanctioned / Proposed Data from Excel"
                      : "Import Sanctioned / Proposed Drain Data"
                    : `Import ${isCanal ? "Canal" : "Drain"} Survey Data from Excel`}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                Copy columns from Microsoft Excel and paste Tab-separated rows below to bulk load instantly.
              </p>
              <textarea
                ref={bulkPasteRef}
                readOnly={isPaidLocked}
                value={bulkPasteText}
                onClick={() => {
                  if (isPaidLocked) guardPaidAction();
                }}
                onChange={(e) => {
                  if (!guardPaidAction()) return;
                  const val = e.target.value;
                  setBulkPasteText(val);
                  if (val.includes("\t") || val.includes("\n")) {
                    handleBulkPaste(val);
                  }
                }}
                rows={2}
                placeholder="Paste copied Excel columns here (Tab-separated values)..."
                className="mt-2 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* RIGHT PANE: Live CAD Sheet View */}
          <div className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] xl:col-span-6">
            <div className="space-y-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 rounded-t-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {isRevised
                      ? `Live Revised ${isCanal ? "Canal" : "Drain"} L-Section Preview`
                      : `Live ${isCanal ? "Canal" : "Drain"} L-Section Drawing Preview`}
                  </span>
                </div>

                {/* Sheet Page Switcher */}
                <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <button
                    type="button"
                    disabled={fullSheetMode || currentPage === 0}
                    onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                    className="rounded p-0.5 hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    title="Previous Sheet"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-1 font-medium">
                    {fullSheetMode
                      ? `Full Sheet (${pageRDStart} to ${pageRDEnd})`
                      : `Sheet ${currentPage + 1} of ${totalPages} (${pageRDStart} to ${pageRDEnd})`}
                  </span>
                  <button
                    type="button"
                    disabled={fullSheetMode || currentPage >= totalPages - 1}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
                    }
                    className="rounded p-0.5 hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    title="Next Sheet"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Zoom / Pan / Full Preview / CAD Theme Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={fullSheetMode}
                  onClick={() => {
                    setFullSheetMode((prev) => !prev);
                    setCurrentPage(0);
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  title="Combine entire L-Section into one continuous sheet for wide-format Plotter & PDF"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    fullSheetMode
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  <span>Full Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, z * 1.15))}
                  title="Zoom In"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.4, z * 0.85))}
                  title="Zoom Out"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  title="Fit Screen"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleCadSheetTheme}
                  title="Toggle CAD Sheet Background (White / Navy)"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {cadTheme === "dark" ? (
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPanMode((p) => !p)}
                  title="Pan Mode"
                  className={`rounded-lg border p-1.5 ${
                    panMode
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Hand className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFullPreview(true)}
                  title="Full Screen CAD Preview"
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive SVG Viewport */}
            <div
              onMouseDown={(e) => {
                if (!panMode) return;
                setDragging(true);
                dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
              }}
              onMouseMove={(e) => {
                if (!dragging || !panMode) return;
                setPan({
                  x: e.clientX - dragStart.current.x,
                  y: e.clientY - dragStart.current.y,
                });
              }}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
              className={`relative min-h-[300px] flex-1 overflow-auto p-2 sm:min-h-[480px] sm:p-3 ${
                cadTheme === "dark" ? "bg-slate-950" : "bg-slate-200/70"
              } ${panMode ? "cursor-grab active:cursor-grabbing" : ""}`}
            >
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: "top left",
                }}
                className="transition-transform duration-75"
              >
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  style={
                    fullSheetMode && svgW > 1400
                      ? { width: `${Math.round((svgW / 1400) * 100)}%`, minWidth: "100%" }
                      : undefined
                  }
                  className="w-full rounded-lg border border-slate-500/30 shadow-lg"
                  dangerouslySetInnerHTML={{ __html: svgInnerMarkup }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step-by-Step Guide Card */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[var(--text-primary)]">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-[var(--brand-primary)]" />
              <h2>
                {isRevised
                  ? `How to Prepare a Revised ${isCanal ? "Canal" : "Drain"} L-Section Online`
                  : `How to Draw a ${isCanal ? "Canal" : "Drain"} L-Section Online (Step-by-Step)`}
              </h2>
            </div>
            {isCanal ? (
              <Link
                href={
                  isRevised
                    ? "/canal-l-section-software"
                    : "/revised-canal-l-section"
                }
                className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
              >
                {isRevised
                  ? "Open New Canal L-Section Software →"
                  : "Open Revised Canal L-Section Software →"}
              </Link>
            ) : (
              <Link
                href={
                  isRevised
                    ? "/drain-l-section-software"
                    : "/revised-drain-l-section"
                }
                className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
              >
                {isRevised
                  ? "Open New Drain L-Section Software →"
                  : "Open Revised Drain L-Section Software →"}
              </Link>
            )}
          </div>

          {isRevised ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {isCanal
                    ? "1. Enter Sanctioned Data"
                    : "1. Enter Sanctioned Drain Data"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Input existing approved RD, NSL, Discharge, and FSL levels."
                    : "Input baseline surveyed NSL, old outfall, discharge Q & bed levels."}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {isCanal
                    ? "2. Enter Proposed Design"
                    : "2. Enter Proposed Drain Design"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Specify new canal parameters, bed slope, and Lacey's f."
                    : "Specify new hydraulic slope, revised FSL, structures, and Manning's n."}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  3. Compare Dual CAD Bands
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Review side-by-side sanctioned vs. proposed profiles."
                    : "Analyze old vs. new design profile lines and cross-sections side-by-side."}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  4. Export DXF &amp; PDF
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Download multi-sheet AutoCAD DXF and printable PDFs."
                    : "Generate and download production-ready AutoCAD DXF, SVG & PDF sheets instantly."}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {isCanal ? "1. Import Excel Data" : "1. Import Drain Survey Data"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Paste survey RD, NSL & discharge data into the input table."
                    : "Paste or upload chainage RD, NSL elevations, and structure names from Excel."}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {isCanal
                    ? "2. Set Hydraulic Parameters"
                    : "2. Set Manning's n & Outfall"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Configure Manning's n, Lacey's f, bed slope, and drawing title."
                    : "Configure design discharge Q, Manning's n roughness, bed slopes, and outfall levels."}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  3. Preview Live CAD Sheet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Instantly generate multi-sheet longitudinal profile with data bands."
                    : "Instantly visualize the profile drawing with automatic multi-band data calculation."}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  4. Export DXF &amp; PDF
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isCanal
                    ? "Download CAD-ready AutoCAD DXF, printable PDF, SVG, or Excel."
                    : "Download production-ready AutoCAD DXF files, print PDFs, and SVG drawings."}
                </p>
              </div>
            </div>
          )}
        </section>

        <AdSlot slotId="bottom_banner" />
      </div>

      {/* Full Screen Preview Modal */}
      {fullPreview && (
        <div className="no-print fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4 backdrop-blur-sm">
          <div className="mb-3 flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold">
                {fullSheetMode
                  ? `Full Continuous Plotter Sheet (${pageRDStart} to ${pageRDEnd})`
                  : `Full CAD Sheet Preview — Sheet ${currentPage + 1} of ${totalPages}`}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  className="rounded bg-slate-800 px-2 py-1 text-xs disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages - 1}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  className="rounded bg-slate-800 px-2 py-1 text-xs disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFullPreview(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              <Minimize2 className="h-4 w-4" />
              Exit Full Preview
            </button>
          </div>
          <div className="flex-1 overflow-auto flex items-center justify-start p-2">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={
                fullSheetMode && svgW > 1400
                  ? { height: "100%", width: "auto", minWidth: "100%" }
                  : undefined
              }
              className="mx-auto max-h-full max-w-full rounded border border-slate-700 bg-white shadow-2xl"
              dangerouslySetInnerHTML={{ __html: svgInnerMarkup }}
            />
          </div>
        </div>
      )}

      {/* Multi-page or Single Plotter Print Container */}
      <div className="hidden print-only">
        {allPagesSvgList.map((markup, idx) => (
          <div key={idx} className="cad-print-page">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-auto w-full"
              dangerouslySetInnerHTML={{ __html: markup }}
            />
          </div>
        ))}
      </div>

      <CloudProjectsModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        filterCategory={category}
        onLoadProject={handleLoadCloudProject}
      />
    </>
  );
}
