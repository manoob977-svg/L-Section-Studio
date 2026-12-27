"use client";

import React, { useMemo, useState } from "react";
import { Filter, Search } from "lucide-react";
import type { CalPreviewRow } from "@/types/l-section";

interface CalPreviewGridProps {
  rows: CalPreviewRow[];
  searchRd?: string;
  milestonesOnly?: boolean;
  hideToolbar?: boolean;
}

export function CalPreviewGrid({
  rows,
  searchRd: externalSearchRd,
  milestonesOnly: externalMilestonesOnly,
  hideToolbar = false,
}: CalPreviewGridProps) {
  const [internalSearchRd, setInternalSearchRd] = useState("");
  const [internalMilestonesOnly, setInternalMilestonesOnly] = useState(false);

  const searchRd = externalSearchRd ?? internalSearchRd;
  const milestonesOnly = externalMilestonesOnly ?? internalMilestonesOnly;

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (milestonesOnly && !row.is_red_bold) return false;
      if (searchRd.trim() !== "") {
        const needle = searchRd.trim().replace(/[+,]/g, "");
        if (!String(row.rd).includes(needle)) return false;
      }
      return true;
    });
  }, [rows, searchRd, milestonesOnly]);

  return (
    <div className="space-y-2.5">
      {!hideToolbar && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>
              Showing{" "}
              <strong className="text-[var(--text-primary)]">
                {filteredRows.length}
              </strong>{" "}
              of {rows.length} stations
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={internalSearchRd}
                onChange={(e) => setInternalSearchRd(e.target.value)}
                placeholder="Find RD (e.g. 11400)..."
                className="w-44 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setInternalMilestonesOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                internalMilestonesOnly
                  ? "border-[var(--milestone-border)] bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              {internalMilestonesOnly ? "Milestones Only" : "All Rows"}
            </button>
          </div>
        </div>
      )}

      <div className="print-table-wrapper max-h-[520px] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xs">
        <table className="cal-print-table w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[var(--cal-header-bg)] text-white">
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Reach
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                RD
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Q
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Bed Level
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Full Supply Level
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Slope
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Bed Width
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                FSD
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Free Board
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Bank Width
              </th>
              <th className="border-b border-r border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Side Slope
              </th>
              <th className="no-print border-b border-[var(--cal-header-border)] px-2.5 py-2.5 text-center font-semibold">
                Marker
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={12}
                  className="px-4 py-10 text-center font-sans text-sm text-[var(--text-muted)]"
                >
                  No stations generated. Verify Begin RD, Finish RD, and Design Reaches.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, index) => {
                const isRedBold = row.is_red_bold;
                const rowClasses = isRedBold
                  ? "bg-[var(--milestone-bg)] font-bold text-[var(--milestone-fg)]"
                  : index % 2 === 1
                    ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-primary)]";

                const markerLabel = row.is_first_row
                  ? "HEAD"
                  : row.is_finish_row
                    ? "FINISH"
                    : row.is_reach_transition
                      ? `REACH ${row.reach_no}`
                      : "";

                return (
                  <tr
                    key={`${row.reach_no}-${row.rd}-${index}`}
                    className={`${rowClasses} transition-colors hover:bg-sky-500/10`}
                  >
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.reach_no}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.rd}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.q_cusecs.toFixed(2)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.bed_level.toFixed(3)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.full_supply_level.toFixed(3)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.slope_per_1000ft.toFixed(4)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.bed_width.toFixed(2)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.fsd.toFixed(2)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.free_board.toFixed(2)}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.bank_width}
                    </td>
                    <td className="border-r border-[var(--border-hairline)] px-2.5 py-1.5 text-center">
                      {row.side_slope}
                    </td>
                    <td className="no-print px-2.5 py-1.5 text-center font-sans">
                      {markerLabel && (
                        <span className="inline-block rounded bg-[var(--milestone-fg)]/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[var(--milestone-fg)]">
                          {markerLabel}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
