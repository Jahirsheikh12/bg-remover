"use client";

import { useState, useCallback } from "react";
import { useAction, useConvex } from "convex/react";
import { blobToDataURL, dataURLtoBlob, type RemovalProgress } from "@/lib/background-removal";
import { convexApi } from "@/lib/convex-api";

const POLL_INTERVAL_MS = 1500;
const MAX_POLL_ATTEMPTS = 120;

interface UseBackgroundRemovalReturn {
  /** The processed image as a data URL (PNG with transparency) */
  processedImage: string | null;
  /** The processed image as a Blob */
  processedBlob: Blob | null;
  /** Whether processing is in progress */
  isProcessing: boolean;
  /** Current progress */
  progress: RemovalProgress | null;
  /** Error if processing failed */
  error: string | null;
  /** Process an image - accepts File, Blob, or data URL */
  processImage: (source: File | Blob | string) => Promise<string | null>;
  /** Reset state */
  reset: () => void;
}

export function useBackgroundRemoval(): UseBackgroundRemovalReturn {
  const convex = useConvex();
  const getUploadUrl = useAction(convexApi.processing.getUploadUrl);
  const createJob = useAction(convexApi.processing.createJob);
  const getDownloadUrl = useAction(convexApi.processing.getDownloadUrl);

  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<RemovalProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sourceToFile = useCallback(async (source: File | Blob | string) => {
    if (source instanceof File) return source;
    if (source instanceof Blob) {
      return new File([source], `upload-${Date.now()}.png`, {
        type: source.type || "image/png",
      });
    }
    const blob = source.startsWith("data:")
      ? dataURLtoBlob(source)
      : await fetch(source).then((r) => r.blob());
    return new File([blob], `upload-${Date.now()}.png`, {
      type: blob.type || "image/png",
    });
  }, []);

  const processImage = useCallback(
    async (source: File | Blob | string): Promise<string | null> => {
      setIsProcessing(true);
      setError(null);
      setProcessedImage(null);
      setProcessedBlob(null);
      setProgress({ phase: "processing", progress: 5, message: "Preparing upload..." });

      try {
        const file = await sourceToFile(source);
        const contentType = file.type || "image/png";

        const uploadTicket = await getUploadUrl({
          filename: file.name,
          contentType,
        });

        setProgress({
          phase: "processing",
          progress: 20,
          message: "Uploading image...",
        });

        const uploadResponse = await fetch(uploadTicket.uploadUrl, {
          method: "PUT",
          headers: {
            "content-type": contentType,
          },
          body: file,
        });
        if (!uploadResponse.ok) {
          throw new Error("Upload failed. Please try another image.");
        }

        setProgress({
          phase: "processing",
          progress: 35,
          message: "Queueing background removal...",
        });

        const job = await createJob({
          uploadKey: uploadTicket.uploadKey,
          contentType,
          originalFilename: file.name,
        });

        let statusMessage = "Job queued...";
        for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
          const snapshot = await convex.query(convexApi.processing.getJob, {
            jobId: job.jobId,
          });

          if (snapshot.status === "queued") {
            statusMessage = "Job queued...";
            setProgress({ phase: "processing", progress: 45, message: statusMessage });
          } else if (snapshot.status === "dispatched") {
            statusMessage = "Worker assigned...";
            setProgress({ phase: "processing", progress: 55, message: statusMessage });
          } else if (snapshot.status === "processing") {
            statusMessage = "Removing background...";
            setProgress({ phase: "processing", progress: 75, message: statusMessage });
          } else if (snapshot.status === "succeeded") {
            setProgress({ phase: "processing", progress: 90, message: "Preparing download..." });
            const download = await getDownloadUrl({ jobId: job.jobId });
            const blob = await fetch(download.url).then((r) => r.blob());
            const dataUrl = await blobToDataURL(blob);
            setProcessedImage(dataUrl);
            setProcessedBlob(blob);
            setProgress({ phase: "done", progress: 100, message: "Done!" });
            setIsProcessing(false);
            return dataUrl;
          } else if (snapshot.status === "failed") {
            throw new Error(snapshot.error || "Processing failed on the worker.");
          } else if (snapshot.status === "expired") {
            throw new Error("Result expired. Please process the image again.");
          }

          await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        }

        throw new Error("Processing timeout. Please try again.");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to process image";
        setError(message);
        setIsProcessing(false);
        setProgress(null);
        return null;
      }
    },
    [convex, createJob, getDownloadUrl, getUploadUrl, sourceToFile]
  );

  const reset = useCallback(() => {
    setProcessedImage(null);
    setProcessedBlob(null);
    setIsProcessing(false);
    setProgress(null);
    setError(null);
  }, []);

  return {
    processedImage,
    processedBlob,
    isProcessing,
    progress,
    error,
    processImage,
    reset,
  };
}
