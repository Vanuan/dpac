# Implement Component-Based Page Layout Engine with Pagination Support

## Overview

This issue covers the implementation of a professional, component-based page layout system as specified in the **Comprehensive Architecture Specification for the Page Layout System (DPAC)**. The system combines modular layout primitives (Composer, Flow Engine, Page Master, Compiler) with Figma-like component variants and magazine-grade master pages.

**Related Context:** Currently, the canvas-based text flow demo demonstrates Knuth–Plass–inspired line breaking but lacks proper pagination, master page abstraction, and component-based templating.

## Architecture Summary

### Core Modules

1. **Composer** - Converts authored content into layout-able units (paragraphs, spans, floats, blocks)
2. **Flow Engine** - Handles line/column/page breaking and region fitting (deterministic, pure)
3. **Page Master** - Defines hierarchical reusable templates with variants (component-based, Figma-like)
4. **Compiler** - Orchestrates the entire layout pipeline and manages iteration loops

### Key Principles

- ✅ Strict module isolation via immutable snapshots
- ✅ No cross-module state mutation
- ✅ All iteration loops contained within the Compiler
- ✅ Master pages as component trees with inheritance and variants
- ✅ Magazine-grade support (multi-column, float zones, multiple master variants)

## Scope: Phase 1 - Core Pagination System

### Goals

- [x] Implement basic Flow Engine pagination (`layoutTextIntoRegion` with page tracking)
- [x] Implement Composer module (content → structured units)
- [x] Implement Page Master module (frame definitions, variants, inheritance)
- [x] Implement Compiler orchestrator (master selection, variant resolution, layout loops)
- [x] Add float queue management and region occupancy tracking
- [ ] Support master page variants (e.g., Left/Right, 1/2/3-column, Opener)

### Current Gaps

1. **No Composer abstraction** - Text is passed as raw strings; no semantic content structure
2. **No Page Master system** - Master pages are hardcoded polygon regions; no component model
3. **No Compiler orchestrator** - Layout happens in ad-hoc function calls; no formal loop
4. **No float support** - Figures, tables, pull quotes not managed
5. **No variant system** - Cannot switch between master page layouts dynamically
6. **No occupancy tracking** - Region availability not exposed to higher-level logic
7. **No override system** - Page instances cannot customize marked content

## Frame Geometry Strategy: Rectangular Base + Float Exclusions (MVP)

**Decision**: Start with rectangular flow regions, add **float exclusion zones** (variable-width contours) at layout time.

**Why This Approach** (see "Text Shaping: What Your Frame System Actually Needs"):

The core insight: **arbitrary shapes via floats are different from arbitrary authored shapes.**

- ✅ Preserves paragraph independence for text (not floats)
- ✅ Enables Knuth–Plass line breaking (adapts to float boundaries per line)
- ✅ Works reliably with all scripts (LTR, RTL, CJK, complex)
- ✅ Separates concerns: rectangular text layout + float geometry computation
- ✅ Matches InDesign's internal model (rectangular layout + float exclusions)
- ✅ Allows single threaded text region with multiple floats anchored inside
- ❌ Requires dynamic contour generation at line-breaking time (not pre-computed)

**Frame System Structure**:

```typescript
// Flow region: rectangular base geometry
interface FlowRegion {
  id: string;
  type: 'flow-region';
  geometry: {
    x: number;
    y: number;
    width: number;     // Base rectangular width
    height: number;
  };
  threadingBehavior: 'overflow';  // To next frame
  textShaping: {
    engine: 'harfbuzz';
    lineBreaker: 'knuth-plass';
    paragraphIndependent: true;
    bidirectionalMode: 'auto';
  };
}

// Float: anchored content that affects text layout
interface Float {
  id: string;
  type: 'figure' | 'table' | 'pull-quote';
  anchored_in_frame: string;  // Which flow region it anchors to
  geometry: {
    x: number;      // Position within frame
    y: number;
    width: number;
    height: number;
    shape?: 'circle' | 'polygon' | 'bezier';  // Optional non-rect
  };
  content: string | ImageRef;
  float_behavior: 'left' | 'right' | 'center' | 'wrap';
  clear: 'none' | 'left' | 'right' | 'both';
}

interface PageMasterSnapshot {
  flowRegions: FlowRegion[];     // Text areas
  floats: Float[];               // Anchored floats
  threadingOrder: string[];      // FlowRegion IDs in text flow order
}
```

**Key Difference from Pure Rectangles**:

```
Old Model (Pure Rectangles):
  Frame A: [0, 0] → width 400
  Frame B: [0, 400] → width 400
  
  Text flows: A → B → C sequentially
  ❌ Can't have image in A with text flowing around it

New Model (Rectangles + Floats):
  FlowRegion A: [0, 0] → base width 400, height 600
  
  Float (Image): [50, 100] → width 200, height 200, float=left
  
  Line breaking for A:
    - Lines 0-4: width = 400 (before float)
    - Lines 5-9: width = 200 (right side, float on left)
    - Lines 10+: width = 400 (after float clears)
  
  ✅ Text flows around float, stays in same region
```

## How Floats Work in This Model

### Float Exclusion Algorithm

During line breaking for a flow region:

```typescript
class FloatExclusionManager {
  // Given position (y) in flow region, return available width
  getAvailableWidth(y: number, floats: Float[]): number {
    let available_width = region.width;
    
    // For each float in this region
    for (const float of floats) {
      const float_top = float.geometry.y;
      const float_bottom = float_top + float.geometry.height;
      
      if (y >= float_top && y < float_bottom) {
        // This line overlaps the float
        if (float.float_behavior === 'left') {
          available_width -= float.geometry.width;
        } else if (float.float_behavior === 'right') {
          available_width -= float.geometry.width;
        }
      }
    }
    
    return available_width;
  }
}

// Enhanced line breaker
class LineBreaker {
  breakParagraphWithFloats(
    glyphRuns: GlyphRun[],
    baseWidth: number,
    floats: Float[],
    exclusionManager: FloatExclusionManager
  ): LineBreakResult {
    // Knuth–Plass with variable width per line
    const widths = [];
    for (let y = 0; y < maxHeight; y += lineHeight) {
      widths.push(exclusionManager.getAvailableWidth(y, floats));
    }
    
    return this.breakWithVariableWidth(glyphRuns, widths);
  }
}
```

### Float Placement Strategy

1. **Anchor float to text position** (e.g., "this figure anchors to word 47")
2. **Calculate float Y position** based on where anchor word lands
3. **Recompute line breaks** with float exclusion zones
4. **If float moves, reflow text** (iterative convergence)
5. **Cache stable configurations** to avoid re-layout

This is essentially what InDesign does internally.

---

## Phase 1 Deliverables (MVP: 3-5 weeks)

### 1.1 Composer Module (Struct Definition)

```typescript
interface ComposerState {
  paragraphs: Paragraph[];
  cursor: number;
}

interface Paragraph {
  id: string;
  text: string;
  style: TextStyle;
}

class Composer {
  prepare(rawContent: string): ComposerState;
  peek(): Paragraph | null;
  consume(): Paragraph;
  hasMore(): boolean;
}
```

### 1.2 Text Shaping Pipeline (NEW)

```typescript
// Converts raw text → positioned glyph runs
interface GlyphRun {
  glyphs: Glyph[];
  font: string;
  size: number;
  width: number;
  height: number;
}

class TextShaper {
  // Unicode → Shaped glyphs (HarfBuzz)
  shape(text: string, font: string, size: number): GlyphRun[];
  
  // Glyphs → Line break opportunities (UAX#14)
  getBreakOpportunities(glyphs: GlyphRun[]): BreakPoint[];
}

class LineBreaker {
  // Knuth–Plass with fixed width
  breakParagraph(
    glyphRuns: GlyphRun[],
    frameWidth: number,
    frameHeight: number
  ): LineBreakResult;
}

interface LineBreakResult {
  lines: PositionedLine[];
  overfull: GlyphRun[];  // Content that didn't fit
  breakPoints: BreakPoint[];
}
```

### 1.3 Flow Engine Enhancements

```typescript
class FlowEngine {
  // Frame-aware text threading
  threadFrames(
    paragraphs: Paragraph[],
    frames: Frame[],  // threadingOrder = [frame_1, frame_2, ...]
    pageHeight: number
  ): FrameLayoutResult[];
}

interface FrameLayoutResult {
  frameId: string;
  placedText: PositionedLine[];
  overflow: Paragraph[];  // Content for next frame
  pageBreaks: PageBreak[];
}
```

### 1.4 Compiler Module (Orchestrator)

```typescript
class Compiler {
  layoutDocument(
    content: string,
    masterName: string,
    variantSelectors: (pageIndex: number) => VariantKey
  ): Page[];
}

interface Page {
  masterName: string;
  variantKey: VariantKey;
  flowRegions: FlowRegion[];
  floats: Float[];  // Resolved float positions
  frameResults: FrameLayoutResult[];
  hasOverflow: boolean;
}
```

### 1.5 Float Placement Engine (NEW)

```typescript
class FloatPlacementEngine {
  // Anchor floats to text content, iteratively resolve position
  placeFloats(
    flowRegions: FlowRegion[],
    floats: Float[],
    textLayout: FrameLayoutResult[]
  ): ResolvedFloat[];
}

interface ResolvedFloat {
  id: string;
  anchored_word_index: number;
  computed_y: number;  // Where it actually ended up
  computed_x: number;
  exclusion_zone: ExclusionZone;
}

class FloatExclusionManager {
  // Query available width at given Y for line breaking
  getAvailableWidth(y: number, floats: ResolvedFloat[]): number;
  getExclusionZones(y: number): ExclusionZone[];
}
```

## Phase 2: Advanced Float Shapes (4-6 weeks)

Once rectangular floats with exclusions work solidly, extend to non-rectangular floats:

```typescript
// Extended Float geometry
interface Float {
  geometry: {
    shape?: 'circle' | 'polygon' | 'bezier';  // NEW
    shapePath?: Path2D;  // SVG path or similar
    // For circles: radius
    // For polygons: vertices
  };
}

class FloatExclusionManager {
  // NEW: Shape-aware exclusion
  getAvailableWidthForShape(
    y: number,
    floats: ResolvedFloat[]
  ): number {
    // For each float with non-rectangular shape
    // Compute intersection with horizontal line at Y
    // Return reduced width
    
    for (const float of floats) {
      if (float.shape === 'circle') {
        const intersection = circleLineIntersection(float, y);
        // Reduce available_width by intersection width
      }
    }
  }
}

class FloatPlacementEngine {
  // More sophisticated float positioning
  placeFloatsIterative(
    flowRegions: FlowRegion[],
    floats: Float[],
    maxIterations: number
  ): ResolvedFloat[];
}
```

## Phase 3: Multi-Region Float Spreading

Text can flow across multiple threaded regions with floats anchored in different regions—floats don't block text in other regions.

## Phase 2 (Future)

- [ ] Master page inheritance and stacking
- [ ] Conditional masters (e.g., page 1 vs subsequent pages, section starts)
- [ ] Advanced float placement algorithms
- [ ] Responsive multi-size layout
- [ ] AI-assisted layout optimization

```javascript
// Define a master page with variants
const magazineMaster = {
  name: 'Magazine',
  variants: {
    side: ['left', 'right'],
    section: ['normal', 'opener'],
    columns: [1, 2, 3]
  },
  frames: [
    { id: 'header', type: 'text', position: [0, 0], size: [200, 50] },
    { id: 'body', type: 'flow-region', position: [0, 50], size: [200, 350] }
  ]
};

// Compile document
const compiler = new Compiler();
const pages = compiler.layoutDocument(
  rawMarkdownContent,
  'Magazine',
  (pageIndex) => {
    // Alternate left/right, make page 1 an opener
    return {
      side: pageIndex % 2 === 0 ? 'left' : 'right',
      section: pageIndex === 0 ? 'opener' : 'normal',
      columns: 2
    };
  }
);

// Render pages
pages.forEach((page, idx) => {
  renderPageToCanvas(page, canvas);
});
```

## Testing Requirements

- [ ] Unit tests for Composer paragraph segmentation
- [ ] Unit tests for TextShaper (HarfBuzz integration, multiple scripts)
- [ ] Unit tests for LineBreaker (Knuth–Plass with fixed width)
- [ ] Unit tests for PageMaster variant resolution and inheritance
- [ ] Integration tests for full layout pipeline (Compiler → multiple pages)
- [ ] Visual regression tests for pagination boundaries
- [ ] Script coverage tests (English, Arabic/RTL, CJK, complex scripts)
- [ ] Performance benchmarks (millisecond-level layout for 100+ page documents)

## Success Criteria

- ✅ Canvas/web demo supports 5+ pages with working pagination UI
- ✅ Master page system supports at least 2 variants (e.g., Left/Right, 1/2/3-column)
- ✅ Text flows correctly across frame boundaries with proper threading
- ✅ Line breaking produces typographically sound output (Knuth–Plass quality)
- ✅ Handles multiple scripts (English, Arabic, CJK) correctly
- ✅ Module boundaries strictly enforced (no cross-module state mutation)
- ✅ Code documented with architecture diagrams, examples, and design rationale
- ✅ Performance: <100ms to layout 10-page magazine on modern hardware

## Architecture Rationale (Key Decisions)

### Why Rectangular Flow Regions + Float Exclusions (Not Pure Arbitrary Shapes)?

**The insight**: Floats create variable-width text layout, but they're fundamentally different from authored arbitrary shapes.

| Aspect | Pure Rectangles | Rect + Float Exclusions | Full Arbitrary Shapes |
|--------|-----------------|------------------------|-----------------------|
| Paragraph Independence | ✅ Yes | ✅ Yes (floats computed separately) | ❌ No (requires look-ahead) |
| Line Breaking | O(1) lookup | O(n) float queries per line | O(n²) geometric queries |
| Bidirectional Text | ✅ Simple | ✅ Simple (exclusion zones) | ❌ Complex (shape-aware) |
| Float Support | ❌ None | ✅ Full (figures, tables) | ✅ Full |
| Performance | Fast | Fast (cached float positions) | Degraded |
| Implementation Time | 2-3 weeks | 3-5 weeks | 6+ months |
| Real-world Use | 60% | 95% | <5% |

**MVP Strategy**: Rectangular flow regions + float exclusions. Phase 2 adds non-rectangular float shapes (circles, polygons). Phase 3: optional full arbitrary shapes only if justified by use cases.

### Why Knuth–Plass?

- Industry standard (TeX, modern typesetting engines)
- Produces near-optimal paragraph breaks
- Accounts for "badness" penalties (not just greedy fit)
- Enables micro-typography (letter spacing, hyphenation tuning)
- Better paragraph consistency than greedy algorithms

### Why HarfBuzz for Text Shaping?

- Industry standard for complex script support
- Handles OpenType features (ligatures, kerning, etc.)
- Active maintenance, battle-tested
- Language-aware (FriBidi for bidirectional text)
- Allows future extensibility (Noto fonts, etc.)

### Floats as Variable-Width Layout

**Critical insight**: Floats don't require arbitrary shaped flow regions. Instead:

1. **Flow region stays rectangular** (base geometry)
2. **Float anchors to text content** (e.g., "this image goes with paragraph 3")
3. **Float position computed** based on where paragraph 3 lands
4. **Line breaking adapts** to float exclusion zones (variable width per line)
5. **Iterative refinement** until float position stabilizes

This is how InDesign actually works internally—it doesn't move the text region boundary; it computes exclusion zones.

**Advantages**:
- ✅ Text layout remains paragraph-independent
- ✅ Floats decouple from region geometry
- ✅ Supports magazine layouts (multiple floats per page)
- ✅ Enables complex compositions without architectural complexity

---

## Related Issues

- (Link to Figma component variant system research)
- (Link to Knuth–Plass line breaking implementation)
- (Link to float placement algorithm research)

## Resources

- DPAC Full Specification (attached)
- Typst Typesetting Engine (reference implementation)
- TeX/XeTeX line breaking algorithms
- Figma component system design patterns

---

**Labels:** `architecture`, `layout-engine`, `pagination`, `components`, `typography`

**Priority:** High

**Effort:** L (Large - 4-6 weeks with full team)

**Assignee:** (Open)
