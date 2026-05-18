import { describe, it, expect } from "vitest";
import {
  viewportToSceneCoords,
  sceneToViewportCoords,
  getNormalizedZoom,
  zoomAtPoint,
  normalizeWheelDelta,
} from "./coords";
import type { Viewport } from "../types/viewport";

describe("Coordinate Transformations", () => {
  const canvasRect = new DOMRect(10, 20, 800, 600);

  describe("viewportToSceneCoords", () => {
    it("converts viewport to scene coordinates with no scroll/zoom", () => {
      const viewport: Viewport = { scrollX: 0, scrollY: 0, zoom: 1 };
      const [sceneX, sceneY] = viewportToSceneCoords(10, 20, canvasRect, viewport);
      expect(sceneX).toBe(0);
      expect(sceneY).toBe(0);
    });

    it("converts viewport to scene coordinates with scroll", () => {
      const viewport: Viewport = { scrollX: 100, scrollY: 50, zoom: 1 };
      const [sceneX, sceneY] = viewportToSceneCoords(10, 20, canvasRect, viewport);
      expect(sceneX).toBe(100);
      expect(sceneY).toBe(50);
    });

    it("converts viewport to scene coordinates with zoom", () => {
      const viewport: Viewport = { scrollX: 0, scrollY: 0, zoom: 2 };
      const [sceneX, sceneY] = viewportToSceneCoords(20, 40, canvasRect, viewport);
      expect(sceneX).toBe(5);
      expect(sceneY).toBe(10);
    });
  });

  describe("sceneToViewportCoords", () => {
    it("converts scene to viewport coordinates with no scroll/zoom", () => {
      const viewport: Viewport = { scrollX: 0, scrollY: 0, zoom: 1 };
      const [viewportX, viewportY] = sceneToViewportCoords(0, 0, viewport, canvasRect);
      expect(viewportX).toBe(10);
      expect(viewportY).toBe(20);
    });

    it("converts scene to viewport coordinates with scroll", () => {
      const viewport: Viewport = { scrollX: 100, scrollY: 50, zoom: 1 };
      const [viewportX, viewportY] = sceneToViewportCoords(100, 50, viewport, canvasRect);
      expect(viewportX).toBe(10);
      expect(viewportY).toBe(20);
    });

    it("converts scene to viewport coordinates with zoom", () => {
      const viewport: Viewport = { scrollX: 0, scrollY: 0, zoom: 2 };
      const [viewportX, viewportY] = sceneToViewportCoords(10, 20, viewport, canvasRect);
      expect(viewportX).toBe(30);
      expect(viewportY).toBe(60);
    });

    it("works without canvasRect for relative coordinates", () => {
      const viewport: Viewport = { scrollX: 0, scrollY: 0, zoom: 1 };
      const [x, y] = sceneToViewportCoords(10, 20, viewport);
      expect(x).toBe(10);
      expect(y).toBe(20);
    });
  });

  describe("Round-trip conversions", () => {
    it("viewportToScene -> sceneToViewport returns approximately same point", () => {
      const viewport: Viewport = { scrollX: 50, scrollY: 75, zoom: 1.5 };
      const clientX = 100;
      const clientY = 150;

      const [sceneX, sceneY] = viewportToSceneCoords(clientX, clientY, canvasRect, viewport);
      const [viewportX, viewportY] = sceneToViewportCoords(sceneX, sceneY, viewport, canvasRect);

      expect(viewportX).toBeCloseTo(clientX, 1);
      expect(viewportY).toBeCloseTo(clientY, 1);
    });

    it("sceneToViewport -> viewportToScene returns approximately same point", () => {
      const viewport: Viewport = { scrollX: 25, scrollY: 100, zoom: 2 };
      const sceneX = 200;
      const sceneY = 300;

      const [viewportX, viewportY] = sceneToViewportCoords(sceneX, sceneY, viewport, canvasRect);
      const [backToSceneX, backToSceneY] = viewportToSceneCoords(viewportX, viewportY, canvasRect, viewport);

      expect(backToSceneX).toBeCloseTo(sceneX, 1);
      expect(backToSceneY).toBeCloseTo(sceneY, 1);
    });
  });

  describe("getNormalizedZoom", () => {
    it("clamps zoom to min", () => {
      expect(getNormalizedZoom(0.05)).toBe(0.1);
    });

    it("clamps zoom to max", () => {
      expect(getNormalizedZoom(10)).toBe(8);
    });

    it("allows valid zoom values", () => {
      expect(getNormalizedZoom(1)).toBe(1);
      expect(getNormalizedZoom(2)).toBe(2);
      expect(getNormalizedZoom(0.5)).toBe(0.5);
    });
  });

  describe("zoomAtPoint", () => {
    it("preserves point under mouse after zoom", () => {
      const viewport: Viewport = { scrollX: 100, scrollY: 100, zoom: 1 };
      const clientPoint = { x: 110, y: 120 };

      // Get scene point before zoom
      const [sceneXBefore, sceneYBefore] = viewportToSceneCoords(
        clientPoint.x,
        clientPoint.y,
        canvasRect,
        viewport
      );

      // Zoom in
      const newViewport = zoomAtPoint(viewport, clientPoint, canvasRect, 2);

      // Get scene point after zoom at same client position
      const [sceneXAfter, sceneYAfter] = viewportToSceneCoords(
        clientPoint.x,
        clientPoint.y,
        canvasRect,
        newViewport
      );

      // Points should be the same
      expect(sceneXAfter).toBeCloseTo(sceneXBefore, 1);
      expect(sceneYAfter).toBeCloseTo(sceneYBefore, 1);
    });

    it("applies zoom normalization", () => {
      const viewport: Viewport = { scrollX: 0, scrollY: 0, zoom: 1 };
      const clientPoint = { x: 10, y: 20 };

      const newViewport = zoomAtPoint(viewport, clientPoint, canvasRect, 20);
      expect(newViewport.zoom).toBe(8); // clamped to MAX_ZOOM
    });
  });

  describe("normalizeWheelDelta", () => {
    it("normalizes large trackpad delta", () => {
      expect(normalizeWheelDelta(150)).toBe(0.15);
      expect(normalizeWheelDelta(-150)).toBe(-0.15);
    });

    it("normalizes normal mouse wheel delta", () => {
      expect(normalizeWheelDelta(50)).toBe(0.1);
      expect(normalizeWheelDelta(-50)).toBe(-0.1);
    });

    it("normalizes small delta", () => {
      expect(normalizeWheelDelta(5)).toBe(0.05);
      expect(normalizeWheelDelta(-5)).toBe(-0.05);
    });

    it("preserves sign direction", () => {
      expect(normalizeWheelDelta(100) > 0).toBe(true);
      expect(normalizeWheelDelta(-100) < 0).toBe(true);
    });
  });
});
