# FileForge V1/V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build the FileForge V1/V2 browser-only image and PDF toolbox as a deployable Next.js app.

**Architecture:** Next.js hosts the interactive UI. Pure utility functions live in `src/lib` and are covered by Vitest. Browser-only processing is triggered from client components and uses canvas, pdf-lib, and fflate.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, Vitest, pdf-lib, pdfjs-dist, fflate, lucide-react.

## Global Constraints

- Project path: `D:\ai\file-forge`.
- V1/V2 files stay local in the browser; no upload backend.
- V3 Office conversion is out of scope and represented only as future backend-ready UI copy.
- Deploy target is Vercel.
- UI is the FileForge tool surface, not a landing page.

---

### Task 1: Project Foundation And Tested Utilities

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `src/test/setup.ts`
- Create: `src/lib/file-utils.test.ts`, `src/lib/file-utils.ts`
- Create: `src/lib/pdf-utils.test.ts`, `src/lib/pdf-utils.ts`

**Interfaces:**
- Produces: `calculateResizeDimensions(input, options)`, `formatBytes(bytes)`, `makeOutputName(name, format)`, `parsePageRanges(input, pageCount)`, `normalizeRotation(degrees)`.

- [x] Write failing tests for utility behavior.
- [x] Run tests and confirm they fail because implementations are missing.
- [x] Implement minimal utility functions.
- [x] Run tests and confirm they pass.

### Task 2: App Shell And Tool UI

**Files:**
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Create: `src/components/FileForgeApp.tsx`

**Interfaces:**
- Consumes: utilities from Task 1.
- Produces: rendered app shell with sidebar, tabs, dropzone, settings, preview, queue, and status panels.

- [x] Implement the app shell using the approved FileForge concept.
- [x] Add interactive tab switching and controls for image/PDF tools.
- [x] Keep V3-only tools visibly disabled or marked future backend.

### Task 3: Browser Processing Workflows

**Files:**
- Modify: `src/components/FileForgeApp.tsx`
- Create: `src/lib/image-processing.ts`
- Create: `src/lib/pdf-processing.ts`

**Interfaces:**
- Produces: `processImageFile(file, options)`, `imagesToPdf(files)`, `mergePdfs(files)`, `splitPdf(file, ranges)`, `rotatePdf(file, degrees)`.

- [x] Implement image resize/convert/compress with canvas.
- [x] Implement PDF create/merge/split/rotate with pdf-lib.
- [x] Implement individual and zip download.

### Task 4: Verification And Documentation

**Files:**
- Create: `README.md`

**Interfaces:**
- Produces: usage instructions and Vercel deploy notes.

- [x] Run `npm.cmd test`.
- [x] Run `npm.cmd run build`.
- [x] Start local dev server and visually verify core workflow.
- [x] Document run commands and V3 architecture path.
