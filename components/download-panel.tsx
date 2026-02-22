"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Download,
  ImageIcon,
  FileImage,
  Crown,
  Info,
  Copy,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  canvasToBlob,
  downloadBlob,
  type ExportOptions,
} from "@/lib/canvas-engine";
import { useAuth } from "@/hooks/use-auth";
import Link from "next/link";

interface DownloadPanelProps {
  imageName?: string;
  /** The composited canvas to export from */
  compositeCanvas: HTMLCanvasElement | null;
  className?: string;
}

type Format = "png" | "jpg" | "webp";
type Resolution = "sd" | "hd" | "full";

const formats: { value: Format; label: string; mime: string; icon: React.ReactNode }[] = [
  { value: "png", label: "PNG", mime: "image/png", icon: <FileImage className="h-3.5 w-3.5" /> },
  { value: "jpg", label: "JPG", mime: "image/jpeg", icon: <ImageIcon className="h-3.5 w-3.5" /> },
  { value: "webp", label: "WebP", mime: "image/webp", icon: <FileImage className="h-3.5 w-3.5" /> },
];

const resolutions: {
  value: Resolution;
  label: string;
  maxDim: number | null;
  description: string;
}[] = [
  { value: "sd", label: "Preview", maxDim: 625, description: "Up to 625px" },
  { value: "hd", label: "HD", maxDim: 2000, description: "Up to 2000px" },
  { value: "full", label: "Full Size", maxDim: null, description: "Original resolution" },
];

export function DownloadPanel({
  imageName,
  compositeCanvas,
  className,
}: DownloadPanelProps) {
  const { user } = useAuth();
  const userPlan = user?.plan || "free";

  // Default resolution based on plan
  const defaultResolution: Resolution = userPlan === "enterprise" ? "full" : userPlan === "pro" ? "hd" : "sd";
  const [format, setFormat] = React.useState<Format>("png");
  const [resolution, setResolution] = React.useState<Resolution>(defaultResolution);
  const [quality, setQuality] = React.useState(90);
  const [isExporting, setIsExporting] = React.useState(false);

  const getExportOptions = (): ExportOptions => {
    const res = resolutions.find((r) => r.value === resolution)!;
    return {
      format: `image/${format === "jpg" ? "jpeg" : format}` as ExportOptions["format"],
      quality: quality / 100,
      maxWidth: res.maxDim ?? undefined,
      maxHeight: res.maxDim ?? undefined,
    };
  };

  const getFilename = (): string => {
    const base = imageName
      ? imageName.replace(/\.[^.]+$/, "")
      : "clearcut-result";
    const ext = format === "jpg" ? "jpg" : format;
    return `${base}-no-bg.${ext}`;
  };

  const handleDownload = async () => {
    if (!compositeCanvas) {
      toast.error("No image to download. Process an image first.");
      return;
    }

    setIsExporting(true);
    try {
      const options = getExportOptions();
      const blob = await canvasToBlob(compositeCanvas, options);
      downloadBlob(blob, getFilename());

      const sizeMB = (blob.size / (1024 * 1024)).toFixed(2);
      toast.success(`Downloaded ${getFilename()} (${sizeMB} MB)`);
    } catch (err) {
      toast.error("Failed to export image. Try a different format.");
      console.error("Export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!compositeCanvas) {
      toast.error("No image to copy.");
      return;
    }

    try {
      const blob = await canvasToBlob(compositeCanvas, {
        format: "image/png",
        quality: 1,
      });
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      toast.success("Copied to clipboard!");
    } catch {
      toast.error("Failed to copy. Your browser may not support clipboard images.");
    }
  };

  // Show current dimensions
  const canvasW = compositeCanvas?.width ?? 0;
  const canvasH = compositeCanvas?.height ?? 0;
  const res = resolutions.find((r) => r.value === resolution)!;
  let exportW = canvasW;
  let exportH = canvasH;
  if (res.maxDim && canvasW > 0 && canvasH > 0) {
    const scale = Math.min(res.maxDim / canvasW, res.maxDim / canvasH, 1);
    exportW = Math.round(canvasW * scale);
    exportH = Math.round(canvasH * scale);
  }

  return (
    <div className={cn("space-y-5", className)}>
      <h3 className="text-sm font-semibold">Download</h3>

      {/* Format */}
      <div>
        <label className="text-xs font-medium text-muted-foreground">Format</label>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {formats.map((f) => (
            <button
              key={f.value}
              onClick={() => setFormat(f.value)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-all",
                format === f.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:border-primary/50"
              )}
            >
              {f.icon}
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resolution */}
      <div>
        <label className="text-xs font-medium text-muted-foreground">Resolution</label>
        <div className="mt-2 space-y-2">
          {resolutions.map((r) => {
            const isLocked = (r.value === "hd" && userPlan === "free") || (r.value === "full" && userPlan === "free");
            return (
              <button
                key={r.value}
                onClick={() => {
                  if (isLocked) {
                    toast.info("Upgrade to Pro for HD and full-size downloads", { duration: 3000 });
                    return;
                  }
                  setResolution(r.value);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-all",
                  resolution === r.value
                    ? "border-primary bg-primary/10"
                    : isLocked
                      ? "border-border opacity-60"
                      : "border-border hover:border-primary/50"
                )}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "h-3 w-3 rounded-full border-2 transition-colors",
                      resolution === r.value
                        ? "border-primary bg-primary"
                        : "border-muted-foreground/40"
                    )}
                  />
                  <span className="text-xs font-medium">{r.label}</span>
                  {isLocked && <Crown className="h-3 w-3 text-primary" />}
                </div>
                <span className="text-xs text-muted-foreground">{r.description}</span>
              </button>
            );
          })}
        </div>
        {userPlan === "free" && (
          <Link href="/pricing" className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline">
            <Crown className="h-3 w-3" />
            Upgrade for HD downloads
          </Link>
        )}
      </div>

      {/* Quality for lossy formats */}
      {format !== "png" && (
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground">Quality</label>
            <span className="text-xs tabular-nums text-muted-foreground">{quality}%</span>
          </div>
          <Slider
            value={[quality]}
            onValueChange={([val]) => setQuality(val)}
            min={10}
            max={100}
            step={5}
            className="mt-2"
          />
        </div>
      )}

      {/* Dimensions preview */}
      {compositeCanvas && (
        <div className="rounded-lg bg-muted/50 px-3 py-2.5">
          <p className="text-xs text-muted-foreground">
            Output: <span className="font-medium text-foreground">{exportW} x {exportH}px</span>
            {format !== "png" && (
              <> &middot; Quality: <span className="font-medium text-foreground">{quality}%</span></>
            )}
          </p>
        </div>
      )}

      {/* Info */}
      <div className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2.5">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          {format === "png"
            ? "PNG preserves transparency. Best for overlays and graphics."
            : format === "jpg"
              ? "JPG is smaller but replaces transparency with white."
              : "WebP offers best compression with transparency support."}
        </p>
      </div>

      {/* Actions */}
      <Button
        size="lg"
        className="w-full gap-2 text-sm font-semibold shadow-md shadow-primary/25"
        onClick={handleDownload}
        disabled={!compositeCanvas || isExporting}
      >
        {isExporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {isExporting ? "Exporting..." : `Download ${format.toUpperCase()}`}
      </Button>

      <Button
        variant="outline"
        size="lg"
        className="w-full gap-2 text-sm"
        onClick={handleCopyToClipboard}
        disabled={!compositeCanvas}
      >
        <Copy className="h-3.5 w-3.5" />
        Copy to Clipboard
      </Button>

      {imageName && (
        <p className="text-center text-xs text-muted-foreground">{imageName}</p>
      )}
    </div>
  );
}
