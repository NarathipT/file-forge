import { makeOutputName, type ResizeOptions, calculateResizeDimensions } from "./file-utils";

export type ImageOutputFormat = "jpg" | "png" | "webp";

export type ImageProcessOptions = ResizeOptions & {
  format: ImageOutputFormat;
  quality: number;
};

export type ProcessedImage = {
  name: string;
  blob: Blob;
  width: number;
  height: number;
  url: string;
};

const mimeByFormat: Record<ImageOutputFormat, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp"
};

export async function processImageFile(file: File, options: ImageProcessOptions): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file);
  const dimensions = calculateResizeDimensions({ width: bitmap.width, height: bitmap.height }, options);
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available in this browser");

  context.drawImage(bitmap, 0, 0, dimensions.width, dimensions.height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Could not export image"))),
      mimeByFormat[options.format],
      options.format === "png" ? undefined : options.quality / 100
    );
  });

  return {
    name: makeOutputName(file.name, options.format),
    blob,
    width: dimensions.width,
    height: dimensions.height,
    url: URL.createObjectURL(blob)
  };
}
