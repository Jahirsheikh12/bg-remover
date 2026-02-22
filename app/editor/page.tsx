"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { ImageEditor } from "@/components/image-editor";
import { BackgroundPicker } from "@/components/background-picker";
import { DownloadPanel } from "@/components/download-panel";
import { ProcessingOverlay } from "@/components/processing-overlay";
import { UploadZone } from "@/components/upload-zone";
import { ErrorBoundary } from "@/components/error-boundary";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import {
  ArrowLeft,
  Upload,
  Palette,
  Download,
  Wand2,
  RefreshCw,
  Sparkles,
  X,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useBackgroundRemoval } from "@/hooks/use-background-removal";
import { useAuth } from "@/hooks/use-auth";
import { loadImage } from "@/lib/background-removal";
import {
  extractMask,
  applyBrushToMask,
  compositeImage,
  defaultTransform,
  type BrushStroke,
  type Transform,
} from "@/lib/canvas-engine";

export default function EditorPage() {
  return (
    <ErrorBoundary fallbackTitle="Editor encountered an error">
      <EditorContent />
    </ErrorBoundary>
  );
}

function EditorContent() {
  const router = useRouter();
  const [initialLoading, setInitialLoading] = React.useState(true);
  const [originalSrc, setOriginalSrc] = React.useState<string | null>(null);
  const [imageName, setImageName] = React.useState<string>("");
  const [showOriginal, setShowOriginal] = React.useState(false);
  const [background, setBackground] = React.useState("transparent");
  const [blurAmount, setBlurAmount] = React.useState(0);
  const [sidebarTab, setSidebarTab] = React.useState("background");
  const [transform, setTransform] = React.useState<Transform>(defaultTransform());

  // Mobile drawer state
  const [mobileDrawer, setMobileDrawer] = React.useState<"background" | "download" | null>(null);

  // Auth hook for usage tracking
  const { user, isLoading: authLoading } = useAuth();

  // Background removal hook
  const {
    processedImage,
    isProcessing,
    progress,
    error,
    processImage,
    reset: resetBgRemoval,
  } = useBackgroundRemoval();

  // Mask & brush state
  const [mask, setMask] = React.useState<ImageData | null>(null);
  const [brushHistory, setBrushHistory] = React.useState<BrushStroke[][]>([]);
  const [historyIndex, setHistoryIndex] = React.useState(-1);

  // Composite canvas state
  const [compositeCanvas, setCompositeCanvas] =
    React.useState<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (!authLoading && !user) {
      toast.info("Please sign in to use the editor.");
      router.push("/login?redirect=/editor");
    }
  }, [authLoading, router, user]);

  // Load image from sessionStorage on mount
  React.useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setInitialLoading(false);
      return;
    }

    const stored = sessionStorage.getItem("uploadedImage");
    const storedName = sessionStorage.getItem("uploadedImageName");
    if (stored) {
      // Clean up sessionStorage immediately to prevent re-reads
      sessionStorage.removeItem("uploadedImage");
      sessionStorage.removeItem("uploadedImageName");

      setOriginalSrc(stored);
      setImageName(storedName || "uploaded-image.png");
      processImage(stored);
    }
    setInitialLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  // When processedImage changes, extract the mask from it
  React.useEffect(() => {
    if (!processedImage || !originalSrc) return;

    (async () => {
      try {
        const img = await loadImage(originalSrc);
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const extractedMask = await extractMask(processedImage, w, h);
        setMask(extractedMask);
        // Reset brush history
        setBrushHistory([]);
        setHistoryIndex(-1);
      } catch (err) {
        console.error("Failed to extract mask:", err);
      }
    })();
  }, [processedImage, originalSrc]);

  // Re-composite whenever mask, background, transform, or blurAmount changes
  React.useEffect(() => {
    if (!originalSrc || !mask) return;

    // Apply brush strokes to mask
    const currentStrokes =
      historyIndex >= 0 ? brushHistory.slice(0, historyIndex + 1).flat() : [];
    const finalMask =
      currentStrokes.length > 0
        ? applyBrushToMask(mask, currentStrokes, mask.width, mask.height)
        : mask;

    (async () => {
      try {
        const canvas = await compositeImage({
          originalSrc,
          mask: finalMask,
          background,
          blurAmount,
          transform,
        });
        setCompositeCanvas(canvas);
      } catch (err) {
        console.error("Compositing error:", err);
      }
    })();
  }, [originalSrc, mask, background, blurAmount, transform, brushHistory, historyIndex]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleNewUpload = async (file: File) => {
    if (!user) {
      toast.error("Please sign in to process images.");
      router.push("/login?redirect=/editor");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const src = reader.result as string;
      setOriginalSrc(src);
      setImageName(file.name);
      setShowOriginal(false);
      setBackground("transparent");
      setBlurAmount(0);
      setTransform(defaultTransform());
      setMask(null);
      setCompositeCanvas(null);
      setBrushHistory([]);
      setHistoryIndex(-1);
      resetBgRemoval();
      await processImage(src);
    };
    reader.readAsDataURL(file);
  };

  const handleReprocess = async () => {
    if (!originalSrc) return;
    setMask(null);
    setCompositeCanvas(null);
    setBrushHistory([]);
    setHistoryIndex(-1);
    resetBgRemoval();
    await processImage(originalSrc);
  };

  const handleBrushStroke = (stroke: BrushStroke) => {
    // Add stroke to history (truncate any redo history)
    const newHistory = brushHistory.slice(0, historyIndex + 1);
    newHistory.push([stroke]);
    setBrushHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    toast.info(
      stroke.mode === "add" ? "Subject restored" : "Subject erased",
      { duration: 1000 }
    );
  };

  const canUndo = historyIndex >= 0;
  const canRedo = historyIndex < brushHistory.length - 1;

  const handleUndo = () => {
    if (canUndo) {
      setHistoryIndex(historyIndex - 1);
      toast.info("Undo", { duration: 800 });
    }
  };

  const handleRedo = () => {
    if (canRedo) {
      setHistoryIndex(historyIndex + 1);
      toast.info("Redo", { duration: 800 });
    }
  };

  const handleReset = () => {
    setOriginalSrc(null);
    setImageName("");
    setMask(null);
    setCompositeCanvas(null);
    setBrushHistory([]);
    setHistoryIndex(-1);
    resetBgRemoval();
    setTransform(defaultTransform());
    setBackground("transparent");
    setBlurAmount(0);
  };

  // ── Loading / No image state ─────────────────────────────────────────────

  if (initialLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-14">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-14">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!originalSrc) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 pt-14">
        <div className="w-full max-w-2xl text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Wand2 className="h-7 w-7 text-primary" />
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Upload an Image to Edit
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload a photo to remove its background with AI precision.
          </p>
          <div className="mt-8">
            <UploadZone onFileSelect={handleNewUpload} />
          </div>
          <Button variant="ghost" className="mt-6 gap-2" asChild>
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // ── Editor UI ─────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen flex-col pt-14">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/" className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
          <div className="h-4 w-px bg-border" />
          <span className="max-w-[200px] truncate text-xs text-muted-foreground">
            {imageName}
          </span>
          {processedImage && !isProcessing && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              Background Removed
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={handleReprocess}
            disabled={isProcessing}
          >
            <RefreshCw
              className={cn("h-3 w-3", isProcessing && "animate-spin")}
            />
            Reprocess
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={handleReset}
          >
            <Upload className="h-3 w-3" />
            New Image
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor canvas */}
        <div className="relative flex-1">
          <ImageEditor
            originalSrc={originalSrc}
            background={background}
            transform={transform}
            onTransformChange={setTransform}
            showOriginal={showOriginal}
            onToggleOriginal={() => setShowOriginal(!showOriginal)}
            compositeCanvas={compositeCanvas}
            onBrushStroke={handleBrushStroke}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            className="h-full"
          />
          <ProcessingOverlay
            isProcessing={isProcessing}
            progress={progress}
            error={error}
            onRetry={handleReprocess}
          />
        </div>

        {/* Right sidebar */}
        <div className="hidden w-72 shrink-0 overflow-y-auto border-l border-border bg-card lg:block xl:w-80">
          <Tabs
            value={sidebarTab}
            onValueChange={setSidebarTab}
            className="flex h-full flex-col"
          >
            <TabsList className="mx-3 mt-3 w-auto">
              <TabsTrigger value="background" className="flex-1 gap-1.5">
                <Palette className="h-3 w-3" />
                Background
              </TabsTrigger>
              <TabsTrigger value="download" className="flex-1 gap-1.5">
                <Download className="h-3 w-3" />
                Download
              </TabsTrigger>
            </TabsList>

            <TabsContent value="background" className="flex-1 p-4">
              <BackgroundPicker
                selectedBackground={background}
                onBackgroundChange={(bg) => {
                  setBackground(bg);
                  toast.info("Background updated", { duration: 800 });
                }}
                blurAmount={blurAmount}
                onBlurChange={setBlurAmount}
              />
            </TabsContent>

            <TabsContent value="download" className="flex-1 p-4">
              <DownloadPanel
                imageName={imageName}
                compositeCanvas={compositeCanvas}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Mobile bottom bar */}
        <div className="fixed bottom-0 left-0 right-0 flex items-center justify-around border-t border-border bg-card p-2 lg:hidden">
          <Button
            variant={showOriginal ? "secondary" : "ghost"}
            size="sm"
            className="gap-1.5"
            onClick={() => setShowOriginal(!showOriginal)}
          >
            <Sparkles className="h-3 w-3" />
            {showOriginal ? "Original" : "Processed"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={() => setMobileDrawer("background")}
          >
            <Palette className="h-3 w-3" />
            Background
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => setMobileDrawer("download")}
          >
            <Download className="h-3 w-3" />
            Download
          </Button>
        </div>

        {/* Mobile drawers */}
        <Drawer open={mobileDrawer === "background"} onOpenChange={(open) => !open && setMobileDrawer(null)}>
          <DrawerContent>
            <DrawerHeader className="flex items-center justify-between">
              <DrawerTitle>Background</DrawerTitle>
              <DrawerClose asChild>
                <Button variant="ghost" size="icon-sm">
                  <X className="h-4 w-4" />
                </Button>
              </DrawerClose>
            </DrawerHeader>
            <div className="max-h-[60vh] overflow-y-auto px-4 pb-8">
              <BackgroundPicker
                selectedBackground={background}
                onBackgroundChange={(bg) => {
                  setBackground(bg);
                  toast.info("Background updated", { duration: 800 });
                }}
                blurAmount={blurAmount}
                onBlurChange={setBlurAmount}
              />
            </div>
          </DrawerContent>
        </Drawer>

        <Drawer open={mobileDrawer === "download"} onOpenChange={(open) => !open && setMobileDrawer(null)}>
          <DrawerContent>
            <DrawerHeader className="flex items-center justify-between">
              <DrawerTitle>Download</DrawerTitle>
              <DrawerClose asChild>
                <Button variant="ghost" size="icon-sm">
                  <X className="h-4 w-4" />
                </Button>
              </DrawerClose>
            </DrawerHeader>
            <div className="max-h-[60vh] overflow-y-auto px-4 pb-8">
              <DownloadPanel
                imageName={imageName}
                compositeCanvas={compositeCanvas}
              />
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </div>
  );
}
