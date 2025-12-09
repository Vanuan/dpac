import React, { useEffect, useRef, useState } from "react";
import {
  Compiler,
  Composer,
  FlowEngine,
  PageMaster,
  TextShaper,
  DiagnosticsReporter,
} from "./layout/core";
import {
  Page,
  VariantKey,
  Frame,
  FlowRegion,
  PlacedLine,
  PolygonRegion, // NEW: Import PolygonRegion
} from "./layout/types/layout";
import { ResolvedFloat } from "./layout/types/floats";
import { GlyphRun } from "./layout/types/typography";
import { Paragraph } from "./layout/types/content";
import { Point } from "./layout/types/geometry";
import { LayoutError, LayoutWarning, LayoutInfo } from "./layout/types/errors";

export default function ComponentLayoutSystem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [pages, setPages] = useState<Page[]>([]);
  const [masterType, setMasterType] = useState("TwoColumn"); // Default to TwoColumn
  const [diagnostics, setDiagnostics] = useState<{
    warnings: LayoutWarning[];
    infos: LayoutInfo[];
    error: LayoutError | null; // For a single fatal error
  }>({ warnings: [], infos: [], error: null });

  const [content, setContent] = useState(
    `The Digital Publishing Architecture Consortium (DPAC) defines a modular approach to page layout systems. The core insight separates content composition from layout rendering through four distinct modules.

The Composer module transforms raw authored content into structured, layout-able units. It handles paragraph segmentation, style application, and content preparation without any knowledge of page geometry.

The Flow Engine performs the actual line breaking and text fitting operations. Using Knuth-Plass inspired algorithms, it produces typographically excellent results while remaining completely deterministic and pure.

The Page Master system provides component-based templating with Figma-like variants. Masters define reusable frame hierarchies that can be customized per-page through variant selection.

The Compiler orchestrates the entire pipeline. It manages iteration loops, resolves master page variants, and coordinates between modules while maintaining strict architectural boundaries.

This architecture enables magazine-grade layouts with multi-column text flow, responsive master pages, and professional typography—all rendered directly to canvas with no CSS layout engine.

Advanced features include float placement for figures and tables, master page inheritance, and conditional variant selection based on page position or content type.

The rectangular flow region strategy with float exclusions provides the optimal balance between implementation complexity and real-world layout requirements. Most professional layouts require threaded rectangular regions with floating elements, not arbitrary geometric shapes.

Text shaping integration with HarfBuzz enables proper support for complex scripts including bidirectional text, CJK, and Indic languages. The system maintains paragraph independence for performance while supporting rich typographic features.

Performance benchmarks show sub-100ms layout times for 10-page documents on modern hardware. The pure functional design of the Flow Engine enables aggressive caching and parallel processing opportunities.

This demo implements Phase 1 of the DPAC specification: core pagination with master page variants, text threading across frames, and modular architecture. Future phases will add float placement, master inheritance, and advanced typography features.`.trim(),
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return; // Ensure context is available

    canvas.width = 800;
    canvas.height = 600;

    const compiler = new Compiler(ctx);

    const variantSelector = (pageIdx: number): VariantKey => ({
      side: pageIdx % 2 === 0 ? "left" : "right",
      section: pageIdx === 0 ? "opener" : "normal", // Example for float demo
      layoutType: masterType === "PolygonHero" ? "artistic" : "standard", // NEW: Pass layout type
    });

    try {
      const result: CompilerResult = compiler.layoutDocument(
        content,
        masterType,
        variantSelector,
        canvas.width,
        canvas.height,
      );

      setPages(result.pages);
      setDiagnostics({
        warnings: result.diagnostics.warnings,
        infos: result.diagnostics.infos,
        error: null,
      });

      setCurrentPage(0); // Reset to first page on new layout
    } catch (e) {
      if (e instanceof LayoutError) {
        setDiagnostics({
          // NEW: Set fatal error
          warnings: [], // Clear warnings on fatal error
          infos: [],
          error: e,
        });
        setPages([]); // Clear pages on fatal error
        setCurrentPage(0); // Reset page to 0
      } else {
        // Handle unexpected errors not specifically LayoutErrors
        console.error("An unexpected error occurred outside LayoutError:", e);
        setDiagnostics({
          warnings: [],
          infos: [],
          error: new LayoutError(
            "An unexpected error occurred during layout compilation.",
            {
              context: {
                originalError: (e as Error).message,
                stack: (e as Error).stack,
              },
            },
          ),
        });
        setPages([]);
        setCurrentPage(0);
      }
    }
  }, [content, masterType]);
  useEffect(() => {
    if (pages.length === 0 && !diagnostics.error) return; // Only render if pages exist or there's a fatal error
    renderPage(currentPage);
  }, [currentPage, pages, diagnostics.error]); // Re-render if fatal error state changes

  const renderPage = (pageIdx: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw page background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (diagnostics.error || pages.length === 0) {
      // If there's a fatal error or no pages, draw an error message on canvas
      ctx.fillStyle = "#ef4444"; // Red color
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Layout Error!", canvas.width / 2, canvas.height / 2 - 30);
      ctx.font = "16px sans-serif";
      ctx.fillText(
        diagnostics.error?.message || "No pages generated.",
        canvas.width / 2,
        canvas.height / 2,
      );
      return;
    }
    const page = pages[pageIdx];
    if (!page) {
      // This case should ideally be caught by the above diagnostics.error check or pages.length===0
      ctx.fillStyle = "#ef4444"; // Red color
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Page Not Found!", canvas.width / 2, canvas.height / 2);
      return;
    }

    // Draw frames
    page.frames.forEach((frame) => {
      const g = frame.geometry;
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1;

      // Draw polygon frames differently
      if (
        frame.type === "polygon-region" &&
        (frame as PolygonRegion).polygonGeometry
      ) {
        const polygon = (frame as PolygonRegion).polygonGeometry.vertices;
        ctx.beginPath();
        ctx.moveTo(polygon[0].x, polygon[0].y);
        polygon.forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.strokeStyle = "#4f46e5"; // A different color for polygon frames
        ctx.lineWidth = 2;
        ctx.stroke();

        // Also draw the bounding box for context, lightly
        ctx.strokeStyle = "#e5e7eb";
        ctx.lineWidth = 1;
        ctx.strokeRect(g.x, g.y, g.width, g.height);
      } else {
        // Standard rectangular flow region
        ctx.strokeRect(g.x, g.y, g.width, g.height);
      }
    });

    // Draw header
    ctx.fillStyle = "#6366f1";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "left"; // Reset text align
    ctx.textBaseline = "alphabetic"; // Reset text baseline

    ctx.fillText(`${page.masterName} Layout - Page ${pageIdx + 1}`, 60, 70);
    ctx.fillStyle = "#9ca3af";
    ctx.font = "12px sans-serif";
    ctx.fillText(`Variant: ${page.variantKey.side}`, 60, 85);

    // Draw text content
    page.frameResults.forEach((result, frameIdx) => {
      const frame = page.frames[frameIdx];
      const g = frame.geometry;

      result.placedLines.forEach((line: PlacedLine) => {
        // Adjust x-position for text based on frame type
        let x = g.x + line.xOffset; // line.xOffset is already relative to frame.geometry.x from engines
        const y = g.y + line.y + (line.runs[0]?.lineHeight || 16); // Y is relative to frame top, add line height for baseline

        ctx.fillStyle = "#1f2937";
        ctx.font = line.runs[0]?.fontSize
          ? `${line.runs[0].fontSize}px ${line.runs[0].font}`
          : "16px serif"; // Use actual style from run

        line.runs.forEach((run: GlyphRun, idx: number) => {
          ctx.fillText(run.text, x, y);
          x += run.width;
          if (idx < line.runs.length - 1) {
            x += run.spaceWidth;
          }
        });
      });
    });

    // Draw resolved floats
    page.resolvedFloats.forEach((float: ResolvedFloat) => {
      const g = float.computedGeometry;
      ctx.fillStyle = "rgba(255, 99, 71, 0.5)"; // Tomato color for floats
      ctx.strokeStyle = "red";
      ctx.lineWidth = 2;
      ctx.fillRect(g.x, g.y, g.width, g.height);
      ctx.strokeRect(g.x, g.y, g.width, g.height);

      ctx.fillStyle = "white";
      ctx.font = "12px sans-serif";
      ctx.fillText(float.id, g.x + 5, g.y + g.height / 2 + 5);
    });

    // Draw page number
    ctx.fillStyle = "#9ca3af";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";

    ctx.fillText(`${pageIdx + 1}`, canvas.width / 2 - 5, canvas.height - 20);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            DPAC Component Layout System
          </h1>
          <p className="text-gray-600 mb-6">
            Modular architecture with Composer → Flow Engine → Page Master →
            Compiler
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Master Page Template
              </label>
              <select
                value={masterType}
                onChange={(e) => setMasterType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="SingleColumn">Single Column</option>
                <option value="TwoColumn">Two Column</option>
                <option value="ThreeColumn">Three Column</option>
                <option value="PolygonHero">Polygon Hero</option>{" "}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Page Info
              </label>
              <div className="px-4 py-2 bg-gray-50 rounded-lg border border-gray-200">
                <span className="text-sm text-gray-700">
                  Page{" "}
                  <span className="font-bold text-indigo-600">
                    {currentPage + 1}
                  </span>{" "}
                  of <span className="font-bold">{pages.length}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Content (Edit to reflow)
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full h-32 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono text-sm"
            />
          </div>

          <div className="flex justify-center bg-gray-50 rounded-lg p-6 mb-6">
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              className="border-2 border-gray-300 rounded-lg shadow-md bg-white"
            />
          </div>

          <div className="flex justify-between items-center">
            <button
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium transition-all hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Previous
            </button>

            <div className="flex gap-2">
              {pages.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx)}
                  className={`w-10 h-10 rounded-lg font-medium transition-all ${
                    idx === currentPage
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            <button
              onClick={() =>
                setCurrentPage((p) => Math.min(pages.length - 1, p + 1))
              }
              disabled={currentPage === pages.length - 1}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium transition-all hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            >
              Next
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </div>

          {/* Display Diagnostics */}
          {(diagnostics.error || diagnostics.warnings.length > 0) && (
            <div className="mt-6 p-4 rounded-lg bg-red-100 border border-red-300 text-red-800">
              <h3 className="font-semibold text-lg mb-2">
                Layout Diagnostics:
              </h3>
              {diagnostics.error && (
                <div className="mb-2">
                  <strong className="text-red-900">FATAL ERROR:</strong>{" "}
                  {diagnostics.error.message}
                  <ul className="text-sm list-disc pl-5">
                    <li>Module: {diagnostics.error.module}</li>
                    {diagnostics.error.functionName && (
                      <li>Function: {diagnostics.error.functionName}</li>
                    )}
                    {diagnostics.error.context &&
                      Object.keys(diagnostics.error.context).length > 0 && (
                        <li>
                          Context: {JSON.stringify(diagnostics.error.context)}
                        </li>
                      )}
                  </ul>
                </div>
              )}
              {diagnostics.warnings.length > 0 && (
                <div>
                  <strong className="text-orange-800">
                    Warnings ({diagnostics.warnings.length}):
                  </strong>
                  <ul className="text-sm list-disc pl-5 max-h-40 overflow-y-auto">
                    {diagnostics.warnings.map((warn, index) => (
                      <li key={index}>
                        {warn.message}
                        {warn.module && ` (Module: ${warn.module}`}
                        {warn.functionName && `, Fn: ${warn.functionName}`}
                        {warn.context &&
                          `, Context: ${JSON.stringify(warn.context)})`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Optional: Display Infos for verbose debugging */}
              {/* {diagnostics.infos.length > 0 && (
                  <div>
                      <strong className="text-blue-800">Infos ({diagnostics.infos.length}):</strong>
                      <ul className="text-xs list-disc pl-5 max-h-20 overflow-y-auto">
                          {diagnostics.infos.map((info, index) => (
                              <li key={index}>{info.message} (Module: {info.module}{info.functionName && `, Fn: ${info.functionName}`}{info.context && `, Context: ${JSON.stringify(info.context)})`}</li>
                          ))}
                      </ul>
                  </div>
              )} */}
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">
                Architecture Modules
              </h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>
                  ✓ <strong>Composer</strong>: Content → Paragraphs
                </li>
                <li>
                  ✓ <strong>Flow Engine</strong>: Text threading + line breaking
                </li>
                <li>
                  ✓ <strong>Page Master</strong>: Component-based templates
                </li>
                <li>
                  ✓ <strong>Compiler</strong>: Orchestration + pagination
                </li>
                <li>
                  ✓ <strong>RectangularCompositionEngine</strong>: Fast,
                  efficient
                </li>
                <li>
                  ✓ <strong>PolygonCompositionEngine</strong>: Artistic shapes
                </li>
              </ul>
            </div>

            <div className="p-4 bg-purple-50 rounded-lg">
              <h3 className="font-semibold text-purple-900 mb-2">Features</h3>
              <ul className="text-sm text-purple-800 space-y-1">
                <li>✓ Multi-column text flow</li>
                <li>✓ Master page variants</li>
                <li>✓ Automatic pagination</li>
                <li>✓ Frame threading (overflow handling)</li>
                <li>✓ Float Placement (Basic)</li>
                <li>✓ Float Exclusion (Basic)</li>
                <li>✓ **NEW: Polygon Text Flow (Basic)**</li>
                <li>TODO: Knuth-Plass Line Breaking</li>
                <li>TODO: HarfBuzz Text Shaping</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
