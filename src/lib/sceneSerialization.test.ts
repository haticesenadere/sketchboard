import { describe, it, expect } from "vitest";
import { serializeScene, deserializeScene } from "./sceneSerialization";
import type { Element } from "../types/elements";

describe("Scene Serialization", () => {
  const sampleElements: Element[] = [
    {
      id: "rect-1",
      type: "rectangle",
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      strokeColor: "#000000",
      strokeWidth: 2,
      opacity: 1,
      createdAt: 1000,
      updatedAt: 1000,
    } as any,
    {
      id: "text-1",
      type: "text",
      x: 50,
      y: 100,
      text: "Hello",
      fontSize: 16,
      fontFamily: "Arial",
      strokeColor: "#000000",
      opacity: 1,
      createdAt: 2000,
      updatedAt: 2000,
    } as any,
  ];

  const sampleAppState = {
    scrollX: 0,
    scrollY: 0,
    zoom: 1,
    viewBackgroundColor: "#ffffff",
    theme: "light" as const,
  };

  describe("serializeScene", () => {
    it("serializes elements and app state", () => {
      const result = serializeScene(sampleElements, sampleAppState);

      expect(result).toBeDefined();
      expect(result.elements).toHaveLength(2);
      expect(result.appState).toEqual(sampleAppState);
    });

    it("preserves all element properties", () => {
      const result = serializeScene(sampleElements, sampleAppState);

      const rectElement = result.elements.find((el) => el.id === "rect-1");
      expect(rectElement).toEqual(sampleElements[0]);
    });

    it("handles empty elements array", () => {
      const result = serializeScene([], sampleAppState);
      expect(result.elements).toHaveLength(0);
      expect(result.appState).toEqual(sampleAppState);
    });

    it("includes version info", () => {
      const result = serializeScene(sampleElements, sampleAppState);
      expect(result.version).toBeDefined();
    });
  });

  describe("deserializeScene", () => {
    it("deserializes valid scene file", () => {
      const serialized = serializeScene(sampleElements, sampleAppState);
      const result = deserializeScene(serialized);

      expect(result).toBeDefined();
      expect(result?.elements).toHaveLength(2);
      expect(result?.appState).toEqual(sampleAppState);
    });

    it("rejects invalid JSON", () => {
      const result = deserializeScene("{invalid json}");
      expect(result).toBeNull();
    });

    it("rejects non-object input", () => {
      const result = deserializeScene("not an object");
      expect(result).toBeNull();
    });

    it("rejects missing elements array", () => {
      const invalid = { appState: sampleAppState };
      const result = deserializeScene(invalid);
      expect(result).toBeNull();
    });

    it("rejects invalid element type", () => {
      const invalid = {
        elements: [{ id: "test", type: "invalid-type" }],
        appState: sampleAppState,
      };
      const result = deserializeScene(invalid);
      expect(result).toBeNull();
    });

    it("rejects scene without appState", () => {
      const minimalInput = {
        type: "sketchboard",
        version: 1,
        elements: sampleElements,
        // no appState - should fail validation
      };

      const result = deserializeScene(minimalInput);
      expect(result).toBeNull();
    });

    it("deserializes with valid structure", () => {
      const serialized = serializeScene(sampleElements, sampleAppState);
      const result = deserializeScene(serialized);

      // Should have valid structure
      expect(Array.isArray(result?.elements)).toBe(true);
      expect(result?.elements?.length).toBe(sampleElements.length);
      expect(result?.appState?.zoom).toBeDefined();
    });

    it("preserves text element properties", () => {
      const serialized = serializeScene(sampleElements, sampleAppState);
      const result = deserializeScene(serialized);

      const textEl = result?.elements.find((el) => el.id === "text-1") as any;
      expect(textEl.text).toBe("Hello");
      expect(textEl.fontSize).toBe(16);
      expect(textEl.fontFamily).toBe("Arial");
    });
  });

  describe("Round-trip serialization", () => {
    it("elements survive serialize -> deserialize cycle", () => {
      const serialized = serializeScene(sampleElements, sampleAppState);
      const deserialized = deserializeScene(serialized);

      expect(deserialized?.elements).toHaveLength(sampleElements.length);

      deserialized?.elements.forEach((el, idx) => {
        expect(el.id).toBe(sampleElements[idx].id);
        expect(el.type).toBe(sampleElements[idx].type);
        expect(el.x).toBe(sampleElements[idx].x);
      });
    });

    it("app state survives round trip", () => {
      const serialized = serializeScene(sampleElements, sampleAppState);
      const deserialized = deserializeScene(serialized);

      expect(deserialized?.appState.scrollX).toBe(sampleAppState.scrollX);
      expect(deserialized?.appState.zoom).toBe(sampleAppState.zoom);
      expect(deserialized?.appState.theme).toBe(sampleAppState.theme);
    });
  });
});
