import {
  calculateVelocityAtRow,
  formatRD,
  parseRD,
} from "@/lib/hydraulics";
import type {
  DrawingCategory,
  DrawingRow,
  StampBox,
  StampConfig,
} from "@/types/l-section";

export interface CadThemeColors {
  isDark: boolean;
  stroke: string;
  text: string;
  textBlue: string;
  textPurple: string;
  mask: string;
  curveRed: string;
  curveBlue: string;
  greenGrid: string;
}

export function getCadThemeColors(cadTheme: "light" | "dark"): CadThemeColors {
  const isDark = cadTheme === "dark";
  return {
    isDark,
    stroke: isDark ? "#cbd5e1" : "#000000",
    text: isDark ? "#cbd5e1" : "#000000",
    textBlue: isDark ? "#38bdf8" : "#005b9f",
    textPurple: isDark ? "#c084fc" : "#7e22ce",
    mask: isDark ? "#0f172a" : "#ffffff",
    curveRed: isDark ? "#f87171" : "#b91c1c",
    curveBlue: isDark ? "#38bdf8" : "#0288d1",
    greenGrid: isDark ? "#22c55e" : "#00b800",
  };
}

export function getTotalCadPages(sheetData: DrawingRow[]): number {
  if (sheetData.length === 0) return 1;
  const maxRd = Math.max(...sheetData.map((r) => parseRD(r.rd)));
  return Math.max(1, Math.ceil(maxRd / 10000));
}

function escapeXml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number): string[] {
  if (!text) return [""];
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  words.forEach((word) => {
    if ((currentLine + word).length > maxChars) {
      if (currentLine.trim()) lines.push(currentLine.trim());
      currentLine = word + " ";
    } else {
      currentLine += word + " ";
    }
  });
  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines.length ? lines : [""];
}

function defaultPunjabLogoMarkup(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x}, ${y}) scale(${scale})">
    <circle cx="25" cy="25" r="24" fill="#e8f5e9" stroke="#2e7d32" stroke-width="1.5" />
    <circle cx="25" cy="25" r="18" fill="none" stroke="#2e7d32" stroke-width="0.75" />
    <path d="M 22 17 A 8 8 0 1 0 32 29 A 6 6 0 1 1 22 17 Z" fill="#2e7d32" />
    <polygon points="29,19 31,21 34,20 32,22 33,25 30,23 28,25 29,22 27,20 29,20" fill="#2e7d32" />
    <path d="M 10 38 Q 25 44 40 38 Q 37 45 25 45 Q 13 45 10 38 Z" fill="#1b5e20" />
  </g>`;
}

function defaultConsultantLogoMarkup(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x}, ${y}) scale(${scale})">
    <circle cx="25" cy="25" r="24" fill="#e0f2fe" stroke="#0288d1" stroke-width="1.5" />
    <polygon points="25,9 38,19 32,38 18,38 12,19" fill="none" stroke="#0288d1" stroke-width="1.25" />
    <polygon points="25,16 33,23 30,34 20,34 17,23" fill="#0288d1" />
    <polygon points="25,21 27,25 31,25 28,27 29,31 25,29 21,31 22,27 19,25 23,25" fill="#ffffff" />
  </g>`;
}

function renderCenteredText(
  x: number,
  y: number,
  text: string,
  size: number,
  isBold: boolean,
  color: string,
  fontFamily: string,
  maxWidth?: number
): string {
  const safe = escapeXml(text);
  const weight = isBold ? "700" : "400";
  let lengthAttr = "";
  if (maxWidth && maxWidth > 10) {
    const approx = text.length * size * 0.55;
    if (approx > maxWidth) {
      lengthAttr = ` textLength="${maxWidth}" lengthAdjust="spacingAndGlyphs"`;
    }
  }
  return `<text x="${x}" y="${y}" font-family="${escapeXml(fontFamily)}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="middle"${lengthAttr}>${safe}</text>`;
}

function renderLabelText(
  x: number,
  y: number,
  text: string,
  size: number,
  isBold: boolean,
  color: string,
  fontFamily: string,
  maxWidth?: number
): string {
  let lengthAttr = "";
  if (maxWidth && maxWidth > 10) {
    const approx = text.length * size * 0.55;
    if (approx > maxWidth) {
      lengthAttr = ` textLength="${maxWidth}" lengthAdjust="spacingAndGlyphs"`;
    }
  }
  return `<text x="${x}" y="${y}" font-family="${escapeXml(fontFamily)}" font-size="${size}" font-weight="${isBold ? "700" : "400"}" fill="${color}"${lengthAttr}>${escapeXml(text)}</text>`;
}

export function getFullPreviewStampScale(
  svgW: number,
  fullPreview = false
): number {
  if (!fullPreview) return 1;
  return Math.min(2.5, Math.max(1.45, svgW / 1800));
}

export function getCadSheetDimensions(
  sheetData: DrawingRow[],
  fullPreview = false
): { svgW: number; svgH: number } {
  if (!fullPreview || sheetData.length === 0) {
    return { svgW: 1400, svgH: 1000 };
  }
  const rds = sheetData.map((r) => parseRD(r.rd));
  const minRD = Math.min(...rds);
  const maxRD = Math.max(...rds);
  const spanRD = Math.max(1000, maxRD - minRD);
  const plotW = Math.max(
    1185,
    Math.ceil((spanRD / 10000) * 1185),
    sheetData.length * 32
  );
  const svgW = 200 + plotW + 15;
  const stampScale = getFullPreviewStampScale(svgW, true);
  const extraStampH = Math.round(108 * stampScale) - 108;
  return { svgW, svgH: 1000 + extraStampH };
}

function buildTitleBlockMarkup(
  stampConfig: StampConfig,
  colors: CadThemeColors,
  rdStart: number,
  rdEnd: number,
  absMaxRD: number,
  yStart: number,
  stampH: number,
  svgW = 1400,
  stampScale = 1
): string {
  const { stampFields, stampLayout, fieldStyles, logoLeftBase64, logoRightBase64 } =
    stampConfig;
  const defaultFont = "Arial, Helvetica, sans-serif";
  const enabledBoxes = stampLayout.filter((b) => b.enabled);
  const out: string[] = [];
  let currentX = 15;

  const totalOrigW = enabledBoxes.reduce((sum, b) => sum + (b.width || 200), 0);
  const targetW = svgW - 30;
  const widthScale = svgW > 1400 && totalOrigW > 0 ? targetW / totalOrigW : 1;
  const logoScale = Math.min(2.2, stampScale);

  enabledBoxes.forEach((rawBox: StampBox, boxIndex: number) => {
    const scaledWidth =
      widthScale === 1
        ? rawBox.width
        : boxIndex === enabledBoxes.length - 1
          ? Math.max(80, Math.round(svgW - 15 - currentX))
          : Math.round(rawBox.width * widthScale);
    const box = { ...rawBox, width: scaledWidth };
    const boxH = Math.round(Math.min(box.height || 108, 108) * stampScale) || stampH;
    const boxFont = box.fontFamily || defaultFont;
    const baseFs = box.fontSize || 10;
    const boxFs = Math.round(baseFs * stampScale * 10) / 10;

    out.push(
      `<rect x="${currentX}" y="${yStart}" width="${box.width}" height="${boxH}" fill="none" stroke="${colors.stroke}" stroke-width="${stampScale > 1 ? 1.75 : 1.25}" />`
    );

    if (box.type === "govt") {
      const logoSize = Math.round(50 * logoScale);
      const logoX = currentX + Math.round(10 * logoScale);
      const logoY = yStart + Math.round((boxH - logoSize) / 2);
      const textPadLeft = Math.round(16 * logoScale) + logoSize;
      const govtLogo = box.logoBase64 ?? logoLeftBase64;
      if (govtLogo) {
        out.push(
          `<image x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" href="${govtLogo}" />`
        );
      } else {
        out.push(defaultPunjabLogoMarkup(logoX, logoY, logoScale));
      }

      const govtStr = (box.textValue || stampFields.govt || "")
        .trim()
        .toUpperCase();
      let govtLine1 = "GOVERNMENT OF PUNJAB";
      let govtLine2 = "IRRIGATION DEPARTMENT";
      if (govtStr.includes("IRRIGATION")) {
        const idx = govtStr.indexOf("IRRIGATION");
        govtLine1 = govtStr.substring(0, idx).trim();
        govtLine2 = govtStr.substring(idx).trim();
      } else if (govtStr.length > 22) {
        govtLine1 = govtStr.substring(0, 22);
        govtLine2 = govtStr.substring(22);
      } else {
        govtLine1 = govtStr;
        govtLine2 = "";
      }

      const textCenterX = currentX + textPadLeft + (box.width - textPadLeft) / 2;
      out.push(
        renderCenteredText(
          textCenterX,
          yStart + Math.round(boxH * 0.43),
          govtLine1,
          boxFs,
          true,
          colors.text,
          boxFont,
          box.width - textPadLeft - 10
        )
      );
      if (govtLine2) {
        out.push(
          renderCenteredText(
            textCenterX,
            yStart + Math.round(boxH * 0.62),
            govtLine2,
            boxFs,
            true,
            colors.text,
            boxFont,
            box.width - textPadLeft - 10
          )
        );
      }
    } else if (box.type === "consultant") {
      const logoSize = Math.round(50 * logoScale);
      const logoX = currentX + Math.round(10 * logoScale);
      const logoY = yStart + Math.round((boxH - logoSize) / 2);
      const textPadLeft = Math.round(16 * logoScale) + logoSize;
      const consLogo = box.logoBase64 ?? logoRightBase64;
      if (consLogo) {
        out.push(
          `<image x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" href="${consLogo}" />`
        );
      } else {
        out.push(defaultConsultantLogoMarkup(logoX, logoY, logoScale));
      }
      const textCenterX = currentX + textPadLeft + (box.width - textPadLeft) / 2;
      const consultantStr = (box.textValue || stampFields.consultant || "")
        .trim()
        .toUpperCase();
      out.push(
        renderCenteredText(
          textCenterX,
          yStart + Math.round(boxH * 0.54),
          consultantStr,
          boxFs,
          true,
          colors.text,
          boxFont,
          box.width - textPadLeft - 10
        )
      );
    } else if (box.type === "scheme") {
      const halfH = Math.round(boxH / 2);
      const hasLogo = Boolean(box.logoBase64);
      const logoSize = Math.round(44 * logoScale);
      const logoPad = Math.round(14 * logoScale) + logoSize;
      const contentX = hasLogo ? currentX + logoPad : currentX;
      const contentW = hasLogo ? box.width - logoPad : box.width;
      if (box.logoBase64) {
        out.push(
          `<image x="${currentX + Math.round(8 * logoScale)}" y="${yStart + Math.round((boxH - logoSize) / 2)}" width="${logoSize}" height="${logoSize}" href="${box.logoBase64}" />`
        );
      }
      const schemeLines = wrapText(
        box.textValue || stampFields.scheme || "",
        Math.max(14, Math.floor(contentW / (boxFs * 0.58)))
      );
      let textY = yStart + Math.round(boxH * 0.18);
      schemeLines.slice(0, 3).forEach((line) => {
        out.push(
          renderCenteredText(
            contentX + contentW / 2,
            textY,
            line,
            boxFs,
            false,
            colors.textBlue,
            boxFont,
            contentW - 14
          )
        );
        textY += boxFs + Math.round(4 * stampScale);
      });

      out.push(
        `<line x1="${contentX}" y1="${yStart + halfH}" x2="${currentX + box.width}" y2="${yStart + halfH}" stroke="${colors.stroke}" stroke-width="1" />`
      );

      const subtitleLines = wrapText(
        box.textValue2 || stampFields.subtitle || "",
        Math.max(14, Math.floor(contentW / (boxFs * 0.58)))
      );
      textY = yStart + halfH + Math.round(boxH * 0.17);
      subtitleLines.slice(0, 2).forEach((line) => {
        out.push(
          renderCenteredText(
            contentX + contentW / 2,
            textY,
            line,
            boxFs + Math.round(0.5 * stampScale * 10) / 10,
            true,
            colors.textBlue,
            boxFont,
            contentW - 14
          )
        );
        textY += boxFs + Math.round(5 * stampScale);
      });
    } else if (box.type === "credits") {
      const hasLogo = Boolean(box.logoBase64);
      const logoSize = Math.round(42 * logoScale);
      const logoPad = Math.round(12 * logoScale) + logoSize;
      const tableX = hasLogo ? currentX + logoPad : currentX;
      const tableW = hasLogo ? box.width - logoPad : box.width;
      if (box.logoBase64) {
        out.push(
          `<image x="${currentX + Math.round(6 * logoScale)}" y="${yStart + Math.round((boxH - logoSize) / 2)}" width="${logoSize}" height="${logoSize}" href="${box.logoBase64}" />`,
          `<line x1="${tableX}" y1="${yStart}" x2="${tableX}" y2="${yStart + boxH}" stroke="${colors.stroke}" stroke-width="1" />`
        );
      }
      const rowH = Math.round(boxH / 3);
      for (let i = 1; i <= 2; i += 1) {
        out.push(
          `<line x1="${tableX}" y1="${yStart + i * rowH}" x2="${currentX + box.width}" y2="${yStart + i * rowH}" stroke="${colors.stroke}" stroke-width="1" />`
        );
      }
      const colDiv = Math.floor(tableW * 0.36);
      out.push(
        `<line x1="${tableX + colDiv}" y1="${yStart}" x2="${tableX + colDiv}" y2="${yStart + boxH}" stroke="${colors.stroke}" stroke-width="1" />`
      );

      const credits = [
        { label: "DRAWN", val: stampFields.drawn, fieldId: "drawn" },
        { label: "CHECKED", val: stampFields.checked, fieldId: "checked" },
        { label: "APPROVED", val: stampFields.approved, fieldId: "approved" },
      ];
      credits.forEach((cred, i) => {
        const cy = yStart + i * rowH + Math.round(rowH * 0.56);
        const st = fieldStyles[cred.fieldId] || {};
        const labelFs = Math.round((baseFs - 1) * stampScale * 10) / 10;
        const valFs = Math.round((st.size || baseFs) * stampScale * 10) / 10;
        out.push(
          renderLabelText(
            tableX + Math.round(5 * stampScale),
            cy,
            cred.label,
            labelFs,
            true,
            colors.text,
            boxFont,
            colDiv - 10
          )
        );
        out.push(
          renderLabelText(
            tableX + colDiv + Math.round(8 * stampScale),
            cy,
            cred.val || "",
            valFs,
            true,
            st.color || colors.text,
            st.font || boxFont,
            tableW - colDiv - 14
          )
        );
      });
    } else if (box.type === "drawing") {
      const currentPageRDStartStr = formatRD(rdStart);
      const currentPageRDEndStr = formatRD(Math.min(rdEnd, absMaxRD));
      const dwgStr = (box.textValue || stampFields.drawing || "")
        .trim()
        .toUpperCase();
      const pageDwgTitleLine1 = dwgStr.includes("RD")
        ? dwgStr.replace(/RD.*/i, "").replace(/AT.*/i, "").trim()
        : dwgStr;
      const pageDwgTitleLine2 = `RD ${currentPageRDStartStr} TO ${currentPageRDEndStr}`;

      const hasLogo = Boolean(box.logoBase64);
      const logoSize = Math.round(36 * logoScale);
      const logoPad = Math.round(10 * logoScale) + logoSize;
      const topX = hasLogo ? currentX + logoPad : currentX;
      const topW = hasLogo ? box.width - logoPad : box.width;

      const titleY = yStart + Math.round(boxH * 0.29);
      const subtitleY = yStart + Math.round(boxH * 0.50);
      const divY = yStart + Math.round(boxH * 0.66);

      if (box.logoBase64) {
        out.push(
          `<image x="${currentX + Math.round(6 * logoScale)}" y="${yStart + Math.round((divY - yStart - logoSize) / 2)}" width="${logoSize}" height="${logoSize}" href="${box.logoBase64}" />`
        );
      }

      const subFs = Math.round(Math.max(8, baseFs - 2.5) * stampScale * 10) / 10;
      const metaLabelFs =
        Math.round(Math.max(7.5, baseFs - 2.5) * stampScale * 10) / 10;

      out.push(
        renderCenteredText(
          topX + topW / 2,
          titleY,
          pageDwgTitleLine1,
          boxFs,
          true,
          colors.text,
          boxFont,
          topW - 14
        )
      );
      out.push(
        renderCenteredText(
          topX + topW / 2,
          subtitleY,
          pageDwgTitleLine2,
          subFs,
          false,
          colors.textBlue,
          boxFont,
          topW - 14
        )
      );

      out.push(
        `<line x1="${currentX}" y1="${divY}" x2="${currentX + box.width}" y2="${divY}" stroke="${colors.stroke}" stroke-width="1" />`
      );
      out.push(
        `<line x1="${currentX + box.width / 2}" y1="${divY}" x2="${currentX + box.width / 2}" y2="${yStart + boxH}" stroke="${colors.stroke}" stroke-width="1" />`
      );

      const dateY = divY + Math.round((boxH - divY + yStart) * 0.36);
      const dateValY = divY + Math.round((boxH - divY + yStart) * 0.75);
      const dStyle = fieldStyles["date"] || {};
      const dwgStyle = fieldStyles["drawingNo"] || {};
      const dateValFs =
        Math.round((dStyle.size || Math.max(7, baseFs - 3.5)) * stampScale * 10) /
        10;
      const dwgValFs =
        Math.round(
          (dwgStyle.size || Math.max(7, baseFs - 3.5)) * stampScale * 10
        ) / 10;

      out.push(
        renderLabelText(
          currentX + Math.round(5 * stampScale),
          dateY,
          "DATE:",
          metaLabelFs,
          false,
          colors.text,
          boxFont,
          box.width / 2 - 10
        )
      );
      out.push(
        renderLabelText(
          currentX + Math.round(5 * stampScale),
          dateValY,
          stampFields.date || "",
          dateValFs,
          true,
          dStyle.color || colors.text,
          dStyle.font || boxFont,
          box.width / 2 - 10
        )
      );

      out.push(
        renderLabelText(
          currentX + box.width / 2 + Math.round(5 * stampScale),
          dateY,
          "DRAWING NO.",
          metaLabelFs,
          false,
          colors.text,
          boxFont,
          box.width / 2 - 10
        )
      );
      out.push(
        renderLabelText(
          currentX + box.width / 2 + Math.round(5 * stampScale),
          dateValY,
          stampFields.drawingNo || "",
          dwgValFs,
          true,
          dwgStyle.color || colors.textBlue,
          dwgStyle.font || boxFont,
          box.width / 2 - 10
        )
      );
    } else if (box.type === "custom") {
      const hasLogo = Boolean(box.logoBase64);
      const logoSize = Math.round(42 * logoScale);
      const logoPad = Math.round(12 * logoScale) + logoSize;
      const contentX = hasLogo ? currentX + logoPad : currentX;
      const contentW = hasLogo ? box.width - logoPad : box.width;
      if (box.logoBase64) {
        out.push(
          `<image x="${currentX + Math.round(6 * logoScale)}" y="${yStart + Math.round((boxH - logoSize) / 2)}" width="${logoSize}" height="${logoSize}" href="${box.logoBase64}" />`
        );
      }
      out.push(
        renderCenteredText(
          contentX + contentW / 2,
          yStart + Math.round(boxH / 2),
          box.textValue || "Custom Field",
          boxFs,
          true,
          colors.text,
          boxFont,
          contentW - 12
        )
      );
    }

    currentX += box.width;
  });

  return out.join("\n");
}

export interface GenerateCadSvgParams {
  sheetData: DrawingRow[];
  category: DrawingCategory;
  currentPage: number;
  manningN: number;
  cadTheme: "light" | "dark";
  stampConfig: StampConfig;
  fullPreview?: boolean;
  graphOnly?: boolean;
}

export function generateCadSvgInnerMarkup({
  sheetData,
  category,
  currentPage,
  manningN,
  cadTheme,
  stampConfig,
  fullPreview = false,
  graphOnly = false,
}: GenerateCadSvgParams): string {
  const colors = getCadThemeColors(cadTheme);
  const isRevised = category.includes("revised");
  const matrixYStart = isRevised ? 315 : 420;
  const dims = getCadSheetDimensions(sheetData, fullPreview);
  const svgW = dims.svgW;
  const svgH = graphOnly ? matrixYStart : dims.svgH;
  const elements: string[] = [];

  // Canvas background rect
  elements.push(
    `<rect x="0" y="0" width="${svgW}" height="${svgH}" fill="${colors.mask}" />`
  );

  // Outer Frame
  if (graphOnly) {
    elements.push(
      `<polyline points="15,${svgH} 15,15 ${svgW - 15},15 ${svgW - 15},${svgH}" fill="none" stroke="${colors.stroke}" stroke-width="2" />`
    );
  } else {
    elements.push(
      `<rect x="15" y="15" width="${svgW - 30}" height="${svgH - 30}" fill="none" stroke="${colors.stroke}" stroke-width="2.5" data-dxf-layer="Title_Block" />`
    );
  }

  const enabledStampBoxes = stampConfig.stampLayout.filter((b) => b.enabled);
  const stampScale = getFullPreviewStampScale(svgW, fullPreview);
  const baseMaxStampH =
    enabledStampBoxes.length > 0
      ? Math.max(...enabledStampBoxes.map((b) => Math.min(b.height || 108, 108)))
      : 108;
  const maxStampH = Math.round(baseMaxStampH * stampScale);
  const stampYStart = svgH - 15 - maxStampH;

  const absMinRD =
    sheetData.length > 0
      ? Math.min(...sheetData.map((r) => parseRD(r.rd)))
      : 0;
  const absMaxRD =
    sheetData.length > 0
      ? Math.max(...sheetData.map((r) => parseRD(r.rd)))
      : 0;
  const rdStart = fullPreview
    ? absMinRD
    : sheetData.length > 0
      ? currentPage * 10000
      : 0;
  const rdEnd = fullPreview
    ? absMaxRD
    : sheetData.length > 0
      ? (currentPage + 1) * 10000
      : 0;

  if (!graphOnly) {
    elements.push(
      `<line x1="15" y1="${stampYStart}" x2="${svgW - 15}" y2="${stampYStart}" stroke="${colors.stroke}" stroke-width="2" data-dxf-layer="Title_Block" />`
    );

    elements.push(
      `<g data-dxf-layer="Title_Block">${buildTitleBlockMarkup(
        stampConfig,
        colors,
        rdStart,
        rdEnd,
        absMaxRD,
        stampYStart,
        maxStampH,
        svgW,
        stampScale
      )}</g>`
    );
  }

  if (sheetData.length === 0) {
    return elements.join("\n");
  }

  const activeRows = fullPreview
    ? [...sheetData]
    : sheetData.filter((row, idx) => {
        const rd = parseRD(row.rd);
        if (rd > 0 && rd % 10000 === 0) {
          const hasNextSame =
            idx + 1 < sheetData.length &&
            parseRD(sheetData[idx + 1].rd) === rd;
          const hasPrevSame =
            idx - 1 >= 0 && parseRD(sheetData[idx - 1].rd) === rd;
          if (hasNextSame) return rdEnd === rd;
          if (hasPrevSame) return rdStart === rd;
        }
        return rd >= rdStart && rd <= rdEnd;
      });

  if (activeRows.length === 0) {
    return elements.join("\n");
  }

  const minRD = rdStart;
  const maxRD = rdEnd === rdStart ? rdEnd + 1000 : rdEnd;
  const isCanal = category.includes("canal");

  const elevs: number[] = [];
  activeRows.forEach((row) => {
    elevs.push(row.nsl);
    if (!isRevised || row.hasProposed) {
      elevs.push(row.fsl);
      elevs.push(row.bedLevel);
    }
    if (row.bankLevel && Number(row.bankLevel) > 0) {
      elevs.push(Number(row.bankLevel));
    }
  });

  const elevsSorted = elevs
    .filter((v) => Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b);
  let filteredElevs = elevsSorted;
  if (elevsSorted.length >= 4) {
    const q1 = elevsSorted[Math.floor(elevsSorted.length * 0.25)];
    const q3 = elevsSorted[Math.floor(elevsSorted.length * 0.75)];
    const iqr = q3 - q1;
    const filtered = elevsSorted.filter(
      (v) => v >= q1 - 3 * iqr && v <= q3 + 3 * iqr
    );
    if (filtered.length > 0) filteredElevs = filtered;
  }

  const minElev = filteredElevs.length > 0 ? Math.min(...filteredElevs) : 240;
  const maxElev = filteredElevs.length > 0 ? Math.max(...filteredElevs) : 260;

  let paddingElev = (maxElev - minElev) * 0.15;
  if (paddingElev < 2.0) paddingElev = 2.0;

  let yMin = Math.floor(minElev - paddingElev);
  let yMax = Math.ceil(maxElev + paddingElev);
  if (yMin === yMax) {
    yMin -= 5;
    yMax += 5;
  }

  const xStart = 200;
  const xEnd = svgW - 15;
  const graphYTop = isRevised ? 140 : 170;
  const graphYBottom = isRevised ? 300 : 400;

  const getX = (rdVal: string | number) => {
    const numericRD = parseRD(rdVal);
    const ratio = (numericRD - minRD) / (maxRD - minRD);
    return xStart + ratio * (xEnd - xStart);
  };

  const getY = (elevVal: number) => {
    const ratio = (elevVal - yMin) / (yMax - yMin);
    return graphYBottom - ratio * (graphYBottom - graphYTop);
  };

  // Profile Box + Extensions
  elements.push(
    `<rect x="${xStart}" y="${graphYTop}" width="${xEnd - xStart}" height="${graphYBottom - graphYTop}" fill="none" stroke="${colors.greenGrid}" stroke-width="1.5" data-dxf-layer="Grid" />`,
    `<line x1="${xStart}" y1="15" x2="${xStart}" y2="${graphYTop}" stroke="${colors.greenGrid}" stroke-width="1.5" data-dxf-layer="Grid" />`,
    `<line x1="${xEnd}" y1="15" x2="${xEnd}" y2="${graphYTop}" stroke="${colors.greenGrid}" stroke-width="1.5" data-dxf-layer="Grid" />`
  );

  const elevRange = yMax - yMin;
  let tickInterval = 5;
  if (elevRange <= 10) tickInterval = 1;
  else if (elevRange <= 25) tickInterval = 2;
  else if (elevRange <= 100) tickInterval = 5;
  else tickInterval = 10;

  const minorTickInterval = tickInterval / 2;
  const firstTick = Math.ceil(yMin / minorTickInterval) * minorTickInterval;
  for (let t = firstTick; t <= yMax; t += minorTickInterval) {
    const yVal = getY(t);
    if (yVal < graphYTop || yVal > graphYBottom) continue;
    const isMajor =
      Math.abs(t % tickInterval) < 0.001 ||
      Math.abs((t % tickInterval) - tickInterval) < 0.001;

    elements.push(
      `<line x1="${xStart - 5}" y1="${yVal}" x2="${xStart}" y2="${yVal}" stroke="${colors.stroke}" stroke-width="1" data-dxf-layer="Grid" />`
    );

    if (isMajor) {
      elements.push(
        `<text x="${xStart - 10}" y="${yVal + 4}" text-anchor="end" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="9.5" font-weight="700" fill="${colors.text}" data-dxf-layer="Text">${t.toFixed(2)}</text>`
      );
    }
  }

  // Curves
  const nslPoints: string[] = [];
  const fslPoints: string[] = [];
  const bedPoints: string[] = [];

  activeRows.forEach((row) => {
    const x = getX(row.rd);
    nslPoints.push(`${x},${getY(row.nsl)}`);
    if (!isRevised || row.hasProposed) {
      fslPoints.push(`${x},${getY(row.fsl)}`);
      bedPoints.push(`${x},${getY(row.bedLevel)}`);
    }
  });

  const plotProposed = !isRevised || activeRows.some((r) => r.hasProposed);

  elements.push(
    `<polyline points="${nslPoints.join(" ")}" fill="none" stroke="${colors.curveRed}" stroke-dasharray="6,4" stroke-width="2" data-dxf-layer="NSL" />`
  );
  if (plotProposed && fslPoints.length > 0) {
    elements.push(
      `<polyline points="${fslPoints.join(" ")}" fill="none" stroke="${colors.curveBlue}" stroke-dasharray="12,4,2,4" stroke-width="2" data-dxf-layer="Proposed_FSL" />`
    );
  }
  if (plotProposed && bedPoints.length > 0) {
    elements.push(
      `<polyline points="${bedPoints.join(" ")}" fill="none" stroke="${colors.curveRed}" stroke-width="3.5" data-dxf-layer="Proposed_Bed" />`
    );
  }

  // Staggered Structures
  const lastXAtLevel: number[] = [];
  activeRows.forEach((row) => {
    if (row.name !== "NONE" && row.name.trim() !== "") {
      const x = getX(row.rd);
      const yBL = plotProposed ? getY(row.bedLevel) : getY(row.nsl);
      let labelStr = row.name.trim();
      if (!labelStr.toUpperCase().includes("RD")) {
        labelStr = `${labelStr} AT RD ${row.rd}`;
      }
      const dy = labelStr.length * 3.6 * 0.707;
      let level = 0;
      while (true) {
        if (
          lastXAtLevel[level] === undefined ||
          x - lastXAtLevel[level] >= 80
        ) {
          lastXAtLevel[level] = x;
          break;
        }
        level += 1;
      }
      const labelEnd = 25 + level * 15;
      let yLabel = labelEnd + 6 + dy;
      if (yLabel > graphYTop - 15) yLabel = graphYTop - 15;

      elements.push(
        `<line x1="${x}" y1="${yLabel}" x2="${x}" y2="${yBL}" stroke="${colors.isDark ? "#64748b" : "#475569"}" stroke-width="0.75" stroke-dasharray="4,4" data-dxf-layer="Structures" />`,
        `<circle cx="${x}" cy="${yLabel}" r="3" fill="${colors.isDark ? "#ef4444" : "#d32f2f"}" data-dxf-layer="Structures" />`,
        `<text x="${x}" y="${yLabel - 6}" transform="rotate(-45, ${x}, ${yLabel - 6})" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="6.0" font-weight="700" fill="${colors.isDark ? "#cbd5e1" : "#1e293b"}" text-anchor="start" data-dxf-layer="Structures">${escapeXml(labelStr)}</text>`
      );
    }
  });

  // Left Vertical Legend
  const legendItems = [
    {
      text: "NSL (Natural Surface Level)",
      color: colors.curveRed,
      lineX: 95,
      dash: "6,4",
    },
    {
      text: "Full Capacity Level",
      color: colors.curveBlue,
      lineX: 120,
      dash: "12,4,2,4",
    },
    { text: "Bed Level", color: colors.curveRed, lineX: 145, dash: "none" },
  ];

  legendItems.forEach((item) => {
    const textY = graphYTop + Math.round((graphYBottom - graphYTop) * 0.55);
    const lineY1 = textY + 8;
    const lineY2 = lineY1 + 30;
    const dashAttr =
      item.dash !== "none" ? ` stroke-dasharray="${item.dash}"` : "";
    elements.push(
      `<line x1="${item.lineX}" y1="${lineY1}" x2="${item.lineX}" y2="${lineY2}" stroke="${item.color}" stroke-width="2"${dashAttr} data-dxf-layer="Text" />`,
      `<text x="${item.lineX}" y="${textY}" transform="rotate(-90, ${item.lineX}, ${textY})" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="10" font-weight="600" fill="${colors.text}" text-anchor="start" dominant-baseline="central" data-dxf-layer="Text">${escapeXml(item.text)}</text>`
    );
  });

  // Bottom Engineering Data Matrix
  if (graphOnly) {
    return elements.join("\n");
  }
  const secondRowLabel = isCanal
    ? "LACEY 'f', Free Board (ft)"
    : "Manning 'n', Free Board (ft)";
  const rowLabels = isRevised
    ? [
        "Bank Width (L/R) (ft)",
        secondRowLabel,
        "Side Slope %",
        "Bed Slope",
        "Velocity ft/sec",
        "Full Supply Depth (ft)",
        "Bed Width (ft)",
        "Designed Discharge",
        "Design Bank Top (ft)",
        "Full Capacity Level (ft)",
        "Bed Level (ft)",
        "Bed Slope",
        "Full Supply Depth (ft)",
        "Bed Width (ft)",
        "Designed Discharge",
        "Full Capacity Level (ft)",
        "Bed Level (ft)",
        "NSL (ft)",
        "RD (ft)",
      ]
    : [
        "Bank Width (L/R) (ft)",
        secondRowLabel,
        "Side Slope %",
        "Bed Slope",
        "Velocity ft/sec",
        "Full Supply Depth (ft)",
        "Bed Width (ft)",
        "Designed Discharge",
        "Bank Level (ft)",
        "Full Capacity Level (ft)",
        "Bed Level (ft)",
        "NSL (ft)",
        "RD (ft)",
      ];

  const rowHeights: number[] = [];
  const matrixRowHeight = isRevised ? 25 : 27;
  if (isRevised) {
    for (let i = 0; i < 19; i += 1) {
      if (i === 8 || i === 9 || i === 10 || i === 15 || i === 16) {
        rowHeights.push(37);
      } else if (i === 17 || i === 18) {
        rowHeights.push(32);
      } else {
        rowHeights.push(matrixRowHeight);
      }
    }
  } else {
    for (let i = 0; i < 13; i += 1) {
      if (i >= 8 && i <= 11) rowHeights.push(40);
      else rowHeights.push(matrixRowHeight);
    }
  }

  const matrixHeight = rowHeights.reduce((a, b) => a + b, 0);
  let cumulativeY = matrixYStart;
  const rowYCenters: number[] = [];
  rowHeights.forEach((h) => {
    rowYCenters.push(cumulativeY + h / 2);
    cumulativeY += h;
  });

  elements.push(
    `<rect x="15" y="${matrixYStart}" width="${svgW - 30}" height="${matrixHeight}" fill="none" stroke="${colors.greenGrid}" stroke-width="1.5" data-dxf-layer="Grid" />`,
    `<line x1="200" y1="${matrixYStart}" x2="200" y2="${matrixYStart + matrixHeight}" stroke="${colors.greenGrid}" stroke-width="1.5" data-dxf-layer="Grid" />`
  );

  if (isRevised) {
    const yEndLast =
      matrixYStart + rowHeights.slice(0, 17).reduce((a, b) => a + b, 0);
    const yProposedMid =
      matrixYStart + rowHeights.slice(0, 11).reduce((a, b) => a + b, 0) / 2;
    const yProposedEnd =
      matrixYStart + rowHeights.slice(0, 11).reduce((a, b) => a + b, 0);
    const yLastEnd =
      yProposedEnd + rowHeights.slice(11, 17).reduce((a, b) => a + b, 0);
    const yLastMid = (yProposedEnd + yLastEnd) / 2;

    elements.push(
      `<line x1="50" y1="${matrixYStart}" x2="50" y2="${yEndLast}" stroke="${colors.greenGrid}" stroke-width="1.5" data-dxf-layer="Grid" />`,
      `<text x="32.5" y="${yProposedMid}" transform="rotate(-90, 32.5, ${yProposedMid})" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="11" font-weight="bold" fill="${colors.curveRed}" text-anchor="middle" dominant-baseline="central" data-dxf-layer="Text">PROPOSED DESIGN</text>`,
      `<text x="32.5" y="${yLastMid}" transform="rotate(-90, 32.5, ${yLastMid})" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="11" font-weight="bold" fill="${colors.text}" text-anchor="middle" dominant-baseline="central" data-dxf-layer="Text">LAST DESIGN</text>`
    );
  }

  let currentY = matrixYStart;
  rowHeights.forEach((height, idx) => {
    let textX = 30;
    let textColor = colors.text;
    if (isRevised) {
      if (idx < 3) {
        textX = 55;
      } else if (idx < 11) {
        textX = 55;
        textColor = colors.curveRed;
      } else if (idx < 17) {
        textX = 55;
      } else {
        textX = 30;
      }
    }

    elements.push(
      `<text x="${textX}" y="${currentY + height / 2 + 4}" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="10" font-weight="700" fill="${textColor}" data-dxf-layer="Text">${escapeXml(rowLabels[idx])}</text>`
    );

    if (idx > 0) {
      let startX = 15;
      if (isRevised) {
        startX = idx === 11 || idx === 17 || idx === 18 ? 15 : 50;
      }
      elements.push(
        `<line x1="${startX}" y1="${currentY}" x2="${svgW - 15}" y2="${currentY}" stroke="${colors.greenGrid}" stroke-width="1.25" data-dxf-layer="Grid" />`
      );
    }
    currentY += height;
  });

  // Push-apart spring simulation for horizontal station label spacing
  const MIN_GAP = 22;
  const visualX = activeRows.map((row) => getX(row.rd));
  for (let iter = 0; iter < 50; iter += 1) {
    for (let i = 1; i < visualX.length; i += 1) {
      const dist = visualX[i] - visualX[i - 1];
      if (dist < MIN_GAP) {
        const overlap = MIN_GAP - dist;
        visualX[i - 1] -= overlap / 2;
        visualX[i] += overlap / 2;
      }
    }
    if (visualX[0] < 200) visualX[0] = 200;
    if (visualX[visualX.length - 1] > xEnd) visualX[visualX.length - 1] = xEnd;
  }

  const yBank = rowYCenters[8];
  const yFSL = rowYCenters[9];
  const yBL = rowYCenters[10];
  const yFSL_Last = isRevised ? rowYCenters[15] : 0;
  const yBL_Last = isRevised ? rowYCenters[16] : 0;
  const yNSL = isRevised ? rowYCenters[17] : rowYCenters[11];
  const yRD = isRevised ? rowYCenters[18] : rowYCenters[12];

  const rotatedText = (
    x: number,
    y: number,
    text: string,
    fill: string,
    layer: string
  ) =>
    `<text x="${x}" y="${y}" transform="rotate(-90, ${x}, ${y})" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="8.5" font-weight="700" fill="${fill}" text-anchor="middle" data-dxf-layer="${layer}">${escapeXml(text)}</text>`;

  activeRows.forEach((row, i) => {
    const xText = visualX[i];

    if (isRevised) {
      if (row.hasProposed) {
        elements.push(
          rotatedText(xText, yBank, Number(row.bankLevel || 0).toFixed(2), colors.curveRed, "Proposed_Bank"),
          rotatedText(xText, yFSL, Number(row.fsl || 0).toFixed(2), colors.curveRed, "Proposed_FSL"),
          rotatedText(xText, yBL, Number(row.bedLevel || 0).toFixed(2), colors.curveRed, "Proposed_Bed")
        );
      }
      if (row.hasLast) {
        elements.push(
          rotatedText(xText, yFSL_Last, Number(row.lastFsl || 0).toFixed(2), colors.text, "Last_Design"),
          rotatedText(xText, yBL_Last, Number(row.lastBedLevel || 0).toFixed(2), colors.text, "Last_Design")
        );
      }
    } else {
      elements.push(
        rotatedText(xText, yBank, Number(row.bankLevel || 0).toFixed(2), colors.textPurple, "Proposed_Bank"),
        rotatedText(xText, yFSL, Number(row.fsl || 0).toFixed(2), colors.curveBlue, "Proposed_FSL"),
        rotatedText(xText, yBL, Number(row.bedLevel || 0).toFixed(2), colors.curveRed, "Proposed_Bed")
      );
    }

    elements.push(
      rotatedText(xText, yNSL, Number(row.nsl || 0).toFixed(2), colors.text, "NSL"),
      rotatedText(xText, yRD - 4, row.rd, colors.text, "Text")
    );
  });

  // Upper Dimension Spans
  const formatSideSlope = (v: number | undefined) => {
    const num = Number(v || 0);
    if (!isCanal) return `${Math.round(num)}H:1V`;
    return `${Number.isInteger(num) ? num : parseFloat(num.toFixed(2))}H:1V`;
  };

  const getCanalLaceyFB = (r: DrawingRow, useLast: boolean) => {
    const fVal = Number(useLast ? r.lastLaceyF : r.laceyF);
    const fbVal = Number(useLast ? r.lastFreeBoard || 0 : r.freeBoard || 0);
    return `${(Number.isNaN(fVal) ? 1.0 : fVal).toFixed(2)} , ${fbVal.toFixed(2)}`;
  };

  interface SpanConfig {
    key: string;
    yCenter: number;
    color: string;
    valOf: (r: DrawingRow) => string;
  }

  const upperSpansConfigs: SpanConfig[] = isRevised
    ? [
        {
          key: "bankWidth",
          yCenter: rowYCenters[0],
          color: colors.text,
          valOf: (r) =>
            isCanal
              ? String(r.hasProposed || !r.hasLast ? r.bankWidth : r.lastBankWidth || "")
              : String(r.bankWidth || ""),
        },
        {
          key: "manningFreeboard",
          yCenter: rowYCenters[1],
          color: colors.text,
          valOf: (r) =>
            isCanal
              ? getCanalLaceyFB(r, !r.hasProposed && Boolean(r.hasLast))
              : `${manningN.toFixed(3)} , ${Number(r.freeBoard || 0).toFixed(2)}`,
        },
        {
          key: "sideSlope",
          yCenter: rowYCenters[2],
          color: colors.text,
          valOf: (r) =>
            formatSideSlope(
              isCanal && !r.hasProposed && r.hasLast ? r.lastSideSlope : r.sideSlope
            ),
        },
        {
          key: "slope",
          yCenter: rowYCenters[3],
          color: colors.curveRed,
          valOf: (r) => Number(r.slope || 0).toFixed(6),
        },
        {
          key: "velocity",
          yCenter: rowYCenters[4],
          color: colors.curveRed,
          valOf: (r) => calculateVelocityAtRow(r, manningN).toFixed(2),
        },
        {
          key: "fsd",
          yCenter: rowYCenters[5],
          color: colors.curveRed,
          valOf: (r) => Number(r.fsd || 0).toFixed(2),
        },
        {
          key: "bedWidth",
          yCenter: rowYCenters[6],
          color: colors.curveRed,
          valOf: (r) => Number(r.bedWidth || 0).toFixed(2),
        },
        {
          key: "q",
          yCenter: rowYCenters[7],
          color: colors.curveRed,
          valOf: (r) => Number(r.q || 0).toFixed(2),
        },
        {
          key: "lastSlope",
          yCenter: rowYCenters[11],
          color: colors.text,
          valOf: (r) => Number(r.lastSlope || 0.0003).toFixed(6),
        },
        {
          key: "lastFsd",
          yCenter: rowYCenters[12],
          color: colors.text,
          valOf: (r) => Number(r.lastFsd || 0).toFixed(2),
        },
        {
          key: "lastBedWidth",
          yCenter: rowYCenters[13],
          color: colors.text,
          valOf: (r) => Number(r.lastBedWidth || 0).toFixed(2),
        },
        {
          key: "lastQ",
          yCenter: rowYCenters[14],
          color: colors.text,
          valOf: (r) => Number(r.lastQ || 0).toFixed(2),
        },
      ]
    : [
        {
          key: "bankWidth",
          yCenter: rowYCenters[0],
          color: colors.text,
          valOf: (r) => String(r.bankWidth || ""),
        },
        {
          key: "manningFreeboard",
          yCenter: rowYCenters[1],
          color: colors.text,
          valOf: (r) =>
            isCanal
              ? getCanalLaceyFB(r, false)
              : `${manningN.toFixed(3)} , ${Number(r.freeBoard || 0).toFixed(2)}`,
        },
        {
          key: "sideSlope",
          yCenter: rowYCenters[2],
          color: colors.text,
          valOf: (r) => formatSideSlope(r.sideSlope),
        },
        {
          key: "slope",
          yCenter: rowYCenters[3],
          color: colors.text,
          valOf: (r) => Number(r.slope || 0).toFixed(6),
        },
        {
          key: "velocity",
          yCenter: rowYCenters[4],
          color: colors.text,
          valOf: (r) => calculateVelocityAtRow(r, manningN).toFixed(2),
        },
        {
          key: "fsd",
          yCenter: rowYCenters[5],
          color: colors.text,
          valOf: (r) => Number(r.fsd || 0).toFixed(2),
        },
        {
          key: "bedWidth",
          yCenter: rowYCenters[6],
          color: colors.text,
          valOf: (r) => Number(r.bedWidth || 0).toFixed(2),
        },
        {
          key: "q",
          yCenter: rowYCenters[7],
          color: colors.text,
          valOf: (r) => Number(r.q || 0).toFixed(2),
        },
      ];

  upperSpansConfigs.forEach((cfg) => {
    if (isRevised) {
      const showProposed = activeRows.some((row) => row.hasProposed);
      const showLast = activeRows.some((row) => row.hasLast);
      const sharedHeaderKeys = isCanal
        ? ["bankWidth", "manningFreeboard", "sideSlope"]
        : [];
      const proposedKeys = isCanal
        ? ["slope", "velocity", "fsd", "bedWidth", "q"]
        : [
            "bankWidth",
            "manningFreeboard",
            "sideSlope",
            "slope",
            "velocity",
            "fsd",
            "bedWidth",
            "q",
          ];
      const lastKeys = ["lastSlope", "lastFsd", "lastBedWidth", "lastQ"];
      if (sharedHeaderKeys.includes(cfg.key) && !showProposed && !showLast)
        return;
      if (proposedKeys.includes(cfg.key) && !showProposed) return;
      if (lastKeys.includes(cfg.key) && !showLast) return;
    }

    const startScanIdx =
      !fullPreview && currentPage > 0 && activeRows.length > 1 ? 1 : 0;
    const spans: Array<{ startIdx: number; endIdx: number; val: string }> = [];
    let currentVal = cfg.valOf(activeRows[startScanIdx]);
    let startIdx = startScanIdx;

    for (let i = startScanIdx + 1; i < activeRows.length; i += 1) {
      const v = cfg.valOf(activeRows[i]);
      if (v !== currentVal) {
        spans.push({ startIdx, endIdx: i - 1, val: currentVal });
        startIdx = i;
        currentVal = v;
      }
    }
    spans.push({ startIdx, endIdx: activeRows.length - 1, val: currentVal });

    spans.forEach((span) => {
      const xs =
        span.startIdx === startScanIdx
          ? xStart
          : (visualX[span.startIdx - 1] + visualX[span.startIdx]) / 2;
      const isAtPageBoundary =
        fullPreview || parseRD(activeRows[span.endIdx].rd) % 10000 === 0;
      const xe =
        span.endIdx === activeRows.length - 1
          ? isAtPageBoundary
            ? xEnd
            : visualX[span.endIdx]
          : (visualX[span.endIdx] + visualX[span.endIdx + 1]) / 2;
      const xm = (xs + xe) / 2;
      const y = cfg.yCenter;
      const dxfLayer = cfg.key.startsWith("last")
        ? "Last_Design"
        : "Proposed_Bed";

      const maskW = Math.max(40, span.val.length * 6.2 + 12);
      elements.push(
        `<line x1="${xs}" y1="${y}" x2="${xe}" y2="${y}" stroke="${colors.isDark ? "#94a3b8" : "#475569"}" stroke-width="1" data-dxf-layer="${dxfLayer}" />`,
        `<rect x="${xm - maskW / 2}" y="${y - 8}" width="${maskW}" height="16" fill="${colors.mask}" />`,
        `<text x="${xm}" y="${y + 3.5}" font-family="'Century Gothic', 'Segoe UI', Arial, sans-serif" font-size="9.5" font-weight="700" fill="${cfg.color}" text-anchor="middle" data-dxf-layer="${dxfLayer}">${escapeXml(span.val)}</text>`
      );
    });
  });

  // Vertical reach divider lines
  const drawReachDividers = (
    startRowIdx: number,
    endRowIdx: number,
    isLastGroup: boolean
  ) => {
    for (let i = 0; i < activeRows.length - 1; i += 1) {
      const r1 = activeRows[i];
      const r2 = activeRows[i + 1];
      const changed = isLastGroup
        ? r1.lastSlope !== r2.lastSlope ||
          r1.lastFsd !== r2.lastFsd ||
          r1.lastBedWidth !== r2.lastBedWidth ||
          r1.lastQ !== r2.lastQ
        : r1.slope !== r2.slope ||
          r1.fsd !== r2.fsd ||
          r1.bedWidth !== r2.bedWidth ||
          r1.q !== r2.q;

      if (changed) {
        const xBound = (visualX[i] + visualX[i + 1]) / 2;
        const yStartLine = rowYCenters[startRowIdx] - rowHeights[startRowIdx] / 2;
        const yEndLine = rowYCenters[endRowIdx] + rowHeights[endRowIdx] / 2;
        elements.push(
          `<line x1="${xBound}" y1="${yStartLine}" x2="${xBound}" y2="${yEndLine}" stroke="${colors.text}" stroke-width="1.25" data-dxf-layer="${isLastGroup ? "Last_Design" : "Proposed_Bed"}" />`
        );
      }
    }
  };

  if (isRevised) {
    if (activeRows.some((r) => r.hasProposed)) drawReachDividers(3, 7, false);
    if (activeRows.some((r) => r.hasLast)) drawReachDividers(11, 14, true);
  } else {
    drawReachDividers(3, 7, false);
  }

  return elements.join("\n");
}

export function buildFullStandaloneSvg(params: GenerateCadSvgParams): string {
  const isRevised = params.category.includes("revised");
  const dims = getCadSheetDimensions(
    params.sheetData,
    Boolean(params.fullPreview)
  );
  const svgW = dims.svgW;
  const svgH = params.graphOnly ? (isRevised ? 315 : 420) : dims.svgH;
  const inner = generateCadSvgInnerMarkup(params);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
${inner}
</svg>`;
}
