export type ResizeInput = {
  width: number;
  height: number;
};

export type ResizeOptions =
  | { mode: "dimensions"; width?: number; height?: number; lockAspectRatio: boolean }
  | { mode: "percent"; percent: number; lockAspectRatio: boolean };

export function calculateResizeDimensions(input: ResizeInput, options: ResizeOptions): ResizeInput {
  if (input.width <= 0 || input.height <= 0) {
    throw new Error("Image dimensions must be greater than zero");
  }

  if (options.mode === "percent") {
    const factor = Math.max(1, options.percent) / 100;
    return {
      width: Math.max(1, Math.round(input.width * factor)),
      height: Math.max(1, Math.round(input.height * factor))
    };
  }

  const nextWidth = options.width && options.width > 0 ? options.width : undefined;
  const nextHeight = options.height && options.height > 0 ? options.height : undefined;

  if (options.lockAspectRatio) {
    if (nextWidth) {
      return { width: nextWidth, height: Math.max(1, Math.round((nextWidth / input.width) * input.height)) };
    }
    if (nextHeight) {
      return { width: Math.max(1, Math.round((nextHeight / input.height) * input.width)), height: nextHeight };
    }
  }

  return {
    width: nextWidth ?? input.width,
    height: nextHeight ?? input.height
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const display = Number.isInteger(size) ? String(size) : size.toFixed(1);
  return `${display} ${units[unitIndex]}`;
}

export function makeOutputName(name: string, format: "jpg" | "png" | "webp" | "pdf" | string): string {
  const cleanFormat = format.replace(/^\./, "");
  const lastDot = name.lastIndexOf(".");
  const base = lastDot > 0 ? name.slice(0, lastDot) : name;
  return `${base}.${cleanFormat}`;
}
