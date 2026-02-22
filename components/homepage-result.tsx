"use client";
/* eslint-disable @next/next/no-img-element */

import * as React from "react";
import { Button } from "@/components/ui/button";
import { BeforeAfterSlider } from "@/components/before-after-slider";
import { ProcessingOverlay } from "@/components/processing-overlay";
import { useBackgroundRemoval } from "@/hooks/use-background-removal";
import { useAuth } from "@/hooks/use-auth";
import { canvasToBlob, downloadBlob, compositeImage, extractMask, defaultTransform } from "@/lib/canvas-engine";
import { loadImage } from "@/lib/background-removal";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Download,
  Wand2,
  Upload,
  Copy,
  Loader2,
  X,
  Check,
  Crown,
  AlertCircle,
} from "lucide-react";

interface HomepageResultProps {
  file: File;
  onReset: () => void;
}

export function HomepageResult({ file, onReset }: HomepageResultProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [originalSrc, setOriginalSrc] = React.useState<string | null>(null);
  const [isDownloading, setIsDownloading] = React.useState(false);
  const [compositeCanvas, setCompositeCanvas] = React.useState<HTMLCanvasElement | null>(null);
  const [showResult, setShowResult] = React.useState(false);
  const [usageLimitHit, setUsageLimitHit] = React.useState(false);
  const [authRequired, setAuthRequired] = React.useState(false);

  const {
    processedImage,
    isProcessing,
    progress,
    error,
    processImage,
  } = useBackgroundRemoval();

  // Read file and start processing
  React.useEffect(() => {
    if (isLoading) return;

    if (!user) {
      setAuthRequired(true);
      return;
    }

    setAuthRequired(false);
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = async () => {
      if (cancelled) return;
      const src = reader.result as string;
      setOriginalSrc(src);

      if (!cancelled) {
        await processImage(src);
      }
    };
    reader.readAsDataURL(file);

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, isLoading, user]);

  React.useEffect(() => {
    if (!error) return;
    if (/quota|monthly limit/i.test(error)) {
      setUsageLimitHit(true);
    }
  }, [error]);

  // When processing completes, build the composite for download
  React.useEffect(() => {
    if (!processedImage || !originalSrc) return;

    (async () => {
      try {
        const img = await loadImage(originalSrc);
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const mask = await extractMask(processedImage, w, h);
        const canvas = await compositeImage({
          originalSrc,
          mask,
          background: "transparent",
          transform: defaultTransform(),
        });
        setCompositeCanvas(canvas);
        setShowResult(true);
      } catch (err) {
        console.error("Failed to build composite:", err);
      }
    })();
  }, [processedImage, originalSrc]);

  const handleDownload = async () => {
    if (!compositeCanvas) return;
    setIsDownloading(true);
    try {
      const blob = await canvasToBlob(compositeCanvas, {
        format: "image/png",
        quality: 1,
        // Free users get preview resolution from homepage
        maxWidth: user?.plan === "free" || !user ? 625 : undefined,
        maxHeight: user?.plan === "free" || !user ? 625 : undefined,
      });
      const baseName = file.name.replace(/\.[^.]+$/, "");
      downloadBlob(blob, `${baseName}-no-bg.png`);
      const sizeMB = (blob.size / (1024 * 1024)).toFixed(2);
      toast.success(`Downloaded ${baseName}-no-bg.png (${sizeMB} MB)`);
    } catch {
      toast.error("Failed to download. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!compositeCanvas) return;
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

  const handleEditInEditor = () => {
    if (!originalSrc) return;
    sessionStorage.setItem("uploadedImage", originalSrc);
    sessionStorage.setItem("uploadedImageName", file.name);
    router.push("/editor");
  };

  if (authRequired) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <div className="rounded-2xl border border-primary/30 bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Crown className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-display text-lg font-bold">Sign In Required</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Background processing is available for logged-in users only.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button size="lg" className="gap-1.5" asChild>
              <Link href="/login?redirect=/#upload">
                Sign In
              </Link>
            </Button>
            <Button variant="outline" onClick={onReset} className="gap-1.5">
              <X className="h-3.5 w-3.5" />
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Usage limit exceeded
  if (usageLimitHit) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <div className="rounded-2xl border border-primary/30 bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Crown className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-display text-lg font-bold">Monthly Limit Reached</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            You&apos;ve used all your free images this month. Upgrade to Pro for 200 images/month with HD downloads.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button size="lg" className="gap-1.5" asChild>
              <Link href="/pricing">
                <Crown className="h-3.5 w-3.5" />
                Upgrade to Pro
              </Link>
            </Button>
            <Button variant="outline" onClick={onReset} className="gap-1.5">
              <X className="h-3.5 w-3.5" />
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Processing state
  if (isProcessing || (!showResult && !error)) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
          {originalSrc ? (
            <div className="relative aspect-[4/3]">
              <img
                src={originalSrc}
                alt="Processing"
                className="h-full w-full object-contain bg-muted/30 opacity-40"
              />
              <ProcessingOverlay
                isProcessing={isProcessing}
                progress={progress}
                error={error}
              />
            </div>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center">
              <ProcessingOverlay
                isProcessing={true}
                progress={progress}
                error={error}
              />
            </div>
          )}
          <div className="flex items-center justify-center gap-2 border-t border-border px-4 py-3">
            <Button variant="ghost" size="sm" onClick={onReset} className="gap-1.5">
              <X className="h-3.5 w-3.5" />
              Cancel
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <div className="rounded-2xl border border-destructive/30 bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
            <AlertCircle className="h-6 w-6 text-destructive" />
          </div>
          <h3 className="font-display text-lg font-bold">Processing Failed</h3>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button variant="outline" onClick={onReset} className="gap-1.5">
              <Upload className="h-3.5 w-3.5" />
              Try Another Image
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Result state
  const isFreeUser = !user || user.plan === "free";

  return (
    <div className="w-full max-w-3xl mx-auto animate-fade-up">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
        {/* Success header */}
        <div className="flex items-center gap-2 border-b border-border bg-primary/5 px-4 py-2.5">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
            <Check className="h-3 w-3 text-primary-foreground" />
          </div>
          <span className="text-sm font-medium">Background removed successfully!</span>
          <span className="ml-auto hidden text-xs text-muted-foreground sm:block">{file.name}</span>
        </div>

        {/* Before/After comparison */}
        {originalSrc && processedImage && (
          <BeforeAfterSlider
            beforeSrc={originalSrc}
            afterSrc={processedImage}
            className="rounded-none ring-0"
          />
        )}

        {/* Action buttons */}
        <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center">
          <Button
            size="lg"
            className="flex-1 gap-2 text-sm font-semibold shadow-md shadow-primary/25"
            onClick={handleDownload}
            disabled={isDownloading || !compositeCanvas}
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isDownloading ? "Downloading..." : isFreeUser ? "Download Preview" : "Download HD"}
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="gap-2 text-sm"
            onClick={handleEditInEditor}
          >
            <Wand2 className="h-3.5 w-3.5" />
            Edit
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="gap-2 text-sm"
            onClick={handleCopyToClipboard}
            disabled={!compositeCanvas}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy
          </Button>
        </div>

        {/* Upgrade prompt for free users */}
        {isFreeUser && (
          <div className="flex items-center justify-between border-t border-primary/20 bg-primary/5 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Crown className="h-3.5 w-3.5 text-primary" />
              <span>Preview quality. Upgrade for full HD resolution.</span>
            </div>
            <Button size="sm" variant="ghost" className="gap-1 text-xs text-primary" asChild>
              <Link href="/pricing">
                Upgrade
              </Link>
            </Button>
          </div>
        )}

        {/* Secondary actions */}
        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2.5">
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <Upload className="h-3 w-3" />
            Upload another image
          </button>

          {!user && (
            <span className="text-xs text-muted-foreground">
              <button
                onClick={() => router.push("/login")}
                className="font-medium text-primary hover:underline"
              >
                Sign in
              </button>
              {" "}to process more images
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
