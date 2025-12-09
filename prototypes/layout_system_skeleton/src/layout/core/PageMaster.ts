import {
  PageMasterSnapshot,
  Frame,
  Rect,
  VariantKey,
  FlowRegion,
  PolygonRegion, // NEW: Import PolygonRegion
  Float,
  PolygonGeometry, // NEW: Import PolygonGeometry
} from "../types/layout";

export class PageMaster {
  private masters: {
    [key: string]: PageMasterSnapshot & {
      getFrames: (
        variant: VariantKey,
        canvasWidth: number,
        canvasHeight: number,
      ) => Frame[];
      getFloats?: (
        variant: VariantKey,
        canvasWidth: number,
        canvasHeight: number,
      ) => Float[];
    };
  };

  constructor() {
    this.masters = {
      SingleColumn: {
        name: "SingleColumn",
        frames: [], // Placeholder, filled by getFrames
        threadingOrder: ["main"],
        getFrames: (variant, canvasWidth, canvasHeight) => {
          const margin = 60;
          const headerHeight = 40;
          return [
            {
              id: "main",
              type: "flow-region",
              compositionEngine: "rectangular", // NEW: Explicitly set
              threadingBehavior: "overflow",
              geometry: {
                x: margin,
                y: margin + headerHeight,
                width: canvasWidth - 2 * margin,
                height: canvasHeight - 2 * margin - headerHeight,
              },
            },
          ];
        },
        getFloats: (variant, canvasWidth, canvasHeight) => {
          // Example of a float definition for this master
          if (variant.section === "opener") {
            const floatWidth = 150;
            const floatHeight = 150;
            return [
              {
                id: "opener_float_1",
                type: "figure",
                anchorParaId: "para_0", // Anchored to first paragraph
                originalGeometry: { width: floatWidth, height: floatHeight },
                content: "img_opener.png",
                floatBehavior: "right",
                clearBehavior: "none",
              },
            ];
          }
          return [];
        },
      },
      TwoColumn: {
        name: "TwoColumn",
        frames: [],
        threadingOrder: ["col1", "col2"],
        getFrames: (variant, canvasWidth, canvasHeight) => {
          const margin = 60;
          const headerHeight = 40;
          const gutter = 20;
          const colWidth = (canvasWidth - 2 * margin - gutter) / 2;
          return [
            {
              id: "col1",
              type: "flow-region",
              compositionEngine: "rectangular", // NEW: Explicitly set
              threadingBehavior: "overflow",
              geometry: {
                x: margin,
                y: margin + headerHeight,
                width: colWidth,
                height: canvasHeight - 2 * margin - headerHeight,
              },
            },
            {
              id: "col2",
              type: "flow-region",
              compositionEngine: "rectangular", // NEW: Explicitly set
              threadingBehavior: "overflow",
              geometry: {
                x: margin + colWidth + gutter,
                y: margin + headerHeight,
                width: colWidth,
                height: canvasHeight - 2 * margin - headerHeight,
              },
            },
          ];
        },
        getFloats: (variant, canvasWidth, canvasHeight) => {
          if (variant.section === "opener") {
            const margin = 60;
            const headerHeight = 40;
            const gutter = 20;
            const colWidth = (canvasWidth - 2 * margin - gutter) / 2;
            const floatWidth = 100;
            const floatHeight = 100;

            return [
              {
                id: "two_col_float_1",
                type: "figure",
                anchorParaId: "para_0", // Anchored to first paragraph
                originalGeometry: { width: floatWidth, height: floatHeight },
                content: "img_float_1.png",
                floatBehavior: "right",
                clearBehavior: "none",
              },
              {
                id: "two_col_float_2",
                type: "figure",
                anchorParaId: "para_2", // Anchored to third paragraph
                originalGeometry: {
                  width: floatWidth + 20,
                  height: floatHeight + 20,
                },
                content: "img_float_2.png",
                floatBehavior: "left",
                clearBehavior: "none",
              },
            ];
          }
          return [];
        },
      },
      ThreeColumn: {
        name: "ThreeColumn",
        frames: [],
        threadingOrder: ["col1", "col2", "col3"],
        getFrames: (variant, canvasWidth, canvasHeight) => {
          const margin = 60;
          const headerHeight = 40;
          const gutter = 15;
          const colWidth = (canvasWidth - 2 * margin - 2 * gutter) / 3;

          return [
            {
              id: "col1",
              type: "flow-region",
              compositionEngine: "rectangular", // NEW: Explicitly set
              threadingBehavior: "overflow",
              geometry: {
                x: margin,
                y: margin + headerHeight,
                width: colWidth,
                height: canvasHeight - 2 * margin - headerHeight,
              },
            },
            {
              id: "col2",
              type: "flow-region",
              compositionEngine: "rectangular", // NEW: Explicitly set
              threadingBehavior: "overflow",
              geometry: {
                x: margin + colWidth + gutter,
                y: margin + headerHeight,
                width: colWidth,
                height: canvasHeight - 2 * margin - headerHeight,
              },
            },
            {
              id: "col3",
              type: "flow-region",
              compositionEngine: "rectangular", // NEW: Explicitly set
              threadingBehavior: "overflow",
              geometry: {
                x: margin + 2 * (colWidth + gutter),
                y: margin + headerHeight,
                width: colWidth,
                height: canvasHeight - 2 * margin - headerHeight,
              },
            },
          ];
        },
        getFloats: (variant, canvasWidth, canvasHeight) => {
          if (variant.section === "opener") {
            const margin = 60;
            const headerHeight = 40;
            const gutter = 15;
            const colWidth = (canvasWidth - 2 * margin - 2 * gutter) / 3;
            const floatWidth = 80;
            const floatHeight = 80;

            return [
              {
                id: "three_col_float_1",
                type: "figure",
                anchorParaId: "para_0", // Anchored to first paragraph
                originalGeometry: { width: floatWidth, height: floatHeight },
                content: "img_float_1.png",
                floatBehavior: "right",
                clearBehavior: "none",
              },
            ];
          }
          return [];
        },
      },
      // NEW: A master page variant that includes a PolygonRegion frame
      PolygonHero: {
        name: "PolygonHero",
        frames: [],
        threadingOrder: ["hero", "main_col"], // Example: text flows from polygon to a rectangular column
        getFrames: (variant, canvasWidth, canvasHeight) => {
          const margin = 60;
          const headerHeight = 40;
          const polygonYStart = margin + headerHeight;
          const polygonHeight = 200; // Fixed height for the hero polygon for simplicity

          const heroPolygonVertices: Point[] = [
            { x: margin, y: polygonYStart },
            { x: canvasWidth - margin, y: polygonYStart },
            { x: canvasWidth - margin - 50, y: polygonYStart + polygonHeight },
            { x: margin + 50, y: polygonYStart + polygonHeight },
          ];

          const polygonGeometry: PolygonGeometry = {
            vertices: heroPolygonVertices,
            shape: "polygon",
          };

          return [
            {
              id: "hero",
              type: "polygon-region",
              compositionEngine: "polygon", // Explicitly use polygon engine
              threadingBehavior: "overflow",
              // The geometry rectangle should encompass the polygon vertices for general bounding
              geometry: {
                x: Math.min(...heroPolygonVertices.map((p) => p.x)),
                y: Math.min(...heroPolygonVertices.map((p) => p.y)),
                width:
                  Math.max(...heroPolygonVertices.map((p) => p.x)) -
                  Math.min(...heroPolygonVertices.map((p) => p.x)),
                height:
                  Math.max(...heroPolygonVertices.map((p) => p.y)) -
                  Math.min(...heroPolygonVertices.map((p) => p.y)),
              },
              polygonGeometry: polygonGeometry, // Assign the polygon geometry
            } as PolygonRegion, // Cast to PolygonRegion
            {
              id: "main_col",
              type: "flow-region",
              compositionEngine: "rectangular",
              threadingBehavior: "overflow",
              geometry: {
                x: margin,
                y: polygonYStart + polygonHeight + 20, // Start below the polygon, with a gap
                width: canvasWidth - 2 * margin,
                height:
                  canvasHeight - (polygonYStart + polygonHeight + 20) - margin,
              },
            },
          ];
        },
        getFloats: (variant, canvasWidth, canvasHeight) => {
          // Example of a float for the PolygonHero master
          if (variant.section === "opener") {
            const margin = 60;
            const polygonYStart = margin + 40;
            const floatWidth = 100;
            const floatHeight = 100;
            return [
              {
                id: "polygon_hero_float_1",
                type: "figure",
                anchorParaId: "para_0",
                originalGeometry: { width: floatWidth, height: floatHeight },
                content: "img_polygon_float.png",
                floatBehavior: "right", // Float right within its containing frame/polygon
                clearBehavior: "none",
              },
            ];
          }
          return [];
        },
      },
    };
  }

  getMaster(name: string):
    | (PageMasterSnapshot & {
        getFrames: (
          variant: VariantKey,
          canvasWidth: number,
          canvasHeight: number,
        ) => Frame[];
        getFloats?: (
          variant: VariantKey,
          canvasWidth: number,
          canvasHeight: number,
        ) => Float[];
      })
    | undefined {
    return this.masters[name];
  }
}
