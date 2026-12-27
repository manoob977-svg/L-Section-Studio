import type {
  CalPreviewRow,
  DrawingCategory,
  DrawingRow,
  LSectionReachInput,
  ReachValidationIssue,
  RdControlParameters,
} from "@/types/l-section";

const EPSILON = 1e-6;
export const LOW_CONFIDENCE_THRESHOLD = 0.85;

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

// ============================================================================
// PART A: Interval Calculation Engine (Reach-to-Station "Cal" Generator)
// ============================================================================

export function calculateBedLevelAtRd(
  reach: LSectionReachInput,
  rd: number
): number {
  const raw =
    reach.bed_level - ((rd - reach.from_rd) / 1000) * reach.slope_per_1000ft;
  return roundTo(raw, 3);
}

export function calculateFsl(bedLevel: number, fsd: number): number {
  return roundTo(bedLevel + fsd, 3);
}

export function computeNextSnapRd(currentRd: number, interval: number): number {
  if (interval <= 0 || !Number.isFinite(interval)) {
    throw new Error("Interval must be a positive finite number");
  }
  const snapped = Math.ceil((currentRd + EPSILON) / interval) * interval;
  return roundTo(snapped, 6);
}

export function resolveReachForRd(
  sortedReaches: LSectionReachInput[],
  rd: number,
  finishRd: number
): LSectionReachInput | null {
  if (sortedReaches.length === 0) return null;

  const isFinish = Math.abs(rd - finishRd) <= EPSILON;
  if (isFinish) {
    const terminating = sortedReaches.find(
      (r) =>
        r.from_rd <= rd + EPSILON && Math.abs(r.to_rd - finishRd) <= EPSILON
    );
    if (terminating) return terminating;

    for (let i = sortedReaches.length - 1; i >= 0; i -= 1) {
      const r = sortedReaches[i];
      if (r.from_rd <= rd + EPSILON && rd <= r.to_rd + EPSILON) {
        return r;
      }
    }
    return null;
  }

  return (
    sortedReaches.find(
      (r) => r.from_rd <= rd + EPSILON && rd < r.to_rd - EPSILON
    ) ?? null
  );
}

export function generateCalPreview(
  reaches: LSectionReachInput[],
  controls: RdControlParameters
): CalPreviewRow[] {
  const { begin_rd, finish_rd, interval } = controls;
  if (!Number.isFinite(begin_rd) || !Number.isFinite(finish_rd) || interval <= 0) {
    return [];
  }
  if (finish_rd < begin_rd || reaches.length === 0) {
    return [];
  }

  const sortedReaches = [...reaches]
    .filter(
      (r) =>
        Number.isFinite(r.from_rd) &&
        Number.isFinite(r.to_rd) &&
        r.to_rd > r.from_rd
    )
    .sort((a, b) => a.from_rd - b.from_rd || a.sort_order - b.sort_order);

  if (sortedReaches.length === 0) {
    return [];
  }

  const rows: CalPreviewRow[] = [];
  let currentRd = roundTo(begin_rd, 6);
  const maxIterations = 100000;
  let iterations = 0;

  while (currentRd <= finish_rd + EPSILON && iterations < maxIterations) {
    iterations += 1;

    let activeReach = resolveReachForRd(sortedReaches, currentRd, finish_rd);

    if (!activeReach) {
      const nextReach = sortedReaches.find(
        (r) => r.from_rd > currentRd + EPSILON
      );
      if (!nextReach || nextReach.from_rd > finish_rd + EPSILON) {
        break;
      }
      currentRd = roundTo(nextReach.from_rd, 6);
      activeReach = resolveReachForRd(sortedReaches, currentRd, finish_rd);
      if (!activeReach) break;
    }

    const bedLevel = calculateBedLevelAtRd(activeReach, currentRd);
    const fullSupplyLevel = calculateFsl(bedLevel, activeReach.fsd);
    const isFirstRow = rows.length === 0;
    const isReachTransition =
      rows.length > 0 && rows[rows.length - 1].reach_no !== activeReach.reach_no;
    const isFinishRow = Math.abs(currentRd - finish_rd) <= EPSILON;
    const isReachBoundary =
      Math.abs(currentRd - activeReach.from_rd) <= EPSILON ||
      Math.abs(currentRd - activeReach.to_rd) <= EPSILON;

    rows.push({
      reach_no: activeReach.reach_no,
      rd: roundTo(currentRd, 3),
      q_cusecs: roundTo(activeReach.q_cusecs, 2),
      bed_level: bedLevel,
      full_supply_level: fullSupplyLevel,
      slope_per_1000ft: roundTo(activeReach.slope_per_1000ft, 6),
      bed_width: roundTo(activeReach.bed_width, 2),
      fsd: roundTo(activeReach.fsd, 2),
      free_board: roundTo(activeReach.free_board, 2),
      bank_width: activeReach.bank_width,
      side_slope: activeReach.side_slope,
      is_first_row: isFirstRow,
      is_reach_transition: isReachTransition,
      is_finish_row: isFinishRow,
      is_reach_boundary: isReachBoundary,
      is_red_bold: isFirstRow || isReachTransition || isFinishRow,
    });

    if (isFinishRow) {
      break;
    }

    const nextSnap = computeNextSnapRd(currentRd, interval);
    const nextRd = roundTo(
      Math.min(nextSnap, finish_rd, activeReach.to_rd),
      6
    );

    if (nextRd <= currentRd + 1e-9) {
      break;
    }
    currentRd = nextRd;
  }

  return rows;
}

export function validateReaches(
  reaches: LSectionReachInput[],
  controls?: RdControlParameters
): ReachValidationIssue[] {
  const issues: ReachValidationIssue[] = [];

  const numericFields: Array<{
    key: keyof LSectionReachInput;
    label: string;
    allowNegative?: boolean;
  }> = [
    { key: "from_rd", label: "From RD" },
    { key: "to_rd", label: "To RD" },
    { key: "q_cusecs", label: "Q (Cusecs)" },
    { key: "bed_level", label: "Bed Level", allowNegative: true },
    { key: "slope_per_1000ft", label: "Slope / 1000 ft", allowNegative: true },
    { key: "bed_width", label: "Bed Width" },
    { key: "fsd", label: "FSD" },
    { key: "free_board", label: "Free Board" },
  ];

  reaches.forEach((reach, index) => {
    for (const f of numericFields) {
      const value = reach[f.key];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        issues.push({
          id: `num-${index}-${String(f.key)}`,
          reachIndex: index,
          reachNo: reach.reach_no,
          field: f.key as ReachValidationIssue["field"],
          severity: "error",
          code: "INVALID_NUMBER",
          message: `Reach ${reach.reach_no}: ${f.label} must be a valid number.`,
        });
      } else if (!f.allowNegative && value < 0) {
        issues.push({
          id: `neg-${index}-${String(f.key)}`,
          reachIndex: index,
          reachNo: reach.reach_no,
          field: f.key as ReachValidationIssue["field"],
          severity: "warning",
          code: "INVALID_NUMBER",
          message: `Reach ${reach.reach_no}: ${f.label} is negative (${value}).`,
        });
      }
    }

    if (
      Number.isFinite(reach.from_rd) &&
      Number.isFinite(reach.to_rd) &&
      reach.to_rd <= reach.from_rd
    ) {
      issues.push({
        id: `inv-${index}`,
        reachIndex: index,
        reachNo: reach.reach_no,
        field: "to_rd",
        severity: "error",
        code: "INVERTED_RANGE",
        message: `Reach ${reach.reach_no}: To RD (${reach.to_rd}) must be greater than From RD (${reach.from_rd}).`,
      });
    }

    if (index > 0) {
      const prev = reaches[index - 1];
      if (Number.isFinite(prev.to_rd) && Number.isFinite(reach.from_rd)) {
        const delta = reach.from_rd - prev.to_rd;
        if (delta > EPSILON) {
          issues.push({
            id: `gap-${index}`,
            reachIndex: index,
            reachNo: reach.reach_no,
            field: "from_rd",
            severity: "warning",
            code: "CONTINUITY_GAP",
            message: `Continuity gap between Reach ${prev.reach_no} (To ${prev.to_rd}) and Reach ${reach.reach_no} (From ${reach.from_rd}).`,
          });
        } else if (delta < -EPSILON) {
          issues.push({
            id: `ovl-${index}`,
            reachIndex: index,
            reachNo: reach.reach_no,
            field: "from_rd",
            severity: "error",
            code: "RANGE_OVERLAP",
            message: `Range overlap between Reach ${prev.reach_no} (To ${prev.to_rd}) and Reach ${reach.reach_no} (From ${reach.from_rd}).`,
          });
        }
      }
    }

    if (
      typeof reach.confidence_score === "number" &&
      reach.confidence_score < LOW_CONFIDENCE_THRESHOLD
    ) {
      issues.push({
        id: `conf-row-${index}`,
        reachIndex: index,
        reachNo: reach.reach_no,
        severity: "warning",
        code: "LOW_CONFIDENCE",
        message: `Reach ${reach.reach_no}: Low overall OCR confidence (${Math.round(
          reach.confidence_score * 100
        )}%). Verify values.`,
      });
    }

    if (reach.cell_confidences) {
      for (const [col, score] of Object.entries(reach.cell_confidences)) {
        if (typeof score === "number" && score < LOW_CONFIDENCE_THRESHOLD) {
          issues.push({
            id: `conf-cell-${index}-${col}`,
            reachIndex: index,
            reachNo: reach.reach_no,
            field: col as ReachValidationIssue["field"],
            severity: "warning",
            code: "LOW_CONFIDENCE",
            message: `Reach ${reach.reach_no} [${col}]: Low OCR confidence (${Math.round(
              score * 100
            )}%).`,
          });
        }
      }
    }
  });

  if (controls && reaches.length > 0) {
    const minFrom = Math.min(...reaches.map((r) => r.from_rd));
    const maxTo = Math.max(...reaches.map((r) => r.to_rd));
    if (
      controls.begin_rd < minFrom - EPSILON ||
      controls.finish_rd > maxTo + EPSILON
    ) {
      issues.push({
        id: "ctrl-bounds",
        reachIndex: 0,
        reachNo: reaches[0].reach_no,
        severity: "warning",
        code: "CONTROL_OUT_OF_BOUNDS",
        message: `RD control window (${controls.begin_rd}–${controls.finish_rd}) extends beyond reach coverage (${minFrom}–${maxTo}).`,
      });
    }
  }

  return issues;
}

export function syncReachContinuity(
  reaches: LSectionReachInput[]
): LSectionReachInput[] {
  if (reaches.length === 0) return [];
  const next: LSectionReachInput[] = [];

  for (let i = 0; i < reaches.length; i += 1) {
    const current = { ...reaches[i], reach_no: i + 1, sort_order: i + 1 };
    if (i > 0) {
      current.from_rd = next[i - 1].to_rd;
      if (current.to_rd <= current.from_rd) {
        current.to_rd = current.from_rd + 1000;
      }
    }
    next.push(current);
  }

  return next;
}

export function formatRdPlus(rd: number): string {
  const whole = Math.floor(rd / 1000);
  const rem = roundTo(rd - whole * 1000, 2);
  const remStr = Number.isInteger(rem)
    ? String(rem).padStart(3, "0")
    : rem.toFixed(2).padStart(6, "0");
  return `${whole}+${remStr}`;
}

// ============================================================================
// PART B: CAD L-Section Drawing Calculation Engine (from Auto L-Section)
// ============================================================================

export function parseRD(rdStr: string | number): number {
  if (typeof rdStr === "number") return Number.isFinite(rdStr) ? rdStr : 0;
  if (!rdStr) return 0;
  const cleanStr = rdStr.toString().replace(/,/g, "").trim();
  const parts = cleanStr.split("+");
  if (parts.length === 2) {
    const km = parseFloat(parts[0]) || 0;
    const m = parseFloat(parts[1]) || 0;
    return km * 1000 + m;
  }
  return parseFloat(cleanStr) || 0;
}

export function formatRD(val: number): string {
  if (!Number.isFinite(val)) return "0+000";
  const rounded = Math.round(val);
  const sign = rounded < 0 ? "-" : "";
  const absVal = Math.abs(rounded);
  const thousands = Math.floor(absVal / 1000);
  const rest = absVal - thousands * 1000;
  return `${sign}${thousands}+${rest.toString().padStart(3, "0")}`;
}

export function calculateDrawingEquations(
  rows: DrawingRow[],
  category: DrawingCategory
): DrawingRow[] {
  if (rows.length === 0) return [];
  const isRevised = category.includes("revised");
  const next = rows.map((r) => ({ ...r }));

  const first = next[0];
  first.nsl = Number(first.nsl) || 0;
  first.q = Number(first.q) || 0;
  first.bedWidth = Number(first.bedWidth) || 0;
  first.fsd = Number(first.fsd) || 0;
  first.slope = Number(first.slope) || 0;
  first.sideSlope = Number(first.sideSlope) || 0;
  first.freeBoard = Number(first.freeBoard) || 0;

  if (first.isBedLevelAuto) {
    first.bedLevel = Number(first.bedLevel) || 248.95;
  } else {
    first.bedLevel = Number(first.bedLevel) || 0;
  }

  if (first.isFslAuto) {
    first.fsl = roundTo(first.bedLevel + first.fsd, 3);
  } else {
    first.fsl = Number(first.fsl) || 0;
  }

  if (!first.bankLevel && first.fsl > 0) {
    first.bankLevel = roundTo(first.fsl + first.freeBoard, 2);
  }

  if (isRevised) {
    first.lastQ = Number(first.lastQ) || 0;
    first.lastFsd = Number(first.lastFsd) || 0;
    first.lastBedWidth = Number(first.lastBedWidth) || 0;
    first.lastSlope = Number(first.lastSlope) || 0;
    if (first.isLastBedLevelAuto === undefined) first.isLastBedLevelAuto = true;
    if (first.isLastFslAuto === undefined) first.isLastFslAuto = true;

    if (first.isLastBedLevelAuto) {
      first.lastBedLevel = Number(first.lastBedLevel) || first.bedLevel + 0.5;
    } else {
      first.lastBedLevel = Number(first.lastBedLevel) || 0;
    }
    first.lastFsl = first.isLastFslAuto
      ? roundTo((first.lastBedLevel || 0) + (first.lastFsd || 0), 3)
      : Number(first.lastFsl) || 0;
    if (!first.lastBankLevel && (first.lastFsl || 0) > 0) {
      first.lastBankLevel = roundTo(
        (first.lastFsl || 0) + (first.lastFreeBoard ?? first.freeBoard ?? 0),
        2
      );
    }
  }

  for (let i = 1; i < next.length; i += 1) {
    const row = next[i];
    const prev = next[i - 1];

    row.nsl = Number(row.nsl) || 0;
    row.q = Number(row.q) || 0;
    row.bedWidth = Number(row.bedWidth) || 0;
    row.fsd = Number(row.fsd) || 0;
    row.slope = Number(row.slope) || 0;
    row.sideSlope = Number(row.sideSlope) || 0;
    row.freeBoard = Number(row.freeBoard) || 0;

    if (row.isBedLevelAuto) {
      const dist = parseRD(row.rd) - parseRD(prev.rd);
      row.bedLevel = roundTo(prev.bedLevel + dist * row.slope, 3);
    } else {
      row.bedLevel = Number(row.bedLevel) || 0;
    }

    if (row.isFslAuto) {
      row.fsl = roundTo(row.bedLevel + row.fsd, 3);
    } else {
      row.fsl = Number(row.fsl) || 0;
    }

    if (!row.bankLevel && row.fsl > 0) {
      row.bankLevel = roundTo(row.fsl + row.freeBoard, 2);
    }

    if (isRevised) {
      row.lastQ = Number(row.lastQ) || 0;
      row.lastFsd = Number(row.lastFsd) || 0;
      row.lastBedWidth = Number(row.lastBedWidth) || 0;
      row.lastSlope = Number(row.lastSlope) || 0;
      if (row.isLastBedLevelAuto === undefined) row.isLastBedLevelAuto = true;
      if (row.isLastFslAuto === undefined) row.isLastFslAuto = true;

      if (row.isLastBedLevelAuto) {
        const dist = parseRD(row.rd) - parseRD(prev.rd);
        row.lastBedLevel = roundTo(
          (prev.lastBedLevel || 0) + dist * (row.lastSlope || 0),
          3
        );
      } else {
        row.lastBedLevel = Number(row.lastBedLevel) || 0;
      }

      row.lastFsl = row.isLastFslAuto
        ? roundTo((row.lastBedLevel || 0) + (row.lastFsd || 0), 3)
        : Number(row.lastFsl) || 0;
      if (!row.lastBankLevel && (row.lastFsl || 0) > 0) {
        row.lastBankLevel = roundTo(
          (row.lastFsl || 0) + (row.lastFreeBoard ?? row.freeBoard ?? 0),
          2
        );
      }
    }
  }

  return next;
}

export function calculateVelocityAtRow(row: DrawingRow, manningN: number): number {
  const b = Number(row.bedWidth) || 0;
  const d = Number(row.fsd) || 0;
  const z = Number(row.sideSlope) || 0;
  const s = Math.abs(Number(row.slope) || 0);
  const n = manningN || 0.02;

  if (d <= 0 || n <= 0 || s <= 0) return 0;

  const area = (b + z * d) * d;
  const perimeter = b + 2 * d * Math.sqrt(1 + z * z);
  if (perimeter === 0) return 0;

  const radius = area / perimeter;
  const velocity = (1.486 / n) * Math.pow(radius, 2 / 3) * Math.sqrt(s);
  return Number.isFinite(velocity) ? velocity : 0;
}

/**
 * Bridge helper: converts calculated interval rows from the Interval Calculator
 * directly into CAD Drawing Studio rows ready for SVG/DXF generation.
 */
export function calRowsToDrawingRows(
  calRows: CalPreviewRow[],
  targetCategory: DrawingCategory
): DrawingRow[] {
  const isRevised = targetCategory.includes("revised");
  const isCanal = targetCategory.includes("canal");

  return calRows.map((c, idx) => {
    const sideSlopeNum = parseFloat(String(c.side_slope).split(":")[0]) || (isCanal ? 1.5 : 2.0);
    const slopeDecimal = roundTo(c.slope_per_1000ft / 1000, 6);
    const fsl = c.full_supply_level;
    const bankLevel = roundTo(fsl + c.free_board, 2);

    const row: DrawingRow = {
      name: idx === 0 ? "HEAD" : c.is_finish_row ? "TAIL" : c.is_reach_transition ? `REACH ${c.reach_no}` : "NONE",
      rd: formatRD(c.rd),
      nsl: roundTo(fsl + 0.8, 2),
      q: c.q_cusecs,
      fsl,
      bedLevel: c.bed_level,
      bedWidth: c.bed_width,
      fsd: c.fsd,
      slope: slopeDecimal,
      laceyF: isCanal ? 1.0 : undefined,
      sideSlope: sideSlopeNum,
      freeBoard: c.free_board,
      bankWidth: c.bank_width || (isCanal ? "12 / 12" : "25/20"),
      bankLevel,
      isBedLevelAuto: false,
      isFslAuto: false,
    };

    if (isRevised) {
      row.hasLast = true;
      row.hasProposed = true;
      row.lastQ = c.q_cusecs;
      row.lastBedLevel = roundTo(c.bed_level + 0.4, 3);
      row.lastFsd = c.fsd;
      row.lastFsl = roundTo((row.lastBedLevel || 0) + c.fsd, 3);
      row.lastBedWidth = c.bed_width;
      row.lastSlope = slopeDecimal;
      row.lastSideSlope = sideSlopeNum;
      row.lastFreeBoard = c.free_board;
      row.lastBankWidth = row.bankWidth;
      row.lastBankLevel = roundTo((row.lastFsl || 0) + c.free_board, 2);
      row.isLastBedLevelAuto = false;
      row.isLastFslAuto = false;
    }

    return row;
  });
}

function parseNumCol(val: unknown, fallback: number): number {
  if (val === undefined || val === null) return fallback;
  const trimmed = String(val).trim();
  if (!trimmed) return fallback;
  const parsed = parseFloat(trimmed);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function isHeaderRow(cols: string[]): boolean {
  if (cols.length === 0) return false;
  const first = cols[0].trim().toLowerCase();
  const strictHeaders = [
    "rd",
    "nsl",
    "discharge",
    "level",
    "slope",
    "width",
    "structure",
    "bank",
    "designed discharge",
    "name of structure",
    "structure name",
    "distance",
  ];
  if (strictHeaders.includes(first)) return true;
  if (cols.length >= 3) {
    const val2 = cols[2].trim();
    if (val2 && Number.isNaN(parseFloat(val2))) return true;
  }
  return false;
}

export function processExcelTabSeparatedText(
  text: string,
  currentRows: DrawingRow[],
  category: DrawingCategory,
  activeSubTab: "last" | "proposed"
): { rows: DrawingRow[]; count: number } {
  const rawLines = text.split(/\r?\n/).map((line) => line.split("\t"));
  if (rawLines.length === 0 || rawLines[0].length === 0) {
    return { rows: currentRows, count: 0 };
  }

  const isRevised = category.includes("revised");
  const isCanal = category.includes("canal");
  const isUpdatingProposed = isRevised && activeSubTab === "proposed";

  const startIndex = isHeaderRow(rawLines[0]) ? 1 : 0;
  const isFullTablePasted =
    Boolean(rawLines[startIndex]) && rawLines[startIndex].length >= 12;

  let nextRows: DrawingRow[] =
    (!isUpdatingProposed || isFullTablePasted || currentRows.length === 0) &&
    rawLines.length - startIndex > 2
      ? []
      : currentRows.map((r) => ({ ...r }));

  let pastedCount = 0;

  for (let rowIndex = startIndex; rowIndex < rawLines.length; rowIndex += 1) {
    const cols = rawLines[rowIndex];
    if (cols.length === 1 && cols[0] === "") continue;
    if (cols.every((c) => c.trim() === "")) continue;
    if (isHeaderRow(cols)) continue;

    const targetIdx = pastedCount;
    pastedCount += 1;

    let rowObj: DrawingRow | undefined;
    let isNewRow = false;

    if (isFullTablePasted) {
      const rdStr = cols[1] ? cols[1].trim() : "0+000";
      const rdVal = parseRD(rdStr);
      rowObj = nextRows.find((r) => parseRD(r.rd) === rdVal);

      if (!rowObj) {
        if (isUpdatingProposed && !isCanal) continue;
        rowObj = {
          name: "NONE",
          rd: rdStr,
          nsl: 250,
          q: isCanal ? 80 : 8,
          fsl: 0,
          bedLevel: 0,
          bedWidth: isCanal ? 12 : 3,
          fsd: isCanal ? 3.5 : 1.52,
          slope: isCanal ? 0.0002 : 0.000333,
          laceyF: isCanal ? 1 : undefined,
          sideSlope: isCanal ? 1.5 : 2,
          freeBoard: isCanal ? 2.5 : 1.5,
          bankWidth: isCanal ? "30/25" : "25/20",
          bankLevel: 0,
          isBedLevelAuto: true,
          isFslAuto: true,
          hasProposed: false,
          hasLast: false,
        };
        isNewRow = true;
      }
    } else {
      rowObj = targetIdx < nextRows.length ? nextRows[targetIdx] : undefined;
      if (!rowObj) {
        if (isUpdatingProposed) continue;
        rowObj = {
          name: "NONE",
          rd: "0+000",
          nsl: 250,
          q: isCanal ? 80 : 8,
          fsl: 0,
          bedLevel: 0,
          bedWidth: isCanal ? 12 : 3,
          fsd: isCanal ? 3.5 : 1.52,
          slope: isCanal ? 0.0002 : 0.000333,
          laceyF: isCanal ? 1 : undefined,
          sideSlope: isCanal ? 1.5 : 2,
          freeBoard: isCanal ? 2.5 : 1.5,
          bankWidth: isCanal ? "30/25" : "25/20",
          bankLevel: 0,
          isBedLevelAuto: true,
          isFslAuto: true,
          hasProposed: false,
          hasLast: false,
        };
        isNewRow = true;
      }
    }

    if (isRevised && activeSubTab === "last") {
      rowObj.hasLast = true;
      rowObj.name = cols[0] ? cols[0].trim().toUpperCase() : "NONE";
      rowObj.rd = cols[1] ? cols[1].trim() : "0+000";
      rowObj.nsl = parseNumCol(cols[2], 250);
      rowObj.lastQ = parseNumCol(cols[3], 0);
      rowObj.lastFsl = parseNumCol(cols[4], 0);
      rowObj.lastBedLevel = parseNumCol(cols[5], 0);
      rowObj.lastBedWidth = parseNumCol(cols[6], 0);
      rowObj.lastFsd = parseNumCol(cols[7], 0);
      rowObj.lastSlope = parseNumCol(cols[8], isCanal ? 0.00025 : 0.0003);
      if (isCanal) {
        rowObj.lastLaceyF = parseNumCol(cols[9], 1);
        rowObj.lastFreeBoard = parseNumCol(cols[10], 2.5);
        rowObj.lastSideSlope = parseNumCol(cols[11], 1.5);
        rowObj.lastBankWidth = cols[12] ? cols[12].trim() : "30/25";
        rowObj.lastBankLevel = parseNumCol(cols[13], 0);
      } else {
        rowObj.lastFreeBoard = parseNumCol(cols[9], 1.5);
        rowObj.lastSideSlope = parseNumCol(cols[10], 2);
        rowObj.lastBankWidth = cols[11] ? cols[11].trim() : "25/20";
      }
      rowObj.isLastBedLevelAuto = !(cols[5] && parseFloat(cols[5]) > 0);
      rowObj.isLastFslAuto = !(cols[4] && parseFloat(cols[4]) > 0);
    } else if (isRevised && activeSubTab === "proposed") {
      rowObj.hasProposed = true;
      const offset = isFullTablePasted ? 3 : 0;
      if (isFullTablePasted) {
        rowObj.name = cols[0] ? cols[0].trim().toUpperCase() : "NONE";
        rowObj.rd = cols[1] ? cols[1].trim() : "0+000";
        rowObj.nsl = parseNumCol(cols[2], 250);
      }
      rowObj.q = parseNumCol(cols[offset], 0);
      rowObj.fsl = parseNumCol(cols[offset + 1], 0);
      rowObj.bedLevel = parseNumCol(cols[offset + 2], 0);
      rowObj.bedWidth = parseNumCol(cols[offset + 3], 0);
      rowObj.fsd = parseNumCol(cols[offset + 4], 0);
      rowObj.slope = parseNumCol(cols[offset + 5], isCanal ? 0.0002 : 0.000333);
      if (isCanal) {
        rowObj.laceyF = parseNumCol(cols[offset + 6], 1);
        rowObj.freeBoard = parseNumCol(cols[offset + 7], 2.5);
        rowObj.sideSlope = parseNumCol(cols[offset + 8], 1.5);
        rowObj.bankWidth = cols[offset + 9] ? cols[offset + 9].trim() : "30/25";
        rowObj.bankLevel = parseNumCol(cols[offset + 10], 0);
      } else {
        rowObj.freeBoard = parseNumCol(cols[offset + 6], 1.5);
        rowObj.sideSlope = parseNumCol(cols[offset + 7], 2);
        rowObj.bankWidth = cols[offset + 8] ? cols[offset + 8].trim() : "25/20";
        rowObj.bankLevel = parseNumCol(cols[offset + 9], 0);
      }
      rowObj.isFslAuto = !(cols[offset + 1] && parseFloat(cols[offset + 1]) > 0);
      rowObj.isBedLevelAuto = !(cols[offset + 2] && parseFloat(cols[offset + 2]) > 0);
    } else {
      rowObj.name = cols[0] ? cols[0].trim().toUpperCase() : "NONE";
      rowObj.rd = cols[1] ? cols[1].trim() : "0+000";
      rowObj.nsl = parseNumCol(cols[2], 250);
      rowObj.q = parseNumCol(cols[3], isCanal ? 80 : 8);
      rowObj.fsl = parseNumCol(cols[4], 0);
      rowObj.bedLevel = parseNumCol(cols[5], 0);
      rowObj.bedWidth = parseNumCol(cols[6], isCanal ? 12 : 3);
      rowObj.fsd = parseNumCol(cols[7], isCanal ? 3.5 : 1.52);
      rowObj.slope = parseNumCol(cols[8], isCanal ? 0.0002 : 0.000333);
      if (isCanal) {
        rowObj.laceyF = parseNumCol(cols[9], 1);
        rowObj.freeBoard = parseNumCol(cols[10], 2.5);
        rowObj.sideSlope = parseNumCol(cols[11], 1.5);
        rowObj.bankWidth = cols[12] ? cols[12].trim() : "30/25";
        rowObj.bankLevel = parseNumCol(cols[13], 0);
      } else {
        rowObj.freeBoard = parseNumCol(cols[9], 1.5);
        rowObj.sideSlope = parseNumCol(cols[10], 2);
        rowObj.bankWidth = cols[11] ? cols[11].trim() : "25/20";
        rowObj.bankLevel = parseNumCol(cols[12], 0);
      }
      rowObj.isFslAuto = !(cols[4] && parseFloat(cols[4]) > 0);
      rowObj.isBedLevelAuto = !(cols[5] && parseFloat(cols[5]) > 0);
    }

    if (isNewRow) {
      nextRows.push(rowObj);
    }
  }

  nextRows.sort((a, b) => parseRD(a.rd) - parseRD(b.rd));
  nextRows = calculateDrawingEquations(nextRows, category);
  return { rows: nextRows, count: pastedCount };
}
