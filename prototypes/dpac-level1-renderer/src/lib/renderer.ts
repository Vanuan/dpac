// src/lib/renderer.ts
import type { DPACDocument, RenderOp, Resources } from './types';

export class DPACRenderer {
  private ctx: CanvasRenderingContext2D;
  private resources: Resources = {};
  private imageCache = new Map<string, HTMLImageElement>();
  private stateStack: CanvasState[] = [];
  private currentState: CanvasState;
  private isRendering = false;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not get 2D context from canvas');
    }
    this.ctx = context;
    this.currentState = this.createDefaultState();
    this.applyState(this.currentState);
  }

  async render(document: DPACDocument): Promise<void> {
    if (this.isRendering) {
      console.warn('Renderer is already rendering, skipping...');
      return;
    }

    this.isRendering = true;
    
    try {
      this.resources = document.resources || {};
      
      // Clear the canvas first
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      
      // For now, only render the first page
      // In a real implementation, you'd handle pagination or use multiple canvases
      if (document.pages.length > 0) {
        await this.renderPage(document.pages[0]);
      }
      
      console.log(`Rendered page 1 of ${document.pages.length}`);
    } finally {
      this.isRendering = false;
    }
  }

  // Add method to render specific page
  async renderPageByIndex(document: DPACDocument, pageIndex: number): Promise<void> {
    if (pageIndex < 0 || pageIndex >= document.pages.length) {
      throw new Error(`Page index ${pageIndex} out of bounds`);
    }
    
    this.resources = document.resources || {};
    await this.renderPage(document.pages[pageIndex]);
  }


  private async renderPage(page: DPACDocument['pages'][0]): Promise<void> {
    // Set canvas size
    this.canvas.width = page.width;
    this.canvas.height = page.height;
    
    // Reset state
    this.stateStack = [];
    this.currentState = this.createDefaultState();
    this.applyState(this.currentState);
    
    // Clear canvas
    this.ctx.clearRect(0, 0, page.width, page.height);
    
    // Render all operators
    for (let i = 0; i < page.operators.length; i++) {
      const op = page.operators[i];
      await this.executeOp(op, i);
    }
  }

  private async executeOp(op: RenderOp, index: number): Promise<void> {
    try {
      switch (op.cmd) {
        case 'save':
          this.ctx.save();
          this.stateStack.push({ ...this.currentState });
          break;
        
        case 'restore':
          if (this.stateStack.length > 0) {
            this.ctx.restore();
            this.currentState = this.stateStack.pop()!;
            this.applyState(this.currentState);
          } else {
            console.warn('No state to restore');
          }
          break;

        case 'beginPath':
          this.ctx.beginPath();
          break;

        case 'moveTo':
          this.ctx.moveTo(...op.args);
          break;

        case 'lineTo':
          this.ctx.lineTo(...op.args);
          break;

        case 'closePath':
          this.ctx.closePath();
          break;

        case 'rect':
          this.ctx.rect(...op.args);
          break;

        case 'roundedRect':
          this.drawRoundedRect(...op.args);
          break;

        case 'fill':
          if (op.args) {
            this.ctx.fillStyle = this.rgba(...op.args);
          }
          this.ctx.fill();
          break;

        case 'stroke':
          if (op.args) {
            this.ctx.strokeStyle = this.rgba(...op.args);
          }
          this.ctx.stroke();
          break;

        case 'setFont':
          this.setFont(...op.args);
          break;

        case 'setFillColor':
          this.ctx.fillStyle = this.rgba(...op.args);
          this.currentState.fillStyle = this.ctx.fillStyle as string;
          break;

        case 'setStrokeColor':
          this.ctx.strokeStyle = this.rgba(...op.args);
          this.currentState.strokeStyle = this.ctx.strokeStyle as string;
          break;

        case 'setLineWidth':
          this.ctx.lineWidth = op.args[0];
          this.currentState.lineWidth = op.args[0];
          break;

        case 'text':
          await this.drawText(...op.args);
          break;

        case 'image':
          await this.drawImage(...op.args);
          break;

        default:
          console.warn(`Unknown operation: ${(op as any).cmd}`);
      }
    } catch (error) {
      console.error(`Failed to execute operation ${op.cmd} at index ${index}:`, error);
    }
  }

  private drawRoundedRect(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.arcTo(x + w, y, x + w, y + r, r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.arcTo(x, y + h, x, y + h - r, r);
    this.ctx.lineTo(x, y + r);
    this.ctx.arcTo(x, y, x + r, y, r);
    this.ctx.closePath();
  }

  private setFont(fontId: string, size: number): void {
    const fontResource = this.resources.fonts?.[fontId];
    const family = fontResource?.family || 'sans-serif';
    const weight = fontResource?.weight || 'normal';
    const style = fontResource?.style || 'normal';
    
    const fontString = `${style} ${weight} ${size}px ${family}`;
    this.ctx.font = fontString;
    this.currentState.font = fontString;
  }

  private async drawText(text: string, x: number, y: number, style?: any): Promise<void> {
    this.ctx.save();
    
    // Apply text styles if provided
    if (style?.size || style?.font) {
      this.setFont(style.font || 'default', style.size || 12);
    }
    
    if (style?.color) {
      this.ctx.fillStyle = this.rgba(...style.color);
    }
    
    if (style?.align) {
      this.ctx.textAlign = style.align;
    }
    
    // Set baseline for consistent text rendering
    this.ctx.textBaseline = 'alphabetic';
    
    this.ctx.fillText(text, x, y);
    this.ctx.restore();
    
    // Re-apply current state after restore
    this.applyState(this.currentState);
  }

  private async drawImage(imageId: string, x: number, y: number, w?: number, h?: number): Promise<void> {
    const imageResource = this.resources.images?.[imageId];
    
    if (!imageResource) {
      console.warn(`Image resource not found: ${imageId}`);
      this.drawPlaceholder(x, y, w || 100, h || 100, imageId);
      return;
    }

    try {
      const img = await this.loadImage(imageResource.src);
      if (w && h) {
        this.ctx.drawImage(img, x, y, w, h);
      } else {
        this.ctx.drawImage(img, x, y);
      }
    } catch (error) {
      console.warn(`Failed to load image: ${imageResource.src}`, error);
      this.drawPlaceholder(x, y, w || 100, h || 100, imageId);
    }
  }

  private async loadImage(src: string): Promise<HTMLImageElement> {
    // Check cache first
    if (this.imageCache.has(src)) {
      return this.imageCache.get(src)!;
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      // Set timeout for image loading
      const timeout = setTimeout(() => {
        reject(new Error(`Image load timeout: ${src}`));
      }, 10000);
      
      img.onload = () => {
        clearTimeout(timeout);
        this.imageCache.set(src, img);
        resolve(img);
      };
      
      img.onerror = (error) => {
        clearTimeout(timeout);
        reject(error);
      };
      
      img.src = src;
    });
  }

  private drawPlaceholder(x: number, y: number, w: number, h: number, id: string): void {
    this.ctx.save();
    
    // Background
    this.ctx.fillStyle = '#f8f9fa';
    this.ctx.fillRect(x, y, w, h);
    
    // Border
    this.ctx.strokeStyle = '#dee2e6';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, w, h);
    
    // Text
    this.ctx.fillStyle = '#6c757d';
    this.ctx.font = '12px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    
    // Split long IDs
    const displayId = id.length > 15 ? id.substring(0, 12) + '...' : id;
    this.ctx.fillText(displayId, x + w/2, y + h/2 - 8);
    this.ctx.fillText('(Not Found)', x + w/2, y + h/2 + 8);
    
    this.ctx.restore();
  }

  private rgba(r: number, g: number, b: number, a = 1): string {
    return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
  }

  private createDefaultState(): CanvasState {
    return {
      fillStyle: 'rgba(0, 0, 0, 1)',
      strokeStyle: 'rgba(0, 0, 0, 1)',
      lineWidth: 1,
      font: '12px sans-serif',
    };
  }

  private applyState(state: CanvasState): void {
    this.ctx.fillStyle = state.fillStyle;
    this.ctx.strokeStyle = state.strokeStyle;
    this.ctx.lineWidth = state.lineWidth;
    this.ctx.font = state.font;
  }

  // Public method to clear cache
  clearCache(): void {
    this.imageCache.clear();
  }

  // Public method to check if currently rendering
  getIsRendering(): boolean {
    return this.isRendering;
  }
}

interface CanvasState {
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  font: string;
}
