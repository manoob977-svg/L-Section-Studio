"use client";

import React, { useRef } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { LOW_CONFIDENCE_THRESHOLD } from "@/lib/hydraulics";
import type {
  DesignInputColumn,
  LSectionReachInput,
  ReachValidationIssue,
} from "@/types/l-section";

interface DesignReachGridProps {
  reaches: LSectionReachInput[];
  issues: ReachValidationIssue[];
  onChange: (nextReaches: LSectionReachInput[]) => void;
}

const NUMERIC_COLUMNS: Set<DesignInputColumn> = new Set([
  "reach_no",
  "from_rd",
  "to_rd",
  "q_cusecs",
  "bed_level",
  "slope_per_1000ft",
  "bed_width",
  "fsd",
  "free_board",
]);

const COLUMNS: Array<{
  key: DesignInputColumn;
  label: string;
  align: "left" | "right" | "center";
  widthClass: string;
  step?: string;
}> = [
  { key: "reach_no", label: "Reach", align: "center", widthClass: "w-16" },
  { key: "from_rd", label: "From RD", align: "center", widthClass: "w-24" },
  { key: "to_rd", label: "To RD", align: "center", widthClass: "w-24" },
  { key: "q_cusecs", label: "Q (cfs)", align: "center", widthClass: "w-24", step: "0.01" },
  { key: "bed_level", label: "Bed Level (ft)", align: "center", widthClass: "w-24", step: "0.001" },
  { key: "slope_per_1000ft", label: "Slope/1000", align: "center", widthClass: "w-24", step: "0.001" },
  { key: "bed_width", label: "Bed Width (ft)", align: "center", widthClass: "w-24", step: "0.01" },
  { key: "fsd", label: "FSD (ft)", align: "center", widthClass: "w-20", step: "0.01" },
  { key: "free_board", label: "Free Board (ft)", align: "center", widthClass: "w-24", step: "0.01" },
  { key: "bank_width", label: "Bank Width (ft)", align: "center", widthClass: "w-24" },
  { key: "side_slope", label: "Side Slope", align: "center", widthClass: "w-24" },
];

export function DesignReachGrid({
  reaches,
  issues,
  onChange,
}: DesignReachGridProps) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const updateCell = (
    rowIdx: number,
    col: DesignInputColumn,
    rawValue: string
  ) => {
    const next = reaches.map((row, idx) => {
      if (idx !== rowIdx) return row;
      const updated = { ...row };
      if (NUMERIC_COLUMNS.has(col)) {
        const cleaned = rawValue.replace(/\+/g, "").replace(/,/g, "").trim();
        const parsed = cleaned === "" ? NaN : Number(cleaned);
        (updated as Record<string, unknown>)[col] = parsed;
      } else {
        (updated as Record<string, unknown>)[col] = rawValue;
      }
      if (updated.cell_confidences && col in updated.cell_confidences) {
        updated.cell_confidences = {
          ...updated.cell_confidences,
          [col]: 1,
        };
      }
      return updated;
    });
    onChange(next);
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    let nextRow = rowIdx;
    let nextCol = colIdx;

    if (e.key === "ArrowRight" && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      nextCol = Math.min(COLUMNS.length - 1, colIdx + 1);
    } else if (e.key === "ArrowLeft" && e.currentTarget.selectionStart === 0) {
      nextCol = Math.max(0, colIdx - 1);
    } else if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      nextRow = Math.min(reaches.length - 1, rowIdx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nextRow = Math.max(0, rowIdx - 1);
    } else {
      return;
    }

    const refKey = `${nextRow}-${nextCol}`;
    const target = inputRefs.current[refKey];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const addReach = () => {
    const last = reaches[reaches.length - 1];
    const fromRd = last ? last.to_rd : 0;
    const newReach: LSectionReachInput = {
      id: `reach-${Date.now()}`,
      reach_no: reaches.length + 1,
      from_rd: fromRd,
      to_rd: fromRd + 1000,
      q_cusecs: last ? last.q_cusecs : 100,
      bed_level: last ? Number((last.bed_level - 0.5).toFixed(3)) : 650,
      slope_per_1000ft: last ? last.slope_per_1000ft : 0.25,
      bed_width: last ? last.bed_width : 20,
      fsd: last ? last.fsd : 4,
      free_board: last ? last.free_board : 1.5,
      bank_width: last ? last.bank_width : "10 / 10",
      side_slope: last ? last.side_slope : "1.5:1",
      confidence_score: 1,
      sort_order: reaches.length + 1,
    };
    onChange([...reaches, newReach]);
  };

  const removeReach = (rowIdx: number) => {
    if (reaches.length <= 1) return;
    const next = reaches
      .filter((_, i) => i !== rowIdx)
      .map((r, i) => ({ ...r, reach_no: i + 1, sort_order: i + 1 }));
    onChange(next);
  };

  const getCellIssue = (rowIdx: number, col: DesignInputColumn) =>
    issues.find((i) => i.reachIndex === rowIdx && i.field === col);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[var(--design-header-bg)] text-white">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={`border-b border-r border-[var(--design-header-border)] px-2.5 py-2 font-semibold uppercase tracking-wider text-center ${col.widthClass}`}
                >
                  {col.label}
                </th>
              ))}
              <th className="w-16 border-b border-[var(--design-header-border)] px-2 py-2 text-center font-semibold uppercase tracking-wider">
                OCR
              </th>
              <th className="w-12 border-b border-[var(--design-header-border)] px-2 py-2 text-center font-semibold uppercase tracking-wider">
                Del
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {reaches.map((reach, rowIdx) => {
              const confidence = reach.confidence_score ?? 1;
              const isLowRow = confidence < LOW_CONFIDENCE_THRESHOLD;
              return (
                <tr
                  key={reach.id}
                  className="transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  {COLUMNS.map((col, colIdx) => {
                    const rawVal = reach[col.key];
                    const displayVal =
                      typeof rawVal === "number" && Number.isNaN(rawVal)
                        ? ""
                        : String(rawVal ?? "");
                    const cellConf = reach.cell_confidences?.[col.key];
                    const lowConf =
                      typeof cellConf === "number" &&
                      cellConf < LOW_CONFIDENCE_THRESHOLD;
                    const issue = getCellIssue(rowIdx, col.key);
                    const hasError = issue?.severity === "error";
                    const hasWarn = lowConf || issue?.severity === "warning";

                    return (
                      <td
                        key={col.key}
                        className={`border-r border-[var(--border-hairline)] p-1 ${
                          hasError
                            ? "bg-[var(--milestone-bg)]"
                            : hasWarn
                              ? "bg-[var(--warn-bg)]"
                              : ""
                        }`}
                        title={
                          issue?.message ||
                          (lowConf
                            ? `Low OCR confidence (${Math.round((cellConf ?? 0) * 100)}%)`
                            : undefined)
                        }
                      >
                        <input
                          ref={(el) => {
                            inputRefs.current[`${rowIdx}-${colIdx}`] = el;
                          }}
                          type="text"
                          inputMode={
                            NUMERIC_COLUMNS.has(col.key) ? "decimal" : "text"
                          }
                          value={displayVal}
                          onChange={(e) =>
                            updateCell(rowIdx, col.key, e.target.value)
                          }
                          onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                          className={`w-full rounded px-1.5 py-1 text-center font-mono text-xs tabular-nums outline-none transition focus:ring-2 ${
                            hasError
                              ? "bg-transparent text-[var(--milestone-fg)] font-semibold focus:ring-red-400"
                              : hasWarn
                                ? "bg-transparent text-[var(--warn-fg)] font-semibold focus:ring-amber-400"
                                : "bg-transparent text-[var(--text-primary)] focus:bg-[var(--bg-surface)] focus:ring-sky-500"
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="border-r border-[var(--border-hairline)] px-2 py-1 text-center">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                        isLowRow
                          ? "bg-[var(--warn-bg)] text-[var(--warn-fg)]"
                          : "bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                      }`}
                    >
                      {isLowRow && <AlertTriangle className="h-3 w-3" />}
                      {Math.round(confidence * 100)}%
                    </span>
                  </td>
                  <td className="px-2 py-1 text-center">
                    <button
                      type="button"
                      onClick={() => removeReach(rowIdx)}
                      disabled={reaches.length <= 1}
                      className="rounded p-1 text-[var(--text-muted)] transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-30"
                      title="Delete reach"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2">
        <span className="text-[11px] text-[var(--text-muted)]">
          Edit cells directly (Arrow keys / Enter / Tab). Amber cells indicate OCR confidence &lt; 85%.
        </span>
        <button
          type="button"
          onClick={addReach}
          className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[var(--brand-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Reach
        </button>
      </div>
    </div>
  );
}
