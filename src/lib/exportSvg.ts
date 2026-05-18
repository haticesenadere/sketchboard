import type { Element } from "../types/elements";
import { getExportBounds } from "./exportImage";
import type { Bounds } from "./exportImage";

export interface SVGExportOptions {
  elements: Element[];
  selectedElementIds?: string[];
  exportOnlySelection?: boolean;
  backgroundColor?: string;
  padding?: number;
}

export function sceneToSVG(options: SVGExportOptions): string | null {
  const {
    elements,
    selectedElementIds,
    exportOnlySelection = false,
    backgroundColor = "#ffffff",
    padding = 20,
  } = options;

  const exportElements = exportOnlySelection && selectedElementIds
    ? elements.filter((el) => selectedElementIds.includes(el.id))
    : elements;

  if (exportElements.length === 0) {
    return null;
  }

  const bounds = getExportBounds(elements, exportOnlySelection ? selectedElementIds : undefined, padding);
  if (!bounds) {
    return null;
  }

  const svg = createSVGDocument(bounds, backgroundColor, exportElements);
  return svg;
}

function createSVGDocument(bounds: Bounds, backgroundColor: string, elements: Element[]): string {
  let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}">
  <defs>
    <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
      <polygon points="0 0, 10 3, 0 6" fill="currentColor" />
    </marker>
  </defs>
  <rect width="${bounds.width}" height="${bounds.height}" fill="${escapeSvgAttribute(backgroundColor)}" />
`;

  for (const element of elements) {
    const elementSVG = elementToSVG(element, bounds);
    if (elementSVG) {
      svg += elementSVG;
    }
  }

  svg += `</svg>`;
  return svg;
}

function elementToSVG(element: Element, bounds: Bounds): string {
  const shape = element as any;
  const opacity = element.opacity < 1 ? ` opacity="${element.opacity}"` : "";

  if (element.type === "rectangle") {
    const x = shape.x - bounds.x;
    const y = shape.y - bounds.y;
    const width = Math.abs(shape.width);
    const height = Math.abs(shape.height);
    const minX = Math.min(0, shape.width);
    const minY = Math.min(0, shape.height);
    const fill = shape.backgroundColor && shape.backgroundColor !== "transparent"
      ? escapeSvgAttribute(shape.backgroundColor)
      : "none";

    return `  <rect x="${x + minX}" y="${y + minY}" width="${width}" height="${height}" stroke="${escapeSvgAttribute(shape.strokeColor)}" stroke-width="${shape.strokeWidth}" fill="${fill}"${opacity} />
`;
  }

  if (element.type === "ellipse") {
    const cx = shape.x + shape.width / 2 - bounds.x;
    const cy = shape.y + shape.height / 2 - bounds.y;
    const rx = Math.abs(shape.width) / 2;
    const ry = Math.abs(shape.height) / 2;
    const fill = shape.backgroundColor && shape.backgroundColor !== "transparent"
      ? escapeSvgAttribute(shape.backgroundColor)
      : "none";

    return `  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" stroke="${escapeSvgAttribute(shape.strokeColor)}" stroke-width="${shape.strokeWidth}" fill="${fill}"${opacity} />
`;
  }

  if (element.type === "line" || element.type === "arrow") {
    // Use explicit start/end so the line's direction is preserved (EXP-2).
    const sx = typeof shape.startX === "number" ? shape.startX : shape.x;
    const sy = typeof shape.startY === "number" ? shape.startY : shape.y;
    const ex = typeof shape.endX === "number" ? shape.endX : shape.x + shape.width;
    const ey = typeof shape.endY === "number" ? shape.endY : shape.y + shape.height;
    const x1 = sx - bounds.x;
    const y1 = sy - bounds.y;
    const x2 = ex - bounds.x;
    const y2 = ey - bounds.y;
    const markerEnd = element.type === "arrow" ? ` marker-end="url(#arrowhead)"` : "";
    // `color=` makes the marker's `fill=currentColor` resolve to the stroke color.
    const colorAttr = element.type === "arrow" ? ` color="${escapeSvgAttribute(shape.strokeColor)}"` : "";
    return `  <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeSvgAttribute(shape.strokeColor)}" stroke-width="${shape.strokeWidth}" stroke-linecap="round"${markerEnd}${colorAttr}${opacity} />
`;
  }

  if (element.type === "diamond") {
    const cx = shape.x + shape.width / 2 - bounds.x;
    const cy = shape.y + shape.height / 2 - bounds.y;
    const rx = Math.abs(shape.width) / 2;
    const ry = Math.abs(shape.height) / 2;
    const fill = shape.backgroundColor && shape.backgroundColor !== "transparent"
      ? escapeSvgAttribute(shape.backgroundColor)
      : "none";

    const points = [
      `${cx},${cy - ry}`,
      `${cx + rx},${cy}`,
      `${cx},${cy + ry}`,
      `${cx - rx},${cy}`,
    ].join(" ");

    return `  <polygon points="${points}" stroke="${escapeSvgAttribute(shape.strokeColor)}" stroke-width="${shape.strokeWidth}" fill="${fill}"${opacity} />
`;
  }

  if (element.type === "freedraw") {
    if (shape.points.length < 2) return "";

    const points = shape.points
      .map((p: any) => `${p.x - bounds.x},${p.y - bounds.y}`)
      .join(" ");

    return `  <polyline points="${points}" stroke="${escapeSvgAttribute(shape.strokeColor)}" stroke-width="${shape.strokeWidth}" fill="none" stroke-linecap="round" stroke-linejoin="round"${opacity} />
`;
  }

  if (element.type === "text") {
    const x = shape.x - bounds.x;
    const y = shape.y - bounds.y;
    const fontSize = shape.fontSize || 16;
    const fontFamily = shape.fontFamily || "Arial";
    const text = escapeSvgText(shape.text);
    const lines = text.split("\n");
    const lineHeight = fontSize * 1.2;

    let textSvg = `  <text x="${x}" y="${y}" font-family="${escapeSvgAttribute(fontFamily)}" font-size="${fontSize}" fill="${escapeSvgAttribute(shape.strokeColor)}"${opacity}>
`;

    for (let i = 0; i < lines.length; i++) {
      const dy = i === 0 ? fontSize : lineHeight;
      textSvg += `    <tspan x="${x}" dy="${dy}">${lines[i]}</tspan>
`;
    }

    textSvg += `  </text>
`;
    return textSvg;
  }

  return "";
}

export function escapeSvgText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeSvgAttribute(attr: string): string {
  return attr.replace(/"/g, "&quot;");
}
