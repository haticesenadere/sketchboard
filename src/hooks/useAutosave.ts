import { useEffect, useRef } from "react";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { useToastStore } from "../store/toastStore";
import { serializeScene } from "../lib/sceneSerialization";
import { saveSceneToLocalStorage } from "../lib/storage";

const AUTOSAVE_DELAY = 500; // ms

export function useAutosave() {
  // Selector pattern keeps autosave inert during pointer-move ticks.
  const elements = useWhiteboardStore((s) => s.elements);
  const viewport = useWhiteboardStore((s) => s.viewport);
  const theme = useWhiteboardStore((s) => s.theme);
  const addToast = useToastStore((s) => s.addToast);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>("");
  const lastThemeRef = useRef<string>(theme);

  // Save scene changes
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      const appState = {
        scrollX: viewport.scrollX,
        scrollY: viewport.scrollY,
        zoom: viewport.zoom,
        viewBackgroundColor: "#ffffff",
        theme: theme as "light" | "dark",
      };

      const sceneFile = serializeScene(elements, appState);
      const sceneJson = JSON.stringify(sceneFile);

      if (sceneJson !== lastSavedRef.current) {
        const result = saveSceneToLocalStorage(sceneFile);
        if (result.success) {
          lastSavedRef.current = sceneJson;
          // Quiet success: most users don't want a toast every keystroke.
          // Keeping the toast minimal mirrors Excalidraw's silent autosave.
        } else if (result.reason === "quota") {
          addToast(
            "Local storage is full — export your scene to keep editing.",
            "warning",
            6000
          );
        } else {
          addToast("Failed to save scene locally", "error", 4000);
        }
      }
    }, AUTOSAVE_DELAY);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [elements, viewport, theme, addToast]);

  // Save theme changes immediately
  useEffect(() => {
    if (theme !== lastThemeRef.current) {
      localStorage.setItem("sketchboard:theme", theme);
      lastThemeRef.current = theme;
    }
  }, [theme]);
}
