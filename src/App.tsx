import { useEffect } from "react";
import { WhiteboardCanvas } from "./components/WhiteboardCanvas";
import { Toolbar } from "./components/Toolbar";
import { ZoomControls } from "./components/ZoomControls";
import { StylePanel } from "./components/StylePanel";
import { TextEditorOverlay } from "./components/TextEditorOverlay";
import { ToastContainer } from "./components/Toast";
import { EmptyStateHint } from "./components/EmptyStateHint";
import { useWhiteboardStore } from "./store/whiteboardStore";
import { useToastStore } from "./store/toastStore";
import { loadSceneFromLocalStorage } from "./lib/storage";
import { useAutosave } from "./hooks/useAutosave";
import { getTokens } from "./theme/tokens";

function AppContent() {
  // Selector pattern: theme change should only re-render when theme changes;
  // EmptyStateHint visibility tied to `isEmpty` boolean, not the full array.
  const theme = useWhiteboardStore((s) => s.theme);
  const isEmpty = useWhiteboardStore((s) => s.elements.length === 0);
  const tokens = getTokens(theme);
  useAutosave();

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  return (
    <div
      className="w-screen h-screen overflow-hidden relative"
      style={{
        backgroundColor: tokens.appBackground,
        color: tokens.textPrimary,
      }}
    >
      {/* Canvas fills the entire viewport. The toolbar floats over its top
          edge with a translucent backdrop. Other overlays are fixed-position
          so they sit on top of the canvas without affecting its size. */}
      <WhiteboardCanvas />
      <EmptyStateHint isEmpty={isEmpty} theme={theme} />
      <Toolbar />
      <StylePanel />
      <ZoomControls />
      <TextEditorOverlay />
      <ToastContainer />
    </div>
  );
}

function App() {
  useEffect(() => {
    const { loadScene, setTheme } = useWhiteboardStore.getState();
    const { addToast } = useToastStore.getState();

    const savedTheme = localStorage.getItem("sketchboard:theme") as "light" | "dark" | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }

    const savedScene = loadSceneFromLocalStorage();
    if (savedScene) {
      try {
        loadScene(savedScene.elements, savedScene.appState);
        if (savedScene.appState.theme) {
          setTheme(savedScene.appState.theme);
        }
        addToast("Scene restored from local storage", "success", 2000);
      } catch (error) {
        console.error("Failed to load saved scene:", error);
        addToast("Failed to restore saved scene", "error");
      }
    }
  }, []);

  return <AppContent />;
}

export default App;
