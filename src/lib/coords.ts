import type { Viewport } from "../types/viewport";
import { MIN_ZOOM, MAX_ZOOM } from "../types/viewport";
import { clamp } from "./math";

export function viewportToSceneCoords(
  clientX: number,
  clientY: number,
  canvasRect: DOMRect,
  viewport: Viewport
): [number, number] {
  const x = (clientX - canvasRect.left) / viewport.zoom + viewport.scrollX;
  const y = (clientY - canvasRect.top) / viewport.zoom + viewport.scrollY;
  return [x, y];
}

export function sceneToViewportCoords(
  sceneX: number,
  sceneY: number,
  viewport: Viewport,
  canvasRect?: DOMRect
): [number, number] {
  const x = (sceneX - viewport.scrollX) * viewport.zoom;
  const y = (sceneY - viewport.scrollY) * viewport.zoom;

  if (canvasRect) {
    return [x + canvasRect.left, y + canvasRect.top];
  }
  return [x, y];
}

export function getNormalizedZoom(zoom: number): number {
  return clamp(zoom, MIN_ZOOM, MAX_ZOOM);
}

export function zoomAtPoint(
  viewport: Viewport,
  clientPoint: { x: number; y: number },
  canvasRect: DOMRect,
  nextZoom: number
): Viewport {
  const normalizedZoom = getNormalizedZoom(nextZoom);

  // Get scene coordinates at current mouse position
  const [sceneX, sceneY] = viewportToSceneCoords(
    clientPoint.x,
    clientPoint.y,
    canvasRect,
    viewport
  );

  // Calculate new scroll position to keep the scene point under the mouse
  const newScrollX = sceneX - (clientPoint.x - canvasRect.left) / normalizedZoom;
  const newScrollY = sceneY - (clientPoint.y - canvasRect.top) / normalizedZoom;

  return {
    ...viewport,
    zoom: normalizedZoom,
    scrollX: newScrollX,
    scrollY: newScrollY,
  };
}

export function getCanvasPointFromPointerEvent(
  event: PointerEvent | React.PointerEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement
): { x: number; y: number; clientX: number; clientY: number } {
  const rect = canvas.getBoundingClientRect();
  const clientX = event.clientX;
  const clientY = event.clientY;
  const x = clientX - rect.left;
  const y = clientY - rect.top;

  return { x, y, clientX, clientY };
}

export function normalizeWheelDelta(deltaY: number): number {
  // Normalize wheel delta to prevent excessive zoom speed
  // Different browsers/devices have different deltaY values
  const sign = deltaY > 0 ? 1 : -1;
  const absDelta = Math.abs(deltaY);

  // Map delta to zoom direction
  // deltaY > 0 means scroll down (zoom out)
  // deltaY < 0 means scroll up (zoom in)
  if (absDelta > 100) {
    // Fast scroll (trackpad)
    return sign * 0.15;
  } else if (absDelta > 10) {
    // Normal mouse wheel
    return sign * 0.1;
  } else {
    // Very small delta
    return sign * 0.05;
  }
}
