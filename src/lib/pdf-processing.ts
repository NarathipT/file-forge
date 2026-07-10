import { PDFDocument, degrees } from "pdf-lib";
import { normalizeRotation, parsePageRanges } from "./pdf-utils";

export type PdfResult = {
  name: string;
  blob: Blob;
  url: string;
};

export async function getPdfPageCount(file: File): Promise<number> {
  const doc = await PDFDocument.load(await file.arrayBuffer());
  return doc.getPageCount();
}

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

async function imageDimensions(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

export async function imagesToPdf(files: File[], outputName = "images.pdf"): Promise<PdfResult> {
  if (files.length === 0) throw new Error("Add at least one image");

  const doc = await PDFDocument.create();
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const image = file.type === "image/png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const { width, height } = await imageDimensions(file);
    const page = doc.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
  }

  const blob = pdfBlob(await doc.save());
  return { name: outputName, blob, url: URL.createObjectURL(blob) };
}

export async function mergePdfs(files: File[], outputName = "merged.pdf"): Promise<PdfResult> {
  if (files.length < 2) throw new Error("Add at least two PDFs to merge");

  const target = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await target.copyPages(source, source.getPageIndices());
    pages.forEach((page) => target.addPage(page));
  }

  const blob = pdfBlob(await target.save());
  return { name: outputName, blob, url: URL.createObjectURL(blob) };
}

export async function splitPdf(file: File, rangeInput: string, outputName = "split.pdf"): Promise<PdfResult> {
  const source = await PDFDocument.load(await file.arrayBuffer());
  const selected = parsePageRanges(rangeInput, source.getPageCount());
  const target = await PDFDocument.create();
  const pages = await target.copyPages(source, selected);
  pages.forEach((page) => target.addPage(page));

  const blob = pdfBlob(await target.save());
  return { name: outputName, blob, url: URL.createObjectURL(blob) };
}

export async function rotatePdf(file: File, degreeInput: number, outputName = "rotated.pdf"): Promise<PdfResult> {
  const rotation = normalizeRotation(degreeInput);
  const doc = await PDFDocument.load(await file.arrayBuffer());
  doc.getPages().forEach((page) => {
    const current = page.getRotation().angle;
    page.setRotation(degrees(normalizeRotation(current + rotation)));
  });

  const blob = pdfBlob(await doc.save());
  return { name: outputName, blob, url: URL.createObjectURL(blob) };
}

