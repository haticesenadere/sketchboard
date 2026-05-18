import { useEffect, useRef, useState, useCallback } from "react";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { sceneToViewportCoords } from "../lib/coords";
import { getTokens, Z } from "../theme/tokens";

interface TextEditorState {
  canvasRect: DOMRect | null;
  sceneX: number;
  sceneY: number;
  elementId: string | null;
  isNewElement: boolean;
  initialText: string;
}

const MIN_EDITOR_WIDTH = 160;
const MIN_EDITOR_HEIGHT = 36;
const MAX_EDITOR_WIDTH = 600;
const FONT_SIZE = 16;
const FONT_FAMILY = "Arial";
const LINE_HEIGHT = 1.25;

/**
 * Place caret at the end of a contentEditable's text.
 */
function placeCaretAtEnd(el: HTMLElement) {
  el.focus();
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

/**
 * Read plain text from a contentEditable, preserving newlines across browsers.
 * `el.innerText` is Chromium-friendly but Safari/Firefox normalize differently;
 * this walker maps <br> and block boundaries (<div>, <p>) to \n consistently
 * so the renderer's `text.split("\n")` always sees the rows the user typed.
 */
function getPlainTextFromContentEditable(root: HTMLElement): string {
  let out = "";
  const walk = (node: Node, isFirstChildOfRoot: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.nodeValue ?? "";
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const elNode = node as HTMLElement;
    const tag = elNode.tagName;
    if (tag === "BR") {
      out += "\n";
      return;
    }
    if (tag === "DIV" || tag === "P") {
      // Block elements introduced by Enter create implicit line breaks
      // except for the very first child of the editor (which is just the
      // initial line, not a separator).
      if (!isFirstChildOfRoot) out += "\n";
      const children = Array.from(elNode.childNodes);
      for (let i = 0; i < children.length; i++) {
        walk(children[i], false);
      }
      return;
    }
    const children = Array.from(elNode.childNodes);
    for (const child of children) walk(child, false);
  };
  const rootChildren = Array.from(root.childNodes);
  for (let i = 0; i < rootChildren.length; i++) {
    walk(rootChildren[i], i === 0);
  }
  return out;
}

export function TextEditorOverlay() {
  const editorRef = useRef<HTMLDivElement>(null);
  const initialTextRef = useRef<string>("");

  const [editorState, setEditorState] = useState<TextEditorState | null>(null);
  const [dimensions, setDimensions] = useState({
    width: MIN_EDITOR_WIDTH,
    height: MIN_EDITOR_HEIGHT,
  });

  const elements = useWhiteboardStore((s) => s.elements);
  const viewport = useWhiteboardStore((s) => s.viewport);
  const theme = useWhiteboardStore((s) => s.theme);
  const addTextElement = useWhiteboardStore((s) => s.addTextElement);
  const updateTextElement = useWhiteboardStore((s) => s.updateTextElement);
  const deleteElement = useWhiteboardStore((s) => s.deleteElement);
  const setEditingTextElementId = useWhiteboardStore((s) => s.setEditingTextElementId);
  const selectElement = useWhiteboardStore((s) => s.selectElement);
  const finalizeDraft = useWhiteboardStore((s) => s.finalizeDraft);
  const beginHistoryTransaction = useWhiteboardStore((s) => s.beginHistoryTransaction);
  const commitHistoryTransaction = useWhiteboardStore((s) => s.commitHistoryTransaction);

  const tokens = getTokens(theme);

  const openEditor = useCallback(
    (canvasRect: DOMRect, sceneX: number, sceneY: number, elementId?: string) => {
      const isNewElement = !elementId;
      let initialText = "";
      if (!isNewElement) {
        const element = elements.find((el) => el.id === elementId);
        if (element && element.type === "text") {
          initialText = element.text;
        }
      }
      initialTextRef.current = initialText;
      setDimensions({ width: MIN_EDITOR_WIDTH, height: MIN_EDITOR_HEIGHT });
      setEditorState({
        canvasRect,
        sceneX,
        sceneY,
        elementId: elementId || null,
        isNewElement,
        initialText,
      });
      setEditingTextElementId(elementId || null);
    },
    [elements, setEditingTextElementId]
  );

  // Register editor opener — re-bind whenever `openEditor` identity changes
  // so the canvas always reaches a callback with fresh `elements`.
  useEffect(() => {
    (window as any).__openTextEditor = openEditor;
    return () => {
      if ((window as any).__openTextEditor === openEditor) {
        (window as any).__openTextEditor = null;
      }
    };
  }, [openEditor]);

  // When the editor opens, imperatively set its content ONCE and place the
  // caret. We keep the editor uncontrolled so React never rewrites the DOM
  // mid-typing — that was the root cause of the caret-reset bug.
  // Focus is deferred to the next animation frame because React's
  // autoFocus + a synchronous `.focus()` inside this effect is not
  // reliable for contentEditable across browsers — the first one or two
  // keystrokes after open could otherwise land on the canvas root.
  useEffect(() => {
    if (!editorState || !editorRef.current) return;
    const el = editorRef.current;
    el.innerText = editorState.initialText;
    measureFromEditor();
    const raf = requestAnimationFrame(() => {
      if (editorRef.current) placeCaretAtEnd(editorRef.current);
    });
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorState?.elementId, editorState?.isNewElement]);

  // Reposition when viewport changes (pan / zoom) so the editor stays glued
  // to the underlying scene point.
  useEffect(() => {
    if (!editorState || !editorRef.current) return;
    const [vx, vy] = sceneToViewportCoords(
      editorState.sceneX,
      editorState.sceneY,
      viewport,
      editorState.canvasRect!
    );
    editorRef.current.style.left = `${vx}px`;
    editorRef.current.style.top = `${vy}px`;
  }, [viewport, editorState]);

  /**
   * Measure the editor's intrinsic content size and bump dimensions if needed.
   * One-directional growth (never shrink mid-typing) avoids visible width
   * jitter while the user types.
   */
  const measureFromEditor = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    // Temporarily relax width to let content size naturally, then read scrollWidth.
    const prevWidth = el.style.width;
    el.style.width = "auto";
    const naturalWidth = el.scrollWidth;
    el.style.width = prevWidth;

    const naturalHeight = el.scrollHeight;

    setDimensions((prev) => ({
      width: Math.min(
        MAX_EDITOR_WIDTH,
        Math.max(prev.width, naturalWidth + 4, MIN_EDITOR_WIDTH)
      ),
      height: Math.max(prev.height, naturalHeight, MIN_EDITOR_HEIGHT),
    }));
  }, []);

  const handleInput = useCallback(() => {
    // Measurement only; we never write `innerText` back from React state
    // because doing so would reset the caret on every keystroke.
    measureFromEditor();
  }, [measureFromEditor]);

  const finishEditing = useCallback(() => {
    if (!editorState || !editorRef.current) return;
    // Cross-browser plain-text read (Safari/Firefox don't normalize
    // <br>/<div> to \n the way Chromium does with innerText).
    const finalText = getPlainTextFromContentEditable(editorRef.current);
    const trimmed = finalText.replace(/^\s+|\s+$/g, "");

    if (editorState.isNewElement) {
      if (trimmed) {
        // Wrap create + size update in a single transaction so the user
        // sees one undo entry, not two (Bug H-2). pushHistory inside
        // add/update is suppressed while the transaction is open.
        beginHistoryTransaction("text-create");
        const newId = addTextElement(
          editorState.sceneX,
          editorState.sceneY,
          finalText,
          FONT_SIZE,
          FONT_FAMILY
        );
        // Pass measured width/height so the canvas-rendered element matches
        // what the user saw while typing.
        updateTextElement(newId, finalText, dimensions.width, dimensions.height);
        commitHistoryTransaction();
        selectElement(newId);
      }
    } else {
      if (trimmed) {
        updateTextElement(
          editorState.elementId!,
          finalText,
          dimensions.width,
          dimensions.height
        );
      } else {
        deleteElement(editorState.elementId!);
      }
    }

    finalizeDraft(null);
    setEditorState(null);
    setEditingTextElementId(null);
  }, [
    editorState,
    dimensions,
    addTextElement,
    updateTextElement,
    deleteElement,
    selectElement,
    finalizeDraft,
    setEditingTextElementId,
    beginHistoryTransaction,
    commitHistoryTransaction,
  ]);

  const cancelEditing = useCallback(() => {
    finalizeDraft(null);
    setEditorState(null);
    setEditingTextElementId(null);
  }, [finalizeDraft, setEditingTextElementId]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      // Don't let canvas shortcuts (V, R, H, space, escape, delete) fire while
      // the user is typing.
      e.stopPropagation();

      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        finishEditing();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        cancelEditing();
        return;
      }
      // Everything else (plain Enter, space, backspace, characters) falls
      // through to the browser's default contentEditable handling.
    },
    [finishEditing, cancelEditing]
  );

  const handleBlur = useCallback(() => {
    finishEditing();
  }, [finishEditing]);

  if (!editorState) return null;

  const [viewportX, viewportY] = sceneToViewportCoords(
    editorState.sceneX,
    editorState.sceneY,
    viewport,
    editorState.canvasRect!
  );

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label="Text element editor"
      aria-multiline="true"
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      style={{
        position: "fixed",
        left: `${viewportX}px`,
        top: `${viewportY}px`,
        width: `${dimensions.width}px`,
        minWidth: MIN_EDITOR_WIDTH,
        maxWidth: MAX_EDITOR_WIDTH,
        minHeight: `${Math.max(dimensions.height, MIN_EDITOR_HEIGHT)}px`,
        padding: "6px 8px",
        fontSize: FONT_SIZE,
        fontFamily: FONT_FAMILY,
        lineHeight: LINE_HEIGHT,
        border: `2px solid ${tokens.accent}`,
        borderRadius: 6,
        outline: "none",
        zIndex: Z.textEditor,
        boxShadow: `0 0 0 4px ${tokens.accentSoft}`,
        backgroundColor: tokens.surfaceElevated,
        color: tokens.textPrimary,
        whiteSpace: "pre-wrap",
        wordBreak: "normal",
        overflowWrap: "break-word",
        boxSizing: "border-box",
      }}
      className="text-editor-overlay"
    />
  );
}

// Helper to open text editor from WhiteboardCanvas
export function useTextEditorOpen() {
  const openEditor = useCallback(
    (canvasRect: DOMRect, sceneX: number, sceneY: number, elementId?: string) => {
      if ((window as any).__openTextEditor) {
        (window as any).__openTextEditor(canvasRect, sceneX, sceneY, elementId);
      }
    },
    []
  );

  return openEditor;
}
