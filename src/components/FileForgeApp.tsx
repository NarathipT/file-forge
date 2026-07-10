"use client";

import { useMemo, useRef, useState } from "react";
import { Archive, Download, FileImage, ImagePlus, Layers, Lock, RotateCw, Scissors, Upload, Wand2 } from "lucide-react";
import { zipSync } from "fflate";
import { formatBytes, makeOutputName } from "@/lib/file-utils";
import { processImageFile, type ImageOutputFormat } from "@/lib/image-processing";
import { getPdfPageCount, imagesToPdf, mergePdfs, rotatePdf, splitPdf, type PdfResult } from "@/lib/pdf-processing";
import { summarizePageSelection } from "@/lib/pdf-utils";
import { PdfPreview } from "./PdfPreview";

type ToolId = "image-resize" | "image-convert" | "images-pdf" | "merge-pdf" | "split-pdf" | "rotate-pdf";

type QueueItem = {
  id: string;
  name: string;
  type: string;
  inputSize: number;
  outputSize?: number;
  status: "ready" | "processing" | "done" | "error";
  message: string;
  file?: File;
  pageCount?: number;
  sourceUrl?: string;
  result?: { name: string; blob: Blob; url: string };
};

const tools: Array<{ id: ToolId; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: "image-resize", label: "Image Resize", icon: FileImage },
  { id: "image-convert", label: "Image Convert", icon: Wand2 },
  { id: "images-pdf", label: "Images to PDF", icon: ImagePlus },
  { id: "merge-pdf", label: "Merge PDF", icon: Layers },
  { id: "split-pdf", label: "Split PDF", icon: Scissors },
  { id: "rotate-pdf", label: "Rotate PDF", icon: RotateCw }
];

const v3Tools = ["DOCX to PDF", "Excel to PDF", "PDF to DOCX"];

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function acceptsTool(file: File, tool: ToolId) {
  if (tool === "image-resize" || tool === "image-convert") return file.type.startsWith("image/");
  if (tool === "images-pdf") return file.type === "image/png" || file.type === "image/jpeg";
  return file.type === "application/pdf";
}

function isPdfTool(tool: ToolId) {
  return tool === "merge-pdf" || tool === "split-pdf" || tool === "rotate-pdf";
}

export function FileForgeApp() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeTool, setActiveTool] = useState<ToolId>("image-resize");
  const [items, setItems] = useState<QueueItem[]>([]);
  const [width, setWidth] = useState(1600);
  const [height, setHeight] = useState(1200);
  const [percent, setPercent] = useState(50);
  const [resizeMode, setResizeMode] = useState<"dimensions" | "percent">("dimensions");
  const [lockAspectRatio, setLockAspectRatio] = useState(true);
  const [format, setFormat] = useState<ImageOutputFormat>("webp");
  const [quality, setQuality] = useState(82);
  const [pageRange, setPageRange] = useState("1-3");
  const [rotation, setRotation] = useState(90);
  const [busy, setBusy] = useState(false);

  const acceptedFiles = useMemo(() => items.filter((item) => item.status !== "error"), [items]);
  const finished = items.filter((item) => item.result);
  const pdfItems = items.filter((item) => item.type === "application/pdf" && item.status !== "error");
  const primaryPdf = pdfItems[0];
  const activeToolMeta = tools.find((tool) => tool.id === activeTool) ?? tools[0];
  const pageSummary = primaryPdf?.pageCount ? summarizePageSelection(pageRange, primaryPdf.pageCount) : undefined;
  const previewResult = finished[0]?.result;
  const pdfPreviewUrl = previewResult?.blob.type === "application/pdf" ? previewResult.url : primaryPdf?.sourceUrl;
  const pdfPreviewLabel = previewResult?.blob.type === "application/pdf" ? previewResult.name : primaryPdf?.name;

  async function addFiles(fileList: FileList | File[]) {
    const nextFiles = await Promise.all(Array.from(fileList).map(async (file) => {
      const accepted = acceptsTool(file, activeTool);
      let pageCount: number | undefined;
      let message = accepted ? "Ready" : `Unsupported for ${activeToolMeta.label}`;
      let status: QueueItem["status"] = accepted ? "ready" : "error";

      if (accepted && file.type === "application/pdf") {
        try {
          pageCount = await getPdfPageCount(file);
          message = `${pageCount} page${pageCount === 1 ? "" : "s"}`;
        } catch (error) {
          status = "error";
          message = error instanceof Error ? error.message : "Could not read PDF";
        }
      }

      const sourceUrl = accepted && file.type === "application/pdf" ? URL.createObjectURL(file) : undefined;

      return {
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        name: file.name,
        type: file.type || "unknown",
        inputSize: file.size,
        status,
        message,
        file,
        pageCount,
        sourceUrl,
        result: undefined
      } satisfies QueueItem;
    }));

    setItems((current) => [...current, ...nextFiles]);
  }

  async function processAll() {
    setBusy(true);

    try {
      if (activeTool === "image-resize" || activeTool === "image-convert") {
        for (const item of items) {
          const file = item.file;
          if (!file || item.status === "error") continue;
          setItems((current) => current.map((row) => (row.id === item.id ? { ...row, status: "processing", message: "Processing" } : row)));
          try {
            const result = await processImageFile(file, {
              mode: resizeMode,
              width,
              height,
              percent,
              lockAspectRatio,
              format,
              quality
            });
            setItems((current) => current.map((row) => (row.id === item.id ? { ...row, status: "done", message: `${result.width} x ${result.height}`, outputSize: result.blob.size, result } : row)));
          } catch (error) {
            setItems((current) => current.map((row) => (row.id === item.id ? { ...row, status: "error", message: error instanceof Error ? error.message : "Failed" } : row)));
          }
        }
        return;
      }

      const usableFiles = items.map((item) => item.file).filter((file): file is File => Boolean(file && acceptsTool(file, activeTool)));
      let result: PdfResult;
      if (activeTool === "images-pdf") result = await imagesToPdf(usableFiles, "fileforge-images.pdf");
      else if (activeTool === "merge-pdf") result = await mergePdfs(usableFiles, "fileforge-merged.pdf");
      else if (activeTool === "split-pdf") result = await splitPdf(usableFiles[0], pageRange, makeOutputName(usableFiles[0]?.name ?? "split.pdf", "pdf"));
      else result = await rotatePdf(usableFiles[0], rotation, makeOutputName(usableFiles[0]?.name ?? "rotated.pdf", "pdf"));

      setItems((current) => current.map((row, index) => index === 0 ? { ...row, status: "done", message: "PDF ready", outputSize: result.blob.size, result } : { ...row, status: "done", message: "Included" }));
    } catch (error) {
      setItems((current) => current.map((row) => row.status === "error" ? row : { ...row, status: "error", message: error instanceof Error ? error.message : "Failed" }));
    } finally {
      setBusy(false);
    }
  }

  function downloadZip() {
    const files: Record<string, Uint8Array> = {};
    Promise.all(finished.map(async (item) => {
      if (!item.result) return;
      files[item.result.name] = new Uint8Array(await item.result.blob.arrayBuffer());
    })).then(() => {
      const zipped = zipSync(files);
      downloadBlob(new Blob([zipped as BlobPart], { type: "application/zip" }), "fileforge-output.zip");
    });
  }

  function clearQueue() {
    items.forEach((item) => {
      if (item.result?.url) URL.revokeObjectURL(item.result.url);
      if (item.sourceUrl) URL.revokeObjectURL(item.sourceUrl);
    });
    setItems([]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function switchTool(tool: ToolId) {
    clearQueue();
    setActiveTool(tool);
  }

  const ActiveIcon = activeToolMeta.icon;

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[260px_1fr]">
        <aside className="bg-[var(--dark)] p-5 text-white lg:min-h-screen">
          <div className="mb-8 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--accent)] text-white"><Archive size={21} /></div>
            <div>
              <h1 className="text-xl font-semibold leading-tight">FileForge</h1>
              <p className="text-xs text-white/55">Private browser tools</p>
            </div>
          </div>
          <nav className="space-y-1">
            {tools.map((tool) => {
              const Icon = tool.icon;
              const selected = tool.id === activeTool;
              return (
                <button key={tool.id} onClick={() => switchTool(tool.id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${selected ? "bg-white text-[var(--dark)]" : "text-white/72 hover:bg-white/10 hover:text-white"}`}>
                  <Icon size={17} />
                  {tool.label}
                </button>
              );
            })}
          </nav>
          <div className="mt-8 border-t border-white/10 pt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">V3 backend</p>
            <div className="space-y-2">
              {v3Tools.map((tool) => <div key={tool} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/45">{tool}</div>)}
            </div>
          </div>
        </aside>

        <section className="min-w-0 p-4 sm:p-6 xl:p-8">
          <header className="mb-5 flex flex-col gap-3 border-b border-[var(--border)] pb-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-[var(--muted)]">V1/V2 runs locally in your browser</p>
              <h2 className="text-2xl font-semibold tracking-normal text-[var(--foreground)]">{activeToolMeta.label}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={processAll} disabled={busy || acceptedFiles.length === 0 || Boolean(activeTool === "split-pdf" && pageSummary && !pageSummary.valid)} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[var(--accent-strong)]">
                <ActiveIcon size={16} />
                {busy ? "Processing" : "Process files"}
              </button>
              <button onClick={downloadZip} disabled={finished.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-strong)]">
                <Download size={16} />
                Download zip
              </button>
            </div>
          </header>

          <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-5">
              <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void addFiles(event.dataTransfer.files); }} className="flex min-h-[230px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#aac0bb] bg-white p-8 text-center shadow-sm hover:border-[var(--accent)]">
                <input ref={inputRef} multiple type="file" className="hidden" accept={activeTool.includes("image") ? "image/*" : activeTool === "images-pdf" ? "image/png,image/jpeg" : "application/pdf"} onChange={(event) => event.target.files && void addFiles(event.target.files)} />
                <div className="mb-4 grid h-14 w-14 place-items-center rounded-lg bg-[var(--surface-strong)] text-[var(--accent)]"><Upload size={26} /></div>
                <p className="text-lg font-semibold">Drop files here or browse</p>
                <p className="mt-1 max-w-lg text-sm text-[var(--muted)]">Images and PDFs stay on this device for V1/V2. Office conversion will be handled later by the V3 backend service.</p>
              </label>

              {isPdfTool(activeTool) && pdfItems.length > 0 && (
                <div className="grid gap-3 rounded-lg border border-[var(--border)] bg-white p-4 shadow-sm md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">PDFs loaded</p>
                    <p className="mt-1 text-xl font-semibold">{pdfItems.length}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Primary pages</p>
                    <p className="mt-1 text-xl font-semibold">{primaryPdf?.pageCount ?? "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Selected</p>
                    <p className={`mt-1 text-sm font-semibold ${pageSummary?.valid === false ? "text-red-700" : "text-[var(--accent-strong)]"}`}>{activeTool === "split-pdf" ? pageSummary?.label ?? "Add a PDF" : `All pages rotate ${rotation} degrees`}</p>
                  </div>
                </div>
              )}

              <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                  <h3 className="text-sm font-semibold">File queue</h3>
                  <button onClick={clearQueue} className="text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]">Clear</button>
                </div>
                <div className="fileforge-scroll overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-sm">
                    <thead className="bg-[#f8fbfa] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">File</th>
                        <th className="px-4 py-3 font-semibold">Input</th>
                        <th className="px-4 py-3 font-semibold">Pages</th>
                        <th className="px-4 py-3 font-semibold">Output</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">No files added yet</td></tr>
                      ) : items.map((item) => (
                        <tr key={item.id} className="border-t border-[var(--border)]">
                          <td className="max-w-[260px] truncate px-4 py-3 font-medium">{item.name}</td>
                          <td className="px-4 py-3 text-[var(--muted)]">{formatBytes(item.inputSize)}</td>
                          <td className="px-4 py-3 text-[var(--muted)]">{item.pageCount ?? "-"}</td>
                          <td className="px-4 py-3 text-[var(--muted)]">{item.outputSize ? formatBytes(item.outputSize) : "-"}</td>
                          <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.status === "done" ? "bg-emerald-50 text-emerald-700" : item.status === "error" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"}`}>{item.message}</span></td>
                          <td className="px-4 py-3">{item.result ? <button onClick={() => downloadBlob(item.result!.blob, item.result!.name)} className="text-sm font-semibold text-[var(--accent-strong)]">Download</button> : <span className="text-[var(--muted)]">Waiting</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <aside className="space-y-5">
              <section className="rounded-lg border border-[var(--border)] bg-white p-4 shadow-sm">
                <h3 className="mb-4 text-sm font-semibold">Settings</h3>
                {(activeTool === "image-resize" || activeTool === "image-convert") ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--surface-strong)] p-1 text-sm font-semibold">
                      <button onClick={() => setResizeMode("dimensions")} className={`rounded-md px-3 py-2 ${resizeMode === "dimensions" ? "bg-white shadow-sm" : "text-[var(--muted)]"}`}>Dimensions</button>
                      <button onClick={() => setResizeMode("percent")} className={`rounded-md px-3 py-2 ${resizeMode === "percent" ? "bg-white shadow-sm" : "text-[var(--muted)]"}`}>Percent</button>
                    </div>
                    {resizeMode === "dimensions" ? <div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium">Width<input value={width} onChange={(event) => setWidth(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" type="number" /></label><label className="text-sm font-medium">Height<input value={height} onChange={(event) => setHeight(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" type="number" /></label></div> : <label className="block text-sm font-medium">Scale<input value={percent} onChange={(event) => setPercent(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2" type="number" /></label>}
                    <button onClick={() => setLockAspectRatio((value) => !value)} className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${lockAspectRatio ? "border-[var(--accent)] text-[var(--accent-strong)]" : "border-[var(--border)] text-[var(--muted)]"}`}><Lock size={15} /> Lock aspect ratio</button>
                    <label className="block text-sm font-medium">Output<select value={format} onChange={(event) => setFormat(event.target.value as ImageOutputFormat)} className="mt-1 w-full rounded-lg border border-[var(--border)] px-3 py-2"><option value="webp">WebP</option><option value="jpg">JPG</option><option value="png">PNG</option></select></label>
                    <label className="block text-sm font-medium">Quality: {quality}<input value={quality} min={30} max={100} onChange={(event) => setQuality(Number(event.target.value))} className="mt-2 w-full accent-[var(--accent)]" type="range" /></label>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeTool === "split-pdf" && (
                      <div className="space-y-3">
                        <label className="block text-sm font-medium">Page ranges<input value={pageRange} onChange={(event) => setPageRange(event.target.value)} placeholder="1, 3-5" className={`mt-1 w-full rounded-lg border px-3 py-2 ${pageSummary?.valid === false ? "border-red-300" : "border-[var(--border)]"}`} /></label>
                        <div className="grid grid-cols-3 gap-2 text-sm font-semibold">
                          <button disabled={!primaryPdf?.pageCount} onClick={() => primaryPdf?.pageCount && setPageRange(`1-${primaryPdf.pageCount}`)} className="rounded-lg border border-[var(--border)] px-3 py-2 hover:bg-[var(--surface-strong)]">All</button>
                          <button disabled={!primaryPdf?.pageCount} onClick={() => setPageRange("1")} className="rounded-lg border border-[var(--border)] px-3 py-2 hover:bg-[var(--surface-strong)]">First</button>
                          <button disabled={!primaryPdf?.pageCount} onClick={() => primaryPdf?.pageCount && setPageRange(String(primaryPdf.pageCount))} className="rounded-lg border border-[var(--border)] px-3 py-2 hover:bg-[var(--surface-strong)]">Last</button>
                        </div>
                        <p className={`rounded-lg p-3 text-sm ${pageSummary?.valid === false ? "bg-red-50 text-red-700" : "bg-[var(--surface-strong)] text-[var(--muted)]"}`}>{pageSummary?.label ?? "Add a PDF to see page count and quick range controls."}</p>
                      </div>
                    )}
                    {activeTool === "rotate-pdf" && (
                      <div className="space-y-3">
                        <p className="rounded-lg bg-[var(--surface-strong)] p-3 text-sm text-[var(--muted)]">{primaryPdf?.pageCount ? `This rotates all ${primaryPdf.pageCount} pages in the selected PDF.` : "Add a PDF to see page count before rotating."}</p>
                        <div className="grid grid-cols-3 gap-2 text-sm font-semibold">
                          {[90, 180, 270].map((degree) => <button key={degree} onClick={() => setRotation(degree)} className={`rounded-lg border px-3 py-2 ${rotation === degree ? "border-[var(--accent)] bg-teal-50 text-[var(--accent-strong)]" : "border-[var(--border)] hover:bg-[var(--surface-strong)]"}`}>{degree} deg</button>)}
                        </div>
                      </div>
                    )}
                    {activeTool !== "split-pdf" && activeTool !== "rotate-pdf" && <p className="rounded-lg bg-[var(--surface-strong)] p-3 text-sm text-[var(--muted)]">PDF tools use browser memory. For very large documents, V3 will route heavy jobs to the converter backend.</p>}
                  </div>
                )}
              </section>

              <section className="rounded-lg border border-[var(--border)] bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold">Preview</h3>
                {previewResult?.blob.type.startsWith("image/") ? (
                  <img src={previewResult.url} alt="Preview" className="max-h-[300px] w-full rounded-lg object-contain bg-[#eef3f1]" />
                ) : isPdfTool(activeTool) || activeTool === "images-pdf" ? (
                  <PdfPreview url={pdfPreviewUrl} label={pdfPreviewLabel} />
                ) : (
                  <div className="grid min-h-[180px] place-items-center rounded-lg bg-[#eef3f1] text-center text-sm text-[var(--muted)]">Processed output preview appears here</div>
                )}
              </section>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
