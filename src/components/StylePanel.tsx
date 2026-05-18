import { useRef } from "react";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { getTokens, Z } from "../theme/tokens";
import { TOOLBAR_HEIGHT } from "./Toolbar";

const PRESET_COLORS = [
  "#111827",
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ffffff",
];

export function StylePanel() {
  // Subscribe granularly so toolbar / drag updates don't re-render this panel.
  const elements = useWhiteboardStore((s) => s.elements);
  const selectedElementIds = useWhiteboardStore((s) => s.selectedElementIds);
  const updateSelectedElementsStyle = useWhiteboardStore(
    (s) => s.updateSelectedElementsStyle
  );
  const beginHistoryTransaction = useWhiteboardStore(
    (s) => s.beginHistoryTransaction
  );
  const commitHistoryTransaction = useWhiteboardStore(
    (s) => s.commitHistoryTransaction
  );
  const theme = useWhiteboardStore((s) => s.theme);
  const tokens = getTokens(theme);

  const selectedElements = elements.filter((el) =>
    selectedElementIds.includes(el.id)
  );

  // Empty state: small, low-contrast hint card
  if (selectedElements.length === 0) {
    return (
      <aside
        aria-label="Style panel — nothing selected"
        className="fixed right-4 hidden md:block"
        style={{
          top: TOOLBAR_HEIGHT + 16,
          width: 248,
          padding: 14,
          backgroundColor: tokens.surfaceTranslucent,
          border: `1px solid ${tokens.border}`,
          borderRadius: 14,
          boxShadow: tokens.shadowMd,
          zIndex: Z.panel,
          backdropFilter: "blur(8px)",
        }}
      >
        <div
          style={{
            color: tokens.textPrimary,
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 4,
          }}
        >
          Style
        </div>
        <div style={{ color: tokens.textSecondary, fontSize: 12, lineHeight: 1.5 }}>
          Select any shape, line, or text to edit its appearance.
        </div>
      </aside>
    );
  }

  const firstElement = selectedElements[0] as any;
  const isText = firstElement.type === "text";
  const isShape = ["rectangle", "ellipse", "diamond"].includes(firstElement.type);

  const handle = {
    strokeColor: (c: string) => updateSelectedElementsStyle({ strokeColor: c }),
    backgroundColor: (c: string) => updateSelectedElementsStyle({ backgroundColor: c }),
    strokeWidth: (w: number) => updateSelectedElementsStyle({ strokeWidth: w }),
    opacity: (o: number) => updateSelectedElementsStyle({ opacity: o }),
    fontSize: (s: number) => updateSelectedElementsStyle({ fontSize: s }),
  };

  // Slider transaction: pointerdown begins, pointerup/cancel/blur commits.
  // Idempotent so repeated pointerdown (e.g., drag continues) is harmless.
  const txOpenRef = useRef(false);
  const txBegin = () => {
    if (txOpenRef.current) return;
    txOpenRef.current = true;
    beginHistoryTransaction("style-change");
  };
  const txCommit = () => {
    if (!txOpenRef.current) return;
    txOpenRef.current = false;
    commitHistoryTransaction();
  };

  // Desktop: floating right card. Mobile (< md): bottom sheet covering up to
  // 60% of the viewport so the user can still see what they're editing (RES-1).
  return (
    <aside
      aria-label="Style panel"
      className="fixed style-panel-shell"
      style={{
        backgroundColor: tokens.surfaceTranslucent,
        border: `1px solid ${tokens.border}`,
        boxShadow: tokens.shadowLg,
        zIndex: Z.panel,
        backdropFilter: "blur(10px)",
        overflowY: "auto",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "12px 16px",
          borderBottom: `1px solid ${tokens.border}`,
          position: "sticky",
          top: 0,
          backgroundColor: tokens.surfaceTranslucent,
          backdropFilter: "blur(10px)",
          borderRadius: "14px 14px 0 0",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span
            style={{
              color: tokens.textPrimary,
              fontWeight: 600,
              fontSize: 13,
              letterSpacing: "-0.01em",
            }}
          >
            Style
          </span>
          <span style={{ color: tokens.textTertiary, fontSize: 11 }}>
            {selectedElementIds.length} element{selectedElementIds.length !== 1 ? "s" : ""} selected
          </span>
        </div>
      </div>

      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Stroke */}
        <Section title="Stroke" tokens={tokens}>
          <ColorRow
            value={firstElement.strokeColor || "#000000"}
            onChange={handle.strokeColor}
            tokens={tokens}
            ariaLabel="Stroke color"
          />
          <SliderRow
            label="Width"
            value={firstElement.strokeWidth || 2}
            min={0.5}
            max={10}
            step={0.5}
            unit="px"
            onChange={handle.strokeWidth}
            onTxBegin={txBegin}
            onTxCommit={txCommit}
            tokens={tokens}
          />
        </Section>

        {/* Fill — only for fillable shapes */}
        {isShape && (
          <Section title="Fill" tokens={tokens}>
            <ColorRow
              value={firstElement.backgroundColor || "#ffffff"}
              onChange={handle.backgroundColor}
              tokens={tokens}
              ariaLabel="Fill color"
              allowTransparent
            />
          </Section>
        )}

        {/* Text */}
        {isText && (
          <Section title="Text" tokens={tokens}>
            <SliderRow
              label="Font size"
              value={firstElement.fontSize || 16}
              min={8}
              max={72}
              step={1}
              unit="px"
              onChange={handle.fontSize}
              onTxBegin={txBegin}
              onTxCommit={txCommit}
              tokens={tokens}
            />
          </Section>
        )}

        {/* Appearance */}
        <Section title="Appearance" tokens={tokens}>
          <SliderRow
            label="Opacity"
            value={firstElement.opacity ?? 1}
            min={0}
            max={1}
            step={0.05}
            unit="%"
            format={(v) => `${Math.round(v * 100)}`}
            onChange={handle.opacity}
            onTxBegin={txBegin}
            onTxCommit={txCommit}
            tokens={tokens}
          />
        </Section>
      </div>
    </aside>
  );
}

function Section({
  title,
  children,
  tokens,
}: {
  title: string;
  children: React.ReactNode;
  tokens: ReturnType<typeof getTokens>;
}) {
  return (
    <section>
      <div
        style={{
          color: tokens.textTertiary,
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 10,
        }}
      >
        {title}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
    </section>
  );
}

function ColorRow({
  value,
  onChange,
  tokens,
  ariaLabel,
  allowTransparent = false,
}: {
  value: string;
  onChange: (color: string) => void;
  tokens: ReturnType<typeof getTokens>;
  ariaLabel: string;
  allowTransparent?: boolean;
}) {
  const inputId = `color-${ariaLabel.replace(/\s+/g, "-").toLowerCase()}`;
  const isTransparent = value === "transparent";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <label
          htmlFor={inputId}
          style={{
            position: "relative",
            width: 28,
            height: 28,
            borderRadius: 8,
            border: `1px solid ${tokens.border}`,
            backgroundColor: isTransparent ? "transparent" : value,
            cursor: "pointer",
            flexShrink: 0,
            backgroundImage: isTransparent
              ? `linear-gradient(45deg, ${tokens.border} 25%, transparent 25%, transparent 75%, ${tokens.border} 75%), linear-gradient(45deg, ${tokens.border} 25%, transparent 25%, transparent 75%, ${tokens.border} 75%)`
              : undefined,
            backgroundSize: isTransparent ? "8px 8px" : undefined,
            backgroundPosition: isTransparent ? "0 0, 4px 4px" : undefined,
          }}
        >
          <input
            id={inputId}
            type="color"
            value={isTransparent ? "#ffffff" : value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={ariaLabel}
            style={{
              opacity: 0,
              width: "100%",
              height: "100%",
              cursor: "pointer",
            }}
          />
        </label>
        <div
          style={{
            flex: 1,
            color: tokens.textSecondary,
            fontSize: 12,
            fontFamily: "ui-monospace, SFMono-Regular, monospace",
            letterSpacing: "0.02em",
          }}
        >
          {isTransparent ? "transparent" : value.toUpperCase()}
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {allowTransparent && (
          <ColorSwatch
            value="transparent"
            active={isTransparent}
            onClick={() => onChange("transparent")}
            tokens={tokens}
          />
        )}
        {PRESET_COLORS.map((c) => (
          <ColorSwatch
            key={c}
            value={c}
            active={value.toLowerCase() === c.toLowerCase()}
            onClick={() => onChange(c)}
            tokens={tokens}
          />
        ))}
      </div>
    </div>
  );
}

function ColorSwatch({
  value,
  active,
  onClick,
  tokens,
}: {
  value: string;
  active: boolean;
  onClick: () => void;
  tokens: ReturnType<typeof getTokens>;
}) {
  const isTransparent = value === "transparent";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Color ${value}`}
      aria-pressed={active}
      style={{
        width: 22,
        height: 22,
        borderRadius: 6,
        border: `1px solid ${active ? tokens.accent : tokens.border}`,
        backgroundColor: isTransparent ? "transparent" : value,
        cursor: "pointer",
        padding: 0,
        boxShadow: active ? `0 0 0 2px ${tokens.accentSoft}` : "none",
        backgroundImage: isTransparent
          ? `linear-gradient(45deg, ${tokens.border} 25%, transparent 25%, transparent 75%, ${tokens.border} 75%), linear-gradient(45deg, ${tokens.border} 25%, transparent 25%, transparent 75%, ${tokens.border} 75%)`
          : undefined,
        backgroundSize: isTransparent ? "6px 6px" : undefined,
        backgroundPosition: isTransparent ? "0 0, 3px 3px" : undefined,
        transition: "box-shadow 120ms ease, border-color 120ms ease",
      }}
    />
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  format,
  onChange,
  onTxBegin,
  onTxCommit,
  tokens,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  onTxBegin: () => void;
  onTxCommit: () => void;
  tokens: ReturnType<typeof getTokens>;
}) {
  const display = format ? format(value) : `${value}`;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <label style={{ color: tokens.textSecondary, fontSize: 12 }}>{label}</label>
        <span
          style={{
            color: tokens.textPrimary,
            fontSize: 12,
            fontVariantNumeric: "tabular-nums",
            fontFamily: "ui-monospace, SFMono-Regular, monospace",
          }}
        >
          {display}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onPointerDown={onTxBegin}
        onPointerUp={onTxCommit}
        onPointerCancel={onTxCommit}
        onKeyDown={(e) => {
          // Keyboard arrow keys also nudge; wrap each press in a transaction
          // so consecutive key holds remain a single undo step.
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(e.key)) {
            onTxBegin();
          }
        }}
        onKeyUp={onTxCommit}
        onBlur={onTxCommit}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
        style={{
          width: "100%",
          accentColor: tokens.accent,
        }}
      />
    </div>
  );
}
