import type { Element } from "../types/elements";
import type { AppState, SceneFile } from "../types/scene";
import { DEFAULT_VIEWPORT } from "../types/viewport";

export function serializeScene(
  elements: Element[],
  appState: AppState
): SceneFile {
  return {
    type: "sketchboard",
    version: 1,
    source: "sketchboard",
    elements,
    appState,
    files: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function deserializeScene(
  json: unknown
): { elements: Element[]; appState: AppState } | null {
  try {
    const data = json as SceneFile;

    if (!validateSceneFile(data)) {
      return null;
    }

    const migratedData = migrateSceneFile(data);
    const elements = migrateElements(migratedData.elements || []);

    return {
      elements,
      appState: migratedData.appState || getDefaultAppState(),
    };
  } catch {
    return null;
  }
}

export function validateSceneFile(data: unknown): boolean {
  if (!data || typeof data !== "object") {
    return false;
  }

  const file = data as Record<string, unknown>;

  if (file.type !== "sketchboard") {
    return false;
  }

  if (typeof file.version !== "number") {
    return false;
  }

  if (!Array.isArray(file.elements)) {
    return false;
  }

  if (!file.appState || typeof file.appState !== "object") {
    return false;
  }

  return true;
}

export function migrateSceneFile(data: SceneFile): SceneFile {
  // Version 1 is current, no migration needed yet
  // This function will handle future migrations
  if (data.version === 1) {
    return {
      ...data,
      appState: {
        scrollX:
          typeof data.appState.scrollX === "number"
            ? data.appState.scrollX
            : 0,
        scrollY:
          typeof data.appState.scrollY === "number"
            ? data.appState.scrollY
            : 0,
        zoom:
          typeof data.appState.zoom === "number" ? data.appState.zoom : 1,
        viewBackgroundColor:
          data.appState.viewBackgroundColor || "#ffffff",
        theme: data.appState.theme || "light",
      },
    };
  }

  return data;
}

/**
 * Backfill `startX/startY/endX/endY` on legacy line/arrow elements that were
 * exported before these fields existed (TYPE-1 / IMP-1).
 */
function migrateElements(elements: Element[]): Element[] {
  return elements.map((el) => {
    const e = el as any;
    if ((el.type === "line" || el.type === "arrow") &&
        (typeof e.startX !== "number" || typeof e.endX !== "number")) {
      return {
        ...el,
        startX: typeof e.startX === "number" ? e.startX : e.x,
        startY: typeof e.startY === "number" ? e.startY : e.y,
        endX: typeof e.endX === "number" ? e.endX : e.x + (e.width || 0),
        endY: typeof e.endY === "number" ? e.endY : e.y + (e.height || 0),
      } as Element;
    }
    return el;
  });
}

export function getDefaultAppState(): AppState {
  return {
    scrollX: DEFAULT_VIEWPORT.scrollX,
    scrollY: DEFAULT_VIEWPORT.scrollY,
    zoom: DEFAULT_VIEWPORT.zoom,
    viewBackgroundColor: "#ffffff",
    theme: "light",
  };
}
