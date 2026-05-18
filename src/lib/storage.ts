import type { SceneFile } from "../types/scene";
import { deserializeScene } from "./sceneSerialization";

const STORAGE_KEY = "sketchboard:scene:v1";

export interface SaveResult {
  success: boolean;
  reason?: "quota" | "unknown";
}

export function saveSceneToLocalStorage(sceneFile: SceneFile): SaveResult {
  try {
    const json = JSON.stringify(sceneFile);
    localStorage.setItem(STORAGE_KEY, json);
    return { success: true };
  } catch (error) {
    // Distinguish quota exceeded so the caller can show a useful message.
    const isQuota =
      error instanceof DOMException &&
      (error.name === "QuotaExceededError" ||
        // Firefox uses NS_ERROR_DOM_QUOTA_REACHED (code 1014)
        error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        error.code === 22);
    console.error("Failed to save to localStorage:", error);
    return { success: false, reason: isQuota ? "quota" : "unknown" };
  }
}

export function loadSceneFromLocalStorage():
  | { elements: any[]; appState: any }
  | null {
  try {
    const json = localStorage.getItem(STORAGE_KEY);
    if (!json) {
      return null;
    }

    const parsed = JSON.parse(json);
    return deserializeScene(parsed);
  } catch (error) {
    console.error("Failed to load from localStorage:", error);
    return null;
  }
}

export function clearLocalScene(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error("Failed to clear localStorage:", error);
    return false;
  }
}

export function getLocalSceneSize(): number {
  try {
    const json = localStorage.getItem(STORAGE_KEY);
    return json ? new Blob([json]).size : 0;
  } catch {
    return 0;
  }
}
