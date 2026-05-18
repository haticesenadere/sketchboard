export interface BaseElement {
  id: string;
  x: number;
  y: number;
  opacity: number;
  createdAt: number;
  updatedAt: number;
}

export interface ShapeElement extends BaseElement {
  width: number;
  height: number;
  strokeColor: string;
  strokeWidth: number;
  backgroundColor?: string;
}

export interface Rectangle extends ShapeElement {
  type: "rectangle";
}

export interface Ellipse extends ShapeElement {
  type: "ellipse";
}

export interface Line extends ShapeElement {
  type: "line";
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface Arrow extends ShapeElement {
  type: "arrow";
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface Diamond extends ShapeElement {
  type: "diamond";
}

export interface FreeDraw extends BaseElement {
  type: "freedraw";
  points: Array<{ x: number; y: number }>;
  strokeColor: string;
  strokeWidth: number;
}

export interface TextElement extends BaseElement {
  type: "text";
  text: string;
  fontSize: number;
  fontFamily: string;
  width?: number;
  height?: number;
  strokeColor: string;
}

export type Element = Rectangle | Ellipse | Line | Arrow | Diamond | FreeDraw | TextElement;

export const DEFAULT_STROKE_COLOR = "#000000";
export const DEFAULT_STROKE_WIDTH = 2;
export const DEFAULT_OPACITY = 1;
export const DEFAULT_FONT_SIZE = 16;
export const DEFAULT_FONT_FAMILY = "Arial";
