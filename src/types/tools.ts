export type Tool = "select" | "rectangle" | "ellipse" | "line" | "arrow" | "diamond" | "pencil" | "text" | "hand";

export interface ToolState {
  activeTool: Tool;
  isDrawing: boolean;
  isPanning: boolean;
  draftElement: {
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    type: Tool;
  } | null;
}
