import { useEffect, useRef, useCallback } from "react";
import type { Element } from "../types/elements";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { CanvasRenderer } from "../renderer/canvasRenderer";
import { viewportToSceneCoords, normalizeWheelDelta } from "../lib/coords";
import { generateId } from "../lib/ids";
import { distance } from "../lib/math";
import { hitTestElements } from "../hit-testing/hitTest";
import { useTextEditorOpen } from "./TextEditorOverlay";

const MIN_ELEMENT_SIZE = 3;
let lastClickTime = 0;
let lastClickElementId = "";

export function WhiteboardCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const lastPanPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragElementStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const pencilPointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const marqueeStartRef = useRef<{ x: number; y: number } | null>(null);
  const isMultiSelectRef = useRef(false);
  const draggedElementsStartPosRef = useRef<Map<string, any>>(new Map());

  const openTextEditor = useTextEditorOpen();

  const {
    elements,
    viewport,
    tool,
    selectedElementIds,
    draggedElementId,
    theme,
    marqueeSelection,
    resizingHandle,
    showHelpModal,
    editingTextElementId,
    addElement,
    pan,
    zoom,
    startDrawing,
    updateDraft,
    finalizeDraft,
    setPanning,
    setActiveTool,
    selectElement,
    clearSelection,
    setDraggedElement,
    updateElement,
    deleteSelectedElements,
    pushHistory,
    undo,
    redo,
    addToSelection,
    removeFromSelection,
    selectMultiple,
    setMultiSelectMode,
    setMarqueeSelection,
    clearMarqueeSelection,
    startResizing,
    updateResizing,
    finishResizing,
    beginHistoryTransaction,
    commitHistoryTransaction,
    setShowHelpModal,
  } = useWhiteboardStore();

  // Initialize canvas and renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    rendererRef.current = new CanvasRenderer(canvas);

    // Re-measure after first layout — on initial mount the canvas may briefly
    // report 0×0 before CSS settles. rAF ensures the first paint uses real size.
    requestAnimationFrame(() => {
      rendererRef.current?.resize();
    });

    const handleResize = () => {
      rendererRef.current?.resize();
    };

    window.addEventListener("resize", handleResize);

    // ResizeObserver catches layout changes that don't trigger window resize
    // (e.g. devtools panel opening, mobile address bar collapsing).
    const ro = new ResizeObserver(() => {
      rendererRef.current?.resize();
    });
    ro.observe(canvas);

    return () => {
      window.removeEventListener("resize", handleResize);
      ro.disconnect();
    };
  }, []);

  // Update renderer theme
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    renderer.setTheme(theme);
  }, [theme]);

  // Render loop
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    renderer.renderScene(
      elements,
      viewport,
      tool.draftElement,
      selectedElementIds,
      marqueeSelection,
      editingTextElementId
    );
  }, [elements, viewport, tool.draftElement, selectedElementIds, marqueeSelection, resizingHandle, editingTextElementId]);

  const getCanvasCoords = useCallback((clientX: number, clientY: number) => {
    if (!canvasRef.current) return [0, 0];
    const rect = canvasRef.current.getBoundingClientRect();
    return viewportToSceneCoords(clientX, clientY, rect, viewport);
  }, [viewport]);

  const hitTestResizeHandle = useCallback((clientX: number, clientY: number) => {
    const tolerance = 6;

    for (const elementId of selectedElementIds) {
      const element = elements.find((el) => el.id === elementId) as any;
      if (!element) continue;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) continue;

      let bounds;
      if (element.type === "freedraw") {
        if (element.points.length === 0) continue;
        const xs = element.points.map((p: any) => p.x);
        const ys = element.points.map((p: any) => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        bounds = { left: minX, top: minY, right: maxX, bottom: maxY, width: maxX - minX, height: maxY - minY };
      } else {
        bounds = {
          left: element.x,
          top: element.y,
          right: element.x + element.width,
          bottom: element.y + element.height,
          width: element.width,
          height: element.height,
        };
      }

      const screenLeft = (bounds.left - viewport.scrollX) * viewport.zoom + rect.left;
      const screenTop = (bounds.top - viewport.scrollY) * viewport.zoom + rect.top;
      const screenWidth = bounds.width * viewport.zoom;
      const screenHeight = bounds.height * viewport.zoom;
      const screenRight = screenLeft + screenWidth;
      const screenBottom = screenTop + screenHeight;

      const handles = [
        { x: screenLeft, y: screenTop, handle: "nw" },
        { x: screenLeft + screenWidth / 2, y: screenTop, handle: "n" },
        { x: screenRight, y: screenTop, handle: "ne" },
        { x: screenRight, y: screenTop + screenHeight / 2, handle: "e" },
        { x: screenRight, y: screenBottom, handle: "se" },
        { x: screenLeft + screenWidth / 2, y: screenBottom, handle: "s" },
        { x: screenLeft, y: screenBottom, handle: "sw" },
        { x: screenLeft, y: screenTop + screenHeight / 2, handle: "w" },
      ];

      // For line/arrow elements, only check start and end handles
      if (element.type === "line" || element.type === "arrow") {
        const startScreenX = (element.startX - viewport.scrollX) * viewport.zoom + rect.left;
        const startScreenY = (element.startY - viewport.scrollY) * viewport.zoom + rect.top;
        const endScreenX = (element.endX - viewport.scrollX) * viewport.zoom + rect.left;
        const endScreenY = (element.endY - viewport.scrollY) * viewport.zoom + rect.top;

        if (Math.abs(clientX - startScreenX) <= tolerance && Math.abs(clientY - startScreenY) <= tolerance) {
          return { elementId, handle: "start" };
        }
        if (Math.abs(clientX - endScreenX) <= tolerance && Math.abs(clientY - endScreenY) <= tolerance) {
          return { elementId, handle: "end" };
        }
        continue;
      }

      for (const h of handles) {
        if (Math.abs(clientX - h.x) <= tolerance && Math.abs(clientY - h.y) <= tolerance) {
          return { elementId, handle: h.handle };
        }
      }
    }

    return null;
  }, [elements, selectedElementIds, viewport]);


  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0) return; // Only left click

      // Block canvas interaction while text editor is open (BUG-T8)
      if (editingTextElementId !== null) return;

      // Capture pointer so we still receive pointerup even if cursor leaves canvas (BUG-E1)
      try {
        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
      } catch {
        // setPointerCapture may throw if already captured; safe to ignore
      }

      const [sceneX, sceneY] = getCanvasCoords(e.clientX, e.clientY);

      // Check for resize handle hit
      if (tool.activeTool === "select") {
        const resizeHit = hitTestResizeHandle(e.clientX, e.clientY);
        if (resizeHit) {
          beginHistoryTransaction("resize");
          startResizing(resizeHit.elementId, resizeHit.handle as any);
          dragStartPosRef.current = { x: sceneX, y: sceneY };
          return;
        }
      }

      if (tool.activeTool === "hand") {
        setPanning(true);
        lastPanPosRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      if (tool.activeTool === "select") {
        // Scale hit tolerance so clicking lines at low zoom stays usable (BUG-L5)
        const hitTolerance = 8 / viewport.zoom;
        const hitElement = hitTestElements(elements, { x: sceneX, y: sceneY }, hitTolerance);
        if (hitElement) {
          const now = Date.now();
          const isDoubleClick =
            now - lastClickTime < 300 && lastClickElementId === hitElement.id;
          lastClickTime = now;
          lastClickElementId = hitElement.id;

          if (isDoubleClick && hitElement.type === "text") {
            // Double click on text element -> edit mode
            if (canvasRef.current) {
              const canvasRect = canvasRef.current.getBoundingClientRect();
              openTextEditor(canvasRect, hitElement.x, hitElement.y, hitElement.id);
            }
          } else {
            // Single click -> select/drag with multi-select support
            if (e.shiftKey || e.ctrlKey || e.metaKey) {
              if (selectedElementIds.includes(hitElement.id)) {
                removeFromSelection(hitElement.id);
              } else {
                addToSelection(hitElement.id);
              }
            } else {
              selectElement(hitElement.id);
            }

            // Begin drag transaction
            beginHistoryTransaction("drag");
            setDraggedElement(hitElement.id);
            dragStartPosRef.current = { x: sceneX, y: sceneY };

            // Store FULL start snapshots so line/arrow/freedraw drags can
            // recompute endpoints from immutable origins (BUG-L4).
            draggedElementsStartPosRef.current.clear();
            const idsToTrack = selectedElementIds.includes(hitElement.id)
              ? selectedElementIds
              : [hitElement.id, ...selectedElementIds];
            idsToTrack.forEach((id) => {
              const el = elements.find((e) => e.id === id);
              if (el) {
                // Deep clone so future mutations of `el` don't mutate the snapshot.
                draggedElementsStartPosRef.current.set(id, JSON.parse(JSON.stringify(el)));
              }
            });
            dragElementStartPosRef.current = { x: hitElement.x, y: hitElement.y };
          }
        } else {
          // Marquee selection start
          if (e.shiftKey || e.ctrlKey || e.metaKey) {
            // Continue multi-select mode with marquee
            marqueeStartRef.current = { x: sceneX, y: sceneY };
          } else {
            // Clear selection and start marquee
            clearSelection();
            marqueeStartRef.current = { x: sceneX, y: sceneY };
          }
          lastClickTime = 0;
          lastClickElementId = "";
        }
        return;
      }

      if (
        tool.activeTool === "rectangle" ||
        tool.activeTool === "ellipse" ||
        tool.activeTool === "line" ||
        tool.activeTool === "arrow" ||
        tool.activeTool === "diamond"
      ) {
        startDrawing(sceneX, sceneY, tool.activeTool);
      }

      if (tool.activeTool === "pencil") {
        startDrawing(sceneX, sceneY, "pencil");
      }

      if (tool.activeTool === "text") {
        if (canvasRef.current) {
          const canvasRect = canvasRef.current.getBoundingClientRect();
          openTextEditor(canvasRect, sceneX, sceneY);
        }
      }
    },
    [getCanvasCoords, tool.activeTool, startDrawing, setPanning, elements, viewport, selectElement, clearSelection, setDraggedElement, pushHistory, openTextEditor, selectedElementIds, addToSelection, removeFromSelection, hitTestResizeHandle, startResizing, beginHistoryTransaction, editingTextElementId]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (tool.isPanning && lastPanPosRef.current) {
        const deltaX = e.clientX - lastPanPosRef.current.x;
        const deltaY = e.clientY - lastPanPosRef.current.y;
        pan(deltaX, deltaY);
        lastPanPosRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      const [sceneX, sceneY] = getCanvasCoords(e.clientX, e.clientY);

      // Marquee selection
      if (marqueeStartRef.current && tool.activeTool === "select" && !draggedElementId) {
        setMarqueeSelection(marqueeStartRef.current, { x: sceneX, y: sceneY });
        return;
      }

      // Resize handle drag
      if (resizingHandle) {
        updateResizing(sceneX, sceneY);
        return;
      }

      // Element drag (single or multi)
      if (draggedElementId && dragStartPosRef.current && dragElementStartPosRef.current) {
        const dragDeltaX = sceneX - dragStartPosRef.current.x;
        const dragDeltaY = sceneY - dragStartPosRef.current.y;

        if (selectedElementIds.length > 1) {
          // Multi-element drag
          selectedElementIds.forEach((id) => {
            const draggedEl = elements.find((el) => el.id === id);
            const startPos = draggedElementsStartPosRef.current.get(id);
            if (draggedEl && startPos) {
              if (draggedEl.type === "freedraw") {
                const fd = draggedEl as any;
                const newPoints = (startPos as any).points
                  ? (startPos as any).points.map((p: any) => ({
                      x: p.x + dragDeltaX,
                      y: p.y + dragDeltaY,
                    }))
                  : fd.points;
                updateElement(id, { points: newPoints });
              } else if (draggedEl.type === "line" || draggedEl.type === "arrow") {
                const sp = startPos as any;
                updateElement(id, {
                  x: sp.x + dragDeltaX,
                  y: sp.y + dragDeltaY,
                  startX: sp.startX + dragDeltaX,
                  startY: sp.startY + dragDeltaY,
                  endX: sp.endX + dragDeltaX,
                  endY: sp.endY + dragDeltaY,
                } as any);
              } else {
                updateElement(id, {
                  x: startPos.x + dragDeltaX,
                  y: startPos.y + dragDeltaY,
                });
              }
            }
          });
        } else {
          // Single element drag
          const draggedEl = elements.find((el: Element) => el.id === draggedElementId);
          if (draggedEl?.type === "freedraw") {
            const fd = draggedEl as any;
            const startSnap = draggedElementsStartPosRef.current.get(draggedElementId) as any;
            const basePoints = startSnap?.points || fd.points;
            const newPoints = basePoints.map((p: any) => ({
              x: p.x + dragDeltaX,
              y: p.y + dragDeltaY,
            }));
            updateElement(draggedElementId, { points: newPoints });
          } else if (draggedEl?.type === "line" || draggedEl?.type === "arrow") {
            const startSnap = draggedElementsStartPosRef.current.get(draggedElementId) as any;
            if (startSnap) {
              updateElement(draggedElementId, {
                x: startSnap.x + dragDeltaX,
                y: startSnap.y + dragDeltaY,
                startX: startSnap.startX + dragDeltaX,
                startY: startSnap.startY + dragDeltaY,
                endX: startSnap.endX + dragDeltaX,
                endY: startSnap.endY + dragDeltaY,
              } as any);
            }
          } else {
            updateElement(draggedElementId, {
              x: dragElementStartPosRef.current.x + dragDeltaX,
              y: dragElementStartPosRef.current.y + dragDeltaY,
            });
          }
        }
        return;
      }

      if (tool.isDrawing && tool.draftElement) {
        if (tool.draftElement.type === "pencil") {
          // Decimate near-coincident points (Bug P-3). High-polling-rate
          // pointers emit 500–1000 events/sec; without this a single
          // stroke can balloon to thousands of essentially-duplicate
          // points, slowing render, memory, and JSON export.
          const last =
            pencilPointsRef.current[pencilPointsRef.current.length - 1];
          if (!last) {
            pencilPointsRef.current.push({ x: sceneX, y: sceneY });
          } else {
            const dx = sceneX - last.x;
            const dy = sceneY - last.y;
            // 1 scene unit² threshold — scales naturally with zoom because
            // sceneX/sceneY are already in scene space.
            if (dx * dx + dy * dy >= 1) {
              pencilPointsRef.current.push({ x: sceneX, y: sceneY });
            }
          }
        }

        updateDraft(sceneX, sceneY);
      }
    },
    [tool.isDrawing, tool.isPanning, tool.draftElement, tool.activeTool, getCanvasCoords, pan, updateDraft, draggedElementId, selectedElementIds, elements, updateElement, resizingHandle, updateResizing, setMarqueeSelection]
  );

  const handlePointerUp = useCallback((e?: React.PointerEvent<HTMLCanvasElement>) => {
    // Release the pointer capture we acquired in pointerdown so the OS
    // doesn't keep us as the implicit pointer owner after the gesture
    // ends. Without this, a subsequent gesture from the same pointer
    // could land on stale state (Bug E-1).
    if (e) {
      try {
        (e.currentTarget as HTMLCanvasElement).releasePointerCapture(e.pointerId);
      } catch {
        // already released or never captured — ignore
      }
    }

    if (tool.isPanning) {
      setPanning(false);
      lastPanPosRef.current = null;
      return;
    }

    // Marquee selection complete
    if (marqueeStartRef.current && marqueeSelection) {
      const minX = Math.min(marqueeStartRef.current.x, marqueeSelection.end.x);
      const maxX = Math.max(marqueeStartRef.current.x, marqueeSelection.end.x);
      const minY = Math.min(marqueeStartRef.current.y, marqueeSelection.end.y);
      const maxY = Math.max(marqueeStartRef.current.y, marqueeSelection.end.y);

      const hitElements = elements.filter((el) => {
        const el_ = el as any;
        let left: number;
        let right: number;
        let top: number;
        let bottom: number;

        if (el.type === "line" || el.type === "arrow") {
          // Use real endpoints so negative-direction lines are caught (SEL-1).
          const sx = typeof el_.startX === "number" ? el_.startX : el_.x;
          const sy = typeof el_.startY === "number" ? el_.startY : el_.y;
          const ex = typeof el_.endX === "number" ? el_.endX : el_.x + (el_.width || 0);
          const ey = typeof el_.endY === "number" ? el_.endY : el_.y + (el_.height || 0);
          left = Math.min(sx, ex);
          right = Math.max(sx, ex);
          top = Math.min(sy, ey);
          bottom = Math.max(sy, ey);
        } else if (el.type === "freedraw") {
          const fd = el_;
          if (fd.points.length === 0) return false;
          const xs = fd.points.map((p: any) => p.x);
          const ys = fd.points.map((p: any) => p.y);
          left = Math.min(...xs);
          right = Math.max(...xs);
          top = Math.min(...ys);
          bottom = Math.max(...ys);
        } else {
          // Rectangles can be drawn with negative width/height too.
          const w = el_.width || 0;
          const h = el_.height || 0;
          left = Math.min(el_.x, el_.x + w);
          right = Math.max(el_.x, el_.x + w);
          top = Math.min(el_.y, el_.y + h);
          bottom = Math.max(el_.y, el_.y + h);
        }

        return left < maxX && right > minX && top < maxY && bottom > minY;
      });

      if (hitElements.length > 0) {
        selectMultiple(hitElements.map((el) => el.id));
      } else if (!isMultiSelectRef.current) {
        clearSelection();
      }

      marqueeStartRef.current = null;
      clearMarqueeSelection();
      return;
    }

    // Resize finish
    if (resizingHandle) {
      commitHistoryTransaction();
      finishResizing();
      return;
    }

    if (draggedElementId) {
      commitHistoryTransaction();
      setDraggedElement(null);
      dragStartPosRef.current = null;
      dragElementStartPosRef.current = null;
      draggedElementsStartPosRef.current.clear();
      return;
    }

    if (tool.isDrawing && tool.draftElement) {
      let shouldRecord = false;
      let elementToAdd: Element | null = null;

      // Theme-aware default ink so new elements are visible in dark mode (DK-2).
      const defaultStroke = theme === "dark" ? "#f8fafc" : "#0f172a";

      if (tool.draftElement.type === "pencil") {
        if (pencilPointsRef.current.length > 2) {
          elementToAdd = {
            id: generateId(),
            type: "freedraw",
            x: 0,
            y: 0,
            points: pencilPointsRef.current,
            strokeColor: defaultStroke,
            strokeWidth: 2,
            opacity: 1,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          } as any;
          shouldRecord = true;
        }
        pencilPointsRef.current = [];
      } else if (tool.draftElement.type === "text") {
        // Text element will be created by overlay
      } else {
        const dist = distance(
          tool.draftElement.startX,
          tool.draftElement.startY,
          tool.draftElement.currentX,
          tool.draftElement.currentY
        );

        if (dist >= MIN_ELEMENT_SIZE) {
          const width = tool.draftElement.currentX - tool.draftElement.startX;
          const height = tool.draftElement.currentY - tool.draftElement.startY;
          const isLineLike =
            tool.draftElement.type === "line" || tool.draftElement.type === "arrow";

          elementToAdd = {
            id: generateId(),
            type: tool.draftElement.type as "rectangle" | "ellipse" | "line" | "arrow" | "diamond",
            x: tool.draftElement.startX,
            y: tool.draftElement.startY,
            width,
            height,
            strokeColor: defaultStroke,
            strokeWidth: 2,
            opacity: 1,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            // Line/Arrow need explicit endpoints (BUG-L1)
            ...(isLineLike && {
              startX: tool.draftElement.startX,
              startY: tool.draftElement.startY,
              endX: tool.draftElement.currentX,
              endY: tool.draftElement.currentY,
            }),
          } as any;
          shouldRecord = true;
        }
      }

      if (shouldRecord && elementToAdd) {
        // Record undo snapshot BEFORE the mutation lands.
        pushHistory("draw");
        addElement(elementToAdd);
      }
      finalizeDraft(null);
    }
  }, [tool.isDrawing, tool.isPanning, tool.draftElement, addElement, finalizeDraft, setPanning, draggedElementId, setDraggedElement, pushHistory, marqueeStartRef, marqueeSelection, resizingHandle, elements, selectMultiple, clearSelection, finishResizing, clearMarqueeSelection, commitHistoryTransaction]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const [sceneX, sceneY] = getCanvasCoords(e.clientX, e.clientY);
      const normalizedDelta = normalizeWheelDelta(e.deltaY);
      zoom(normalizedDelta, sceneX, sceneY);
    },
    [getCanvasCoords, zoom]
  );

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const { key } = e;
    const isMeta = e.metaKey || e.ctrlKey;

    // If user is typing in the text editor, skip all canvas shortcuts
    // (BUG-T1/T2/T3/T4) — TextEditorOverlay handles its own keys.
    if (editingTextElementId !== null) return;

    // If focus is inside an input/contenteditable (e.g., StylePanel input),
    // don't hijack typing either.
    const target = e.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }
    }

    // Track multi-select mode
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      isMultiSelectRef.current = true;
      setMultiSelectMode(true);
    }

    switch (key.toLowerCase()) {
      case "v":
        setActiveTool("select");
        break;
      case "r":
        setActiveTool("rectangle");
        break;
      case "o":
        setActiveTool("ellipse");
        break;
      case "l":
        setActiveTool("line");
        break;
      case "a":
        if (isMeta) {
          e.preventDefault();
          selectMultiple(elements.map((el) => el.id));
        } else {
          setActiveTool("arrow");
        }
        break;
      case "d":
        setActiveTool("diamond");
        break;
      case "p":
        setActiveTool("pencil");
        break;
      case "t":
        setActiveTool("text");
        break;
      case "h":
        setActiveTool("hand");
        break;
      case "Delete":
      case "Backspace":
        if (selectedElementIds.length > 0) {
          e.preventDefault();
          // Snapshot BEFORE deletion so undo brings the elements back.
          pushHistory("delete");
          deleteSelectedElements();
        }
        break;
      case "z":
        if (isMeta) {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
        }
        break;
      case " ":
        e.preventDefault();
        if (!tool.isDrawing) {
          setPanning(true);
        }
        break;
      case "Escape":
        clearSelection();
        clearMarqueeSelection();
        marqueeStartRef.current = null;
        break;
      case "?":
      case "/":
        e.preventDefault();
        setShowHelpModal(!showHelpModal);
        break;
    }
  }, [tool.isDrawing, setPanning, setActiveTool, selectedElementIds, deleteSelectedElements, pushHistory, undo, redo, elements, selectMultiple, clearSelection, clearMarqueeSelection, setMultiSelectMode, showHelpModal, setShowHelpModal, editingTextElementId]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.key === " " && tool.isPanning) {
      setPanning(false);
    }

    // Reset multi-select mode when keys are released
    if (!e.shiftKey && !e.ctrlKey && !e.metaKey) {
      isMultiSelectRef.current = false;
      setMultiSelectMode(false);
    }
  }, [tool.isPanning, setPanning, setMultiSelectMode]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const getCursorClass = () => {
    if (tool.isPanning) return "cursor-grabbing";
    if (tool.activeTool === "hand") return "cursor-grab";
    if (tool.activeTool === "select") return "cursor-default";
    return "cursor-crosshair";
  };

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full ${getCursorClass()}`}
      style={{ touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    />
  );
}
