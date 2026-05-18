import { useEffect, useRef, useState } from "react";
import type { Tool } from "../types/tools";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { useToastStore } from "../store/toastStore";
import { downloadSceneAsJSON } from "../lib/exportJson";
import { deserializeScene } from "../lib/sceneSerialization";
import { exportSceneToPNG, downloadBlob, generateFilename } from "../lib/exportImage";
import { sceneToSVG } from "../lib/exportSvg";
import { getTokens, Z } from "../theme/tokens";
import { Tooltip } from "./Tooltip";
import { HelpModal } from "./HelpModal";
import {
  SelectIcon,
  HandIcon,
  RectangleIcon,
  EllipseIcon,
  DiamondIcon,
  LineIcon,
  ArrowIcon,
  PencilIcon,
  TextIcon,
  UndoIcon,
  RedoIcon,
  TrashIcon,
  DownloadIcon,
  UploadIcon,
  MoonIcon,
  SunIcon,
  HelpIcon,
  ResetZoomIcon,
  LogoMark,
  ChevronDownIcon,
} from "./icons/ToolIcons";

export const TOOLBAR_HEIGHT = 60; // px — every overlay uses this for offset

interface ToolEntry {
  tool: Tool;
  label: string;
  icon: React.ComponentType<any>;
  shortcut: string;
  group: "navigation" | "shapes" | "lines" | "content";
}

const TOOLS: ToolEntry[] = [
  { tool: "select", label: "Select", icon: SelectIcon, shortcut: "V", group: "navigation" },
  { tool: "hand", label: "Hand", icon: HandIcon, shortcut: "H", group: "navigation" },
  { tool: "rectangle", label: "Rectangle", icon: RectangleIcon, shortcut: "R", group: "shapes" },
  { tool: "ellipse", label: "Ellipse", icon: EllipseIcon, shortcut: "O", group: "shapes" },
  { tool: "diamond", label: "Diamond", icon: DiamondIcon, shortcut: "D", group: "shapes" },
  { tool: "line", label: "Line", icon: LineIcon, shortcut: "L", group: "lines" },
  { tool: "arrow", label: "Arrow", icon: ArrowIcon, shortcut: "A", group: "lines" },
  { tool: "pencil", label: "Pencil", icon: PencilIcon, shortcut: "P", group: "lines" },
  { tool: "text", label: "Text", icon: TextIcon, shortcut: "T", group: "content" },
];

interface IconButtonProps {
  onClick?: () => void;
  ariaLabel: string;
  ariaPressed?: boolean;
  ariaExpanded?: boolean;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  size?: number;
  tokens: ReturnType<typeof getTokens>;
}

function IconButton({
  onClick,
  ariaLabel,
  ariaPressed,
  ariaExpanded,
  active = false,
  danger = false,
  disabled = false,
  children,
  size = 36,
  tokens,
}: IconButtonProps) {
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);

  let bg = "transparent";
  let color = tokens.textPrimary;
  let boxShadow = "none";

  if (active) {
    bg = tokens.accent;
    color = "#ffffff";
    boxShadow = `0 0 0 3px ${tokens.accentSoft}`;
  } else if (hover && !disabled) {
    bg = tokens.surfaceHover;
  }
  if (danger) color = tokens.danger;
  if (disabled) color = tokens.textTertiary;
  if (focused && !active) boxShadow = `0 0 0 3px ${tokens.focusRing}`;

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      aria-expanded={ariaExpanded}
      disabled={disabled}
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        color,
        boxShadow,
        borderRadius: 10,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        outline: "none",
        border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "background-color 120ms ease, box-shadow 120ms ease, color 120ms ease",
        flexShrink: 0,
      }}
    >
      {children}
    </button>
  );
}

function GroupDivider({ color }: { color: string }) {
  return (
    <div
      aria-hidden
      style={{
        width: 1,
        height: 24,
        backgroundColor: color,
        margin: "0 6px",
        flexShrink: 0,
      }}
    />
  );
}

export function Toolbar() {
  // Granular subscriptions: pencil/drag ticks update draftElement but the
  // toolbar only cares about activeTool / element counts (PERF-1).
  const activeTool = useWhiteboardStore((s) => s.tool.activeTool);
  const setActiveTool = useWhiteboardStore((s) => s.setActiveTool);
  const getSceneFile = useWhiteboardStore((s) => s.getSceneFile);
  const loadScene = useWhiteboardStore((s) => s.loadScene);
  const resetScene = useWhiteboardStore((s) => s.resetScene);
  const elementCount = useWhiteboardStore((s) => s.elements.length);
  const selectedElementIds = useWhiteboardStore((s) => s.selectedElementIds);
  const theme = useWhiteboardStore((s) => s.theme);
  const toggleTheme = useWhiteboardStore((s) => s.toggleTheme);
  const undo = useWhiteboardStore((s) => s.undo);
  const redo = useWhiteboardStore((s) => s.redo);
  const resetZoom = useWhiteboardStore((s) => s.resetZoom);
  const showHelpModal = useWhiteboardStore((s) => s.showHelpModal);
  const setShowHelpModal = useWhiteboardStore((s) => s.setShowHelpModal);
  const addToast = useToastStore((s) => s.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const tokens = getTokens(theme);

  // Close export menu on outside click / Escape; focus first item on open.
  useEffect(() => {
    if (!showExportMenu) return;
    // Focus first item so keyboard users can navigate immediately.
    const first = exportMenuRef.current?.querySelector<HTMLButtonElement>(
      'button[role="menuitem"]'
    );
    first?.focus();

    const handleClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowExportMenu(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [showExportMenu]);

  const hasElements = elementCount > 0;
  const hasSelection = selectedElementIds.length > 0;

  const handleExportJSON = () => {
    try {
      const sceneFile = getSceneFile();
      downloadSceneAsJSON(sceneFile);
      addToast("Scene exported as JSON", "success");
      setShowExportMenu(false);
    } catch {
      addToast("Failed to export scene", "error");
    }
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        const result = deserializeScene(json);
        if (!result) {
          addToast("Invalid scene file format", "error");
          return;
        }
        loadScene(result.elements, result.appState);
        addToast("Scene imported successfully", "success");
      } catch {
        addToast("Failed to parse JSON file", "error");
      }
    };
    reader.onerror = () => addToast("Failed to read file", "error");
    reader.readAsText(file);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClearCanvas = () => {
    if (!hasElements) {
      addToast("Canvas is already empty", "info");
      return;
    }
    if (window.confirm("Clear the canvas? You can undo this with Ctrl/Cmd+Z.")) {
      resetScene();
      addToast("Canvas cleared — undo to restore", "info");
    }
  };

  const exportPNG = async (onlySelection: boolean) => {
    if (!hasElements) {
      addToast("Nothing to export", "info");
      return;
    }
    try {
      const sceneFile = getSceneFile();
      await exportSceneToPNG({
        elements: sceneFile.elements,
        appState: sceneFile.appState,
        selectedElementIds: onlySelection ? selectedElementIds : undefined,
        exportOnlySelection: onlySelection,
        backgroundColor: theme === "dark" ? "#0f172a" : "#ffffff",
        padding: 20,
        scale: 2,
      });
      addToast(onlySelection ? "Selection exported as PNG" : "PNG exported", "success");
      setShowExportMenu(false);
    } catch {
      addToast("Failed to export PNG", "error");
    }
  };

  const exportSVG = (onlySelection: boolean) => {
    if (!hasElements) {
      addToast("Nothing to export", "info");
      return;
    }
    try {
      const sceneFile = getSceneFile();
      const svg = sceneToSVG({
        elements: sceneFile.elements,
        selectedElementIds: onlySelection ? selectedElementIds : undefined,
        exportOnlySelection: onlySelection,
        backgroundColor: theme === "dark" ? "#0f172a" : "#ffffff",
        padding: 20,
      });
      if (!svg) {
        addToast("Nothing to export", "info");
        return;
      }
      const blob = new Blob([svg], { type: "image/svg+xml" });
      downloadBlob(blob, generateFilename("svg"));
      addToast(onlySelection ? "Selection exported as SVG" : "SVG exported", "success");
      setShowExportMenu(false);
    } catch {
      addToast("Failed to export SVG", "error");
    }
  };

  const groupedTools = {
    navigation: TOOLS.filter((t) => t.group === "navigation"),
    shapes: TOOLS.filter((t) => t.group === "shapes"),
    lines: TOOLS.filter((t) => t.group === "lines"),
    content: TOOLS.filter((t) => t.group === "content"),
  };

  const ToolButton = ({ tool: toolType, label, icon: Icon, shortcut }: ToolEntry) => {
    const isActive = activeTool === toolType;
    return (
      <Tooltip label={label} shortcut={shortcut} side="bottom">
        <IconButton
          onClick={() => setActiveTool(toolType)}
          ariaLabel={`${label} (${shortcut})`}
          ariaPressed={isActive}
          active={isActive}
          tokens={tokens}
        >
          <Icon size={18} strokeWidth={2} />
        </IconButton>
      </Tooltip>
    );
  };

  return (
    <div
      role="toolbar"
      aria-label="SketchBoard toolbar"
      className="fixed top-0 left-0 right-0 flex items-center backdrop-blur-md"
      style={{
        height: TOOLBAR_HEIGHT,
        backgroundColor: tokens.surfaceTranslucent,
        borderBottom: `1px solid ${tokens.border}`,
        boxShadow: tokens.shadowSm,
        zIndex: Z.toolbar,
        paddingLeft: 16,
        paddingRight: 16,
        gap: 8,
      }}
    >
      {/* Brand — logo always; text label hidden on phones; subtitle on desktop */}
      <div
        className="flex items-center gap-2 select-none"
        style={{ color: tokens.accent, flexShrink: 0 }}
      >
        <LogoMark size={26} />
        <div className="hidden sm:flex flex-col leading-tight">
          <span
            style={{
              color: tokens.textPrimary,
              fontWeight: 600,
              fontSize: 14,
              letterSpacing: "-0.01em",
            }}
          >
            SketchBoard
          </span>
          <span
            className="hidden md:block"
            style={{ color: tokens.textTertiary, fontSize: 11, marginTop: -1 }}
          >
            Local whiteboard
          </span>
        </div>
      </div>

      <GroupDivider color={tokens.border} />

      {/* Tools — center area with horizontal overflow on narrow screens */}
      <div
        className="flex items-center"
        style={{
          gap: 4,
          flex: 1,
          overflowX: "auto",
          overflowY: "hidden",
          scrollbarWidth: "none",
          minWidth: 0,
        }}
      >
        <div className="flex items-center" style={{ gap: 2 }}>
          {groupedTools.navigation.map((t) => (
            <ToolButton key={t.tool} {...t} />
          ))}
        </div>

        <GroupDivider color={tokens.border} />

        <div className="flex items-center" style={{ gap: 2 }}>
          {groupedTools.shapes.map((t) => (
            <ToolButton key={t.tool} {...t} />
          ))}
        </div>

        <GroupDivider color={tokens.border} />

        <div className="flex items-center" style={{ gap: 2 }}>
          {groupedTools.lines.map((t) => (
            <ToolButton key={t.tool} {...t} />
          ))}
        </div>

        <GroupDivider color={tokens.border} />

        <div className="flex items-center" style={{ gap: 2 }}>
          {groupedTools.content.map((t) => (
            <ToolButton key={t.tool} {...t} />
          ))}
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center" style={{ gap: 4, flexShrink: 0 }}>
        <Tooltip label="Undo" shortcut="⌘Z" side="bottom">
          <IconButton onClick={undo} ariaLabel="Undo (Ctrl/Cmd+Z)" tokens={tokens}>
            <UndoIcon size={18} strokeWidth={2} />
          </IconButton>
        </Tooltip>
        <Tooltip label="Redo" shortcut="⌘⇧Z" side="bottom">
          <IconButton onClick={redo} ariaLabel="Redo (Ctrl/Cmd+Shift+Z)" tokens={tokens}>
            <RedoIcon size={18} strokeWidth={2} />
          </IconButton>
        </Tooltip>

        <GroupDivider color={tokens.border} />

        {/* Export dropdown */}
        <div ref={exportMenuRef} className="relative">
          <Tooltip label="Export" side="bottom">
            <button
              type="button"
              onClick={() => setShowExportMenu(!showExportMenu)}
              aria-label="Export options"
              aria-haspopup="menu"
              aria-expanded={showExportMenu}
              style={{
                height: 36,
                padding: "0 8px 0 10px",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                backgroundColor: showExportMenu ? tokens.surfaceHover : "transparent",
                color: tokens.textPrimary,
                borderRadius: 10,
                border: "none",
                cursor: "pointer",
                transition: "background-color 120ms ease",
              }}
              onMouseEnter={(e) => {
                if (!showExportMenu) e.currentTarget.style.backgroundColor = tokens.surfaceHover;
              }}
              onMouseLeave={(e) => {
                if (!showExportMenu) e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              <DownloadIcon size={18} strokeWidth={2} />
              <ChevronDownIcon size={14} strokeWidth={2.5} />
            </button>
          </Tooltip>

          {showExportMenu && (
            <div
              role="menu"
              className="absolute"
              onKeyDown={(e) => {
                if (!exportMenuRef.current) return;
                const items = Array.from(
                  exportMenuRef.current.querySelectorAll<HTMLButtonElement>(
                    'button[role="menuitem"]'
                  )
                );
                if (items.length === 0) return;
                const active = document.activeElement as HTMLElement | null;
                const idx = items.findIndex((el) => el === active);
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  items[(idx + 1 + items.length) % items.length]?.focus();
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  items[(idx - 1 + items.length) % items.length]?.focus();
                } else if (e.key === "Home") {
                  e.preventDefault();
                  items[0]?.focus();
                } else if (e.key === "End") {
                  e.preventDefault();
                  items[items.length - 1]?.focus();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setShowExportMenu(false);
                }
              }}
              style={{
                top: "calc(100% + 6px)",
                right: 0,
                minWidth: 220,
                backgroundColor: tokens.surfaceElevated,
                border: `1px solid ${tokens.border}`,
                borderRadius: 12,
                boxShadow: tokens.shadowLg,
                padding: 6,
                zIndex: Z.toolbar + 1,
              }}
            >
              <ExportMenuItem
                label="Export as JSON"
                hint="Whole scene"
                onClick={handleExportJSON}
                disabled={!hasElements}
                tokens={tokens}
              />
              <ExportMenuItem
                label="Export as PNG"
                hint="High-res image"
                onClick={() => exportPNG(false)}
                disabled={!hasElements}
                tokens={tokens}
              />
              <ExportMenuItem
                label="Export as SVG"
                hint="Vector image"
                onClick={() => exportSVG(false)}
                disabled={!hasElements}
                tokens={tokens}
              />
              <div
                style={{
                  height: 1,
                  backgroundColor: tokens.border,
                  margin: "6px 4px",
                }}
              />
              <ExportMenuItem
                label="Selection as PNG"
                hint={hasSelection ? `${selectedElementIds.length} selected` : "Select first"}
                onClick={() => exportPNG(true)}
                disabled={!hasSelection}
                tokens={tokens}
              />
              <ExportMenuItem
                label="Selection as SVG"
                hint={hasSelection ? `${selectedElementIds.length} selected` : "Select first"}
                onClick={() => exportSVG(true)}
                disabled={!hasSelection}
                tokens={tokens}
              />
            </div>
          )}
        </div>

        <Tooltip label="Import JSON" side="bottom">
          <IconButton
            onClick={handleImportClick}
            ariaLabel="Import scene from JSON"
            tokens={tokens}
          >
            <UploadIcon size={18} strokeWidth={2} />
          </IconButton>
        </Tooltip>

        <Tooltip label="Clear canvas" side="bottom">
          <IconButton
            onClick={handleClearCanvas}
            ariaLabel="Clear canvas (destructive)"
            danger
            tokens={tokens}
          >
            <TrashIcon size={18} strokeWidth={2} />
          </IconButton>
        </Tooltip>

        {/* Utility group — hidden on mobile to keep core actions reachable. */}
        <div className="hidden sm:flex items-center" style={{ gap: 4 }}>
          <GroupDivider color={tokens.border} />

          <Tooltip label="Reset zoom" shortcut="1:1" side="bottom">
            <IconButton onClick={resetZoom} ariaLabel="Reset zoom to 100%" tokens={tokens}>
              <ResetZoomIcon size={18} strokeWidth={2} />
            </IconButton>
          </Tooltip>

          <Tooltip label={theme === "dark" ? "Light mode" : "Dark mode"} side="bottom">
            <IconButton
              onClick={toggleTheme}
              ariaLabel={`Toggle ${theme === "dark" ? "light" : "dark"} mode`}
              ariaPressed={theme === "dark"}
              tokens={tokens}
            >
              {theme === "dark" ? <SunIcon size={18} strokeWidth={2} /> : <MoonIcon size={18} strokeWidth={2} />}
            </IconButton>
          </Tooltip>

          <Tooltip label="Keyboard shortcuts" shortcut="?" side="bottom">
            <IconButton
              onClick={() => setShowHelpModal(!showHelpModal)}
              ariaLabel="Show keyboard shortcuts"
              ariaExpanded={showHelpModal}
              tokens={tokens}
            >
              <HelpIcon size={18} strokeWidth={2} />
            </IconButton>
          </Tooltip>
        </div>

        {/* Mobile-only theme toggle so the user can still flip modes. */}
        <div className="sm:hidden">
          <Tooltip label={theme === "dark" ? "Light mode" : "Dark mode"} side="bottom">
            <IconButton
              onClick={toggleTheme}
              ariaLabel={`Toggle ${theme === "dark" ? "light" : "dark"} mode`}
              ariaPressed={theme === "dark"}
              tokens={tokens}
            >
              {theme === "dark" ? <SunIcon size={18} strokeWidth={2} /> : <MoonIcon size={18} strokeWidth={2} />}
            </IconButton>
          </Tooltip>
        </div>
      </div>

      <HelpModal isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} theme={theme} />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileSelected}
        className="sr-only"
        aria-label="Import JSON file"
      />
    </div>
  );
}

function ExportMenuItem({
  label,
  hint,
  onClick,
  disabled = false,
  tokens,
}: {
  label: string;
  hint?: string;
  onClick: () => void;
  disabled?: boolean;
  tokens: ReturnType<typeof getTokens>;
}) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: "100%",
        textAlign: "left",
        padding: "8px 10px",
        backgroundColor: hover && !disabled ? tokens.surfaceHover : "transparent",
        color: disabled ? tokens.textTertiary : tokens.textPrimary,
        borderRadius: 8,
        border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        fontSize: 13,
        transition: "background-color 120ms ease",
      }}
    >
      <span style={{ fontWeight: 500 }}>{label}</span>
      {hint && (
        <span style={{ color: tokens.textTertiary, fontSize: 11 }}>{hint}</span>
      )}
    </button>
  );
}
