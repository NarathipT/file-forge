"use client";

import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";

type PdfPreviewProps = {
  url?: string;
  label?: string;
};

export function PdfPreview({ url, label = "PDF preview" }: PdfPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("Select or generate a PDF to preview");

  useEffect(() => {
    let cancelled = false;

    async function renderPreview() {
      if (!url || !canvasRef.current) {
        setMessage("Select or generate a PDF to preview");
        return;
      }

      try {
        setMessage("Rendering preview");
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.mjs", import.meta.url).toString();
        const loadingTask = pdfjs.getDocument({ url });
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1 });
        const maxWidth = 300;
        const scale = Math.min(1.35, maxWidth / viewport.width);
        const scaledViewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas is not available");
        canvas.width = Math.floor(scaledViewport.width);
        canvas.height = Math.floor(scaledViewport.height);
        await page.render({ canvas, canvasContext: context, viewport: scaledViewport }).promise;
        if (!cancelled) setMessage(`${label} - page 1 of ${pdf.numPages}`);
      } catch (error) {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Could not render PDF preview");
      }
    }

    void renderPreview();
    return () => {
      cancelled = true;
    };
  }, [label, url]);

  return (
    <div className="rounded-lg bg-[#eef3f1] p-3 text-center text-sm text-[var(--muted)]">
      {url ? <canvas ref={canvasRef} aria-label={label} className="mx-auto max-h-[300px] max-w-full rounded-md bg-white shadow-sm" /> : <FileText className="mx-auto mb-2" />}
      <p className="mt-3">{message}</p>
    </div>
  );
}



