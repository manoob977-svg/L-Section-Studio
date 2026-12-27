import { describe, expect, it } from "vitest";
import {
  generateCadSvgInnerMarkup,
  getCadSheetDimensions,
  getTotalCadPages,
} from "@/lib/cad-svg";
import { createDefaultDrawingState } from "@/lib/drawing-defaults";
import {
  calRowsToDrawingRows,
  calculateBedLevelAtRd,
  calculateDrawingEquations,
  calculateFsl,
  calculateVelocityAtRow,
  computeNextSnapRd,
  formatRD,
  generateCalPreview,
  parseRD,
  syncReachContinuity,
} from "@/lib/hydraulics";
import type { LSectionReachInput } from "@/types/l-section";

const sampleReaches: LSectionReachInput[] = [
  {
    id: "r1",
    reach_no: 1,
    from_rd: 0,
    to_rd: 11400,
    q_cusecs: 450,
    bed_level: 650.0,
    slope_per_1000ft: 0.2,
    bed_width: 32,
    fsd: 5.5,
    free_board: 2.0,
    bank_width: "12 / 12",
    side_slope: "1.5:1",
    sort_order: 1,
  },
  {
    id: "r2",
    reach_no: 2,
    from_rd: 11400,
    to_rd: 13884,
    q_cusecs: 380,
    bed_level: 647.2,
    slope_per_1000ft: 0.25,
    bed_width: 28,
    fsd: 5.0,
    free_board: 2.0,
    bank_width: "10 / 10",
    side_slope: "1.5:1",
    sort_order: 2,
  },
  {
    id: "r3",
    reach_no: 3,
    from_rd: 13884,
    to_rd: 15000,
    q_cusecs: 310,
    bed_level: 646.5,
    slope_per_1000ft: 0.3,
    bed_width: 24,
    fsd: 4.5,
    free_board: 1.5,
    bank_width: "10 / 10",
    side_slope: "1:1",
    sort_order: 3,
  },
];

describe("Unified L-Section Hydraulic & CAD Engine", () => {
  it("computes Bed Level and FSL using Punjab 1000-ft slope convention", () => {
    const reach = sampleReaches[0];
    expect(calculateBedLevelAtRd(reach, 0)).toBe(650);
    expect(calculateBedLevelAtRd(reach, 1000)).toBe(649.8);
    expect(calculateBedLevelAtRd(reach, 11400)).toBe(647.72);
    expect(calculateFsl(649.8, 5.5)).toBe(655.3);
  });

  it("snaps next RD to clean interval multiples after odd boundaries", () => {
    expect(computeNextSnapRd(0, 250)).toBe(250);
    expect(computeNextSnapRd(11400, 250)).toBe(11500);
    expect(computeNextSnapRd(13884, 250)).toBe(14000);
  });

  it("splits exact reach boundaries and converts Cal rows to CAD Drawing rows", () => {
    const rows = generateCalPreview(sampleReaches, {
      begin_rd: 0,
      finish_rd: 15000,
      interval: 250,
    });

    const rds = rows.map((r) => r.rd);
    expect(rows[0].is_red_bold).toBe(true);
    expect(rds).toContain(11400);
    expect(rds).toContain(11500);
    expect(rds).toContain(13884);
    expect(rds).toContain(14000);
    expect(rows[rows.length - 1].rd).toBe(15000);

    const drawingRows = calRowsToDrawingRows(rows, "new-canal");
    expect(drawingRows.length).toBe(rows.length);
    expect(drawingRows[0].rd).toBe("0+000");
    expect(drawingRows[0].name).toBe("HEAD");
    expect(drawingRows[drawingRows.length - 1].rd).toBe("15+000");
    expect(drawingRows[drawingRows.length - 1].name).toBe("TAIL");
  });

  it("parses/formats RD and computes CAD velocity and SVG sheet markup", () => {
    expect(parseRD("13+031")).toBe(13031);
    expect(formatRD(13031)).toBe("13+031");
    expect(formatRD(999.6)).toBe("1+000");

    const state = createDefaultDrawingState("new-drain");
    const calculated = calculateDrawingEquations(state.sheetData, "new-drain");
    expect(calculated.length).toBeGreaterThan(10);
    expect(calculateVelocityAtRow(calculated[0], 0.03)).toBeGreaterThan(0);
    expect(getTotalCadPages(calculated)).toBe(2);

    const svg = generateCadSvgInnerMarkup({
      sheetData: calculated,
      category: "new-drain",
      currentPage: 0,
      manningN: 0.03,
      cadTheme: "light",
      stampConfig: state.stampConfig,
    });
    expect(svg).toContain('data-dxf-layer="Title_Block"');
    expect(svg).toContain('data-dxf-layer="NSL"');
    expect(svg).toContain('data-dxf-layer="Proposed_Bed"');

    // Sheet 2+ upper dimension span lines should start cleanly at xStart (x1="200")
    const svgPage2 = generateCadSvgInnerMarkup({
      sheetData: calculated,
      category: "new-drain",
      currentPage: 1,
      manningN: 0.03,
      cadTheme: "light",
      stampConfig: state.stampConfig,
    });
    expect(svgPage2).toContain('<line x1="200"');

    const fullDims = getCadSheetDimensions(calculated, true);
    expect(fullDims.svgW).toBeGreaterThan(1400);
    const fullSvg = generateCadSvgInnerMarkup({
      sheetData: calculated,
      category: "new-drain",
      currentPage: 0,
      manningN: 0.03,
      cadTheme: "light",
      stampConfig: state.stampConfig,
      fullPreview: true,
    });
    expect(fullSvg).toContain("13+031");
  });

  it("syncs reach continuity sequentially", () => {
    const gapped = [
      { ...sampleReaches[0], to_rd: 10000 },
      { ...sampleReaches[1], from_rd: 10200, to_rd: 12000 },
    ];
    const synced = syncReachContinuity(gapped);
    expect(synced[1].from_rd).toBe(10000);
  });

  it("computes Manning velocity, bank levels, and revised canal equations accurately", () => {
    // Check Manning's V = (1.486/n) * R^(2/3) * S^(1/2) on known trapezoidal channel
    // b=32, d=5.5, z=1.5, S=0.0002, n=0.02 -> A=221.375, P=51.8305, R=4.2711, V=2.767 ft/s
    const v = calculateVelocityAtRow(
      {
        name: "HEAD",
        rd: "0+000",
        nsl: 656,
        q: 450,
        fsl: 655.5,
        bedLevel: 650,
        bedWidth: 32,
        fsd: 5.5,
        slope: 0.0002,
        sideSlope: 1.5,
        freeBoard: 2.0,
        bankWidth: "12 / 12",
        bankLevel: 657.5,
      },
      0.02
    );
    expect(v).toBeCloseTo(2.767, 2);

    const revRows = calculateDrawingEquations(
      [
        {
          name: "OUTFALL",
          rd: "0+000",
          nsl: 251.64,
          q: 80,
          fsl: 0,
          bedLevel: 248.95,
          bedWidth: 12,
          fsd: 3.5,
          slope: 0.0002,
          sideSlope: 1.5,
          freeBoard: 2.5,
          bankWidth: "30/25",
          bankLevel: 0,
          isBedLevelAuto: false,
          isFslAuto: true,
          hasLast: true,
          hasProposed: true,
          lastQ: 70,
          lastBedLevel: 249.75,
          lastFsd: 3.0,
          lastSlope: 0.00025,
          lastFreeBoard: 2.5,
          isLastBedLevelAuto: false,
          isLastFslAuto: true,
        },
        {
          name: "NONE",
          rd: "1+000",
          nsl: 252.74,
          q: 80,
          fsl: 0,
          bedLevel: 0,
          bedWidth: 12,
          fsd: 3.5,
          slope: 0.0002,
          sideSlope: 1.5,
          freeBoard: 2.5,
          bankWidth: "30/25",
          bankLevel: 0,
          isBedLevelAuto: true,
          isFslAuto: true,
          hasLast: true,
          hasProposed: true,
          lastQ: 70,
          lastBedLevel: 0,
          lastFsd: 3.0,
          lastSlope: 0.00025,
          lastFreeBoard: 2.5,
          isLastBedLevelAuto: true,
          isLastFslAuto: true,
        },
      ],
      "revised-canal"
    );

    expect(revRows[0].fsl).toBe(252.45);
    expect(revRows[0].bankLevel).toBe(254.95);
    expect(revRows[0].lastFsl).toBe(252.75);
    expect(revRows[0].lastBankLevel).toBe(255.25);

    expect(revRows[1].bedLevel).toBe(249.15);
    expect(revRows[1].fsl).toBe(252.65);
    expect(revRows[1].bankLevel).toBe(255.15);
    expect(revRows[1].lastBedLevel).toBe(250.0);
    expect(revRows[1].lastFsl).toBe(253.0);
    expect(revRows[1].lastBankLevel).toBe(255.5);
  });
});
