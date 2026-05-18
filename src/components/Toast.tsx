import { useToastStore, type ToastType } from "../store/toastStore";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { getTokens, Z } from "../theme/tokens";
import { CheckIcon, AlertIcon, InfoIcon, CloseIcon } from "./icons/ToolIcons";

export function ToastContainer() {
  // Selector pattern so toolbar/drag updates don't re-render the toast list.
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);
  const theme = useWhiteboardStore((s) => s.theme);
  const tokens = getTokens(theme);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed pointer-events-none flex flex-col items-end gap-2"
      style={{
        // Bottom-right corner; ZoomControls lives bottom-left so they never
        // collide. Toolbar is top-anchored, so no vertical overlap either.
        right: 16,
        bottom: 16,
        width: "min(360px, calc(100vw - 32px))",
        zIndex: Z.toast,
      }}
    >
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          type={toast.type}
          message={toast.message}
          onClose={() => removeToast(toast.id)}
          tokens={tokens}
        />
      ))}
    </div>
  );
}

interface ToastItemProps {
  type: ToastType;
  message: string;
  onClose: () => void;
  tokens: ReturnType<typeof getTokens>;
}

function ToastItem({ type, message, onClose, tokens }: ToastItemProps) {
  const { icon, iconColor, accentBar } = (() => {
    switch (type) {
      case "success":
        return { icon: <CheckIcon size={16} />, iconColor: tokens.success, accentBar: tokens.success };
      case "error":
        return { icon: <AlertIcon size={16} />, iconColor: tokens.danger, accentBar: tokens.danger };
      case "warning":
        return { icon: <AlertIcon size={16} />, iconColor: tokens.warning, accentBar: tokens.warning };
      case "info":
      default:
        return { icon: <InfoIcon size={16} />, iconColor: tokens.info, accentBar: tokens.info };
    }
  })();

  return (
    <div
      role="status"
      className="pointer-events-auto sketchboard-toast"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 12px",
        backgroundColor: tokens.surfaceElevated,
        color: tokens.textPrimary,
        border: `1px solid ${tokens.border}`,
        borderLeft: `3px solid ${accentBar}`,
        borderRadius: 10,
        boxShadow: tokens.shadowLg,
        fontSize: 13,
        minHeight: 40,
      }}
    >
      <span
        style={{
          color: iconColor,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      <span style={{ flex: 1, lineHeight: 1.4 }}>{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 22,
          height: 22,
          borderRadius: 6,
          border: "none",
          backgroundColor: "transparent",
          color: tokens.textTertiary,
          cursor: "pointer",
          flexShrink: 0,
          transition: "background-color 120ms ease, color 120ms ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = tokens.surfaceHover;
          e.currentTarget.style.color = tokens.textPrimary;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = "transparent";
          e.currentTarget.style.color = tokens.textTertiary;
        }}
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
}
