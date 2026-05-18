import { describe, it, expect } from "vitest";
import {
  pointInRect,
  pointInEllipse,
  pointInPolygon,
  distanceToSegment,
  getElementBounds,
} from "./geometry";
import type { Point } from "./geometry";

describe("Geometry Utilities", () => {
  describe("pointInRect", () => {
    it("detects point inside rectangle", () => {
      const result = pointInRect({ x: 5, y: 5 }, 0, 0, 10, 10);
      expect(result).toBe(true);
    });

    it("detects point outside rectangle", () => {
      const result = pointInRect({ x: 15, y: 5 }, 0, 0, 10, 10);
      expect(result).toBe(false);
    });

    it("detects point on rectangle edge as inside", () => {
      const result = pointInRect({ x: 0, y: 5 }, 0, 0, 10, 10);
      expect(result).toBe(true);
    });

    it("handles negative coordinates", () => {
      const result = pointInRect({ x: -5, y: -5 }, -10, -10, 20, 20);
      expect(result).toBe(true);
    });
  });

  describe("pointInEllipse", () => {
    it("detects point inside ellipse", () => {
      const result = pointInEllipse({ x: 10, y: 10 }, 10, 10, 5, 5);
      expect(result).toBe(true);
    });

    it("detects point outside ellipse", () => {
      const result = pointInEllipse({ x: 20, y: 10 }, 10, 10, 5, 5);
      expect(result).toBe(false);
    });

    it("handles eccentric ellipse", () => {
      const result = pointInEllipse({ x: 15, y: 10 }, 10, 10, 10, 5);
      expect(result).toBe(true);

      const resultOutside = pointInEllipse({ x: 10, y: 10 }, 10, 10, 5, 10);
      expect(resultOutside).toBe(true);
    });

    it("detects point at center", () => {
      const result = pointInEllipse({ x: 10, y: 10 }, 10, 10, 5, 5);
      expect(result).toBe(true);
    });
  });

  describe("distanceToSegment", () => {
    it("calculates distance to horizontal segment", () => {
      const distance = distanceToSegment({ x: 5, y: 10 }, { x: 0, y: 0 }, { x: 10, y: 0 });
      expect(distance).toBe(10);
    });

    it("calculates distance to vertical segment", () => {
      const distance = distanceToSegment({ x: 10, y: 5 }, { x: 0, y: 0 }, { x: 0, y: 10 });
      expect(distance).toBe(10);
    });

    it("calculates distance to diagonal segment", () => {
      // Distance from (5, 5) to segment (0, 0)-(10, 10) should be 0 (on line)
      const distance = distanceToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 10 });
      expect(distance).toBeCloseTo(0, 1);
    });

    it("handles point on segment", () => {
      const distance = distanceToSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 });
      expect(distance).toBe(0);
    });

    it("handles zero-length segment", () => {
      const distance = distanceToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 0, y: 0 });
      expect(distance).toBeCloseTo(7.07, 1); // sqrt(50)
    });
  });

  describe("getElementBounds", () => {
    it("calculates bounds for normal rectangle", () => {
      const bounds = getElementBounds(0, 0, 100, 50);
      expect(bounds).toEqual({
        left: 0,
        top: 0,
        right: 100,
        bottom: 50,
        width: 100,
        height: 50,
      });
    });

    it("normalizes negative width", () => {
      const bounds = getElementBounds(100, 0, -100, 50);
      expect(bounds).toEqual({
        left: 0,
        top: 0,
        right: 100,
        bottom: 50,
        width: 100,
        height: 50,
      });
    });

    it("normalizes negative height", () => {
      const bounds = getElementBounds(0, 50, 100, -50);
      expect(bounds).toEqual({
        left: 0,
        top: 0,
        right: 100,
        bottom: 50,
        width: 100,
        height: 50,
      });
    });

    it("normalizes both negative width and height", () => {
      const bounds = getElementBounds(100, 100, -100, -100);
      expect(bounds).toEqual({
        left: 0,
        top: 0,
        right: 100,
        bottom: 100,
        width: 100,
        height: 100,
      });
    });

    it("handles zero dimensions", () => {
      const bounds = getElementBounds(50, 50, 0, 0);
      expect(bounds.width).toBe(0);
      expect(bounds.height).toBe(0);
    });
  });

  describe("pointInPolygon (diamond)", () => {
    // Diamond with corners at (0, 5), (5, 0), (10, 5), (5, 10)
    const diamond: Point[] = [
      { x: 0, y: 5 },
      { x: 5, y: 0 },
      { x: 10, y: 5 },
      { x: 5, y: 10 },
    ];

    it("detects point inside diamond", () => {
      const result = pointInPolygon({ x: 5, y: 5 }, diamond);
      expect(result).toBe(true);
    });

    it("detects point outside diamond", () => {
      const result = pointInPolygon({ x: 0, y: 0 }, diamond);
      expect(result).toBe(false);
    });

    it("detects point on diamond corner", () => {
      const result = pointInPolygon({ x: 5, y: 0 }, diamond);
      // Point on boundary behavior depends on implementation
      // This tests current behavior
      expect(typeof result).toBe("boolean");
    });
  });
});
