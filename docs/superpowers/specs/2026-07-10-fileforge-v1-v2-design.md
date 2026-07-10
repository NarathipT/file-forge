# FileForge V1/V2 Design

## Purpose

FileForge is a private, local-first web toolbox for everyday image and PDF conversion tasks. V1 and V2 run in the browser and deploy as a Next.js app on Vercel. Office document conversion is intentionally deferred to V3, where the same frontend will call a dedicated converter backend.

## Product Scope

V1 provides image tools: drag and drop multiple images, resize by width, height, or percentage, keep aspect ratio, convert to JPG, PNG, or WebP, tune JPG/WebP quality, preview results, and download individual outputs or a batch zip.

V2 provides PDF tools that can be done reliably in the browser: images to PDF, merge PDFs, split PDFs by page ranges, rotate PDF pages, and download the generated PDF. DOCX, XLSX, PPTX, and PDF-to-DOCX are shown as future V3 backend tools rather than half-working browser features.

## Architecture

The app is a Next.js TypeScript frontend. Image processing uses browser APIs such as ImageBitmap, canvas, and Blob outputs. PDF operations use pdf-lib. Batch download uses fflate. The UI is componentized around an app shell, tool tabs, file queue, settings panels, preview, and action buttons.

No uploaded files leave the browser for V1/V2. The code should keep conversion logic in `src/lib` so V3 can add a converter API client without rewriting the UI.

## Interface

The primary screen is a compact productivity tool, not a marketing page. A dark left sidebar contains the FileForge brand and tool navigation. The main area has tabs for Image Resize, Image Convert, Images to PDF, Merge PDF, Split PDF, and Rotate PDF. The workspace includes a large dropzone, settings panel, preview panel, and file queue with status.

The visual direction is clean, white and charcoal, with a restrained teal accent, subtle borders, 8px radius, dense readable controls, and lucide-style icons.

## Error Handling

Unsupported files should be rejected with a clear status in the queue. Failed conversions should not block the rest of the batch. Oversized files should show a warning before processing. PDF operations should validate page ranges and empty inputs before attempting conversion.

## Testing

Unit tests cover pure utility behavior: size calculations, output filename generation, page range parsing, and PDF rotation option normalization. Browser conversion is manually verified with generated sample files and the production build.

## Non-Goals

No accounts, cloud storage, upload backend, paid conversion, OCR, DOCX to PDF, XLSX to PDF, PPTX to PDF, or PDF to DOCX in V1/V2.
