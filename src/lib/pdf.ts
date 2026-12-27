import type { CalPreviewRow, RdControlParameters } from "@/types/l-section";
import { CALCULATED_PREVIEW_COLUMNS } from "@/types/l-section";

export async function exportCalPreviewToPdf(params: {
  title: string;
  channelType: string;
  controls: RdControlParameters;
  calRows: CalPreviewRow[];
  paperSize?: "a4" | "legal";
}): Promise<void> {
  const { title, channelType, controls, calRows, paperSize = "a4" } = params;
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableMod.default;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: paperSize,
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(16, 32, 39);
  doc.text(`${title} (${channelType}) — L-Section Calculation Sheet`, 12, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(84, 110, 122);
  doc.text(
    `Begin RD: ${controls.begin_rd}   |   Finish RD: ${controls.finish_rd}   |   Interval: ${controls.interval} ft   |   Total Stations: ${calRows.length}`,
    12,
    18.5
  );

  const body = calRows.map((row) => [
    String(row.reach_no),
    String(row.rd),
    row.q_cusecs.toFixed(2),
    row.bed_level.toFixed(3),
    row.full_supply_level.toFixed(3),
    row.slope_per_1000ft.toFixed(4),
    row.bed_width.toFixed(2),
    row.fsd.toFixed(2),
    row.free_board.toFixed(2),
    row.bank_width,
    row.side_slope,
  ]);

  autoTable(doc, {
    startY: 22,
    head: [[...CALCULATED_PREVIEW_COLUMNS]],
    body,
    theme: "grid",
    margin: { left: 10, right: 10, top: 22, bottom: 12 },
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2,
      lineColor: [213, 223, 226],
      lineWidth: 0.2,
      textColor: [16, 32, 39],
      halign: "center",
      valign: "middle",
    },
    headStyles: {
      fillColor: [29, 43, 58],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
      valign: "middle",
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 14 },
      3: { halign: "center", cellWidth: 27 },
      4: { halign: "center", cellWidth: 27 },
    },
    didParseCell(data) {
      if (data.section === "body") {
        const sourceRow = calRows[data.row.index];
        if (sourceRow?.is_red_bold) {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor = [254, 242, 242];
        }
      }
    },
    didDrawPage() {
      const pageNumber = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Auto L-Section Studio • Punjab Irrigation Standard • Page ${pageNumber}`,
        pageWidth - 12,
        doc.internal.pageSize.getHeight() - 5,
        { align: "right" }
      );
    },
  });

  const safeSlug = (title || "L-Section")
    .replace(/[^a-z0-9-_]+/gi, "_")
    .replace(/^_+|_+$/g, "");
  doc.save(`${safeSlug}_Cal_Sheet.pdf`);
}

function renderSvgToPngDataUrl(
  svgString: string,
  svgW: number,
  svgH: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const scale =
      svgW > 12000 ? 12000 / svgW : Math.min(2, Math.max(1, 9000 / svgW));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(svgW * scale);
    canvas.height = Math.round(svgH * scale);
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
      reject(new Error("Failed to rasterize CAD SVG for PDF."));
    };
    img.src = url;
  });
}

export async function exportCadSheetsToPdf(params: {
  svgStrings: string[];
  svgW: number;
  svgH: number;
  title: string;
  fullPreview?: boolean;
}): Promise<void> {
  const { svgStrings, svgW, svgH, title, fullPreview = false } = params;
  if (svgStrings.length === 0) return;

  const { jsPDF } = await import("jspdf");
  const pageHmm = 297;
  const pageWmm = Math.max(420, Math.round((svgW / svgH) * pageHmm));

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [pageWmm, pageHmm],
  });

  for (let i = 0; i < svgStrings.length; i += 1) {
    if (i > 0) {
      doc.addPage([pageWmm, pageHmm], "landscape");
    }
    const pngDataUrl = await renderSvgToPngDataUrl(svgStrings[i], svgW, svgH);
    doc.addImage(pngDataUrl, "PNG", 0, 0, pageWmm, pageHmm, undefined, "FAST");
  }

  const safeSlug = (title || "L-Section")
    .replace(/[^a-z0-9-_]+/gi, "_")
    .replace(/^_+|_+$/g, "");
  doc.save(`${safeSlug}${fullPreview ? "_Plotter_Full" : "_CAD_Sheets"}.pdf`);
}
