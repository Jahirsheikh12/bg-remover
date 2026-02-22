"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Upload,
  Link2,
  Clipboard,
  X,
  FileImage,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/bmp"];
const MAX_SIZE = 12 * 1024 * 1024; // 12MB

interface UploadZoneProps {
  compact?: boolean;
  onFileSelect?: (file: File) => void;
  className?: string;
}

export function UploadZone({
  compact = false,
  onFileSelect,
  className,
}: UploadZoneProps) {
  const router = useRouter();
  const [isDragging, setIsDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [urlMode, setUrlMode] = React.useState(false);
  const [urlValue, setUrlValue] = React.useState("");
  const [isLoadingUrl, setIsLoadingUrl] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const dragCounter = React.useRef(0);

  const validateFile = (file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return "Please upload a PNG, JPEG, WebP, or BMP image.";
    }
    if (file.size > MAX_SIZE) {
      return "File size must be under 12MB.";
    }
    return null;
  };

  const handleFile = React.useCallback(
    (file: File) => {
      const err = validateFile(file);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      if (onFileSelect) {
        onFileSelect(file);
      } else {
        // Store in sessionStorage and navigate to editor
        const reader = new FileReader();
        reader.onload = () => {
          sessionStorage.setItem("uploadedImage", reader.result as string);
          sessionStorage.setItem("uploadedImageName", file.name);
          router.push("/editor");
        };
        reader.readAsDataURL(file);
      }
    },
    [onFileSelect, router]
  );

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  // Global paste listener
  React.useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) handleFile(file);
          break;
        }
      }
    };

    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [handleFile]);

  // URL image loading
  const handleUrlSubmit = async () => {
    const url = urlValue.trim();
    if (!url) return;

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      setError("Please enter a valid URL.");
      return;
    }

    setIsLoadingUrl(true);
    setError(null);

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch image");

      const contentType = response.headers.get("content-type");
      if (!contentType?.startsWith("image/")) {
        throw new Error("URL does not point to an image");
      }

      const blob = await response.blob();
      if (blob.size > MAX_SIZE) {
        throw new Error("Image is too large (max 12MB)");
      }

      // Extract filename from URL
      const urlPath = new URL(url).pathname;
      const filename =
        urlPath.split("/").pop() || "image-from-url.png";

      const file = new File([blob], filename, { type: blob.type });
      handleFile(file);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load image from URL";
      setError(msg + ". Try downloading the image and uploading it directly.");
    } finally {
      setIsLoadingUrl(false);
    }
  };

  if (compact) {
    return (
      <div
        className={cn(
          "group relative cursor-pointer rounded-xl border-2 border-dashed border-border p-6 text-center transition-all hover:border-primary/50 hover:bg-primary/5",
          isDragging && "border-primary bg-primary/10 scale-[1.01]",
          className
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
          className="hidden"
        />
        <Upload className="mx-auto h-6 w-6 text-muted-foreground transition-colors group-hover:text-primary" />
        <p className="mt-2 text-sm font-medium">
          Drop image or click to upload
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          PNG, JPEG, WebP up to 12MB
        </p>
      </div>
    );
  }

  return (
    <div className={cn("w-full max-w-2xl mx-auto", className)}>
      <div
        className={cn(
          "group relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300",
          isDragging
            ? "border-primary bg-primary/10 scale-[1.01] shadow-lg shadow-primary/20"
            : "border-border hover:border-primary/40 hover:shadow-md hover:shadow-primary/5",
          error && "border-destructive/50"
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {/* Animated gradient border on drag */}
        {isDragging && (
          <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-20">
            <div className="upload-border absolute inset-0 rounded-2xl" />
          </div>
        )}

        <div className="relative flex flex-col items-center px-6 py-14 sm:px-12 sm:py-20">
          {/* Icon */}
          <div
            className={cn(
              "relative mb-6 flex h-20 w-20 items-center justify-center rounded-2xl transition-all duration-300",
              isDragging
                ? "bg-primary/20 scale-110"
                : "bg-primary/10 group-hover:bg-primary/15"
            )}
          >
            <FileImage
              className={cn(
                "h-9 w-9 transition-all duration-300",
                isDragging
                  ? "text-primary scale-110"
                  : "text-primary/70 group-hover:text-primary"
              )}
            />
            {isDragging && (
              <div className="absolute inset-0 animate-ping rounded-2xl bg-primary/20" />
            )}
          </div>

          {/* Text */}
          <h3 className="font-display text-xl font-bold sm:text-2xl">
            {isDragging ? "Drop your image here" : "Upload an Image"}
          </h3>
          <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
            {isDragging
              ? "Release to start removing the background"
              : "Drag and drop your image, or use one of the options below"}
          </p>

          {/* Upload button */}
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="h-11 gap-2 px-8 text-sm font-semibold shadow-md shadow-primary/25 transition-all hover:shadow-lg hover:shadow-primary/30"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Upload Image
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                // Reset input so same file can be re-selected
                e.target.value = "";
              }}
              className="hidden"
            />
          </div>

          {/* Secondary options */}
          <div className="mt-6 flex items-center gap-4 text-xs text-muted-foreground">
            <button
              onClick={() => {
                setUrlMode(!urlMode);
                setError(null);
              }}
              className="flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Link2 className="h-3.5 w-3.5" />
              Paste URL
            </button>
            <span className="text-border">|</span>
            <button
              onClick={() => {
                toast.info("Press Ctrl+V (or Cmd+V) to paste an image from your clipboard", { duration: 3000 });
              }}
              className="flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Clipboard className="h-3.5 w-3.5" />
              Paste from Clipboard
            </button>
          </div>

          {/* URL input */}
          {urlMode && (
            <div className="mt-4 flex w-full max-w-md animate-fade-up gap-2">
              <input
                type="url"
                value={urlValue}
                onChange={(e) => {
                  setUrlValue(e.target.value);
                  setError(null);
                }}
                placeholder="https://example.com/image.jpg"
                className="h-8 flex-1 rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
                onKeyDown={(e) => e.key === "Enter" && handleUrlSubmit()}
                disabled={isLoadingUrl}
              />
              <Button
                size="lg"
                onClick={handleUrlSubmit}
                disabled={isLoadingUrl}
              >
                {isLoadingUrl ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Go"
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setUrlMode(false);
                  setUrlValue("");
                  setError(null);
                }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          {/* File info */}
          <p className="mt-6 text-xs text-muted-foreground/60">
            Supports PNG, JPEG, WebP, BMP &middot; Max 12MB &middot; Ctrl+V to
            paste
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-3 flex items-center gap-2 animate-fade-up rounded-lg bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
