import type { Element, FreeDraw, TextElement } from "../types/elements";
import { pointInRect, pointInEllipse, distanceToSegment, getElementBounds, pointInPolygon, type Point } from "./geometry";

const HIT_TEST_TOLERANCE = 8;

export function hitTestElement(
  element: Element,
  point: Point,
  tolerance: number = HIT_TEST_TOLERANCE
): boolean {
  if (element.type === "rectangle") {
    const bounds = getElementBounds(element.x, element.y, element.width, element.height);
    return pointInRect(point, bounds.left, bounds.top, bounds.width, bounds.height);
  }

  if (element.type === "ellipse") {
    const bounds = getElementBounds(element.x, element.y, element.width, element.height);
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const radiusX = bounds.width / 2;
    const radiusY = bounds.height / 2;

    if (!pointInRect(point, bounds.left, bounds.top, bounds.width, bounds.height)) {
      return false;
    }

    return pointInEllipse(point, centerX, centerY, radiusX, radiusY);
  }

  if (element.type === "line" || element.type === "arrow") {
    // Prefer explicit endpoints when available (line/arrow now carry them).
    const e = element as any;
    const startX = typeof e.startX === "number" ? e.startX : element.x;
    const startY = typeof e.startY === "number" ? e.startY : element.y;
    const endX = typeof e.endX === "number" ? e.endX : element.x + element.width;
    const endY = typeof e.endY === "number" ? e.endY : element.y + element.height;
    const dist = distanceToSegment(point, { x: startX, y: startY }, { x: endX, y: endY });
    return dist <= tolerance;
  }

  if (element.type === "diamond") {
    const bounds = getElementBounds(element.x, element.y, element.width, element.height);
    const vertices: Point[] = [
      { x: bounds.left + bounds.width / 2, y: bounds.top },
      { x: bounds.right, y: bounds.top + bounds.height / 2 },
      { x: bounds.left + bounds.width / 2, y: bounds.bottom },
      { x: bounds.left, y: bounds.top + bounds.height / 2 },
    ];
    return pointInPolygon(point, vertices);
  }

  if (element.type === "freedraw") {
    const fd = element as FreeDraw;
    if (fd.points.length < 2) return false;

    for (let i = 0; i < fd.points.length - 1; i++) {
      const dist = distanceToSegment(point, fd.points[i], fd.points[i + 1]);
      if (dist <= tolerance) return true;
    }
    return false;
  }

  if (element.type === "text") {
    const te = element as TextElement;
    const width = te.width || 100;
    const height = te.height || 24;
    return pointInRect(point, te.x, te.y, width, height);
  }

  return false;
}

export function hitTestElements(
  elements: Element[],
  point: Point,
  tolerance: number = HIT_TEST_TOLERANCE
): Element | null {
  // Iterate backwards to test top elements first
  for (let i = elements.length - 1; i >= 0; i--) {
    if (hitTestElement(elements[i], point, tolerance)) {
      return elements[i];
    }
  }
  return null;
}
