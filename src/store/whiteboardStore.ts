import { create } from "zustand";
import type { Element } from "../types/elements";
import type { Tool, ToolState } from "../types/tools";
import type { Viewport } from "../types/viewport";
import type { SceneFile, AppState } from "../types/scene";
import { DEFAULT_VIEWPORT, MIN_ZOOM, MAX_ZOOM } from "../types/viewport";
import { clamp } from "../lib/math";
import { generateId } from "../lib/ids";
import { serializeScene } from "../lib/sceneSerialization";
import { useHistoryStore } from "./historyStore";

interface ResizeHandle {
  elementId: string;
  handle: "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "start" | "end";
}

interface MarqueeSelection {
  start: { x: number; y: number };
  end: { x: number; y: number };
}

interface WhiteboardState {
  elements: Element[];
  viewport: Viewport;
  tool: ToolState;
  selectedElementIds: string[];
  draggedElementId: string | null;
  theme: "light" | "dark";
  editingTextElementId: string | null;
  isMultiSelectMode: boolean;
  marqueeSelection: MarqueeSelection | null;
  resizingHandle: ResizeHandle | null;
  showHelpModal: boolean;

  // Element actions
  addElement: (element: Element) => void;
  updateElement: (id: string, updates: Partial<Element>) => void;
  deleteElement: (id: string) => void;
  deleteSelectedElements: () => void;
  clearElements: () => void;

  // Viewport actions
  pan: (deltaX: number, deltaY: number) => void;
  zoom: (delta: number, centerX: number, centerY: number) => void;
  setZoom: (zoom: number) => void;
  resetZoom: () => void;
  setViewport: (viewport: Viewport) => void;

  // Tool actions
  setActiveTool: (tool: Tool) => void;
  startDrawing: (startX: number, startY: number, type: Tool) => void;
  updateDraft: (currentX: number, currentY: number) => void;
  finalizeDraft: (element: Element | null) => void;
  setPanning: (isPanning: boolean) => void;

  // Selection actions
  selectElement: (elementId: string) => void;
  addToSelection: (elementId: string) => void;
  removeFromSelection: (elementId: string) => void;
  selectMultiple: (elementIds: string[]) => void;
  clearSelection: () => void;
  setDraggedElement: (elementId: string | null) => void;
  setMultiSelectMode: (enabled: boolean) => void;

  // Marquee selection actions
  setMarqueeSelection: (start: { x: number; y: number }, end: { x: number; y: number }) => void;
  clearMarqueeSelection: () => void;

  // Resize actions
  startResizing: (elementId: string, handle: ResizeHandle["handle"]) => void;
  updateResizing: (newX: number, newY: number) => void;
  finishResizing: () => void;

  // Style actions
  updateSelectedElementsStyle: (updates: Partial<Element>) => void;

  // Text editing actions
  setEditingTextElementId: (id: string | null) => void;
  addTextElement: (x: number, y: number, text: string, fontSize: number, fontFamily: string) => string;
  updateTextElement: (id: string, text: string, width?: number, height?: number) => void;

  // Theme actions
  setTheme: (theme: "light" | "dark") => void;
  toggleTheme: () => void;

  // UI actions
  setShowHelpModal: (show: boolean) => void;

  // History actions
  undo: () => void;
  redo: () => void;
  pushHistory: (label?: string) => void;
  beginHistoryTransaction: (label: string) => void;
  commitHistoryTransaction: () => void;
  cancelHistoryTransaction: () => void;

  // Scene actions
  loadScene: (elements: Element[], appState: AppState) => void;
  resetScene: () => void;
  getSceneFile: () => SceneFile;
}

export const useWhiteboardStore = create<WhiteboardState>((set, get) => ({
  elements: [],
  viewport: DEFAULT_VIEWPORT,
  tool: {
    activeTool: "select",
    isDrawing: false,
    isPanning: false,
    draftElement: null,
  },
  selectedElementIds: [],
  draggedElementId: null,
  theme: "light",
  editingTextElementId: null,
  isMultiSelectMode: false,
  marqueeSelection: null,
  resizingHandle: null,
  showHelpModal: false,

  addElement: (element) =>
    set((state) => ({
      elements: [...state.elements, element],
    })),

  updateElement: (id, updates) =>
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id ? ({ ...el, ...updates, updatedAt: Date.now() } as Element) : el
      ),
    })),

  deleteElement: (id) =>
    set((state) => ({
      elements: state.elements.filter((el) => el.id !== id),
      selectedElementIds: state.selectedElementIds.filter((eid) => eid !== id),
    })),

  deleteSelectedElements: () =>
    set((state) => ({
      elements: state.elements.filter(
        (el) => !state.selectedElementIds.includes(el.id)
      ),
      selectedElementIds: [],
    })),

  clearElements: () =>
    set({
      elements: [],
      selectedElementIds: [],
    }),

  pan: (deltaX, deltaY) =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        scrollX: state.viewport.scrollX - deltaX / state.viewport.zoom,
        scrollY: state.viewport.scrollY - deltaY / state.viewport.zoom,
      },
    })),

  zoom: (delta, centerX, centerY) =>
    set((state) => {
      const oldZoom = state.viewport.zoom;
      const newZoom = clamp(oldZoom * (1 + delta * 0.1), MIN_ZOOM, MAX_ZOOM);
      const zoomFactor = newZoom / oldZoom;

      return {
        viewport: {
          ...state.viewport,
          zoom: newZoom,
          scrollX:
            centerX - (centerX - state.viewport.scrollX) / zoomFactor,
          scrollY:
            centerY - (centerY - state.viewport.scrollY) / zoomFactor,
        },
      };
    }),

  setZoom: (zoom) =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM),
      },
    })),

  resetZoom: () =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: 1,
        scrollX: 0,
        scrollY: 0,
      },
    })),

  setViewport: (viewport) =>
    set({
      viewport,
    }),

  setActiveTool: (tool) =>
    set((state) => ({
      tool: {
        ...state.tool,
        activeTool: tool,
        draftElement: null,
      },
    })),

  startDrawing: (startX, startY, type) =>
    set((state) => ({
      tool: {
        ...state.tool,
        isDrawing: true,
        draftElement: {
          startX,
          startY,
          currentX: startX,
          currentY: startY,
          type,
        },
      },
    })),

  updateDraft: (currentX, currentY) =>
    set((state) => ({
      tool: {
        ...state.tool,
        draftElement: state.tool.draftElement
          ? {
              ...state.tool.draftElement,
              currentX,
              currentY,
            }
          : null,
      },
    })),

  finalizeDraft: (element) =>
    set((state) => {
      const newState: Partial<WhiteboardState> = {
        tool: {
          ...state.tool,
          isDrawing: false,
          draftElement: null,
        },
      };

      if (element) {
        newState.elements = [...state.elements, element];
      }

      return newState;
    }),

  setPanning: (isPanning) =>
    set((state) => ({
      tool: {
        ...state.tool,
        isPanning,
      },
    })),

  selectElement: (elementId) =>
    set({
      selectedElementIds: [elementId],
    }),

  clearSelection: () =>
    set({
      selectedElementIds: [],
    }),

  addToSelection: (elementId) =>
    set((state) => ({
      selectedElementIds: state.selectedElementIds.includes(elementId)
        ? state.selectedElementIds
        : [...state.selectedElementIds, elementId],
    })),

  removeFromSelection: (elementId) =>
    set((state) => ({
      selectedElementIds: state.selectedElementIds.filter((id) => id !== elementId),
    })),

  selectMultiple: (elementIds) =>
    set({
      selectedElementIds: elementIds,
    }),

  setDraggedElement: (elementId) =>
    set({
      draggedElementId: elementId,
    }),

  setMultiSelectMode: (enabled) =>
    set({
      isMultiSelectMode: enabled,
    }),

  setMarqueeSelection: (start, end) =>
    set({
      marqueeSelection: { start, end },
    }),

  clearMarqueeSelection: () =>
    set({
      marqueeSelection: null,
    }),

  startResizing: (elementId, handle) =>
    set({
      resizingHandle: { elementId, handle },
    }),

  updateResizing: (newX, newY) =>
    set((state) => {
      if (!state.resizingHandle) return state;

      const element = state.elements.find((el) => el.id === state.resizingHandle!.elementId) as any;
      if (!element) return state;

      const handle = state.resizingHandle.handle;
      const updates: any = {};

      if (element.type === "line" || element.type === "arrow") {
        if (handle === "start") {
          updates.startX = newX;
          updates.startY = newY;
          updates.x = Math.min(newX, element.endX);
          updates.y = Math.min(newY, element.endY);
          updates.width = Math.abs(element.endX - newX);
          updates.height = Math.abs(element.endY - newY);
        } else if (handle === "end") {
          updates.endX = newX;
          updates.endY = newY;
          updates.x = Math.min(element.startX, newX);
          updates.y = Math.min(element.startY, newY);
          updates.width = Math.abs(newX - element.startX);
          updates.height = Math.abs(newY - element.startY);
        }
      } else {
        switch (handle) {
          case "nw":
            updates.x = newX;
            updates.y = newY;
            updates.width = element.x + element.width - newX;
            updates.height = element.y + element.height - newY;
            break;
          case "n":
            updates.y = newY;
            updates.height = element.y + element.height - newY;
            break;
          case "ne":
            updates.y = newY;
            updates.width = newX - element.x;
            updates.height = element.y + element.height - newY;
            break;
          case "e":
            updates.width = newX - element.x;
            break;
          case "se":
            updates.width = newX - element.x;
            updates.height = newY - element.y;
            break;
          case "s":
            updates.height = newY - element.y;
            break;
          case "sw":
            updates.x = newX;
            updates.width = element.x + element.width - newX;
            updates.height = newY - element.y;
            break;
          case "w":
            updates.x = newX;
            updates.width = element.x + element.width - newX;
            break;
        }
      }

      return {
        elements: state.elements.map((el) =>
          el.id === state.resizingHandle!.elementId
            ? ({ ...el, ...updates, updatedAt: Date.now() } as Element)
            : el
        ),
      };
    }),

  finishResizing: () =>
    set((state) => {
      if (!state.resizingHandle) return { resizingHandle: null };
      const elementId = state.resizingHandle.elementId;
      // Normalize negative width/height back to positive once the user
      // releases (Bug R-2). During the drag we let the values go negative
      // so the renderer's getElementBounds keeps the rect visually
      // well-formed; on release we re-anchor so persisted state, hit
      // testing, marquee, and export all see canonical dimensions.
      return {
        resizingHandle: null,
        elements: state.elements.map((el) => {
          if (el.id !== elementId) return el;
          const e = el as any;
          let nextX = e.x;
          let nextY = e.y;
          let nextWidth = e.width;
          let nextHeight = e.height;
          if (typeof nextWidth === "number" && nextWidth < 0) {
            nextX = e.x + nextWidth;
            nextWidth = -nextWidth;
          }
          if (typeof nextHeight === "number" && nextHeight < 0) {
            nextY = e.y + nextHeight;
            nextHeight = -nextHeight;
          }
          if (nextX === e.x && nextY === e.y && nextWidth === e.width && nextHeight === e.height) {
            return el;
          }
          return { ...e, x: nextX, y: nextY, width: nextWidth, height: nextHeight, updatedAt: Date.now() } as Element;
        }),
      };
    }),

  /**
   * Snapshot the CURRENT scene as a restore point. Call BEFORE mutating.
   * (Plan BUG-U1/U2 fix — history semantics now match user expectation:
   * undo restores the state from before the most recent action.)
   */
  pushHistory: (label) => {
    const state = useWhiteboardStore.getState();
    useHistoryStore.getState().pushSnapshot(state.elements, label);
  },

  beginHistoryTransaction: (label) => {
    const state = useWhiteboardStore.getState();
    useHistoryStore.getState().beginTransaction(label, state.elements);
  },

  commitHistoryTransaction: () => {
    const state = useWhiteboardStore.getState();
    useHistoryStore.getState().commitTransaction(state.elements);
  },

  cancelHistoryTransaction: () => {
    useHistoryStore.getState().cancelTransaction();
  },

  undo: () => {
    const state = useWhiteboardStore.getState();
    const restored = useHistoryStore.getState().undo(state.elements);
    if (restored) {
      set({
        elements: restored,
        selectedElementIds: [],
      });
    }
  },

  redo: () => {
    const state = useWhiteboardStore.getState();
    const restored = useHistoryStore.getState().redo(state.elements);
    if (restored) {
      set({
        elements: restored,
        selectedElementIds: [],
      });
    }
  },

  loadScene: (elements, appState) => {
    set({
      elements,
      viewport: {
        scrollX: appState.scrollX,
        scrollY: appState.scrollY,
        zoom: appState.zoom,
      },
      selectedElementIds: [],
      tool: {
        activeTool: "select",
        isDrawing: false,
        isPanning: false,
        draftElement: null,
      },
    });
    useHistoryStore.getState().clear();
  },

  resetScene: () => {
    // Snapshot the current scene BEFORE wiping so "Clear canvas" remains
    // undoable (Bug H-3). Previously this called historyStore.clear() too,
    // which deleted the snapshot we just pushed.
    get().pushHistory("clear-all");
    set({
      elements: [],
      viewport: DEFAULT_VIEWPORT,
      selectedElementIds: [],
      tool: {
        activeTool: "select",
        isDrawing: false,
        isPanning: false,
        draftElement: null,
      },
    });
  },

  getSceneFile: (): SceneFile => {
    const state = get();
    const appState: AppState = {
      scrollX: state.viewport.scrollX,
      scrollY: state.viewport.scrollY,
      zoom: state.viewport.zoom,
      viewBackgroundColor: "#ffffff",
      theme: state.theme,
    };
    return serializeScene(state.elements, appState);
  },

  updateSelectedElementsStyle: (updates) => {
    // When inside a transaction (e.g., slider drag), suppress the per-call
    // snapshot so we get a single undo entry for the whole drag (HIST-1).
    const inTx = useHistoryStore.getState().transaction.inTransaction;
    if (!inTx) {
      get().pushHistory("style-change");
    }
    set((state) => ({
      elements: state.elements.map((el) =>
        state.selectedElementIds.includes(el.id)
          ? ({ ...el, ...updates, updatedAt: Date.now() } as Element)
          : el
      ),
    }));
  },

  setTheme: (theme) => {
    set({ theme });
  },

  toggleTheme: () => {
    set((state) => ({
      theme: state.theme === "light" ? "dark" : "light",
    }));
  },

  setShowHelpModal: (show) => {
    set({ showHelpModal: show });
  },

  setEditingTextElementId: (id) => {
    set({ editingTextElementId: id });
  },

  addTextElement: (x, y, text, fontSize, fontFamily) => {
    const id = generateId();
    // Default to a theme-appropriate ink color so new text is readable in
    // both light and dark mode (DK-1). Users can still recolor via StylePanel.
    const strokeColor = get().theme === "dark" ? "#f8fafc" : "#0f172a";
    const element: Element = {
      id,
      type: "text",
      x,
      y,
      text,
      fontSize,
      fontFamily,
      strokeColor,
      opacity: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as any;

    // Snapshot the pre-mutation state so undo restores it.
    get().pushHistory("text-create");
    set((state) => ({
      elements: [...state.elements, element],
    }));
    return id;
  },

  updateTextElement: (id, text, width, height) => {
    get().pushHistory("text-edit");
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id
          ? ({
              ...el,
              text,
              width: width !== undefined ? width : (el as any).width,
              height: height !== undefined ? height : (el as any).height,
              updatedAt: Date.now(),
            } as Element)
          : el
      ),
    }));
  },
}));
