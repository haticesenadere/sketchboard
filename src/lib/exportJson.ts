import type { SceneFile } from "../types/scene";

export function downloadSceneAsJSON(sceneFile: SceneFile): void {
  try {
    const json = JSON.stringify(sceneFile, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 19).replace(/[-:]/g, "");
    const fileName = `sketchboard-${dateStr}.json`;

    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Failed to export JSON:", error);
    throw new Error("Failed to export scene as JSON");
  }
}
