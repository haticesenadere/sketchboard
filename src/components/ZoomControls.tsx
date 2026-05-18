import { useState } from "react";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { getTokens, Z } from "../theme/tokens";
import { ZoomInIcon, ZoomOutIcon, ResetZoomIcon } from "./icons/ToolIcons";

export function ZoomControls() {
  // Subscribe only to what we render — zoom + theme. Actions are stable.
  const zoom = useWhiteboardStore((s) => s.viewport.zoom);
  const setZoom = useWhiteboardStore((s) => s.setZoom);
  const resetZoom = useWhiteboardStore((s) => s.resetZoom);
  const theme = useWhiteboardStore((s) => s.theme);
  const tokens = getTokens(theme);
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      className="fixed flex items-center"
      style={{
        left: 16,
        bottom: 16,
        zIndex: Z.zoom,
        backgroundColor: tokens.surfaceTranslucent,
        border: `1px solid ${tokens.border}`,
        borderRadius: 999,
        padding: 4,
        gap: 2,
        boxShadow: tokens.shadowMd,
        backdropFilter: "blur(8px)",
      }}
      role="group"
      aria-label="Zoom controls"
    >
      <PillButton
        onClick={() => setZoom(zoom - 0.1)}
        ariaLabel="Zoom out"
        tokens={tokens}
        disabled={zoom <= 0.11}
      >
        <ZoomOutIcon size={16} strokeWidth={2} />
      </PillButton>

      <button
        type="button"
        onClick={resetZoom}
        aria-label={`Reset zoom (currently ${zoomPercent}%)`}
        style={{
          minWidth: 56,
          height: 28,
          padding: "0 10px",
          border: "none",
          backgroundColor: "transparent",
          color: tokens.textPrimary,
          fontSize: 12,
          fontWeight: 600,
          fontVariantNumeric: "tabular-nums",
          fontFamily: "ui-monospace, SFMono-Regular, monospace",
          cursor: "pointer",
          borderRadius: 999,
          transition: "background-color 120ms ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = tokens.surfaceHover;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "transparent";
        }}
      >
        {zoomPercent}%
      </button>

      <PillButton
        onClick={() => setZoom(zoom + 0.1)}
        ariaLabel="Zoom in"
        tokens={tokens}
        disabled={zoom >= 7.9}
      >
        <ZoomInIcon size={16} strokeWidth={2} />
      </PillButton>

      <div
        aria-hidden
        style={{
          width: 1,
          height: 18,
          backgroundColor: tokens.border,
          margin: "0 2px",
        }}
      />

      <PillButton
        onClick={resetZoom}
        ariaLabel="Reset zoom to 100%"
        tokens={tokens}
      >
        <ResetZoomIcon size={16} strokeWidth={2} />
      </PillButton>
    </div>
  );
}

function PillButton({
  onClick,
  ariaLabel,
  tokens,
  disabled = false,
  children,
}: {
  onClick: () => void;
  ariaLabel: string;
  tokens: ReturnType<typeof getTokens>;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 28,
        height: 28,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        backgroundColor: hover && !disabled ? tokens.surfaceHover : "transparent",
        color: disabled ? tokens.textTertiary : tokens.textPrimary,
        borderRadius: 999,
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "background-color 120ms ease",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  );
}
