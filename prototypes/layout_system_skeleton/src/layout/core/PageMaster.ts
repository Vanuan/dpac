import {
  PageMasterSnapshot,
  Frame,
  Rect,
  VariantKey,
  FlowRegion,
  Float,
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
            return [
              {
                id: "opener_float_1",
                type: "figure",
                anchorParaId: "para_0", // Anchored to first paragraph
                originalGeometry: { width: 150, height: 150 },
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
