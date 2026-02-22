"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Scissors, Download, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RemovalProgress } from "@/lib/background-removal";

interface ProcessingOverlayProps {
  isProcessing: boolean;
  progress: RemovalProgress | null;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

export function ProcessingOverlay({
  isProcessing,
  progress,
  error,
  onRetry,
  className,
}: ProcessingOverlayProps) {
  if (!isProcessing && !error) return null;

  const progressPercent = progress?.progress ?? 0;
  const isDownloading = progress?.phase === "downloading";

  return (
    <div
      className={cn(
        "absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-md animate-fade-in",
        className
      )}
    >
      {error ? (
        <>
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 ring-2 ring-destructive/30">
            <AlertCircle className="h-7 w-7 text-destructive" />
          </div>
          <p className="mt-4 font-display text-lg font-semibold">
            Processing Failed
          </p>
          <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
            {error}
          </p>
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 gap-1.5"
              onClick={onRetry}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </Button>
          )}
        </>
      ) : (
        <>
          {/* Spinning icon */}
          <div className="relative mb-6">
            <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/30">
              {isDownloading ? (
                <Download className="h-8 w-8 text-primary animate-bounce" />
              ) : (
                <Scissors className="h-8 w-8 animate-spin-slow text-primary" />
              )}
            </div>
          </div>

          {/* Stage text */}
          <p className="font-display text-lg font-semibold">
            {progress?.message || "Starting..."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isDownloading
              ? "First time setup — downloading AI model (~30MB)"
              : "Analyzing your image with AI precision"}
          </p>

          {/* Progress bar */}
          <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${Math.max(progressPercent, 3)}%` }}
            />
          </div>

          <p className="mt-2 text-xs tabular-nums text-muted-foreground">
            {progressPercent}%
          </p>
        </>
      )}
    </div>
  );
}
