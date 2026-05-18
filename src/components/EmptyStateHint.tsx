import { getTokens, Z } from "../theme/tokens";
import { LogoMark } from "./icons/ToolIcons";
import { TOOLBAR_HEIGHT } from "./Toolbar";

interface EmptyStateHintProps {
  isEmpty: boolean;
  theme: "light" | "dark";
}

export function EmptyStateHint({ isEmpty, theme }: EmptyStateHintProps) {
  if (!isEmpty) return null;

  const tokens = getTokens(theme);

  return (
    <div
      aria-hidden
      className="fixed inset-0 flex items-center justify-center"
      style={{
        // Offset by half the toolbar height so the content is optically
        // centered in the *visible* canvas area, not the full viewport.
        paddingTop: TOOLBAR_HEIGHT,
        pointerEvents: "none",
        zIndex: Z.emptyHint,
      }}
    >
      <div
        className="flex flex-col items-center text-center select-none"
        style={{
          color: tokens.textSecondary,
          opacity: 0.85,
          maxWidth: 420,
          padding: 24,
        }}
      >
        <div style={{ color: tokens.accent, opacity: 0.5, marginBottom: 14 }}>
          <LogoMark size={44} />
        </div>
        <div
          style={{
            color: tokens.textPrimary,
            fontSize: 17,
            fontWeight: 500,
            letterSpacing: "-0.01em",
            marginBottom: 6,
            opacity: 0.85,
          }}
        >
          Choose a tool and start sketching
        </div>
        <div style={{ fontSize: 12.5, lineHeight: 1.5, color: tokens.textTertiary }}>
          Pick a shape from the toolbar above, then click and drag on the canvas.
          <br />
          Press <KeyHint tokens={tokens}>?</KeyHint> at any time for the full keyboard map.
        </div>
      </div>
    </div>
  );
}

function KeyHint({
  children,
  tokens,
}: {
  children: React.ReactNode;
  tokens: ReturnType<typeof getTokens>;
}) {
  return (
    <kbd
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 18,
        height: 18,
        padding: "0 5px",
        fontSize: 10.5,
        fontFamily: "ui-monospace, SFMono-Regular, monospace",
        fontWeight: 600,
        color: tokens.textSecondary,
        backgroundColor: tokens.surfaceSubtle,
        border: `1px solid ${tokens.border}`,
        borderRadius: 4,
        verticalAlign: "1px",
        marginInline: 3,
      }}
    >
      {children}
    </kbd>
  );
}
