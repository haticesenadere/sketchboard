import { useEffect, useRef } from "react";
import { getTokens, Z } from "../theme/tokens";
import { CloseIcon } from "./icons/ToolIcons";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: "light" | "dark";
}

interface ShortcutGroup {
  category: string;
  items: { keys: string[]; desc: string }[];
}

const SHORTCUTS: ShortcutGroup[] = [
  {
    category: "Drawing tools",
    items: [
      { keys: ["V"], desc: "Select" },
      { keys: ["H"], desc: "Hand / Pan" },
      { keys: ["R"], desc: "Rectangle" },
      { keys: ["O"], desc: "Ellipse" },
      { keys: ["D"], desc: "Diamond" },
      { keys: ["L"], desc: "Line" },
      { keys: ["A"], desc: "Arrow" },
      { keys: ["P"], desc: "Pencil" },
      { keys: ["T"], desc: "Text" },
    ],
  },
  {
    category: "Editing",
    items: [
      { keys: ["⌘", "Z"], desc: "Undo" },
      { keys: ["⌘", "⇧", "Z"], desc: "Redo" },
      { keys: ["⌘", "A"], desc: "Select all" },
      { keys: ["Delete"], desc: "Delete selected" },
      { keys: ["Escape"], desc: "Clear selection" },
      { keys: ["Shift", "Click"], desc: "Add to selection" },
    ],
  },
  {
    category: "Canvas",
    items: [
      { keys: ["Space"], desc: "Temporary pan mode" },
      { keys: ["Scroll"], desc: "Zoom at cursor" },
      { keys: ["⌘", "Scroll"], desc: "Zoom (trackpad)" },
      { keys: ["?"], desc: "Toggle this dialog" },
    ],
  },
];

export function HelpModal({ isOpen, onClose, theme }: HelpModalProps) {
  const tokens = getTokens(theme);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Remember the element that opened the modal so we can restore focus later.
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    // Move focus into the modal so screen readers/keyboards land here (A11Y-1).
    closeButtonRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;

      // Focus trap: cycle within the dialog's focusable descendants.
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      // Restore the previously focused element when the modal closes.
      previouslyFocusedRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className="fixed inset-0"
        style={{
          backgroundColor: theme === "dark" ? "rgba(2, 6, 23, 0.55)" : "rgba(15, 23, 42, 0.35)",
          backdropFilter: "blur(2px)",
          zIndex: Z.modalBackdrop,
        }}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
        className="fixed top-1/2 left-1/2 flex flex-col"
        style={{
          transform: "translate(-50%, -50%)",
          width: "min(560px, calc(100vw - 32px))",
          maxHeight: "min(80vh, 640px)",
          backgroundColor: tokens.surfaceElevated,
          color: tokens.textPrimary,
          border: `1px solid ${tokens.border}`,
          borderRadius: 16,
          boxShadow: tokens.shadowXl,
          zIndex: Z.modal,
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 20px",
            borderBottom: `1px solid ${tokens.border}`,
          }}
        >
          <div>
            <h2
              id="help-modal-title"
              style={{
                fontSize: 15,
                fontWeight: 600,
                letterSpacing: "-0.01em",
                margin: 0,
              }}
            >
              Keyboard shortcuts
            </h2>
            <p
              style={{
                fontSize: 12,
                color: tokens.textTertiary,
                marginTop: 2,
                marginBottom: 0,
              }}
            >
              Speed up your workflow with these shortcuts.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "none",
              backgroundColor: "transparent",
              color: tokens.textSecondary,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background-color 120ms ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = tokens.surfaceHover;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Body — two-column on wide */}
        <div
          style={{
            overflowY: "auto",
            padding: 20,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 24,
          }}
        >
          {SHORTCUTS.map((section) => (
            <section key={section.category}>
              <h3
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: tokens.accent,
                  marginTop: 0,
                  marginBottom: 10,
                }}
              >
                {section.category}
              </h3>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {section.items.map((item) => (
                  <li
                    key={`${section.category}-${item.desc}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <span style={{ fontSize: 13, color: tokens.textSecondary }}>{item.desc}</span>
                    <span style={{ display: "inline-flex", gap: 3, flexShrink: 0 }}>
                      {item.keys.map((k, idx) => (
                        <KeyBadge key={`${item.desc}-${k}-${idx}`} tokens={tokens}>
                          {k}
                        </KeyBadge>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Footer hint */}
        <div
          style={{
            padding: "10px 20px",
            borderTop: `1px solid ${tokens.border}`,
            fontSize: 11,
            color: tokens.textTertiary,
          }}
        >
          On Windows / Linux, ⌘ is Ctrl.
        </div>
      </div>
    </>
  );
}

function KeyBadge({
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
        minWidth: 22,
        height: 22,
        padding: "0 6px",
        fontSize: 11,
        fontFamily: "ui-monospace, SFMono-Regular, monospace",
        fontWeight: 600,
        color: tokens.textPrimary,
        backgroundColor: tokens.surfaceSubtle,
        border: `1px solid ${tokens.border}`,
        borderBottomWidth: 2,
        borderRadius: 6,
        lineHeight: 1,
      }}
    >
      {children}
    </kbd>
  );
}
