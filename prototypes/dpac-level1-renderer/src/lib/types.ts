// src/lib/types.ts
export type RenderMode = "single" | "all";

export interface RenderOptions {
  mode: RenderMode;
  targetPage?: number; // For single mode
}

// Clean result types without implementation details
export interface RenderResult {
  mode: RenderMode;
  pages: Map<number, PageRenderResult>;
  renderTime: number;
}

export interface PageRenderResult {
  pageIndex: number;
  width: number;
  height: number;
  dataUrl: string; // Instead of HTMLCanvasElement
}

export interface SinglePageResult extends RenderResult {
  mode: "single";
  currentPage: number;
}

export interface AllPagesResult extends RenderResult {
  mode: "all";
}

export interface ViewerPage {
  index: number;
  width: number;
  height: number;
  dataUrl: string;
  thumbnailUrl?: string;
}

export interface DPACDocument {
  version: string;
  metadata?: {
    title?: string;
    author?: string;
    created?: string;
  };
  pages: Page[];
  resources?: Resources;
}

export interface Page {
  width: number;
  height: number;
  operators: RenderOp[];
}

export interface Resources {
  fonts?: Record<string, FontResource>;
  images?: Record<string, ImageResource>;
  gradients?: Record<string, GradientResource>;
}

export interface FontResource {
  family: string;
  weight?: string;
  style?: string;
}

export interface ImageResource {
  src: string;
  width: number;
  height: number;
}

export interface GradientResource {
  type: "linear" | "radial";
  start: [number, number];
  end: [number, number];
  stops: GradientStop[];
}

export interface GradientStop {
  offset: number;
  color: [number, number, number, number?];
}

export type RenderOp =
  | { cmd: "save" }
  | { cmd: "restore" }
  | { cmd: "rect"; args: [number, number, number, number] }
  | { cmd: "roundedRect"; args: [number, number, number, number, number] }
  | { cmd: "beginPath" }
  | { cmd: "moveTo"; args: [number, number] }
  | { cmd: "lineTo"; args: [number, number] }
  | { cmd: "closePath" }
  | { cmd: "fill"; args?: [number, number, number, number?] }
  | { cmd: "stroke"; args?: [number, number, number, number?] }
  | { cmd: "text"; args: [string, number, number, TextStyle?] }
  | { cmd: "image"; args: [string, number, number, number?, number?] }
  | { cmd: "setFont"; args: [string, number] }
  | { cmd: "setFillColor"; args: [number, number, number, number?] }
  | { cmd: "setStrokeColor"; args: [number, number, number, number?] }
  | { cmd: "setLineWidth"; args: [number] };

export interface TextStyle {
  size?: number;
  font?: string;
  color?: [number, number, number, number?];
  align?: "left" | "center" | "right";
}
