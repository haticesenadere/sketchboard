import React from "react";

interface IconProps {
  size?: number;
  strokeWidth?: number;
  fill?: string;
  stroke?: string;
}

const defaultProps: IconProps = {
  size: 20,
  strokeWidth: 2,
  fill: "none",
  stroke: "currentColor",
};

export const SelectIcon: React.FC<IconProps> = ({ size = 20, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} {...props}>
    <path d="M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z" fill="currentColor" />
  </svg>
);

export const HandIcon: React.FC<IconProps> = ({ size = 20, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} {...props}>
    <path d="M10 4c1.1 0 2 .9 2 2v7h8c1.1 0 2-.9 2-2 0-.88-.64-1.61-1.5-1.95L15 2c-.55 0-1 .45-1 1s.45 1 1 1l4 4v0h-8V6c0-1.1-.9-2-2-2s-2 .9-2 2v8H4c-1.1 0-2 .9-2 2s.9 2 2 2h6v-4c0-1.1.9-2 2-2z" fill="currentColor" />
  </svg>
);

export const RectangleIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <rect x="3" y="5" width="18" height="14" />
  </svg>
);

export const EllipseIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <ellipse cx="12" cy="12" rx="9" ry="7" />
  </svg>
);

export const DiamondIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M12 2L22 12L12 22L2 12Z" />
  </svg>
);

export const LineIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <line x1="3" y1="21" x2="21" y2="3" />
  </svg>
);

export const ArrowIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <line x1="3" y1="21" x2="21" y2="3" />
    <polyline points="16 8 21 3 16 3" fill="none" />
  </svg>
);

export const PencilIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

export const TextIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <polyline points="4 7 4 4 20 4 20 7" />
    <line x1="9" y1="20" x2="15" y2="20" />
    <line x1="12" y1="4" x2="12" y2="20" />
  </svg>
);

export const UndoIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13" />
  </svg>
);

export const RedoIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M21 7v6h-6" />
    <path d="M3 17a9 9 0 019-9 9 9 0 016 2.3l3 2.7" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const SunIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);

export const HelpIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v.01" />
    <path d="M12 12a2 2 0 0 0-2-2 2 2 0 0 0-2 2c0 1.11 1.79 2 2 2 .2.72.5 1.41 1 2" />
  </svg>
);

export const ZoomInIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="11" y1="8" x2="11" y2="14" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

export const ZoomOutIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

export const ResetZoomIcon: React.FC<IconProps> = ({ size = 20, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M3 21v-5h5" />
  </svg>
);

export const LogoMark: React.FC<IconProps> = ({ size = 22, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...props}>
    <rect x="2" y="2" width="28" height="28" rx="8" fill="currentColor" opacity="0.12" />
    <path
      d="M8 22V14a2 2 0 0 1 2-2h6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22 10v8a2 2 0 0 1-2 2h-6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="22" cy="10" r="2.5" fill="currentColor" />
    <circle cx="10" cy="22" r="2.5" fill="currentColor" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 16, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 16, strokeWidth = 2.5, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 18, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ size = 18, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="11" x2="12" y2="17" />
    <line x1="12" y1="7" x2="12.01" y2="7" />
  </svg>
);

export const AlertIcon: React.FC<IconProps> = ({ size = 18, strokeWidth = 2, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...defaultProps} strokeWidth={strokeWidth} {...props}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="13" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);
