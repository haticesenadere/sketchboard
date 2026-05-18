import React, { useState } from "react";
import { getTokens, Z } from "../theme/tokens";
import { useWhiteboardStore } from "../store/whiteboardStore";

interface TooltipProps {
  label: string;
  shortcut?: string;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  delay?: number;
}

export function Tooltip({
  label,
  shortcut,
  children,
  side = "bottom",
  delay = 300,
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  // Don't show tooltips while the modal is open or text editor is active —
  // tooltips would visually compete with those higher-priority surfaces (UI-2 / TT-1).
  // Selector pattern keeps Tooltip out of unrelated re-renders (PERF-1).
  const theme = useWhiteboardStore((s) => s.theme);
  const showHelpModal = useWhiteboardStore((s) => s.showHelpModal);
  const editingTextElementId = useWhiteboardStore((s) => s.editingTextElementId);
  const tokens = getTokens(theme);
  const suppressed = showHelpModal || editingTextElementId !== null;

  const show = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsVisible(true), delay);
  };
  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  };

  const positionStyle: React.CSSProperties = (() => {
    switch (side) {
      case "top":
        return { bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)" };
      case "left":
        return { right: "calc(100% + 6px)", top: "50%", transform: "translateY(-50%)" };
      case "right":
        return { left: "calc(100% + 6px)", top: "50%", transform: "translateY(-50%)" };
      case "bottom":
      default:
        return { top: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)" };
    }
  })();

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}

      {isVisible && !suppressed && (
        <span
          role="tooltip"
          className="pointer-events-none absolute whitespace-nowrap select-none"
          style={{
            ...positionStyle,
            zIndex: Z.tooltip,
            backgroundColor: theme === "dark" ? "#0f172a" : "#111827",
            color: "#f8fafc",
            padding: "4px 8px",
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 500,
            letterSpacing: "0.005em",
            boxShadow: tokens.shadowLg,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          {label}
          {shortcut && (
            <span
              style={{
                color: "rgba(248, 250, 252, 0.55)",
                fontSize: 10,
                fontFamily: "ui-monospace, SFMono-Regular, monospace",
                fontWeight: 600,
                letterSpacing: "0.02em",
              }}
            >
              {shortcut}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
