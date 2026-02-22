import { loadImage } from "./background-removal";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface Transform {
  rotation: number; // degrees, multiples of 90
  flipH: boolean;
  flipV: boolean;
  zoom: number; // 1 = 100%
  panX: number;
  panY: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExportOptions {
  format: "image/png" | "image/jpeg" | "image/webp";
  quality: number; // 0-1
  maxWidth?: number;
  maxHeight?: number;
}

export interface BrushStroke {
  points: { x: number; y: number }[];
  radius: number;
  mode: "add" | "erase"; // add = restore subject, erase = remove subject
}

// ─── Mask Operations ────────────────────────────────────────────────────────

/**
 * Extract the alpha channel from a processed (transparent) image as an ImageData mask.
 */
export async function extractMask(
  processedSrc: string,
  width: number,
  height: number
): Promise<ImageData> {
  const img = await loadImage(processedSrc);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

/**
 * Apply brush strokes to a mask ImageData.
 * - "add" mode makes pixels opaque (restores subject)
 * - "erase" mode makes pixels transparent (removes subject)
 * Returns a new ImageData.
 */
export function applyBrushToMask(
  mask: ImageData,
  strokes: BrushStroke[],
  imgWidth: number,
  imgHeight: number
): ImageData {
  const newMask = new ImageData(
    new Uint8ClampedArray(mask.data),
    mask.width,
    mask.height
  );

  for (const stroke of strokes) {
    for (const point of stroke.points) {
      // Convert point from 0-1 normalized coords to pixel coords
      const px = Math.round(point.x * imgWidth);
      const py = Math.round(point.y * imgHeight);
      const r = Math.round(stroke.radius);

      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r) continue;
          const ix = px + dx;
          const iy = py + dy;
          if (ix < 0 || ix >= imgWidth || iy < 0 || iy >= imgHeight) continue;

          const idx = (iy * imgWidth + ix) * 4;
          // Soft edge: fade based on distance from center
          const dist = Math.sqrt(dx * dx + dy * dy) / r;
          const strength = Math.max(0, 1 - dist * dist);

          if (stroke.mode === "erase") {
            newMask.data[idx + 3] = Math.max(
              0,
              newMask.data[idx + 3] - Math.round(255 * strength)
            );
          } else {
            newMask.data[idx + 3] = Math.min(
              255,
              newMask.data[idx + 3] + Math.round(255 * strength)
            );
          }
        }
      }
    }
  }

  return newMask;
}

// ─── Compositing ────────────────────────────────────────────────────────────

/**
 * Composite the original image through a mask onto a background.
 * This is the core rendering function.
 */
export async function compositeImage(opts: {
  originalSrc: string;
  mask: ImageData;
  background: string; // "transparent", hex color, or CSS gradient/image URL
  blurAmount?: number;
  transform: Transform;
  crop?: CropRect | null;
}): Promise<HTMLCanvasElement> {
  const { originalSrc, mask, background, blurAmount = 0, transform, crop } = opts;

  const originalImg = await loadImage(originalSrc);
  const srcW = originalImg.naturalWidth;
  const srcH = originalImg.naturalHeight;

  // Determine output dimensions after crop
  const cw = crop ? crop.width : srcW;
  const ch = crop ? crop.height : srcH;
  const cx = crop ? crop.x : 0;
  const cy = crop ? crop.y : 0;

  // Handle rotation swapping dimensions
  const isRotated90 = Math.abs(transform.rotation % 180) === 90;
  const outW = isRotated90 ? ch : cw;
  const outH = isRotated90 ? cw : ch;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d")!;

  // Apply transforms
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((transform.rotation * Math.PI) / 180);
  ctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
  ctx.translate(-cw / 2, -ch / 2);

  // 1. Draw background
  if (background !== "transparent") {
    if (background.startsWith("data:image/") || background.startsWith("blob:")) {
      // Custom uploaded background image
      try {
        const bgImg = await loadImage(background);
        // Cover the canvas area
        const bgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
        const canvasAspect = cw / ch;
        let drawBgW: number, drawBgH: number, drawBgX: number, drawBgY: number;
        if (bgAspect > canvasAspect) {
          drawBgH = ch;
          drawBgW = ch * bgAspect;
          drawBgX = (cw - drawBgW) / 2;
          drawBgY = 0;
        } else {
          drawBgW = cw;
          drawBgH = cw / bgAspect;
          drawBgX = 0;
          drawBgY = (ch - drawBgH) / 2;
        }
        ctx.drawImage(bgImg, drawBgX, drawBgY, drawBgW, drawBgH);
      } catch {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, cw, ch);
      }
    } else if (background.startsWith("linear-gradient") || background.startsWith("radial-gradient")) {
      // For gradients, create a temporary canvas to render CSS gradient
      ctx.fillStyle = parseGradientFallback(background, ctx, cw, ch);
      ctx.fillRect(0, 0, cw, ch);
    } else if (background.startsWith("#") || background.startsWith("rgb") || background.startsWith("oklch")) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, cw, ch);
    } else {
      // Treat as color name
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  // 2. If blur background is set, draw blurred original behind
  if (blurAmount > 0 && background === "transparent") {
    ctx.save();
    ctx.filter = `blur(${blurAmount}px)`;
    ctx.drawImage(originalImg, cx, cy, cw, ch, 0, 0, cw, ch);
    ctx.filter = "none";
    ctx.restore();
  }

  // 3. Apply the mask to the original image: draw original, then mask out
  const subjectCanvas = document.createElement("canvas");
  subjectCanvas.width = cw;
  subjectCanvas.height = ch;
  const subCtx = subjectCanvas.getContext("2d")!;

  // Draw the original image (cropped region)
  subCtx.drawImage(originalImg, cx, cy, cw, ch, 0, 0, cw, ch);

  // Apply mask
  const subjectData = subCtx.getImageData(0, 0, cw, ch);
  for (let i = 0; i < subjectData.data.length; i += 4) {
    // The mask pixel position needs to map from crop coords to full image coords
    const pixelIndex = i / 4;
    const px = (pixelIndex % cw) + cx;
    const py = Math.floor(pixelIndex / cw) + cy;

    if (px < mask.width && py < mask.height) {
      const maskIdx = (py * mask.width + px) * 4;
      subjectData.data[i + 3] = Math.min(
        subjectData.data[i + 3],
        mask.data[maskIdx + 3]
      );
    }
  }
  subCtx.putImageData(subjectData, 0, 0);

  // 4. Draw subject on top of background
  ctx.drawImage(subjectCanvas, 0, 0);

  ctx.restore();
  return canvas;
}

/**
 * Parse a CSS gradient string into a CanvasGradient.
 * Falls back to a solid color if parsing fails.
 */
function parseGradientFallback(
  gradient: string,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): string | CanvasGradient {
  try {
    // Try to extract colors from linear-gradient
    const colorRegex =
      /#[0-9a-fA-F]{3,8}|rgb[a]?\([^)]+\)|[a-z]+(?=\s+\d+%|\s*\))/gi;
    const colors = gradient.match(colorRegex);
    if (!colors || colors.length < 2) return "#000000";

    // Check if it has a direction
    const angleMatch = gradient.match(/(\d+)deg/);
    const angle = angleMatch ? parseInt(angleMatch[1]) : 135;

    // Convert angle to gradient coordinates
    const rad = ((angle - 90) * Math.PI) / 180;
    const x1 = w / 2 - (Math.cos(rad) * w) / 2;
    const y1 = h / 2 - (Math.sin(rad) * h) / 2;
    const x2 = w / 2 + (Math.cos(rad) * w) / 2;
    const y2 = h / 2 + (Math.sin(rad) * h) / 2;

    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => {
      grad.addColorStop(i / (colors.length - 1), color);
    });
    return grad;
  } catch {
    return "#000000";
  }
}

// ─── Export ─────────────────────────────────────────────────────────────────

/**
 * Export a canvas to a Blob with the specified format and quality.
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  options: ExportOptions
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Scale if needed
    let exportCanvas = canvas;
    if (options.maxWidth || options.maxHeight) {
      const scale = Math.min(
        options.maxWidth ? options.maxWidth / canvas.width : Infinity,
        options.maxHeight ? options.maxHeight / canvas.height : Infinity,
        1 // never upscale
      );
      if (scale < 1) {
        exportCanvas = document.createElement("canvas");
        exportCanvas.width = Math.round(canvas.width * scale);
        exportCanvas.height = Math.round(canvas.height * scale);
        const ctx = exportCanvas.getContext("2d")!;
        ctx.drawImage(canvas, 0, 0, exportCanvas.width, exportCanvas.height);
      }
    }

    // Add timeout to prevent infinite wait
    const timeout = setTimeout(() => {
      reject(new Error("Export timed out. Try a smaller resolution or different format."));
    }, 30000);

    exportCanvas.toBlob(
      (blob) => {
        clearTimeout(timeout);
        if (blob) resolve(blob);
        else reject(new Error("Failed to export canvas. Try a different format."));
      },
      options.format,
      options.quality
    );
  });
}

/**
 * Trigger a file download from a Blob.
 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Utility ────────────────────────────────────────────────────────────────

/**
 * Get the natural dimensions of an image from its data URL.
 */
export async function getImageDimensions(
  src: string
): Promise<{ width: number; height: number }> {
  const img = await loadImage(src);
  return { width: img.naturalWidth, height: img.naturalHeight };
}

/**
 * Create a default transform.
 */
export function defaultTransform(): Transform {
  return {
    rotation: 0,
    flipH: false,
    flipV: false,
    zoom: 1,
    panX: 0,
    panY: 0,
  };
}
