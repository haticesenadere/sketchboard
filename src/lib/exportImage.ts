import type { Element } from "../types/elements";
import type { AppState } from "../types/scene";
import { getElementBounds as getGeometricBounds } from "../hit-testing/geometry";

export interface ExportOptions {
  elements: Element[];
  appState: AppState;
  selectedElementIds?: string[];
  exportOnlySelection?: boolean;
  backgroundColor?: string;
  padding?: number;
  scale?: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getExportBounds(
  elements: Element[],
  selectedElementIds?: string[],
  padding: number = 20
): Bounds | null {
  const elementsToConsider = selectedElementIds && selectedElementIds.length > 0
    ? elements.filter((el) => selectedElementIds.includes(el.id))
    : elements;

  if (elementsToConsider.length === 0) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const element of elementsToConsider) {
    const bounds = getElementBoundsAbsolute(element);
    if (bounds) {
      minX = Math.min(minX, bounds.left);
      minY = Math.min(minY, bounds.top);
      maxX = Math.max(maxX, bounds.right);
      maxY = Math.max(maxY, bounds.bottom);
    }
  }

  if (!isFinite(minX) || !isFinite(minY) || !isFinite(maxX) || !isFinite(maxY)) {
    return null;
  }

  return {
    x: minX - padding,
    y: minY - padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };
}

function getElementBoundsAbsolute(element: Element) {
  const shape = element as any;

  if (element.type === "freedraw") {
    const fd = element as any;
    if (fd.points.length === 0) return null;

    const xs = fd.points.map((p: any) => p.x);
    const ys = fd.points.map((p: any) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    return {
      left: minX,
      top: minY,
      right: maxX,
      bottom: maxY,
      width: maxX - minX,
      height: maxY - minY,
    };
  } else if (element.type === "line" || element.type === "arrow") {
    // Use explicit endpoints so negative-direction lines stay correct (EXP-1)
    const sx = typeof shape.startX === "number" ? shape.startX : shape.x;
    const sy = typeof shape.startY === "number" ? shape.startY : shape.y;
    const ex = typeof shape.endX === "number" ? shape.endX : shape.x + shape.width;
    const ey = typeof shape.endY === "number" ? shape.endY : shape.y + shape.height;
    const minX = Math.min(sx, ex);
    const maxX = Math.max(sx, ex);
    const minY = Math.min(sy, ey);
    const maxY = Math.max(sy, ey);
    return {
      left: minX,
      top: minY,
      right: maxX,
      bottom: maxY,
      width: maxX - minX,
      height: maxY - minY,
    };
  } else if (element.type === "text") {
    const fontSize = shape.fontSize || 16;
    const width = shape.width || 100;
    const height = shape.height || fontSize * 1.2;

    return {
      left: shape.x,
      top: shape.y,
      right: shape.x + width,
      bottom: shape.y + height,
      width,
      height,
    };
  } else {
    return getGeometricBounds(shape.x, shape.y, shape.width, shape.height);
  }
}

export async function exportSceneToPNG(options: ExportOptions): Promise<void> {
  const {
    elements,
    selectedElementIds,
    exportOnlySelection = false,
    backgroundColor = "#ffffff",
    padding = 20,
    scale = 1,
  } = options;

  const exportElements = exportOnlySelection && selectedElementIds
    ? elements.filter((el) => selectedElementIds.includes(el.id))
    : elements;

  if (exportElements.length === 0) {
    throw new Error("Nothing to export");
  }

  const bounds = getExportBounds(elements, exportOnlySelection ? selectedElementIds : undefined, padding);
  if (!bounds) {
    throw new Error("Nothing to export");
  }

  // Limit canvas size to prevent browser limits (max ~32k per dimension)
  const maxSize = 8000;
  const scaledWidth = Math.min(bounds.width * scale, maxSize);
  const scaledHeight = Math.min(bounds.height * scale, maxSize);
  const finalScale = scaledWidth / bounds.width;

  // Create canvas
  const canvas = document.createElement("canvas");
  canvas.width = scaledWidth;
  canvas.height = scaledHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to get canvas context");
  }

  // Draw background
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, scaledWidth, scaledHeight);

  // Draw elements
  for (const element of exportElements) {
    drawElementToContext(ctx, element, bounds, finalScale);
  }

  // Download
  canvas.toBlob((blob) => {
    if (blob) {
      downloadBlob(blob, generateFilename("png"));
    }
  }, "image/png");
}

export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function drawElementToContext(
  ctx: CanvasRenderingContext2D,
  element: Element,
  bounds: Bounds,
  scale: number
): void {
  ctx.save();
  ctx.globalAlpha = element.opacity;

  const shape = element as any;

  if (element.type === "freedraw") {
    drawFreeDrawToContext(ctx, shape, bounds, scale);
  } else if (element.type === "text") {
    drawTextToContext(ctx, shape, bounds, scale);
  } else if (element.type === "line" || element.type === "arrow") {
    // Direct endpoint-based draw (EXP-1/2): preserves direction regardless of sign.
    const sx = (((typeof shape.startX === "number" ? shape.startX : shape.x) - bounds.x) * scale);
    const sy = (((typeof shape.startY === "number" ? shape.startY : shape.y) - bounds.y) * scale);
    const ex = (((typeof shape.endX === "number" ? shape.endX : shape.x + shape.width) - bounds.x) * scale);
    const ey = (((typeof shape.endY === "number" ? shape.endY : shape.y + shape.height) - bounds.y) * scale);

    if (element.type === "line") {
      drawLineSegmentToContext(ctx, sx, sy, ex, ey, shape);
    } else {
      drawArrowSegmentToContext(ctx, sx, sy, ex, ey, shape);
    }
  } else {
    const screenX = (shape.x - bounds.x) * scale;
    const screenY = (shape.y - bounds.y) * scale;
    const screenWidth = shape.width * scale;
    const screenHeight = shape.height * scale;

    if (element.type === "rectangle") {
      drawRectangleToContext(ctx, screenX, screenY, screenWidth, screenHeight, shape);
    } else if (element.type === "ellipse") {
      drawEllipseToContext(ctx, screenX, screenY, screenWidth, screenHeight, shape);
    } else if (element.type === "diamond") {
      drawDiamondToContext(ctx, screenX, screenY, screenWidth, screenHeight, shape);
    }
  }

  ctx.restore();
}

function getElementBoundsScreenSpace(
  x: number,
  y: number,
  width: number,
  height: number
) {
  return {
    left: Math.min(x, x + width),
    top: Math.min(y, y + height),
    right: Math.max(x, x + width),
    bottom: Math.max(y, y + height),
    width: Math.abs(width),
    height: Math.abs(height),
  };
}

function drawRectangleToContext(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  element: any
): void {
  const bounds = getElementBoundsScreenSpace(x, y, width, height);

  if (element.backgroundColor && element.backgroundColor !== "transparent") {
    ctx.fillStyle = element.backgroundColor;
    ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height);
  }

  ctx.strokeStyle = element.strokeColor;
  ctx.lineWidth = element.strokeWidth;
  ctx.strokeRect(bounds.left, bounds.top, bounds.width, bounds.height);
}

function drawEllipseToContext(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  element: any
): void {
  const bounds = getElementBoundsScreenSpace(x, y, width, height);
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const radiusX = bounds.width / 2;
  const radiusY = bounds.height / 2;

  if (element.backgroundColor && element.backgroundColor !== "transparent") {
    ctx.fillStyle = element.backgroundColor;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
    ctx.fill();
  }

  ctx.strokeStyle = element.strokeColor;
  ctx.lineWidth = element.strokeWidth;

  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
  ctx.stroke();
}

function drawLineSegmentToContext(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  element: any
): void {
  ctx.strokeStyle = element.strokeColor;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
}

function drawArrowSegmentToContext(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  element: any
): void {
  ctx.strokeStyle = element.strokeColor;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  const angle = Math.atan2(ey - sy, ex - sx);
  const arrowHeadLen = 15;
  ctx.beginPath();
  ctx.moveTo(
    ex - arrowHeadLen * Math.cos(angle - Math.PI / 6),
    ey - arrowHeadLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(ex, ey);
  ctx.lineTo(
    ex - arrowHeadLen * Math.cos(angle + Math.PI / 6),
    ey - arrowHeadLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
}

function drawDiamondToContext(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  element: any
): void {
  const bounds = getElementBoundsScreenSpace(x, y, width, height);

  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;

  ctx.beginPath();
  ctx.moveTo(centerX, bounds.top);
  ctx.lineTo(bounds.right, centerY);
  ctx.lineTo(centerX, bounds.bottom);
  ctx.lineTo(bounds.left, centerY);
  ctx.closePath();

  if (element.backgroundColor && element.backgroundColor !== "transparent") {
    ctx.fillStyle = element.backgroundColor;
    ctx.fill();
  }

  ctx.strokeStyle = element.strokeColor;
  ctx.lineWidth = element.strokeWidth;
  ctx.stroke();
}

function drawFreeDrawToContext(
  ctx: CanvasRenderingContext2D,
  element: any,
  bounds: Bounds,
  scale: number
): void {
  if (element.points.length < 2) return;

  ctx.strokeStyle = element.strokeColor;
  ctx.lineWidth = element.strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  const firstPoint = element.points[0];
  ctx.moveTo((firstPoint.x - bounds.x) * scale, (firstPoint.y - bounds.y) * scale);

  for (let i = 1; i < element.points.length; i++) {
    const point = element.points[i];
    ctx.lineTo((point.x - bounds.x) * scale, (point.y - bounds.y) * scale);
  }

  ctx.stroke();
}

function drawTextToContext(
  ctx: CanvasRenderingContext2D,
  element: any,
  bounds: Bounds,
  scale: number
): void {
  const fontSize = element.fontSize || 16;
  const fontFamily = element.fontFamily || "Arial";
  const scaledFontSize = fontSize * scale;

  ctx.font = `${scaledFontSize}px ${fontFamily}`;
  ctx.fillStyle = element.strokeColor;

  const lines = element.text.split("\n");
  const lineHeight = scaledFontSize * 1.2;
  const x = (element.x - bounds.x) * scale;
  const y = (element.y - bounds.y) * scale;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + i * lineHeight + scaledFontSize);
  }
}

export function generateFilename(format: "png" | "svg" | "json"): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 19).replace(/[-:]/g, "");
  return `sketchboard-${dateStr}.${format}`;
}
