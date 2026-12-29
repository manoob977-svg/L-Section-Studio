import type {
  DrawingCategory,
  DrawingProjectState,
  DrawingRow,
  StampBox,
  StampConfig,
  StampFields,
} from "@/types/l-section";

export const STRUCTURE_OPTIONS = [
  "NONE",
  "HEAD REG",
  "SOURCE",
  "CULVERT",
  "INLET L&R",
  "W.C CROSSING",
  "OUTFALL",
  "PUMPING STATION-4",
  "PUMPING STATION-9",
  "OUTFALL OF D1 SUB DRAIN",
  "OUTFALL OF 1L/D1",
  "HEAD",
  "TAIL",
  "VRB",
  "DRB",
  "FALL",
];

export const DEFAULT_DRAIN_DATA: DrawingRow[] = [
  { name: "OUTFALL", rd: "0+000", nsl: 251.64, q: 8.0, fsl: 250.48, bedLevel: 248.95, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 251.98 },
  { name: "CULVERT", rd: "0+400", nsl: 251.91, q: 8.0, fsl: 250.61, bedLevel: 249.09, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.11 },
  { name: "INLET L&R", rd: "0+500", nsl: 251.97, q: 8.0, fsl: 250.64, bedLevel: 249.12, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.14 },
  { name: "NONE", rd: "1+000", nsl: 252.74, q: 8.0, fsl: 250.81, bedLevel: 249.29, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.31 },
  { name: "NONE", rd: "1+500", nsl: 254.65, q: 8.0, fsl: 250.98, bedLevel: 249.45, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.48 },
  { name: "NONE", rd: "2+000", nsl: 253.57, q: 8.0, fsl: 251.14, bedLevel: 249.62, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.64 },
  { name: "NONE", rd: "2+500", nsl: 263.1, q: 8.0, fsl: 251.31, bedLevel: 249.79, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.81 },
  { name: "CULVERT", rd: "2+800", nsl: 261.57, q: 8.0, fsl: 251.41, bedLevel: 249.89, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.91 },
  { name: "NONE", rd: "3+000", nsl: 260.56, q: 8.0, fsl: 251.48, bedLevel: 249.95, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 252.98 },
  { name: "NONE", rd: "3+500", nsl: 261.79, q: 8.0, fsl: 251.64, bedLevel: 250.12, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.14 },
  { name: "NONE", rd: "4+000", nsl: 260.6, q: 8.0, fsl: 251.81, bedLevel: 250.29, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.31 },
  { name: "NONE", rd: "4+500", nsl: 258.88, q: 8.0, fsl: 251.98, bedLevel: 250.45, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.48 },
  { name: "NONE", rd: "5+000", nsl: 257.38, q: 8.0, fsl: 252.14, bedLevel: 250.62, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.64 },
  { name: "NONE", rd: "5+500", nsl: 256.58, q: 8.0, fsl: 252.31, bedLevel: 250.79, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.81 },
  { name: "CULVERT", rd: "5+800", nsl: 255.93, q: 8.0, fsl: 252.41, bedLevel: 250.89, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.91 },
  { name: "NONE", rd: "6+000", nsl: 255.51, q: 8.0, fsl: 252.48, bedLevel: 250.95, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 253.98 },
  { name: "NONE", rd: "6+500", nsl: 257.37, q: 8.0, fsl: 252.64, bedLevel: 251.12, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.14 },
  { name: "NONE", rd: "7+000", nsl: 258.4, q: 8.0, fsl: 252.81, bedLevel: 251.29, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.31 },
  { name: "NONE", rd: "7+500", nsl: 257.06, q: 8.0, fsl: 252.98, bedLevel: 251.45, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.48 },
  { name: "NONE", rd: "8+000", nsl: 256.41, q: 8.0, fsl: 253.14, bedLevel: 251.62, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.64 },
  { name: "CULVERT", rd: "8+400", nsl: 256.51, q: 8.0, fsl: 253.28, bedLevel: 251.75, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.78 },
  { name: "NONE", rd: "8+500", nsl: 256.67, q: 8.0, fsl: 253.31, bedLevel: 251.79, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.81 },
  { name: "NONE", rd: "9+000", nsl: 258.58, q: 8.0, fsl: 253.48, bedLevel: 251.95, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 254.98 },
  { name: "W.C CROSSING", rd: "9+200", nsl: 257.69, q: 8.0, fsl: 253.54, bedLevel: 252.02, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.04 },
  { name: "NONE", rd: "9+500", nsl: 256.34, q: 8.0, fsl: 253.64, bedLevel: 252.12, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.14 },
  { name: "NONE", rd: "10+000", nsl: 256.23, q: 8.0, fsl: 253.81, bedLevel: 252.29, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.31 },
  { name: "W.C CROSSING", rd: "10+200", nsl: 256.24, q: 8.0, fsl: 253.88, bedLevel: 252.35, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.38 },
  { name: "W.C CROSSING", rd: "10+400", nsl: 256.25, q: 8.0, fsl: 253.94, bedLevel: 252.42, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.44 },
  { name: "NONE", rd: "10+500", nsl: 256.25, q: 8.0, fsl: 253.98, bedLevel: 252.45, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.48 },
  { name: "NONE", rd: "11+000", nsl: 256.16, q: 8.0, fsl: 254.14, bedLevel: 252.62, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.64 },
  { name: "CULVERT", rd: "11+200", nsl: 256.3, q: 8.0, fsl: 254.21, bedLevel: 252.69, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.71 },
  { name: "NONE", rd: "11+500", nsl: 256.5, q: 8.0, fsl: 254.31, bedLevel: 252.79, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.81 },
  { name: "NONE", rd: "12+000", nsl: 256.62, q: 8.0, fsl: 254.48, bedLevel: 252.95, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 255.98 },
  { name: "W.C CROSSING", rd: "12+300", nsl: 256.7, q: 8.0, fsl: 254.58, bedLevel: 253.05, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 256.08 },
  { name: "NONE", rd: "12+500", nsl: 256.75, q: 8.0, fsl: 254.64, bedLevel: 253.12, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 256.14 },
  { name: "NONE", rd: "13+000", nsl: 256.82, q: 8.0, fsl: 254.81, bedLevel: 253.29, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 256.31 },
  { name: "SOURCE", rd: "13+031", nsl: 256.82, q: 8.0, fsl: 254.82, bedLevel: 253.3, bedWidth: 3.0, fsd: 1.52, slope: 0.000333, sideSlope: 2.0, freeBoard: 1.5, bankWidth: "25/20", bankLevel: 256.32 },
];

export const DEFAULT_STAMP_LAYOUT: StampBox[] = [
  {
    id: "box-govt",
    type: "govt",
    width: 270,
    height: 108,
    enabled: true,
    textValue: "GOVERNMENT OF THE PUNJAB IRRIGATION DEPARTMENT",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 13,
  },
  {
    id: "box-consultant",
    type: "consultant",
    width: 300,
    height: 108,
    enabled: true,
    textValue: "BARQAAB CONSULTING SERVICES",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 13,
  },
  {
    id: "box-scheme",
    type: "scheme",
    width: 400,
    height: 108,
    enabled: true,
    textValue:
      "REVIEW OF FEASIBILITY STUDIES & DETAIL DESIGN FOR DRAINAGE SCHEMES IN SELECTED AREA OF IRRIGATION ZONE BAHAWALPUR",
    textValue2: "MITIGATION OF WATER LOGGING IN DISTRICT RAHIMYAR KHAN",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 10,
  },
  {
    id: "box-credits",
    type: "credits",
    width: 200,
    height: 108,
    enabled: true,
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 10,
  },
  {
    id: "box-drawing",
    type: "drawing",
    width: 200,
    height: 108,
    enabled: true,
    textValue: "L-SECTION OF D1 SUB DRAIN RD 0+000 TO 13+031",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 14,
  },
];

export function createDefaultStampConfig(
  category: DrawingCategory,
  titleOverride?: string
): StampConfig {
  const isCanal = category.includes("canal");
  const isRevised = category.includes("revised");

  const drNo = isCanal
    ? isRevised
      ? "BQS-CANAL-MC-LS-01-REV"
      : "BQS-CANAL-MC-LS-01"
    : isRevised
      ? "BQS-RYK-D1-SD-LS-01-REV"
      : "BQS-RYK-D1-SD-LS-01";

  const title =
    titleOverride ||
    (isCanal
      ? isRevised
        ? "REVISED L-SECTION OF MAIN CANAL"
        : "L-SECTION OF MAIN CANAL"
      : isRevised
        ? "REVISED L-SECTION OF D1 SUB DRAIN RD 0+000 TO 13+031"
        : "L-SECTION OF D1 SUB DRAIN RD 0+000 TO 13+031");

  const scheme = isCanal
    ? "FEASIBILITY STUDY & DETAILED DESIGN OF IRRIGATION SCHEMES IN PUNJAB"
    : "REVIEW OF FEASIBILITY STUDIES & DETAIL DESIGN FOR DRAINAGE SCHEMES IN SELECTED AREA OF IRRIGATION ZONE BAHAWALPUR";

  const subtitle = isCanal
    ? "CONSTRUCTION OF NEW MAIN CANAL SYSTEM"
    : "MITIGATION OF WATER LOGGING IN DISTRICT RAHIMYAR KHAN";

  const stampFields: StampFields = {
    govt: "GOVERNMENT OF THE PUNJAB IRRIGATION DEPARTMENT",
    consultant: "BARQAAB CONSULTING SERVICES",
    scheme,
    subtitle,
    drawing: title,
    drawn: "NAVEED AHMAD",
    checked: "RANA WAQAS",
    approved: "A. AHAD QURESHI",
    drawingNo: drNo,
    date: "December 2026",
  };

  const stampLayout: StampBox[] = DEFAULT_STAMP_LAYOUT.map((box) => {
    if (box.type === "scheme") {
      return { ...box, textValue: scheme, textValue2: subtitle };
    }
    if (box.type === "drawing") {
      return { ...box, textValue: title };
    }
    return { ...box };
  });

  return {
    stampFields,
    stampLayout,
    fieldStyles: {},
    logoLeftBase64: null,
    logoRightBase64: null,
  };
}

export function createDefaultDrawingState(
  category: DrawingCategory
): DrawingProjectState {
  const isCanal = category.includes("canal");
  const isRevised = category.includes("revised");

  const data: DrawingRow[] = DEFAULT_DRAIN_DATA.map((row, idx) => {
    const clone: DrawingRow = { ...row };
    if (isCanal) {
      if (idx === 0 && clone.name === "OUTFALL") {
        clone.name = "HEAD REG";
      }
      clone.q = 80.0;
      clone.bedWidth = 12.0;
      clone.fsd = 3.5;
      clone.slope = 0.0002;
      clone.laceyF = 1.0;
      clone.sideSlope = 1.5;
      clone.bankWidth = "30/25";
      clone.freeBoard = 2.5;
      clone.fsl = Number((clone.bedLevel + clone.fsd).toFixed(2));
      clone.bankLevel = Number((clone.fsl + clone.freeBoard).toFixed(2));
    }
    if (isRevised) {
      clone.hasLast = true;
      clone.hasProposed = true;
      clone.lastQ = isCanal ? 70.0 : 17.0;
      clone.lastBedWidth = isCanal ? 10.0 : 4.75;
      clone.lastFsd = isCanal ? 3.0 : 1.75;
      clone.lastSlope = isCanal ? 0.00025 : 0.0003;
      clone.lastBedLevel = Number((clone.bedLevel + (isCanal ? 0.8 : 0.5)).toFixed(2));
      clone.lastFsl = Number((clone.lastBedLevel + clone.lastFsd).toFixed(2));
      clone.isLastBedLevelAuto = true;
      clone.isLastFslAuto = true;
      clone.lastSideSlope = isCanal ? 1.5 : 2.0;
      clone.lastFreeBoard = isCanal ? 2.5 : 1.5;
      clone.lastBankWidth = isCanal ? "30/25" : "25/20";
      if (isCanal) {
        clone.lastLaceyF = 1.0;
        clone.lastBankLevel = Number((clone.lastFsl + clone.lastFreeBoard).toFixed(2));
      }
    }
    return clone;
  });

  const stampConfig = createDefaultStampConfig(category);

  return {
    category,
    title: stampConfig.stampFields.drawing,
    channelType: isCanal
      ? isRevised
        ? "Revised Trapezoidal Channel of Main Canal"
        : "Trapezoidal Channel of Main Canal"
      : isRevised
        ? "Revised Trapezoidal Channel of Main Drain"
        : "Trapezoidal Channel of Main Drain",
    manningN: isCanal ? 0.022 : 0.03,
    sheetData: data,
    stampConfig,
  };
}

export interface DrawingColumnDef {
  text: string;
  key: keyof DrawingRow;
  type: "text" | "number" | "datalist";
  step?: string;
  autoKey?: keyof DrawingRow;
  minWidth: string;
}

export function getDrawingColumns(
  category: DrawingCategory,
  activeSubTab: "last" | "proposed"
): DrawingColumnDef[] {
  const isRevised = category.includes("revised");
  const isCanal = category.includes("canal");

  if (isCanal) {
    if (!isRevised) {
      return [
        { text: "Name of Structure", key: "name", type: "datalist", minWidth: "140px" },
        { text: "RD (ft)", key: "rd", type: "text", minWidth: "95px" },
        { text: "NSL (ft)", key: "nsl", type: "number", step: "0.01", minWidth: "85px" },
        { text: "Discharge Q (cfs)", key: "q", type: "number", step: "0.1", minWidth: "105px" },
        { text: "Water Level (ft)", key: "fsl", type: "number", step: "0.01", autoKey: "isFslAuto", minWidth: "105px" },
        { text: "Bed Level (ft)", key: "bedLevel", type: "number", step: "0.01", autoKey: "isBedLevelAuto", minWidth: "100px" },
        { text: "Bed Width (ft)", key: "bedWidth", type: "number", step: "0.1", minWidth: "95px" },
        { text: "FSD (ft)", key: "fsd", type: "number", step: "0.01", minWidth: "80px" },
        { text: "Slope", key: "slope", type: "number", step: "0.000001", minWidth: "100px" },
        { text: "LACEY 'f'", key: "laceyF", type: "number", step: "0.01", minWidth: "80px" },
        { text: "Free Board (ft)", key: "freeBoard", type: "number", step: "0.1", minWidth: "95px" },
        { text: "Side Slope", key: "sideSlope", type: "number", step: "0.1", minWidth: "80px" },
        { text: "Bank Width", key: "bankWidth", type: "text", minWidth: "90px" },
        { text: "Bank Level (ft)", key: "bankLevel", type: "number", step: "0.01", minWidth: "100px" },
      ];
    }
    if (activeSubTab === "last") {
      return [
        { text: "Name of Structure", key: "name", type: "datalist", minWidth: "140px" },
        { text: "RD (ft)", key: "rd", type: "text", minWidth: "95px" },
        { text: "NSL (ft)", key: "nsl", type: "number", step: "0.01", minWidth: "85px" },
        { text: "Last Q (cfs)", key: "lastQ", type: "number", step: "0.1", minWidth: "95px" },
        { text: "Last FSL (ft)", key: "lastFsl", type: "number", step: "0.01", autoKey: "isLastFslAuto", minWidth: "100px" },
        { text: "Last Bed Lvl (ft)", key: "lastBedLevel", type: "number", step: "0.01", autoKey: "isLastBedLevelAuto", minWidth: "105px" },
        { text: "Last Bed W (ft)", key: "lastBedWidth", type: "number", step: "0.1", minWidth: "95px" },
        { text: "Last FSD (ft)", key: "lastFsd", type: "number", step: "0.01", minWidth: "90px" },
        { text: "Last Slope", key: "lastSlope", type: "number", step: "0.000001", minWidth: "100px" },
        { text: "LACEY 'f'", key: "lastLaceyF", type: "number", step: "0.01", minWidth: "80px" },
        { text: "Free Board (ft)", key: "lastFreeBoard", type: "number", step: "0.1", minWidth: "95px" },
        { text: "Side Slope", key: "lastSideSlope", type: "number", step: "0.1", minWidth: "80px" },
        { text: "Bank Width", key: "lastBankWidth", type: "text", minWidth: "90px" },
        { text: "Bank Level (ft)", key: "lastBankLevel", type: "number", step: "0.01", minWidth: "100px" },
      ];
    }
    return [
      { text: "Prop. Q (cfs)", key: "q", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Prop. FSL (ft)", key: "fsl", type: "number", step: "0.01", autoKey: "isFslAuto", minWidth: "100px" },
      { text: "Prop. Bed Lvl (ft)", key: "bedLevel", type: "number", step: "0.01", autoKey: "isBedLevelAuto", minWidth: "105px" },
      { text: "Prop. Bed W (ft)", key: "bedWidth", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Prop. FSD (ft)", key: "fsd", type: "number", step: "0.01", minWidth: "90px" },
      { text: "Prop. Slope", key: "slope", type: "number", step: "0.000001", minWidth: "100px" },
      { text: "LACEY 'f'", key: "laceyF", type: "number", step: "0.01", minWidth: "80px" },
      { text: "Free Board (ft)", key: "freeBoard", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Side Slope", key: "sideSlope", type: "number", step: "0.1", minWidth: "80px" },
      { text: "Bank Width", key: "bankWidth", type: "text", minWidth: "90px" },
      { text: "Bank Level (ft)", key: "bankLevel", type: "number", step: "0.01", minWidth: "100px" },
    ];
  }

  // Drain columns
  if (!isRevised) {
    return [
      { text: "Name of Structure", key: "name", type: "datalist", minWidth: "140px" },
      { text: "RD (ft)", key: "rd", type: "text", minWidth: "95px" },
      { text: "NSL (ft)", key: "nsl", type: "number", step: "0.01", minWidth: "85px" },
      { text: "Discharge Q (cfs)", key: "q", type: "number", step: "0.1", minWidth: "105px" },
      { text: "Water Level (ft)", key: "fsl", type: "number", step: "0.01", autoKey: "isFslAuto", minWidth: "105px" },
      { text: "Bed Level (ft)", key: "bedLevel", type: "number", step: "0.01", autoKey: "isBedLevelAuto", minWidth: "100px" },
      { text: "Bed Width (ft)", key: "bedWidth", type: "number", step: "0.1", minWidth: "95px" },
      { text: "FSD (ft)", key: "fsd", type: "number", step: "0.01", minWidth: "80px" },
      { text: "Slope", key: "slope", type: "number", step: "0.000001", minWidth: "100px" },
      { text: "Free Board (ft)", key: "freeBoard", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Side Slope", key: "sideSlope", type: "number", step: "0.1", minWidth: "80px" },
      { text: "Bank Width L/R", key: "bankWidth", type: "text", minWidth: "95px" },
      { text: "Bank Level (ft)", key: "bankLevel", type: "number", step: "0.01", minWidth: "100px" },
    ];
  }
  if (activeSubTab === "last") {
    return [
      { text: "Name of Structure", key: "name", type: "datalist", minWidth: "140px" },
      { text: "RD (ft)", key: "rd", type: "text", minWidth: "95px" },
      { text: "NSL (ft)", key: "nsl", type: "number", step: "0.01", minWidth: "85px" },
      { text: "Last Q (cfs)", key: "lastQ", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Last FSL (ft)", key: "lastFsl", type: "number", step: "0.01", autoKey: "isLastFslAuto", minWidth: "100px" },
      { text: "Last Bed Lvl (ft)", key: "lastBedLevel", type: "number", step: "0.01", autoKey: "isLastBedLevelAuto", minWidth: "105px" },
      { text: "Last Bed W (ft)", key: "lastBedWidth", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Last FSD (ft)", key: "lastFsd", type: "number", step: "0.01", minWidth: "90px" },
      { text: "Last Slope", key: "lastSlope", type: "number", step: "0.000001", minWidth: "100px" },
      { text: "Free Board (ft)", key: "lastFreeBoard", type: "number", step: "0.1", minWidth: "95px" },
      { text: "Side Slope", key: "lastSideSlope", type: "number", step: "0.1", minWidth: "80px" },
      { text: "Bank Width L/R", key: "lastBankWidth", type: "text", minWidth: "95px" },
    ];
  }
  return [
    { text: "Prop. Q (cfs)", key: "q", type: "number", step: "0.1", minWidth: "95px" },
    { text: "Prop. FSL (ft)", key: "fsl", type: "number", step: "0.01", autoKey: "isFslAuto", minWidth: "100px" },
    { text: "Prop. Bed Lvl (ft)", key: "bedLevel", type: "number", step: "0.01", autoKey: "isBedLevelAuto", minWidth: "105px" },
    { text: "Prop. Bed W (ft)", key: "bedWidth", type: "number", step: "0.1", minWidth: "95px" },
    { text: "Prop. FSD (ft)", key: "fsd", type: "number", step: "0.01", minWidth: "90px" },
    { text: "Prop. Slope", key: "slope", type: "number", step: "0.000001", minWidth: "100px" },
    { text: "Free Board (ft)", key: "freeBoard", type: "number", step: "0.1", minWidth: "95px" },
    { text: "Side Slope", key: "sideSlope", type: "number", step: "0.1", minWidth: "80px" },
    { text: "Bank Width L/R", key: "bankWidth", type: "text", minWidth: "95px" },
    { text: "Bank Level (ft)", key: "bankLevel", type: "number", step: "0.01", minWidth: "100px" },
  ];
}
