import {
  generateCadSvgInnerMarkup,
  getCadSheetDimensions,
  getTotalCadPages,
  type GenerateCadSvgParams,
} from "@/lib/cad-svg";

interface DxfLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  layer: string;
}

interface DxfCircle {
  cx: number;
  cy: number;
  r: number;
  color: number;
  layer: string;
}

interface DxfText {
  x: number;
  y: number;
  text: string;
  height: number;
  rotation: number;
  anchor: string;
  color: number;
  layer: string;
}

export class DxfWriter {
  private lines: DxfLine[] = [];
  private circles: DxfCircle[] = [];
  private texts: DxfText[] = [];

  addLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    layer = "0"
  ) {
    this.lines.push({ x1, y1, x2, y2, color, layer });
  }

  addCircle(
    cx: number,
    cy: number,
    r: number,
    color: number,
    layer = "0"
  ) {
    this.circles.push({ cx, cy, r, color, layer });
  }

  addText(
    x: number,
    y: number,
    text: string,
    height: number,
    rotation: number,
    anchor: string,
    color: number,
    layer = "0"
  ) {
    this.texts.push({ x, y, text, height, rotation, anchor, color, layer });
  }

  stringify(): string {
    const out: string[] = [];

    out.push("  0", "SECTION", "  2", "HEADER", "  0", "ENDSEC");
    out.push("  0", "SECTION", "  2", "TABLES");
    out.push("  0", "TABLE", "  2", "LAYER", " 70", "    10");

    const layerDefs = [
      { name: "0", color: 7 },
      { name: "Grid", color: 3 },
      { name: "NSL", color: 1 },
      { name: "Proposed_Bed", color: 1 },
      { name: "Proposed_FSL", color: 5 },
      { name: "Proposed_Bank", color: 6 },
      { name: "Last_Design", color: 2 },
      { name: "Structures", color: 4 },
      { name: "Title_Block", color: 7 },
      { name: "Text", color: 7 },
    ];

    for (const l of layerDefs) {
      out.push(
        "  0",
        "LAYER",
        "  2",
        l.name,
        " 70",
        "     0",
        " 62",
        "     " + l.color,
        "  6",
        "CONTINUOUS"
      );
    }
    out.push("  0", "ENDTAB");

    out.push(
      "  0",
      "TABLE",
      "  2",
      "STYLE",
      " 70",
      "     1",
      "  0",
      "STYLE",
      "  2",
      "ARIAL_STYLE",
      " 70",
      "     0",
      " 40",
      "0.0",
      " 41",
      "0.7",
      " 50",
      "0.0",
      " 71",
      "     0",
      " 42",
      "0.2",
      "  3",
      "ARIAL.TTF",
      "  4",
      "",
      "  0",
      "ENDTAB",
      "  0",
      "ENDSEC"
    );

    out.push("  0", "SECTION", "  2", "ENTITIES");

    for (const l of this.lines) {
      out.push(
        "  0",
        "LINE",
        "  8",
        l.layer,
        " 62",
        "    " + l.color,
        " 10",
        l.x1.toFixed(4),
        " 20",
        l.y1.toFixed(4),
        " 30",
        "0.0",
        " 11",
        l.x2.toFixed(4),
        " 21",
        l.y2.toFixed(4),
        " 31",
        "0.0"
      );
    }

    for (const c of this.circles) {
      out.push(
        "  0",
        "CIRCLE",
        "  8",
        c.layer,
        " 62",
        "    " + c.color,
        " 10",
        c.cx.toFixed(4),
        " 20",
        c.cy.toFixed(4),
        " 30",
        "0.0",
        " 40",
        c.r.toFixed(4)
      );
    }

    for (const t of this.texts) {
      out.push(
        "  0",
        "TEXT",
        "  8",
        t.layer,
        "  7",
        "ARIAL_STYLE",
        " 62",
        "    " + t.color,
        " 10",
        t.x.toFixed(4),
        " 20",
        t.y.toFixed(4),
        " 30",
        "0.0",
        " 40",
        (t.height * 0.7).toFixed(4),
        "  1",
        t.text
      );
      if (t.rotation !== 0) {
        out.push(" 50", t.rotation.toFixed(4));
      }
      out.push(" 41", "0.7");
      let halign = 0;
      if (t.anchor === "middle") halign = 1;
      else if (t.anchor === "end") halign = 2;
      if (halign !== 0) {
        out.push(
          " 72",
          "    " + halign,
          " 11",
          t.x.toFixed(4),
          " 21",
          t.y.toFixed(4),
          " 31",
          "0.0"
        );
      }
    }

    out.push("  0", "ENDSEC", "  0", "EOF");
    return out.join("\r\n");
  }
}

function getColorIndex(colorStr: string | null): number {
  if (!colorStr || colorStr === "none") return 7;
  const c = colorStr.trim().toLowerCase();
  if (c === "red") return 1;
  if (c === "yellow") return 2;
  if (c === "green") return 3;
  if (c === "cyan") return 4;
  if (c === "blue") return 5;
  if (c === "magenta") return 6;
  if (c === "white" || c === "black") return 7;

  const hexMatch = c.match(/^#([0-9a-f]{3,6})$/);
  if (hexMatch) {
    const hex = hexMatch[1];
    let r = 0,
      g = 0,
      b = 0;
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    } else {
      return 7;
    }

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    if (brightness < 30) return 7;
    if (r > 1.5 * g && r > 1.5 * b) return 1;
    if (g > 1.5 * r && g > 1.5 * b) return 3;
    if (b > 1.5 * r && b > 1.5 * g) return 5;
    if (r > 1.2 * b && g > 1.2 * b && Math.abs(r - g) < 40) return 2;
    if (g > 1.2 * r && b > 1.2 * r && Math.abs(g - b) < 40) return 4;
    if (r > 1.2 * g && b > 1.2 * g && Math.abs(r - b) < 40) return 6;
  }
  return 7;
}

function parseTransform(transformStr: string | null) {
  let tx = 0;
  let ty = 0;
  let rotate = 0;
  if (transformStr) {
    const translateMatch = transformStr.match(/translate\(([^,)]+),?\s*([^)]*)\)/);
    if (translateMatch) {
      tx = parseFloat(translateMatch[1]) || 0;
      ty = parseFloat(translateMatch[2]) || 0;
    }
    const rotateMatch = transformStr.match(/rotate\(([^,)]+)/);
    if (rotateMatch) {
      rotate = parseFloat(rotateMatch[1]) || 0;
    }
  }
  return { tx, ty, rotate };
}

function parsePointsString(pointsStr: string | null) {
  if (!pointsStr) return [];
  const coords = pointsStr
    .trim()
    .split(/[\s,]+/)
    .map(parseFloat)
    .filter((n) => !Number.isNaN(n));
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < coords.length; i += 2) {
    if (i + 1 < coords.length) {
      points.push({ x: coords[i], y: coords[i + 1] });
    }
  }
  return points;
}

function parsePathData(dStr: string | null) {
  if (!dStr) return [];
  const regex = /([a-df-zA-DF-Z])|([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
  const tokens: Array<{ type: "command" | "number"; value: string | number }> = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(dStr)) !== null) {
    if (match[1]) tokens.push({ type: "command", value: match[1] });
    else if (match[2])
      tokens.push({ type: "number", value: parseFloat(match[2]) });
  }

  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  let currX = 0;
  let currY = 0;
  let startX = 0;
  let startY = 0;
  let i = 0;

  while (i < tokens.length) {
    const token = tokens[i];
    if (token.type === "command") {
      const cmd = String(token.value);
      const cmdUpper = cmd.toUpperCase();
      const isRelative = cmd === cmd.toLowerCase();
      i += 1;

      if (cmdUpper === "M") {
        let x = Number(tokens[i++]?.value ?? 0);
        let y = Number(tokens[i++]?.value ?? 0);
        currX = isRelative ? currX + x : x;
        currY = isRelative ? currY + y : y;
        startX = currX;
        startY = currY;
        while (i < tokens.length && tokens[i].type === "number") {
          x = Number(tokens[i++].value);
          y = Number(tokens[i++].value);
          const nextX = isRelative ? currX + x : x;
          const nextY = isRelative ? currY + y : y;
          lines.push({ x1: currX, y1: currY, x2: nextX, y2: nextY });
          currX = nextX;
          currY = nextY;
        }
      } else if (cmdUpper === "L") {
        while (i < tokens.length && tokens[i].type === "number") {
          const x = Number(tokens[i++].value);
          const y = Number(tokens[i++].value);
          const nextX = isRelative ? currX + x : x;
          const nextY = isRelative ? currY + y : y;
          lines.push({ x1: currX, y1: currY, x2: nextX, y2: nextY });
          currX = nextX;
          currY = nextY;
        }
      } else if (cmdUpper === "Z") {
        lines.push({ x1: currX, y1: currY, x2: startX, y2: startY });
        currX = startX;
        currY = startY;
      } else {
        while (i < tokens.length && tokens[i].type === "number") i += 1;
      }
    } else {
      i += 1;
    }
  }
  return lines;
}

export function exportAllPagesToDxf(
  params: Omit<GenerateCadSvgParams, "currentPage" | "cadTheme">
): { dxfString: string; totalPages: number } {
  const isFull = Boolean(params.fullPreview);
  const totalPages = isFull ? 1 : getTotalCadPages(params.sheetData);
  const { svgW, svgH } = getCadSheetDimensions(params.sheetData, isFull);
  const writer = new DxfWriter();
  const parser = new DOMParser();

  for (let p = 0; p < totalPages; p += 1) {
    const inner = generateCadSvgInnerMarkup({
      ...params,
      currentPage: p,
      cadTheme: "light",
      fullPreview: isFull,
    });
    const doc = parser.parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}">${inner}</svg>`,
      "image/svg+xml"
    );
    const svgEl = doc.documentElement;
    const pageXOffset = p * 1600;

    const traverse = (
      element: Element,
      tx = 0,
      ty = 0,
      parentLayer = "0"
    ) => {
      if (
        element.getAttribute("display") === "none" ||
        element.getAttribute("visibility") === "hidden"
      ) {
        return;
      }
      const localTrans = parseTransform(element.getAttribute("transform"));
      const currentTx = tx + localTrans.tx;
      const currentTy = ty + localTrans.ty;
      const tagName = element.tagName.toLowerCase();
      const stroke = element.getAttribute("stroke");
      const fill = element.getAttribute("fill");
      const colorIdx = getColorIndex(stroke || fill || "#000000");
      const layer = element.getAttribute("data-dxf-layer") || parentLayer;

      if (tagName === "g") {
        Array.from(element.children).forEach((child) =>
          traverse(child, currentTx, currentTy, layer)
        );
      } else if (tagName === "line") {
        const x1 =
          (parseFloat(element.getAttribute("x1") || "0") || 0) +
          currentTx +
          pageXOffset;
        const y1 =
          (parseFloat(element.getAttribute("y1") || "0") || 0) + currentTy;
        const x2 =
          (parseFloat(element.getAttribute("x2") || "0") || 0) +
          currentTx +
          pageXOffset;
        const y2 =
          (parseFloat(element.getAttribute("y2") || "0") || 0) + currentTy;
        writer.addLine(x1, svgH - y1, x2, svgH - y2, colorIdx, layer);
      } else if (tagName === "rect") {
        const fillVal = element.getAttribute("fill");
        const strokeVal = element.getAttribute("stroke");
        if (
          fillVal &&
          (fillVal === "#ffffff" ||
            fillVal === "#0f172a" ||
            fillVal === "white" ||
            fillVal === "black") &&
          (!strokeVal || strokeVal === "none")
        ) {
          return;
        }
        const x =
          (parseFloat(element.getAttribute("x") || "0") || 0) +
          currentTx +
          pageXOffset;
        const y =
          (parseFloat(element.getAttribute("y") || "0") || 0) + currentTy;
        const w = parseFloat(element.getAttribute("width") || "0") || 0;
        const h = parseFloat(element.getAttribute("height") || "0") || 0;
        writer.addLine(x, svgH - y, x + w, svgH - y, colorIdx, layer);
        writer.addLine(x + w, svgH - y, x + w, svgH - (y + h), colorIdx, layer);
        writer.addLine(x + w, svgH - (y + h), x, svgH - (y + h), colorIdx, layer);
        writer.addLine(x, svgH - (y + h), x, svgH - y, colorIdx, layer);
      } else if (tagName === "circle") {
        const cx =
          (parseFloat(element.getAttribute("cx") || "0") || 0) +
          currentTx +
          pageXOffset;
        const cy =
          (parseFloat(element.getAttribute("cy") || "0") || 0) + currentTy;
        const r = parseFloat(element.getAttribute("r") || "0") || 0;
        writer.addCircle(cx, svgH - cy, r, colorIdx, layer);
      } else if (tagName === "polyline" || tagName === "polygon") {
        const pts = parsePointsString(element.getAttribute("points"));
        if (pts.length > 0) {
          pts.forEach((pt) => {
            pt.x += currentTx + pageXOffset;
            pt.y += currentTy;
          });
          const limit = tagName === "polygon" ? pts.length : pts.length - 1;
          for (let i = 0; i < limit; i += 1) {
            const p1 = pts[i];
            const p2 = pts[(i + 1) % pts.length];
            writer.addLine(
              p1.x,
              svgH - p1.y,
              p2.x,
              svgH - p2.y,
              colorIdx,
              layer
            );
          }
        }
      } else if (tagName === "text") {
        const x =
          (parseFloat(element.getAttribute("x") || "0") || 0) +
          currentTx +
          pageXOffset;
        const y =
          (parseFloat(element.getAttribute("y") || "0") || 0) + currentTy;
        const fontSize =
          parseFloat(element.getAttribute("font-size") || "10") || 10;
        const anchor = element.getAttribute("text-anchor") || "start";
        const textContent = (element.textContent || "")
          .replace(/[\r\n\t]+/g, " ")
          .trim();
        if (textContent) {
          writer.addText(
            x,
            svgH - y,
            textContent,
            fontSize,
            -localTrans.rotate,
            anchor,
            colorIdx,
            layer
          );
        }
      } else if (tagName === "path") {
        const lines = parsePathData(element.getAttribute("d"));
        lines.forEach((l) => {
          writer.addLine(
            l.x1 + currentTx + pageXOffset,
            svgH - (l.y1 + currentTy),
            l.x2 + currentTx + pageXOffset,
            svgH - (l.y2 + currentTy),
            colorIdx,
            layer
          );
        });
      }
    };

    Array.from(svgEl.children).forEach((child) => traverse(child, 0, 0, "0"));
  }

  return {
    dxfString: writer.stringify(),
    totalPages,
  };
}
