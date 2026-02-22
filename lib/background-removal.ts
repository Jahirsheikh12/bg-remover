import { removeBackground, type Config } from "@imgly/background-removal";

export interface RemovalProgress {
  phase: "downloading" | "processing" | "done";
  progress: number; // 0-100
  message: string;
}

export type ProgressCallback = (progress: RemovalProgress) => void;

/**
 * Remove background from an image source.
 * Returns a Blob of the processed image (PNG with transparency).
 */
export async function removeBg(
  imageSource: string | File | Blob,
  onProgress?: ProgressCallback
): Promise<Blob> {
  const config: Config = {
    output: {
      format: "image/png",
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress) return;

      const pct = total > 0 ? Math.round((current / total) * 100) : 0;

      if (key.includes("fetch") || key.includes("download")) {
        onProgress({
          phase: "downloading",
          progress: Math.min(pct, 100),
          message:
            pct < 100
              ? "Downloading AI model..."
              : "Model ready",
        });
      } else if (key.includes("compute") || key.includes("inference")) {
        onProgress({
          phase: "processing",
          progress: Math.min(pct, 100),
          message:
            pct < 30
              ? "Analyzing image..."
              : pct < 60
                ? "Detecting subject..."
                : pct < 85
                  ? "Refining edges..."
                  : "Finalizing...",
        });
      }
    },
  };

  const blob = await removeBackground(imageSource, config);
  onProgress?.({ phase: "done", progress: 100, message: "Done!" });
  return blob;
}

/**
 * Convert a Blob to a data URL string.
 */
export function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Load an image element from a source URL/data URL.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Convert a data URL to a Blob.
 */
export function dataURLtoBlob(dataURL: string): Blob {
  const arr = dataURL.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}
