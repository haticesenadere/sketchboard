export interface Viewport {
  scrollX: number;
  scrollY: number;
  zoom: number;
}

export const DEFAULT_VIEWPORT: Viewport = {
  scrollX: 0,
  scrollY: 0,
  zoom: 1,
};

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;
export const BASE_GRID_SIZE = 20;
