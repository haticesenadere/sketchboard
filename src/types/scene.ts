import type { Element } from "./elements";

export interface AppState {
  scrollX: number;
  scrollY: number;
  zoom: number;
  viewBackgroundColor: string;
  theme: "light" | "dark";
}

export interface SceneFile {
  type: "sketchboard";
  version: number;
  source: string;
  elements: Element[];
  appState: AppState;
  files: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}
