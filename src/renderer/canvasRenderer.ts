import type { Element } from "../types/elements";
import type { Viewport } from "../types/viewport";
import { BASE_GRID_SIZE } from "../types/viewport";
import { getElementBounds } from "../lib/math";
import { getElementBounds as getGeometricBounds } from "../hit-testing/geometry";
import { getTokens } from "../theme/tokens";

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  private theme: "light" | "dark" = "light";

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.dpr = this.getDevicePixelRatio();
    this.setupCanvas();
  }

  setTheme(theme: "light" | "dark") {
    this.theme = theme;
  }

  private accentColor(): string {
    return getTokens(this.theme).selectionBorder;
  }

  private getDevicePixelRatio(): number {
    return window.devicePixelRatio || 1;
  }

  private setupCanvas() {
    const rect = this.canvas.getBoundingClientRect();

    // Update DPR in case it changed
    this.dpr = this.getDevicePixelRatio();

    // Set canvas size in physical pixels
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;

    // Reset transform and apply DPR scaling
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  resize() {
    this.setupCanvas();
  }

  renderScene(
    elements: Element[],
    viewport: Viewport,
    draft: {
      startX: number;
      startY: number;
      currentX: number;
      currentY: number;
      type: string;
    } | null,
    selectedElementIds: string[] = [],
    marqueeSelection: { start: { x: number; y: number }; end: { x: number; y: number } } | null = null,
    editingTextElementId: string | null = null
  ) {
    this.clearCanvas();
    this.drawGrid(viewport);

    // Draw existing elements. Hide the text currently being edited so the
    // contentEditable overlay isn't visually duplicated on the canvas.
    for (const element of elements) {
      if (editingTextElementId && element.id === editingTextElementId) continue;
      this.drawElement(element, viewport);
    }

    // Draw selection boxes and resize handles
    for (const elementId of selectedElementIds) {
      const element = elements.find((el) => el.id === elementId);
      if (element) {
        this.drawSelectionBox(element, viewport);
        this.drawResizeHandles(element, viewport);
      }
    }

    // Draw marquee selection
    if (marqueeSelection) {
      this.drawMarqueeSelection(marqueeSelection, viewport);
    }

    // Draw draft element
    if (draft) {
      this.drawDraftElement(draft, viewport);
    }
  }

  private clearCanvas() {
    // Clear entire canvas including DPR scaling; use canvas-background token
    // so light/dark matches the rest of the UI exactly.
    this.ctx.fillStyle = getTokens(this.theme).canvasBackground;
    this.ctx.fillRect(
      0,
      0,
      this.canvas.width / this.dpr,
      this.canvas.height / this.dpr
    );
  }

  private drawGrid(viewport: Viewport) {
    const rect = this.canvas.getBoundingClientRect();

    // Adaptive grid spacing based on zoom level
    let gridSize = BASE_GRID_SIZE;
    if (viewport.zoom < 0.5) {
      gridSize = BASE_GRID_SIZE * 4; // 80
    } else if (viewport.zoom < 1) {
      gridSize = BASE_GRID_SIZE * 2; // 40
    } else if (viewport.zoom > 2) {
      gridSize = BASE_GRID_SIZE / 2; // 10
    }

    // Drive from tokens so light/dark stay consistent with the rest of the UI.
    const tokens = getTokens(this.theme);
    const gridColor = tokens.gridLine;
    const gridOpacity = viewport.zoom < 0.5 ? 0.6 : 1.0;

    this.ctx.save();
    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = Math.max(0.5, 1 / viewport.zoom);
    this.ctx.globalAlpha = gridOpacity;

    const startX = Math.floor(viewport.scrollX / gridSize) * gridSize;
    const startY = Math.floor(viewport.scrollY / gridSize) * gridSize;

    // `rect` is already in CSS pixels — DPR is already applied by
    // ctx.setTransform(dpr, ...). Dividing by dpr again previously shrunk
    // the grid to ~1/dpr of the viewport (Bug A: visible blank area on HiDPI).
    const endX = startX + rect.width / viewport.zoom + gridSize;
    const endY = startY + rect.height / viewport.zoom + gridSize;

    // Vertical lines
    for (let x = startX; x < endX; x += gridSize) {
      const screenX = (x - viewport.scrollX) * viewport.zoom;
      this.ctx.beginPath();
      this.ctx.moveTo(screenX, 0);
      this.ctx.lineTo(screenX, rect.height);
      this.ctx.stroke();
    }

    // Horizontal lines
    for (let y = startY; y < endY; y += gridSize) {
      const screenY = (y - viewport.scrollY) * viewport.zoom;
      this.ctx.beginPath();
      this.ctx.moveTo(0, screenY);
      this.ctx.lineTo(rect.width, screenY);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  private drawElement(element: Element, viewport: Viewport) {
    this.ctx.save();
    this.ctx.globalAlpha = element.opacity;

    if (element.type === "freedraw") {
      this.drawFreeDraw(element as any, viewport);
    } else if (element.type === "text") {
      this.drawText(element as any);
    } else {
      const shape = element as any;
      const screenX = (shape.x - viewport.scrollX) * viewport.zoom;
      const screenY = (shape.y - viewport.scrollY) * viewport.zoom;
      const screenWidth = shape.width * viewport.zoom;
      const screenHeight = shape.height * viewport.zoom;

      if (element.type === "rectangle") {
        this.drawRectangle(screenX, screenY, screenWidth, screenHeight, element);
      } else if (element.type === "ellipse") {
        this.drawEllipse(screenX, screenY, screenWidth, screenHeight, element);
      } else if (element.type === "line") {
        this.drawLine(screenX, screenY, screenWidth, screenHeight, element);
      } else if (element.type === "arrow") {
        this.drawArrow(screenX, screenY, screenWidth, screenHeight, element);
      } else if (element.type === "diamond") {
        this.drawDiamond(screenX, screenY, screenWidth, screenHeight, element);
      }
    }

    this.ctx.restore();
  }

  private drawRectangle(
    x: number,
    y: number,
    width: number,
    height: number,
    element: Element
  ) {
    const bounds = getElementBounds(x, y, width, height);
    const shape = element as any;

    if (shape.backgroundColor && shape.backgroundColor !== "transparent") {
      this.ctx.fillStyle = shape.backgroundColor;
      this.ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height);
    }

    this.ctx.strokeStyle = shape.strokeColor;
    this.ctx.lineWidth = shape.strokeWidth;
    this.ctx.strokeRect(bounds.left, bounds.top, bounds.width, bounds.height);
  }

  private drawEllipse(
    x: number,
    y: number,
    width: number,
    height: number,
    element: Element
  ) {
    const bounds = getElementBounds(x, y, width, height);
    const shape = element as any;
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const radiusX = bounds.width / 2;
    const radiusY = bounds.height / 2;

    if (shape.backgroundColor && shape.backgroundColor !== "transparent") {
      this.ctx.fillStyle = shape.backgroundColor;
      this.ctx.beginPath();
      this.ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
      this.ctx.fill();
    }

    this.ctx.strokeStyle = shape.strokeColor;
    this.ctx.lineWidth = shape.strokeWidth;

    this.ctx.beginPath();
    this.ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
    this.ctx.stroke();
  }

  private drawLine(
    x: number,
    y: number,
    width: number,
    height: number,
    element: Element
  ) {
    const shape = element as any;
    this.ctx.strokeStyle = shape.strokeColor;
    this.ctx.lineWidth = shape.strokeWidth;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    // Prefer explicit endpoints when present so direction is preserved
    // (no normalization). Fall back to x/y + width/height for older data.
    const sx = typeof shape.startX === "number" ? shape.startX : x;
    const sy = typeof shape.startY === "number" ? shape.startY : y;
    const ex = typeof shape.endX === "number" ? shape.endX : x + width;
    const ey = typeof shape.endY === "number" ? shape.endY : y + height;

    this.ctx.beginPath();
    this.ctx.moveTo(sx, sy);
    this.ctx.lineTo(ex, ey);
    this.ctx.stroke();
  }

  private drawDraftElement(
    draft: {
      startX: number;
      startY: number;
      currentX: number;
      currentY: number;
      type: string;
    },
    viewport: Viewport
  ) {
    const screenStartX = (draft.startX - viewport.scrollX) * viewport.zoom;
    const screenStartY = (draft.startY - viewport.scrollY) * viewport.zoom;
    const screenWidth = (draft.currentX - draft.startX) * viewport.zoom;
    const screenHeight = (draft.currentY - draft.startY) * viewport.zoom;

    this.ctx.save();
    this.ctx.globalAlpha = 0.7;
    this.ctx.strokeStyle = this.accentColor();
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([4, 4]);

    if (draft.type === "rectangle" || draft.type === "ellipse") {
      const bounds = getElementBounds(
        screenStartX,
        screenStartY,
        screenWidth,
        screenHeight
      );

      if (draft.type === "rectangle") {
        this.ctx.strokeRect(bounds.left, bounds.top, bounds.width, bounds.height);
      } else {
        const centerX = bounds.left + bounds.width / 2;
        const centerY = bounds.top + bounds.height / 2;
        const radiusX = bounds.width / 2;
        const radiusY = bounds.height / 2;

        this.ctx.beginPath();
        this.ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
        this.ctx.stroke();
      }
    } else if (draft.type === "line" || draft.type === "arrow") {
      this.ctx.lineCap = "round";
      this.ctx.lineJoin = "round";

      const endX = screenStartX + screenWidth;
      const endY = screenStartY + screenHeight;

      this.ctx.beginPath();
      this.ctx.moveTo(screenStartX, screenStartY);
      this.ctx.lineTo(endX, endY);
      this.ctx.stroke();

      // Arrow draft preview (BUG-L3) — show the head while dragging.
      if (draft.type === "arrow") {
        const angle = Math.atan2(endY - screenStartY, endX - screenStartX);
        const arrowHeadLen = 15;
        this.ctx.beginPath();
        this.ctx.moveTo(
          endX - arrowHeadLen * Math.cos(angle - Math.PI / 6),
          endY - arrowHeadLen * Math.sin(angle - Math.PI / 6)
        );
        this.ctx.lineTo(endX, endY);
        this.ctx.lineTo(
          endX - arrowHeadLen * Math.cos(angle + Math.PI / 6),
          endY - arrowHeadLen * Math.sin(angle + Math.PI / 6)
        );
        this.ctx.stroke();
      }
    } else if (draft.type === "diamond") {
      const bounds = getElementBounds(
        screenStartX,
        screenStartY,
        screenWidth,
        screenHeight
      );
      const cx = bounds.left + bounds.width / 2;
      const cy = bounds.top + bounds.height / 2;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, bounds.top);
      this.ctx.lineTo(bounds.right, cy);
      this.ctx.lineTo(cx, bounds.bottom);
      this.ctx.lineTo(bounds.left, cy);
      this.ctx.closePath();
      this.ctx.stroke();
    } else if (draft.type === "pencil") {
      // Show a "live" stroke from origin to the current pointer so users get
      // immediate feedback while drawing (PNC-1). The real freedraw element
      // is materialized on pointer-up with the full point list.
      this.ctx.lineCap = "round";
      this.ctx.lineJoin = "round";
      this.ctx.beginPath();
      this.ctx.moveTo(screenStartX, screenStartY);
      this.ctx.lineTo(screenStartX + screenWidth, screenStartY + screenHeight);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  private drawSelectionBox(element: Element, viewport: Viewport) {
    let bounds;
    if (element.type === "freedraw") {
      const fd = element as any;
      if (fd.points.length === 0) return;
      const xs = fd.points.map((p: any) => p.x);
      const ys = fd.points.map((p: any) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      bounds = { left: minX, top: minY, right: maxX, bottom: maxY, width: maxX - minX, height: maxY - minY };
    } else {
      const e = element as any;
      bounds = getGeometricBounds(e.x, e.y, e.width, e.height);
    }

    const screenLeft = (bounds.left - viewport.scrollX) * viewport.zoom;
    const screenTop = (bounds.top - viewport.scrollY) * viewport.zoom;
    const screenWidth = bounds.width * viewport.zoom;
    const screenHeight = bounds.height * viewport.zoom;

    this.ctx.save();
    this.ctx.strokeStyle = this.accentColor();
    this.ctx.lineWidth = 2 / viewport.zoom;
    this.ctx.setLineDash([5, 5]);

    this.ctx.strokeRect(screenLeft, screenTop, screenWidth, screenHeight);

    this.ctx.restore();
  }

  private drawArrow(x: number, y: number, width: number, height: number, element: Element) {
    const shape = element as any;

    // Use real start/end so the arrowhead points at the user-chosen end
    // (BUG-L2). Fall back to x/y + width/height for legacy data.
    const startX = typeof shape.startX === "number" ? shape.startX : x;
    const startY = typeof shape.startY === "number" ? shape.startY : y;
    const endX = typeof shape.endX === "number" ? shape.endX : x + width;
    const endY = typeof shape.endY === "number" ? shape.endY : y + height;

    this.ctx.strokeStyle = shape.strokeColor;
    this.ctx.lineWidth = shape.strokeWidth;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    this.ctx.beginPath();
    this.ctx.moveTo(startX, startY);
    this.ctx.lineTo(endX, endY);
    this.ctx.stroke();

    const angle = Math.atan2(endY - startY, endX - startX);
    const arrowHeadLen = 15;
    const arrowPoints = [
      { x: endX - arrowHeadLen * Math.cos(angle - Math.PI / 6), y: endY - arrowHeadLen * Math.sin(angle - Math.PI / 6) },
      { x: endX, y: endY },
      { x: endX - arrowHeadLen * Math.cos(angle + Math.PI / 6), y: endY - arrowHeadLen * Math.sin(angle + Math.PI / 6) },
    ];

    this.ctx.beginPath();
    this.ctx.moveTo(arrowPoints[0].x, arrowPoints[0].y);
    this.ctx.lineTo(arrowPoints[1].x, arrowPoints[1].y);
    this.ctx.lineTo(arrowPoints[2].x, arrowPoints[2].y);
    this.ctx.stroke();
  }

  private drawDiamond(x: number, y: number, width: number, height: number, element: Element) {
    const bounds = getElementBounds(x, y, width, height);
    const shape = element as any;

    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;

    this.ctx.beginPath();
    this.ctx.moveTo(centerX, bounds.top);
    this.ctx.lineTo(bounds.right, centerY);
    this.ctx.lineTo(centerX, bounds.bottom);
    this.ctx.lineTo(bounds.left, centerY);
    this.ctx.closePath();

    if (shape.backgroundColor && shape.backgroundColor !== "transparent") {
      this.ctx.fillStyle = shape.backgroundColor;
      this.ctx.fill();
    }

    this.ctx.strokeStyle = shape.strokeColor;
    this.ctx.lineWidth = shape.strokeWidth;
    this.ctx.stroke();
  }

  private drawFreeDraw(element: any, viewport: Viewport) {
    if (element.points.length < 2) return;

    this.ctx.strokeStyle = element.strokeColor;
    this.ctx.lineWidth = element.strokeWidth;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    this.ctx.beginPath();
    const firstPoint = element.points[0];
    this.ctx.moveTo(
      (firstPoint.x - viewport.scrollX) * viewport.zoom,
      (firstPoint.y - viewport.scrollY) * viewport.zoom
    );

    for (let i = 1; i < element.points.length; i++) {
      const point = element.points[i];
      this.ctx.lineTo(
        (point.x - viewport.scrollX) * viewport.zoom,
        (point.y - viewport.scrollY) * viewport.zoom
      );
    }

    this.ctx.stroke();
  }

  private drawText(element: any) {
    const fontSize = element.fontSize || 16;
    const fontFamily = element.fontFamily || "Arial";

    this.ctx.font = `${fontSize}px ${fontFamily}`;
    // Legacy text saved before theme-aware creation kept a hardcoded
    // "#000000" stroke; on dark canvas that renders invisible. Fall back
    // to the theme's primary text token only when the color is exactly
    // the legacy default — user-chosen colors are respected as-is.
    const rawColor = (element.strokeColor as string) || "#000000";
    const isLegacyBlack = rawColor.toLowerCase() === "#000000";
    this.ctx.fillStyle =
      this.theme === "dark" && isLegacyBlack
        ? getTokens(this.theme).textPrimary
        : rawColor;

    const lines = element.text.split("\n");
    const lineHeight = fontSize * 1.2;

    for (let i = 0; i < lines.length; i++) {
      this.ctx.fillText(lines[i], element.x, element.y + i * lineHeight + fontSize);
    }
  }

  private drawResizeHandles(element: Element, viewport: Viewport) {
    let bounds;
    if (element.type === "freedraw") {
      const fd = element as any;
      if (fd.points.length === 0) return;
      const xs = fd.points.map((p: any) => p.x);
      const ys = fd.points.map((p: any) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      bounds = { left: minX, top: minY, right: maxX, bottom: maxY, width: maxX - minX, height: maxY - minY };
    } else {
      const e = element as any;
      bounds = getGeometricBounds(e.x, e.y, e.width, e.height);
    }

    const screenLeft = (bounds.left - viewport.scrollX) * viewport.zoom;
    const screenTop = (bounds.top - viewport.scrollY) * viewport.zoom;
    const screenWidth = bounds.width * viewport.zoom;
    const screenHeight = bounds.height * viewport.zoom;
    const screenRight = screenLeft + screenWidth;
    const screenBottom = screenTop + screenHeight;

    const handleSize = 8;
    const handles = [
      { x: screenLeft, y: screenTop, name: "nw" },
      { x: screenLeft + screenWidth / 2, y: screenTop, name: "n" },
      { x: screenRight, y: screenTop, name: "ne" },
      { x: screenRight, y: screenTop + screenHeight / 2, name: "e" },
      { x: screenRight, y: screenBottom, name: "se" },
      { x: screenLeft + screenWidth / 2, y: screenBottom, name: "s" },
      { x: screenLeft, y: screenBottom, name: "sw" },
      { x: screenLeft, y: screenTop + screenHeight / 2, name: "w" },
    ];

    // For line/arrow elements, only show start and end handles
    if (element.type === "line" || element.type === "arrow") {
      const e = element as any;
      const startScreenX = (e.startX - viewport.scrollX) * viewport.zoom;
      const startScreenY = (e.startY - viewport.scrollY) * viewport.zoom;
      const endScreenX = (e.endX - viewport.scrollX) * viewport.zoom;
      const endScreenY = (e.endY - viewport.scrollY) * viewport.zoom;

      this.drawHandle(startScreenX, startScreenY, handleSize);
      this.drawHandle(endScreenX, endScreenY, handleSize);
      return;
    }

    for (const handle of handles) {
      this.drawHandle(handle.x, handle.y, handleSize);
    }
  }

  private drawHandle(x: number, y: number, size: number) {
    const tokens = getTokens(this.theme);
    this.ctx.save();
    this.ctx.fillStyle = tokens.surfaceElevated;
    this.ctx.strokeStyle = this.accentColor();
    this.ctx.lineWidth = 1.5;

    this.ctx.fillRect(x - size / 2, y - size / 2, size, size);
    this.ctx.strokeRect(x - size / 2, y - size / 2, size, size);

    this.ctx.restore();
  }

  private drawMarqueeSelection(marqueeSelection: { start: { x: number; y: number }; end: { x: number; y: number } }, viewport: Viewport) {
    const startScreenX = (marqueeSelection.start.x - viewport.scrollX) * viewport.zoom;
    const startScreenY = (marqueeSelection.start.y - viewport.scrollY) * viewport.zoom;
    const endScreenX = (marqueeSelection.end.x - viewport.scrollX) * viewport.zoom;
    const endScreenY = (marqueeSelection.end.y - viewport.scrollY) * viewport.zoom;

    const left = Math.min(startScreenX, endScreenX);
    const top = Math.min(startScreenY, endScreenY);
    const width = Math.abs(endScreenX - startScreenX);
    const height = Math.abs(endScreenY - startScreenY);

    this.ctx.save();
    this.ctx.fillStyle = "rgba(37, 99, 235, 0.1)";
    this.ctx.fillRect(left, top, width, height);

    this.ctx.strokeStyle = this.accentColor();
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([5, 5]);
    this.ctx.strokeRect(left, top, width, height);

    this.ctx.restore();
  }
}
