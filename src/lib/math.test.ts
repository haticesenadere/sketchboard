import { describe, it, expect } from "vitest";
import { distance, clamp, getElementBounds } from "./math";

describe("Math Utilities", () => {
  describe("distance", () => {
    it("calculates distance between two points", () => {
      const result = distance(0, 0, 3, 4);
      expect(result).toBe(5); // 3-4-5 triangle
    });

    it("handles negative coordinates", () => {
      const result = distance(-3, -4, 0, 0);
      expect(result).toBe(5);
    });

    it("calculates zero distance for same point", () => {
      const result = distance(5, 5, 5, 5);
      expect(result).toBe(0);
    });

    it("handles floating point coordinates", () => {
      const result = distance(0, 0, 1.5, 2);
      expect(result).toBeCloseTo(2.5, 1);
    });
  });

  describe("clamp", () => {
    it("returns value when within range", () => {
      expect(clamp(5, 0, 10)).toBe(5);
    });

    it("clamps to min", () => {
      expect(clamp(-5, 0, 10)).toBe(0);
    });

    it("clamps to max", () => {
      expect(clamp(15, 0, 10)).toBe(10);
    });

    it("handles negative ranges", () => {
      expect(clamp(-5, -10, 0)).toBe(-5);
      expect(clamp(-15, -10, 0)).toBe(-10);
    });

    it("handles equal min and max", () => {
      expect(clamp(5, 5, 5)).toBe(5);
    });

    it("handles floating point values", () => {
      expect(clamp(5.5, 0, 10)).toBe(5.5);
      expect(clamp(15.5, 0, 10)).toBe(10);
    });
  });

  describe("getElementBounds", () => {
    it("calculates bounds for normal rectangle", () => {
      const bounds = getElementBounds(10, 20, 100, 50);
      expect(bounds).toEqual({
        left: 10,
        top: 20,
        right: 110,
        bottom: 70,
        width: 100,
        height: 50,
      });
    });

    it("normalizes negative width", () => {
      const bounds = getElementBounds(100, 20, -100, 50);
      expect(bounds.left).toBe(0);
      expect(bounds.right).toBe(100);
      expect(bounds.width).toBe(100);
    });

    it("normalizes negative height", () => {
      const bounds = getElementBounds(10, 70, 100, -50);
      expect(bounds.top).toBe(20);
      expect(bounds.bottom).toBe(70);
      expect(bounds.height).toBe(50);
    });

    it("handles zero dimensions", () => {
      const bounds = getElementBounds(50, 50, 0, 0);
      expect(bounds.width).toBe(0);
      expect(bounds.height).toBe(0);
      expect(bounds.left).toBe(50);
      expect(bounds.top).toBe(50);
    });

    it("handles large coordinates", () => {
      const bounds = getElementBounds(1000000, 2000000, 500000, 300000);
      expect(bounds.left).toBe(1000000);
      expect(bounds.top).toBe(2000000);
      expect(bounds.right).toBe(1500000);
      expect(bounds.bottom).toBe(2300000);
    });
  });
});
