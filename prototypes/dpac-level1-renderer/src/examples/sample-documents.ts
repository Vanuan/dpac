
// src/examples/sample-documents.ts
import type { DPACDocument } from '../lib/types';

// Use reliable public images or data URLs
export const simpleDocument: DPACDocument = {
  version: "1.0",
  metadata: {
    title: "Simple DPAC Document", 
    author: "DPAC Renderer"
  },
  resources: {
    fonts: {
      'heading': { family: 'Georgia, serif', weight: 'bold' },
      'body': { family: 'Arial, sans-serif', weight: 'normal' },
      'mono': { family: 'Monaco, Consolas, monospace', weight: 'normal' }
    },
    images: {
      'logo': {
        // Using a reliable placeholder service
        src: 'https://picsum.photos/400/200',
        width: 400,
        height: 200
      },
      'avatar': {
        // Data URL fallback
        src: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjM0E4Q0ZGIi8+CjxjaXJjbGUgY3g9IjUwIiBjeT0iNDAiIHI9IjIwIiBmaWxsPSIjRkZGIi8+CjxwYXRoIGQ9Ik0zMCA4MEMzMCA2NSAxNSA1MCAzMCA1MEg3MEM4NSA1MCA3MCA2NSA3MCA4MFY5MEgzMFY4MFoiIGZpbGw9IiNGRkYiLz4KPC9zdmc+',
        width: 100,
        height: 100
      }
    }
  },
  pages: [{
    width: 800,
    height: 600,
    operators: [
      // Background gradient
      { cmd: 'save' },
      { cmd: 'rect', args: [0, 0, 800, 600] },
      { cmd: 'fill', args: [0.95, 0.97, 1] },
      { cmd: 'restore' },
      
      // Header with shadow effect
      { cmd: 'save' },
      { cmd: 'setFillColor', args: [0.1, 0.4, 0.8] },
      { cmd: 'roundedRect', args: [40, 40, 720, 100, 16] },
      { cmd: 'fill' },
      { cmd: 'restore' },
      
      // Title
      { cmd: 'save' },
      { cmd: 'setFont', args: ['heading', 32] },
      { cmd: 'setFillColor', args: [1, 1, 1] },
      { cmd: 'text', args: ['DPAC Document Renderer', 400, 85, { align: 'center' }] },
      { cmd: 'restore' },
      
      // Subtitle
      { cmd: 'save' },
      { cmd: 'setFont', args: ['body', 16] },
      { cmd: 'setFillColor', args: [0.9, 0.95, 1] },
      { cmd: 'text', args: ['Built with Vite + TypeScript + React', 400, 120, { align: 'center' }] },
      { cmd: 'restore' },
      
      // Content section
      { cmd: 'save' },
      { cmd: 'setFont', args: ['body', 18] },
      { cmd: 'setFillColor', args: [0.2, 0.2, 0.2] },
      { cmd: 'text', args: ['Features:', 60, 200] },
      { cmd: 'restore' },
      
      // Feature list
      { cmd: 'save' },
      { cmd: 'setFont', args: ['body', 14] },
      { cmd: 'setFillColor', args: [0.3, 0.3, 0.3] },
      { cmd: 'text', args: ['• Vector graphics rendering', 80, 230] },
      { cmd: 'text', args: ['• Text layout and styling', 80, 255] },
      { cmd: 'text', args: ['• Image support with caching', 80, 280] },
      { cmd: 'text', args: ['• Font resource management', 80, 305] },
      { cmd: 'text', args: ['• Multiple page support', 80, 330] },
      { cmd: 'restore' },
      
      // Image
      { cmd: 'image', args: ['logo', 450, 350, 300, 150] },
      
      // Avatar
      { cmd: 'image', args: ['avatar', 100, 350, 80, 80] },
      
      // Footer
      { cmd: 'save' },
      { cmd: 'setFont', args: ['mono', 12] },
      { cmd: 'setFillColor', args: [0.5, 0.5, 0.5] },
      { cmd: 'text', args: ['Rendered with DPAC Renderer v1.0', 400, 550, { align: 'center' }] },
      { cmd: 'restore' }
    ]
  }]
};


// src/examples/sample-documents.ts - Update multiPageDocument
export const multiPageDocument: DPACDocument = {
  version: "1.0",
  metadata: {
    title: "Multi-Page Report",
    author: "DPAC Demo"
  },
  pages: [
    {
      width: 600,
      height: 400,
      operators: [
        { cmd: 'rect', args: [0, 0, 600, 400] },
        { cmd: 'fill', args: [0.9, 0.95, 1] },
        { cmd: 'setFont', args: ['heading', 28] },
        { cmd: 'setFillColor', args: [0.1, 0.3, 0.6] },
        { cmd: 'text', args: ['Page 1: Introduction', 300, 100, { align: 'center' }] },
        { cmd: 'setFont', args: ['body', 16] },
        { cmd: 'setFillColor', args: [0.3, 0.3, 0.3] },
        { cmd: 'text', args: ['Welcome to the first page of our document.', 300, 150, { align: 'center' }] },
        { cmd: 'text', args: ['This demonstrates multi-page rendering.', 300, 180, { align: 'center' }] },
        { cmd: 'setFillColor', args: [0.1, 0.5, 0.3] },
        { cmd: 'roundedRect', args: [200, 250, 200, 80, 12] },
        { cmd: 'fill' },
        { cmd: 'setFillColor', args: [1, 1, 1] },
        { cmd: 'text', args: ['Start Here', 300, 290, { align: 'center' }] }
      ]
    },
    {
      width: 600,
      height: 400,
      operators: [
        { cmd: 'rect', args: [0, 0, 600, 400] },
        { cmd: 'fill', args: [0.95, 0.9, 1] },
        { cmd: 'setFont', args: ['heading', 28] },
        { cmd: 'setFillColor', args: [0.6, 0.1, 0.5] },
        { cmd: 'text', args: ['Page 2: Content', 300, 100, { align: 'center' }] },
        { cmd: 'setFont', args: ['body', 14] },
        { cmd: 'setFillColor', args: [0.3, 0.3, 0.3] },
        { cmd: 'text', args: ['This is the second page with different content.', 300, 150, { align: 'center' }] },
        { cmd: 'text', args: ['Use the navigation buttons to switch between pages.', 300, 180, { align: 'center' }] },
        { cmd: 'setFillColor', args: [0.8, 0.4, 0.1] },
        { cmd: 'roundedRect', args: [150, 250, 300, 80, 12] },
        { cmd: 'fill' },
        { cmd: 'setFillColor', args: [1, 1, 1] },
        { cmd: 'text', args: ['Continue Reading', 300, 290, { align: 'center' }] }
      ]
    },
    {
      width: 600,
      height: 400,
      operators: [
        { cmd: 'rect', args: [0, 0, 600, 400] },
        { cmd: 'fill', args: [0.9, 1, 0.95] },
        { cmd: 'setFont', args: ['heading', 28] },
        { cmd: 'setFillColor', args: [0.1, 0.5, 0.3] },
        { cmd: 'text', args: ['Page 3: Conclusion', 300, 100, { align: 'center' }] },
        { cmd: 'setFont', args: ['body', 14] },
        { cmd: 'setFillColor', args: [0.3, 0.3, 0.3] },
        { cmd: 'text', args: ['This is the final page of our document.', 300, 150, { align: 'center' }] },
        { cmd: 'text', args: ['Thank you for viewing!', 300, 180, { align: 'center' }] },
        { cmd: 'setFillColor', args: [0.1, 0.3, 0.8] },
        { cmd: 'roundedRect', args: [200, 250, 200, 80, 12] },
        { cmd: 'fill' },
        { cmd: 'setFillColor', args: [1, 1, 1] },
        { cmd: 'text', args: ['The End', 300, 290, { align: 'center' }] }
      ]
    }
  ]
};


// A document with no external dependencies
export const offlineDocument: DPACDocument = {
  version: "1.0",
  pages: [{
    width: 600,
    height: 400,
    operators: [
      // Background
      { cmd: 'rect', args: [0, 0, 600, 400] },
      { cmd: 'fill', args: [0.98, 0.98, 0.98] },
      
      // Title
      { cmd: 'setFont', args: ['heading', 28] },
      { cmd: 'setFillColor', args: [0.2, 0.2, 0.2] },
      { cmd: 'text', args: ['Offline DPAC Demo', 300, 80, { align: 'center' }] },
      
      // Content
      { cmd: 'setFont', args: ['body', 16] },
      { cmd: 'setFillColor', args: [0.4, 0.4, 0.4] },
      { cmd: 'text', args: ['This document works completely offline!', 300, 150, { align: 'center' }] },
      
      // Shapes demonstration
      { cmd: 'setFillColor', args: [0.1, 0.6, 0.3] },
      { cmd: 'roundedRect', args: [100, 200, 100, 100, 12] },
      { cmd: 'fill' },
      
      { cmd: 'setFillColor', args: [0.8, 0.2, 0.2] },
      { cmd: 'roundedRect', args: [250, 200, 100, 100, 12] },
      { cmd: 'fill' },
      
      { cmd: 'setFillColor', args: [0.2, 0.3, 0.8] },
      { cmd: 'roundedRect', args: [400, 200, 100, 100, 12] },
      { cmd: 'fill' },
      
      // Labels
      { cmd: 'setFont', args: ['body', 12] },
      { cmd: 'setFillColor', args: [0.2, 0.2, 0.2] },
      { cmd: 'text', args: ['Green', 150, 320, { align: 'center' }] },
      { cmd: 'text', args: ['Red', 300, 320, { align: 'center' }] },
      { cmd: 'text', args: ['Blue', 450, 320, { align: 'center' }] }
    ]
  }]
};

