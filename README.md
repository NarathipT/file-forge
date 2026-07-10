# FileForge

FileForge is a private, browser-first image and PDF toolbox.

## V1 Image Tools

- Drag and drop multiple images.
- Resize by dimensions or percentage.
- Keep aspect ratio.
- Convert to JPG, PNG, or WebP.
- Adjust JPG/WebP quality.
- Download individual outputs or a zip.

## V2 PDF Tools

- Convert PNG/JPG images to PDF.
- Merge PDFs.
- Split PDFs by page ranges such as `1, 3-5`, with page-count validation and quick All/First/Last controls.
- Rotate PDFs by 90, 180, or 270 degrees, with clear all-pages rotation status.
- Preview the first page of input and generated PDFs in the browser.

V1/V2 processing runs in the browser. Files are not uploaded to a server.

## Future V3

Office and heavier conversion tasks will use the same frontend with a dedicated backend converter API:

- DOCX to PDF
- XLSX to PDF
- PPTX to PDF
- PDF to DOCX best effort

The planned backend shape is a Docker service running LibreOffice or specialist conversion tools. The frontend can call it through `NEXT_PUBLIC_CONVERTER_API_URL` or a Next.js proxy route later.

## Development

```bash
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm.cmd test
npm.cmd run build
```

## Deploy

The app is a standard Next.js project and can be deployed to Vercel. V1/V2 do not require server-side conversion infrastructure.

