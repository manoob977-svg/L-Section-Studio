import type ExcelJS from "exceljs";
import { buildFullStandaloneSvg, getCadSheetDimensions } from "@/lib/cad-svg";
import { calculateVelocityAtRow, formatRD, parseRD } from "@/lib/hydraulics";
import type {
  CalPreviewRow,
  DrawingCategory,
  DrawingRow,
  LSectionReachInput,
  RdControlParameters,
  StampConfig,
} from "@/types/l-section";
import { CALCULATED_PREVIEW_COLUMNS } from "@/types/l-section";

export interface ImportedWorkbookData {
  title?: string;
  channelType?: string;
  controls?: Partial<RdControlParameters>;
  reaches: LSectionReachInput[];
}

const BORDER_THIN = {
  top: { style: "thin", color: { rgb: "D5DFE2" } },
  bottom: { style: "thin", color: { rgb: "D5DFE2" } },
  left: { style: "thin", color: { rgb: "D5DFE2" } },
  right: { style: "thin", color: { rgb: "D5DFE2" } },
};

const DES_HEADER_STYLE = {
  font: { bold: true, color: { rgb: "FFFFFF" }, sz: 10 },
  fill: { fgColor: { rgb: "196B5D" } },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: BORDER_THIN,
};

const CAL_HEADER_STYLE = {
  font: { bold: true, color: { rgb: "FFFFFF" }, sz: 10 },
  fill: { fgColor: { rgb: "1D2B3A" } },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: BORDER_THIN,
};

const META_LABEL_STYLE = {
  font: { bold: true, color: { rgb: "102027" }, sz: 10 },
  fill: { fgColor: { rgb: "EEF3F2" } },
  border: BORDER_THIN,
};

const META_VALUE_STYLE = {
  font: { color: { rgb: "102027" }, sz: 10 },
  border: BORDER_THIN,
};

function makeCellStyle(
  isRedBold: boolean,
  align: "left" | "right" | "center",
  numFmt?: string
) {
  return {
    font: isRedBold
      ? { bold: true, color: { rgb: "B91C1C" }, sz: 10 }
      : { bold: false, color: { rgb: "102027" }, sz: 10 },
    fill: isRedBold ? { fgColor: { rgb: "FEF2F2" } } : undefined,
    alignment: { horizontal: align, vertical: "center" },
    border: BORDER_THIN,
    ...(numFmt ? { numFmt } : {}),
  };
}

export async function exportLSectionToExcel(params: {
  title: string;
  channelType: string;
  controls: RdControlParameters;
  reaches: LSectionReachInput[];
  calRows: CalPreviewRow[];
}): Promise<void> {
  const { title, channelType, controls, reaches, calRows } = params;
  const XLSX = (await import("xlsx-js-style")).default;
  const wb = XLSX.utils.book_new();

  const desAoA: Array<Array<Record<string, unknown>>> = [
    [
      { v: "Project Title", s: META_LABEL_STYLE },
      { v: title, s: META_VALUE_STYLE },
      { v: "Channel Type", s: META_LABEL_STYLE },
      { v: channelType, s: META_VALUE_STYLE },
      { v: "Begin RD", s: META_LABEL_STYLE },
      { v: controls.begin_rd, t: "n", s: { ...META_VALUE_STYLE, numFmt: "0" } },
      { v: "Finish RD", s: META_LABEL_STYLE },
      { v: controls.finish_rd, t: "n", s: { ...META_VALUE_STYLE, numFmt: "0" } },
      { v: "Interval", s: META_LABEL_STYLE },
      { v: controls.interval, t: "n", s: { ...META_VALUE_STYLE, numFmt: "0" } },
      { v: "", s: META_VALUE_STYLE },
    ],
    [],
    [
      "Reach No",
      "From RD",
      "To RD",
      "Q (Cusecs)",
      "Bed Level",
      "Slope / 1000ft",
      "Bed Width",
      "FSD",
      "Free Board",
      "Bank Width",
      "Side Slope",
    ].map((h) => ({ v: h, s: DES_HEADER_STYLE })),
  ];

  for (const r of reaches) {
    desAoA.push([
      { v: r.reach_no, t: "n", s: makeCellStyle(false, "center", "0") },
      { v: r.from_rd, t: "n", s: makeCellStyle(false, "center", "0.##") },
      { v: r.to_rd, t: "n", s: makeCellStyle(false, "center", "0.##") },
      { v: r.q_cusecs, t: "n", s: makeCellStyle(false, "center", "0.00") },
      { v: r.bed_level, t: "n", s: makeCellStyle(false, "center", "0.000") },
      { v: r.slope_per_1000ft, t: "n", s: makeCellStyle(false, "center", "0.0000") },
      { v: r.bed_width, t: "n", s: makeCellStyle(false, "center", "0.00") },
      { v: r.fsd, t: "n", s: makeCellStyle(false, "center", "0.00") },
      { v: r.free_board, t: "n", s: makeCellStyle(false, "center", "0.00") },
      { v: r.bank_width, t: "s", s: makeCellStyle(false, "center") },
      { v: r.side_slope, t: "s", s: makeCellStyle(false, "center") },
    ]);
  }

  const desWs = XLSX.utils.aoa_to_sheet(desAoA);
  desWs["!cols"] = [
    { wch: 11 },
    { wch: 12 },
    { wch: 12 },
    { wch: 13 },
    { wch: 13 },
    { wch: 14 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
    { wch: 13 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, desWs, "Des");

  const calAoA: Array<Array<Record<string, unknown>>> = [
    [
      {
        v: `${title} (${channelType}) — Single-RD L-Section Calculation Sheet`,
        s: {
          font: { bold: true, sz: 12, color: { rgb: "0F172A" } },
          alignment: { horizontal: "left", vertical: "center" },
        },
      },
    ],
    [
      {
        v: `Begin RD: ${controls.begin_rd} | Finish RD: ${controls.finish_rd} | Interval: ${controls.interval} ft`,
        s: { font: { italic: true, sz: 9, color: { rgb: "475569" } } },
      },
    ],
    CALCULATED_PREVIEW_COLUMNS.map((h) => ({ v: h, s: CAL_HEADER_STYLE })),
  ];

  for (const row of calRows) {
    const rb = row.is_red_bold;
    calAoA.push([
      { v: row.reach_no, t: "n", s: makeCellStyle(rb, "center", "0") },
      { v: row.rd, t: "n", s: makeCellStyle(rb, "center", "0.##") },
      { v: row.q_cusecs, t: "n", s: makeCellStyle(rb, "center", "0.00") },
      { v: row.bed_level, t: "n", s: makeCellStyle(rb, "center", "0.000") },
      { v: row.full_supply_level, t: "n", s: makeCellStyle(rb, "center", "0.000") },
      { v: row.slope_per_1000ft, t: "n", s: makeCellStyle(rb, "center", "0.0000") },
      { v: row.bed_width, t: "n", s: makeCellStyle(rb, "center", "0.00") },
      { v: row.fsd, t: "n", s: makeCellStyle(rb, "center", "0.00") },
      { v: row.free_board, t: "n", s: makeCellStyle(rb, "center", "0.00") },
      { v: row.bank_width, t: "s", s: makeCellStyle(rb, "center") },
      { v: row.side_slope, t: "s", s: makeCellStyle(rb, "center") },
    ]);
  }

  const calWs = XLSX.utils.aoa_to_sheet(calAoA);
  calWs["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } },
  ];
  calWs["!cols"] = [
    { wch: 8 },
    { wch: 11 },
    { wch: 11 },
    { wch: 16 },
    { wch: 16 },
    { wch: 12 },
    { wch: 11 },
    { wch: 9 },
    { wch: 11 },
    { wch: 13 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, calWs, "Cal");

  const safeSlug = (title || "L-Section")
    .replace(/[^a-z0-9-_]+/gi, "_")
    .replace(/^_+|_+$/g, "");
  XLSX.writeFile(wb, `${safeSlug}_L_Section.xlsx`);
}

function normalizeHeader(h: unknown): string {
  return String(h ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function toRdNum(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  const cleaned = String(val ?? "").replace(/,/g, "").trim();
  if (!cleaned) return fallback;
  if (cleaned.includes("+")) {
    const parts = cleaned.split("+");
    if (parts.length === 2) {
      const km = parseFloat(parts[0]) || 0;
      const m = parseFloat(parts[1]) || 0;
      return km * 1000 + m;
    }
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  const cleaned = String(val ?? "")
    .replace(/,/g, "")
    .replace(/\+/g, "")
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export async function parseExcelOrCsvFile(
  file: File
): Promise<ImportedWorkbookData> {
  const XLSX = (await import("xlsx-js-style")).default;
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  const preferredSheetName =
    wb.SheetNames.find((s) => s.toLowerCase() === "des") ?? wb.SheetNames[0];
  const ws = wb.Sheets[preferredSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: "",
  });

  let title: string | undefined;
  let channelType: string | undefined;
  const controls: Partial<RdControlParameters> = {};

  for (let r = 0; r < Math.min(rows.length, 5); r += 1) {
    const row = rows[r];
    for (let c = 0; c < row.length - 1; c += 1) {
      const label = normalizeHeader(row[c]);
      const val = row[c + 1];
      if (label === "project_title" && val) title = String(val).trim();
      if (label === "channel_type" && val) channelType = String(val).trim();
      if (label === "begin_rd" && val !== "") controls.begin_rd = toRdNum(val);
      if (label === "finish_rd" && val !== "") controls.finish_rd = toRdNum(val);
      if (label === "interval" && val !== "")
        controls.interval = toNum(val, 250);
    }
  }

  let headerRowIdx = -1;
  let headerMap: Record<string, number> = {};

  for (let r = 0; r < Math.min(rows.length, 15); r += 1) {
    const row = rows[r];
    const map: Record<string, number> = {};
    row.forEach((cell, idx) => {
      const key = normalizeHeader(cell);
      if (key) map[key] = idx;
    });

    const hasFrom =
      "from_rd" in map || "from" in map || "rd_from" in map || "start_rd" in map;
    const hasTo =
      "to_rd" in map || "to" in map || "rd_to" in map || "end_rd" in map;
    if (hasFrom && hasTo) {
      headerRowIdx = r;
      headerMap = map;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new Error(
      "Could not detect a header row with From RD and To RD columns in the uploaded sheet."
    );
  }

  const pickIdx = (...candidates: string[]): number => {
    for (const c of candidates) {
      if (c in headerMap) return headerMap[c];
    }
    return -1;
  };

  const idxReach = pickIdx("reach_no", "reach", "sr_no", "no");
  const idxFrom = pickIdx("from_rd", "from", "rd_from", "start_rd");
  const idxTo = pickIdx("to_rd", "to", "rd_to", "end_rd");
  const idxQ = pickIdx("q_cusecs", "q", "discharge", "discharge_cusecs");
  const idxBedLevel = pickIdx("bed_level", "bl", "bed_rl", "rl");
  const idxSlope = pickIdx(
    "slope_per_1000ft",
    "slope",
    "bed_slope",
    "slope_1000ft"
  );
  const idxBedWidth = pickIdx("bed_width", "bw", "width");
  const idxFsd = pickIdx("fsd", "depth", "full_supply_depth");
  const idxFb = pickIdx("free_board", "freeboard", "fb");
  const idxBank = pickIdx("bank_width", "bank");
  const idxSideSlope = pickIdx("side_slope", "ss");

  const reaches: LSectionReachInput[] = [];
  for (let r = headerRowIdx + 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!row || row.every((c) => String(c ?? "").trim() === "")) continue;

    const fromRd = toRdNum(row[idxFrom], NaN);
    const toRd = toRdNum(row[idxTo], NaN);
    if (!Number.isFinite(fromRd) || !Number.isFinite(toRd)) continue;

    const reachNo =
      idxReach >= 0
        ? Math.max(1, Math.round(toNum(row[idxReach], reaches.length + 1)))
        : reaches.length + 1;

    reaches.push({
      id: `imp-${Date.now()}-${reaches.length + 1}`,
      reach_no: reachNo,
      from_rd: fromRd,
      to_rd: toRd,
      q_cusecs: idxQ >= 0 ? toNum(row[idxQ], 0) : 0,
      bed_level: idxBedLevel >= 0 ? toNum(row[idxBedLevel], 0) : 0,
      slope_per_1000ft: idxSlope >= 0 ? toNum(row[idxSlope], 0) : 0,
      bed_width: idxBedWidth >= 0 ? toNum(row[idxBedWidth], 0) : 0,
      fsd: idxFsd >= 0 ? toNum(row[idxFsd], 0) : 0,
      free_board: idxFb >= 0 ? toNum(row[idxFb], 0) : 0,
      bank_width:
        idxBank >= 0
          ? String(row[idxBank] ?? "").trim() || "10 / 10"
          : "10 / 10",
      side_slope:
        idxSideSlope >= 0
          ? String(row[idxSideSlope] ?? "").trim() || "1.5:1"
          : "1.5:1",
      confidence_score: 1,
      sort_order: reaches.length + 1,
    });
  }

  if (reaches.length === 0) {
    throw new Error("No valid reach rows were found beneath the header row.");
  }

  return {
    title,
    channelType,
    controls: {
      begin_rd: controls.begin_rd ?? reaches[0].from_rd,
      finish_rd: controls.finish_rd ?? reaches[reaches.length - 1].to_rd,
      interval: controls.interval ?? 250,
    },
    reaches,
  };
}

function svgToPngBase64(
  svgString: string,
  widthPx: number,
  heightPx: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const scale = Math.min(2, Math.max(1, 5000 / widthPx));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(widthPx * scale);
    canvas.height = Math.round(heightPx * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas 2D context unavailable."));
      return;
    }
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to render profile graph for Excel."));
    };
    img.src = url;
  });
}

export async function exportCadDrawingToExcel(params: {
  title: string;
  category: DrawingCategory;
  manningN: number;
  sheetData: DrawingRow[];
  stampConfig?: StampConfig;
  fullPreview?: boolean;
}): Promise<void> {
  const { title, category, manningN, sheetData, stampConfig } = params;
  const isRevised = category.includes("revised");
  const isCanal = category.includes("canal");

  const ExcelJSMod = (await import("exceljs")).default;
  const wb = new ExcelJSMod.Workbook();
  wb.creator = "Auto L-Section Studio";
  wb.created = new Date();

  // ==========================================================================
  // SHEET 1: "L-Section" (Exact Image 2 Vertical Data Table)
  // ==========================================================================
  const ws1 = wb.addWorksheet("L-Section");
  const headers = [
    "Structure",
    "RD",
    "NSL (ft)",
    ...(isRevised
      ? [
          "Last Q",
          "Last FSL",
          "Last Bed Level",
          "Last Bed Width",
          "Last FSD",
          "Last Slope",
        ]
      : []),
    "Discharge Q",
    "Water Level (FSL)",
    "Bed Level",
    "Bed Width",
    "FSD",
    "Slope",
    "Velocity (ft/s)",
    ...(isCanal ? ["Lacey f"] : []),
    "Free Board",
    "Side Slope",
    "Bank Width",
    "Bank Level",
  ];

  ws1.mergeCells(1, 1, 1, headers.length);
  const titleCell = ws1.getCell(1, 1);
  titleCell.value = `${title} (${category.toUpperCase()})`;
  titleCell.font = { bold: true, size: 12, color: { argb: "FF0F172A" } };

  ws1.mergeCells(2, 1, 2, headers.length);
  const subCell = ws1.getCell(2, 1);
  subCell.value = `Manning's n: ${manningN.toFixed(3)} | Total Stations: ${sheetData.length}`;
  subCell.font = { italic: true, size: 9, color: { argb: "FF475569" } };

  const headerRow = ws1.getRow(3);
  headerRow.height = 24;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF196B5D" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFD5DFE2" } },
      bottom: { style: "thin", color: { argb: "FFD5DFE2" } },
      left: { style: "thin", color: { argb: "FFD5DFE2" } },
      right: { style: "thin", color: { argb: "FFD5DFE2" } },
    };
  });

  const thinBorder = {
    top: { style: "thin" as const, color: { argb: "FFD5DFE2" } },
    bottom: { style: "thin" as const, color: { argb: "FFD5DFE2" } },
    left: { style: "thin" as const, color: { argb: "FFD5DFE2" } },
    right: { style: "thin" as const, color: { argb: "FFD5DFE2" } },
  };

  sheetData.forEach((r, idx) => {
    const vel = calculateVelocityAtRow(r, manningN);
    const values: Array<{ v: string | number; fmt?: string; red?: boolean }> = [
      { v: r.name },
      { v: r.rd },
      { v: Number(r.nsl || 0), fmt: "0.00" },
      ...(isRevised
        ? [
            { v: Number(r.lastQ || 0), fmt: "0.00" },
            { v: Number(r.lastFsl || 0), fmt: "0.00" },
            { v: Number(r.lastBedLevel || 0), fmt: "0.00" },
            { v: Number(r.lastBedWidth || 0), fmt: "0.00" },
            { v: Number(r.lastFsd || 0), fmt: "0.00" },
            { v: Number(r.lastSlope || 0), fmt: "0.000000" },
          ]
        : []),
      { v: Number(r.q || 0), fmt: "0.00", red: isRevised },
      { v: Number(r.fsl || 0), fmt: "0.00", red: isRevised },
      { v: Number(r.bedLevel || 0), fmt: "0.00", red: isRevised },
      { v: Number(r.bedWidth || 0), fmt: "0.00", red: isRevised },
      { v: Number(r.fsd || 0), fmt: "0.00", red: isRevised },
      { v: Number(r.slope || 0), fmt: "0.000000", red: isRevised },
      { v: Number(vel.toFixed(2)), fmt: "0.00" },
      ...(isCanal ? [{ v: Number(r.laceyF || 1), fmt: "0.00" }] : []),
      { v: Number(r.freeBoard || 0), fmt: "0.00" },
      { v: Number(r.sideSlope || 0), fmt: "0.00" },
      { v: String(r.bankWidth || "") },
      { v: Number(r.bankLevel || 0), fmt: "0.00" },
    ];

    const row = ws1.getRow(4 + idx);
    values.forEach((item, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = item.v;
      if (item.fmt) cell.numFmt = item.fmt;
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = thinBorder;
      cell.font = item.red
        ? { bold: true, size: 10, color: { argb: "FFB91C1C" } }
        : { size: 10, color: { argb: "FF102027" } };
      if (item.red) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFEF2F2" },
        };
      }
    });
  });

  headers.forEach((_, idx) => {
    ws1.getColumn(idx + 1).width = idx === 0 ? 18 : 13;
  });

  // ==========================================================================
  // SHEET 2: "L-Section Drawing" (Image 1 Style: Graph + Matrix + Title Block)
  // ==========================================================================
  const ws2 = wb.addWorksheet("L-Section Drawing", {
    views: [{ showGridLines: false }],
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
    },
  });

  const numStations = Math.max(1, sheetData.length);
  const totalCols = Math.max(10, 1 + numStations);

  // Column A = row labels; Columns B..end = station columns
  ws2.getColumn(1).width = 30;
  const colW = numStations > 25 ? 5.2 : 6.5;
  for (let c = 2; c <= totalCols; c += 1) {
    ws2.getColumn(c).width = colW;
  }

  // Embed Profile Graph PNG at the top (Rows 1..16)
  const graphRowsCount = 16;
  for (let r = 1; r <= graphRowsCount; r += 1) {
    ws2.getRow(r).height = 18;
  }

  if (stampConfig && sheetData.length > 0) {
    try {
      const dims = getCadSheetDimensions(sheetData, true);
      const graphH = isRevised ? 315 : 420;
      const graphSvg = buildFullStandaloneSvg({
        sheetData,
        category,
        currentPage: 0,
        manningN,
        cadTheme: "light",
        stampConfig,
        fullPreview: true,
        graphOnly: true,
      });
      const graphPng = await svgToPngBase64(graphSvg, dims.svgW, graphH);
      const graphId = wb.addImage({
        base64: graphPng,
        extension: "png",
      });
      ws2.addImage(graphId, {
        tl: { col: 0, row: 0 },
        br: { col: totalCols, row: graphRowsCount },
        editAs: "oneCell",
      } as unknown as ExcelJS.ImageRange);
    } catch {
      // Fallback gracefully if offscreen canvas is unavailable
    }
  }

  const greenBorder = {
    top: { style: "thin" as const, color: { argb: "FF00B800" } },
    bottom: { style: "thin" as const, color: { argb: "FF00B800" } },
    left: { style: "thin" as const, color: { argb: "FF00B800" } },
    right: { style: "thin" as const, color: { argb: "FF00B800" } },
  };
  const greenOuterBorder = {
    top: { style: "medium" as const, color: { argb: "FF00B800" } },
    bottom: { style: "medium" as const, color: { argb: "FF00B800" } },
    left: { style: "medium" as const, color: { argb: "FF00B800" } },
    right: { style: "medium" as const, color: { argb: "FF00B800" } },
  };

  const matrixStartRow = graphRowsCount + 1;
  const secondRowLabel = isCanal
    ? "LACEY 'f', Free Board (ft)"
    : "Manning 'n', Free Board (ft)";

  const formatSideSlope = (v: number | undefined) => {
    const num = Number(v || 0);
    if (!isCanal) return `${Math.round(num)}H:1V`;
    return `${Number.isInteger(num) ? num : parseFloat(num.toFixed(2))}H:1V`;
  };

  interface MatrixRowSpec {
    label: string;
    labelColor?: string;
    kind: "span" | "rotated";
    color: string;
    getVal: (r: DrawingRow) => string;
    height: number;
  }

  const matrixSpecs: MatrixRowSpec[] = isRevised
    ? [
        {
          label: "Bank Width (L/R) (ft)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => String(r.bankWidth || ""),
        },
        {
          label: secondRowLabel,
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) =>
            isCanal
              ? `${Number(r.laceyF ?? 1).toFixed(2)} , ${Number(r.freeBoard || 0).toFixed(2)}`
              : `${manningN.toFixed(3)} , ${Number(r.freeBoard || 0).toFixed(2)}`,
        },
        {
          label: "Side Slope %",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => formatSideSlope(r.sideSlope),
        },
        {
          label: "Bed Slope (Proposed)",
          labelColor: "FFB91C1C",
          kind: "span",
          color: "FFB91C1C",
          height: 20,
          getVal: (r) => Number(r.slope || 0).toFixed(6),
        },
        {
          label: "Velocity ft/sec (Proposed)",
          labelColor: "FFB91C1C",
          kind: "span",
          color: "FFB91C1C",
          height: 20,
          getVal: (r) => calculateVelocityAtRow(r, manningN).toFixed(2),
        },
        {
          label: "Full Supply Depth (ft) (Proposed)",
          labelColor: "FFB91C1C",
          kind: "span",
          color: "FFB91C1C",
          height: 20,
          getVal: (r) => Number(r.fsd || 0).toFixed(2),
        },
        {
          label: "Bed Width (ft) (Proposed)",
          labelColor: "FFB91C1C",
          kind: "span",
          color: "FFB91C1C",
          height: 20,
          getVal: (r) => Number(r.bedWidth || 0).toFixed(2),
        },
        {
          label: "Designed Discharge (Proposed)",
          labelColor: "FFB91C1C",
          kind: "span",
          color: "FFB91C1C",
          height: 20,
          getVal: (r) => Number(r.q || 0).toFixed(2),
        },
        {
          label: "Design Bank Top (ft)",
          labelColor: "FFB91C1C",
          kind: "rotated",
          color: "FFB91C1C",
          height: 46,
          getVal: (r) => Number(r.bankLevel || 0).toFixed(2),
        },
        {
          label: "Full Capacity Level (ft) (Proposed)",
          labelColor: "FFB91C1C",
          kind: "rotated",
          color: "FFB91C1C",
          height: 46,
          getVal: (r) => Number(r.fsl || 0).toFixed(2),
        },
        {
          label: "Bed Level (ft) (Proposed)",
          labelColor: "FFB91C1C",
          kind: "rotated",
          color: "FFB91C1C",
          height: 46,
          getVal: (r) => Number(r.bedLevel || 0).toFixed(2),
        },
        {
          label: "Bed Slope (Last)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.lastSlope || 0).toFixed(6),
        },
        {
          label: "Full Supply Depth (ft) (Last)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.lastFsd || 0).toFixed(2),
        },
        {
          label: "Bed Width (ft) (Last)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.lastBedWidth || 0).toFixed(2),
        },
        {
          label: "Designed Discharge (Last)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.lastQ || 0).toFixed(2),
        },
        {
          label: "Full Capacity Level (ft) (Last)",
          kind: "rotated",
          color: "FF000000",
          height: 46,
          getVal: (r) => Number(r.lastFsl || 0).toFixed(2),
        },
        {
          label: "Bed Level (ft) (Last)",
          kind: "rotated",
          color: "FF000000",
          height: 46,
          getVal: (r) => Number(r.lastBedLevel || 0).toFixed(2),
        },
        {
          label: "NSL (ft)",
          kind: "rotated",
          color: "FF000000",
          height: 46,
          getVal: (r) => Number(r.nsl || 0).toFixed(2),
        },
        {
          label: "RD (ft)",
          kind: "rotated",
          color: "FF000000",
          height: 46,
          getVal: (r) => r.rd,
        },
      ]
    : [
        {
          label: "Bank Width (L/R) (ft)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => String(r.bankWidth || ""),
        },
        {
          label: secondRowLabel,
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) =>
            isCanal
              ? `${Number(r.laceyF ?? 1).toFixed(2)} , ${Number(r.freeBoard || 0).toFixed(2)}`
              : `${manningN.toFixed(3)} , ${Number(r.freeBoard || 0).toFixed(2)}`,
        },
        {
          label: "Side Slope %",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => formatSideSlope(r.sideSlope),
        },
        {
          label: "Bed Slope",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.slope || 0).toFixed(6),
        },
        {
          label: "Velocity ft/sec",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => calculateVelocityAtRow(r, manningN).toFixed(2),
        },
        {
          label: "Full Supply Depth (ft)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.fsd || 0).toFixed(2),
        },
        {
          label: "Bed Width (ft)",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.bedWidth || 0).toFixed(2),
        },
        {
          label: "Designed Discharge",
          kind: "span",
          color: "FF000000",
          height: 20,
          getVal: (r) => Number(r.q || 0).toFixed(2),
        },
        {
          label: "Bank Level (ft)",
          kind: "rotated",
          color: "FF7E22CE",
          height: 46,
          getVal: (r) => Number(r.bankLevel || 0).toFixed(2),
        },
        {
          label: "Full Capacity Level (ft)",
          kind: "rotated",
          color: "FF0288D1",
          height: 46,
          getVal: (r) => Number(r.fsl || 0).toFixed(2),
        },
        {
          label: "Bed Level (ft)",
          kind: "rotated",
          color: "FFB91C1C",
          height: 46,
          getVal: (r) => Number(r.bedLevel || 0).toFixed(2),
        },
        {
          label: "NSL (ft)",
          kind: "rotated",
          color: "FF000000",
          height: 46,
          getVal: (r) => Number(r.nsl || 0).toFixed(2),
        },
        {
          label: "RD (ft)",
          kind: "rotated",
          color: "FF000000",
          height: 46,
          getVal: (r) => r.rd,
        },
      ];

  matrixSpecs.forEach((spec, rOffset) => {
    const rowNum = matrixStartRow + rOffset;
    const row = ws2.getRow(rowNum);
    row.height = spec.height;

    const labelCell = row.getCell(1);
    labelCell.value = spec.label;
    labelCell.font = {
      bold: true,
      size: 9,
      color: { argb: spec.labelColor || "FF000000" },
    };
    labelCell.alignment = { horizontal: "left", vertical: "middle" };
    labelCell.border = {
      ...greenBorder,
      right: greenOuterBorder.right,
      left: greenOuterBorder.left,
    };

    if (sheetData.length === 0) return;

    if (spec.kind === "rotated") {
      sheetData.forEach((dRow, sIdx) => {
        const c = row.getCell(2 + sIdx);
        c.value = spec.getVal(dRow);
        c.font = { bold: true, size: 8.5, color: { argb: spec.color } };
        c.alignment = {
          textRotation: 90,
          horizontal: "center",
          vertical: "middle",
        };
        c.border = {
          top: greenBorder.top,
          bottom: greenBorder.bottom,
          right:
            sIdx === sheetData.length - 1 ? greenOuterBorder.right : undefined,
        };
      });
    } else {
      // Group consecutive equal values into horizontal merged spans
      let startS = 0;
      let currVal = spec.getVal(sheetData[0]);
      const spans: Array<{ start: number; end: number; val: string }> = [];
      for (let i = 1; i < sheetData.length; i += 1) {
        const v = spec.getVal(sheetData[i]);
        if (v !== currVal) {
          spans.push({ start: startS, end: i - 1, val: currVal });
          startS = i;
          currVal = v;
        }
      }
      spans.push({ start: startS, end: sheetData.length - 1, val: currVal });

      spans.forEach((sp) => {
        const cStart = 2 + sp.start;
        const cEnd = 2 + sp.end;
        if (cEnd > cStart) {
          ws2.mergeCells(rowNum, cStart, rowNum, cEnd);
        }
        for (let c = cStart; c <= cEnd; c += 1) {
          row.getCell(c).border = {
            top: greenBorder.top,
            bottom: greenBorder.bottom,
            left: c === cStart ? greenBorder.left : undefined,
            right:
              c === 1 + sheetData.length
                ? greenOuterBorder.right
                : c === cEnd
                  ? greenBorder.right
                  : undefined,
          };
        }
        const cell = row.getCell(cStart);
        cell.value = sp.val;
        cell.font = { bold: true, size: 9, color: { argb: spec.color } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
      });
    }
  });

  // Bottom Title Block Stamp Strip (Rows below matrix)
  const stampStartRow = matrixStartRow + matrixSpecs.length + 1;
  const blackBoxBorder = {
    top: { style: "thin" as const, color: { argb: "FF000000" } },
    bottom: { style: "thin" as const, color: { argb: "FF000000" } },
    left: { style: "thin" as const, color: { argb: "FF000000" } },
    right: { style: "thin" as const, color: { argb: "FF000000" } },
  };

  for (let r = stampStartRow; r <= stampStartRow + 3; r += 1) {
    ws2.getRow(r).height = 20;
  }

  const sf = stampConfig?.stampFields;
  const enabledBoxes = (stampConfig?.stampLayout || []).filter((b) => b.enabled);
  const absMinRD =
    sheetData.length > 0 ? Math.min(...sheetData.map((r) => parseRD(r.rd))) : 0;
  const absMaxRD =
    sheetData.length > 0 ? Math.max(...sheetData.map((r) => parseRD(r.rd))) : 0;

  if (enabledBoxes.length > 0) {
    const totalW = enabledBoxes.reduce((s, b) => s + (b.width || 200), 0) || 1;
    let cursorCol = 1;
    enabledBoxes.forEach((box, idx) => {
      const spanCols =
        idx === enabledBoxes.length - 1
          ? Math.max(1, totalCols - cursorCol + 1)
          : Math.max(
              1,
              Math.round(((box.width || 200) / totalW) * totalCols)
            );
      const endCol = Math.min(totalCols, cursorCol + spanCols - 1);
      if (endCol < cursorCol) return;

      for (let r = stampStartRow; r <= stampStartRow + 3; r += 1) {
        for (let c = cursorCol; c <= endCol; c += 1) {
          ws2.getCell(r, c).border = {
            top: r === stampStartRow ? blackBoxBorder.top : undefined,
            bottom: r === stampStartRow + 3 ? blackBoxBorder.bottom : undefined,
            left: c === cursorCol ? blackBoxBorder.left : undefined,
            right: c === endCol ? blackBoxBorder.right : undefined,
          };
        }
      }

      if (box.type === "credits" && sf) {
        ws2.mergeCells(stampStartRow, cursorCol, stampStartRow, endCol);
        ws2.mergeCells(stampStartRow + 1, cursorCol, stampStartRow + 1, endCol);
        ws2.mergeCells(stampStartRow + 2, cursorCol, stampStartRow + 3, endCol);
        ws2.getCell(stampStartRow, cursorCol).value = `DRAWN: ${sf.drawn}`;
        ws2.getCell(stampStartRow + 1, cursorCol).value = `CHECKED: ${sf.checked}`;
        ws2.getCell(stampStartRow + 2, cursorCol).value = `APPROVED: ${sf.approved}`;
        [stampStartRow, stampStartRow + 1, stampStartRow + 2].forEach((r) => {
          const cell = ws2.getCell(r, cursorCol);
          cell.font = { bold: true, size: 8.5, color: { argb: "FF000000" } };
          cell.alignment = { horizontal: "left", vertical: "middle" };
        });
      } else if (box.type === "scheme") {
        ws2.mergeCells(stampStartRow, cursorCol, stampStartRow + 1, endCol);
        ws2.mergeCells(stampStartRow + 2, cursorCol, stampStartRow + 3, endCol);
        const topCell = ws2.getCell(stampStartRow, cursorCol);
        topCell.value = box.textValue || sf?.scheme || "";
        topCell.font = { size: 8.5, color: { argb: "FF005B9F" } };
        topCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };

        const botCell = ws2.getCell(stampStartRow + 2, cursorCol);
        botCell.value = box.textValue2 || sf?.subtitle || "";
        botCell.font = { bold: true, size: 9, color: { argb: "FF005B9F" } };
        botCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      } else if (box.type === "drawing") {
        ws2.mergeCells(stampStartRow, cursorCol, stampStartRow + 1, endCol);
        ws2.mergeCells(stampStartRow + 2, cursorCol, stampStartRow + 3, endCol);
        const tCell = ws2.getCell(stampStartRow, cursorCol);
        tCell.value = `${(box.textValue || sf?.drawing || title).toUpperCase()}\nRD ${formatRD(absMinRD)} TO ${formatRD(absMaxRD)}`;
        tCell.font = { bold: true, size: 9, color: { argb: "FF000000" } };
        tCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };

        const bCell = ws2.getCell(stampStartRow + 2, cursorCol);
        bCell.value = `DATE: ${sf?.date || ""}   |   DWG NO: ${sf?.drawingNo || ""}`;
        bCell.font = { bold: true, size: 8, color: { argb: "FF005B9F" } };
        bCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      } else {
        ws2.mergeCells(stampStartRow, cursorCol, stampStartRow + 3, endCol);
        const cell = ws2.getCell(stampStartRow, cursorCol);
        cell.value = box.textValue || (box.type === "govt" ? sf?.govt : sf?.consultant) || "";
        cell.font = { bold: true, size: 9, color: { argb: "FF000000" } };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      }

      const boxLogo =
        box.logoBase64 ||
        (box.type === "govt" ? stampConfig?.logoLeftBase64 : undefined) ||
        (box.type === "consultant" ? stampConfig?.logoRightBase64 : undefined);
      if (
        boxLogo &&
        (boxLogo.startsWith("data:image/png") ||
          boxLogo.startsWith("data:image/jpeg") ||
          boxLogo.startsWith("data:image/jpg") ||
          boxLogo.startsWith("data:image/gif"))
      ) {
        try {
          const ext =
            boxLogo.includes("jpeg") || boxLogo.includes("jpg")
              ? "jpeg"
              : boxLogo.includes("gif")
                ? "gif"
                : "png";
          const imgId = wb.addImage({ base64: boxLogo, extension: ext });
          ws2.addImage(imgId, {
            tl: { col: cursorCol - 1 + 0.15, row: stampStartRow - 1 + 0.25 },
            ext: { width: 42, height: 42 },
          });
        } catch {
          // ignore invalid image
        }
      }

      cursorCol = endCol + 1;
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeSlug = (title || category)
    .replace(/[^a-z0-9-_]+/gi, "_")
    .replace(/^_+|_+$/g, "");
  a.download = `${safeSlug}_L_Section.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
