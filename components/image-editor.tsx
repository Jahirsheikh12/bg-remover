"use client";
/* eslint-disable @next/next/no-img-element */

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Move,
  Paintbrush,
  Eraser,
  Undo2,
  Redo2,
  Maximize2,
  GripVertical,
  Eye,
  EyeOff,
  Layers,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { BrushStroke, Transform } from "@/lib/canvas-engine";

export type EditorTool = "move" | "brush" | "eraser";

interface ImageEditorProps {
  originalSrc: string | null;
  background: string;
  transform: Transform;
  onTransformChange: (t: Transform) => void;
  showOriginal: boolean;
  onToggleOriginal: () => void;
  /** The rendered composite canvas for display */
  compositeCanvas: HTMLCanvasElement | null;
  /** Callback when user makes a brush stroke */
  onBrushStroke: (stroke: BrushStroke) => void;
  /** Undo/Redo */
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  className?: string;
}

const tools: {
  value: EditorTool;
  icon: React.ElementType;
  label: string;
  shortcut: string;
}[] = [
  { value: "move", icon: Move, label: "Move & Pan", shortcut: "V" },
  { value: "brush", icon: Paintbrush, label: "Restore Subject (Add)", shortcut: "B" },
  { value: "eraser", icon: Eraser, label: "Erase Subject (Remove)", shortcut: "E" },
];

export function ImageEditor({
  originalSrc,
  background,
  transform,
  onTransformChange,
  showOriginal,
  onToggleOriginal,
  compositeCanvas,
  onBrushStroke,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  className,
}: ImageEditorProps) {
  const [activeTool, setActiveTool] = React.useState<EditorTool>("move");
  const [brushSize, setBrushSize] = React.useState(20);
  const [comparisonMode, setComparisonMode] = React.useState(false);
  const [comparisonPos, setComparisonPos] = React.useState(50);

  // Brush drawing state
  const canvasContainerRef = React.useRef<HTMLDivElement>(null);
  const displayCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const isDrawing = React.useRef(false);
  const currentStrokePoints = React.useRef<{ x: number; y: number }[]>([]);

  // Zoom convenience
  const zoom = Math.round(transform.zoom * 100);
  const setZoom = (pct: number) => {
    onTransformChange({ ...transform, zoom: pct / 100 });
  };

  // Draw composite to display canvas
  React.useEffect(() => {
    const displayCanvas = displayCanvasRef.current;
    if (!displayCanvas || !compositeCanvas) return;

    const container = canvasContainerRef.current;
    if (!container) return;

    // Size display canvas to fit container
    const containerRect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    displayCanvas.width = containerRect.width * dpr;
    displayCanvas.height = containerRect.height * dpr;
    displayCanvas.style.width = `${containerRect.width}px`;
    displayCanvas.style.height = `${containerRect.height}px`;

    const ctx = displayCanvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, containerRect.width, containerRect.height);

    // Draw checkerboard if transparent
    if (background === "transparent" && !showOriginal) {
      drawCheckerboard(ctx, containerRect.width, containerRect.height);
    }

    // Fit the composite image within the container
    const scale =
      Math.min(
        containerRect.width / compositeCanvas.width,
        containerRect.height / compositeCanvas.height
      ) * 0.85 * transform.zoom;

    const drawW = compositeCanvas.width * scale;
    const drawH = compositeCanvas.height * scale;
    const drawX = (containerRect.width - drawW) / 2 + transform.panX;
    const drawY = (containerRect.height - drawH) / 2 + transform.panY;

    ctx.drawImage(compositeCanvas, drawX, drawY, drawW, drawH);
  }, [compositeCanvas, background, showOriginal, transform]);

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key.toLowerCase()) {
        case "v":
          setActiveTool("move");
          break;
        case "b":
          setActiveTool("brush");
          break;
        case "e":
          setActiveTool("eraser");
          break;
        case "=":
        case "+":
          e.preventDefault();
          setZoom(Math.min(zoom + 10, 300));
          break;
        case "-":
          e.preventDefault();
          setZoom(Math.max(zoom - 10, 25));
          break;
        case "0":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            setZoom(100);
          }
          break;
        case "z":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            if (e.shiftKey) onRedo();
            else onUndo();
          }
          break;
        case "[":
          setBrushSize((s) => Math.max(s - 5, 1));
          break;
        case "]":
          setBrushSize((s) => Math.min(s + 5, 100));
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, transform]);

  // ── Brush/Eraser drawing ────────────────────────────────────────────────
  const getImageCoords = (clientX: number, clientY: number): { x: number; y: number } | null => {
    if (!canvasContainerRef.current || !compositeCanvas) return null;
    const rect = canvasContainerRef.current.getBoundingClientRect();

    const containerW = rect.width;
    const containerH = rect.height;
    const scale =
      Math.min(containerW / compositeCanvas.width, containerH / compositeCanvas.height) *
      0.85 *
      transform.zoom;

    const drawW = compositeCanvas.width * scale;
    const drawH = compositeCanvas.height * scale;
    const drawX = (containerW - drawW) / 2 + transform.panX;
    const drawY = (containerH - drawH) / 2 + transform.panY;

    const px = clientX - rect.left;
    const py = clientY - rect.top;

    // Normalize to 0-1 range relative to the image
    const nx = (px - drawX) / drawW;
    const ny = (py - drawY) / drawH;

    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    return { x: nx, y: ny };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (activeTool === "move") return; // move uses pan
    if (activeTool !== "brush" && activeTool !== "eraser") return;

    isDrawing.current = true;
    currentStrokePoints.current = [];
    const coord = getImageCoords(e.clientX, e.clientY);
    if (coord) currentStrokePoints.current.push(coord);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawing.current) return;
    const coord = getImageCoords(e.clientX, e.clientY);
    if (coord) currentStrokePoints.current.push(coord);

    // Draw brush cursor feedback
    showBrushCursor(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;

    if (currentStrokePoints.current.length > 0) {
      onBrushStroke({
        points: [...currentStrokePoints.current],
        radius: brushSize,
        mode: activeTool === "brush" ? "add" : "erase",
      });
    }
    currentStrokePoints.current = [];
  };

  // Pan handling for move tool
  const isPanning = React.useRef(false);
  const panStart = React.useRef({ x: 0, y: 0 });

  const handlePanDown = (e: React.PointerEvent) => {
    if (activeTool !== "move") return;
    isPanning.current = true;
    panStart.current = { x: e.clientX - transform.panX, y: e.clientY - transform.panY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePanMove = (e: React.PointerEvent) => {
    if (!isPanning.current) return;
    onTransformChange({
      ...transform,
      panX: e.clientX - panStart.current.x,
      panY: e.clientY - panStart.current.y,
    });
  };

  const handlePanUp = () => {
    isPanning.current = false;
  };

  // Comparison mode
  const handleComparisonMove = (e: React.MouseEvent) => {
    if (!comparisonMode || !canvasContainerRef.current) return;
    const rect = canvasContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setComparisonPos((x / rect.width) * 100);
  };

  // Brush cursor
  const [brushCursor, setBrushCursor] = React.useState<{
    x: number;
    y: number;
    visible: boolean;
  }>({ x: 0, y: 0, visible: false });

  const showBrushCursor = (clientX: number, clientY: number) => {
    if (!canvasContainerRef.current) return;
    const rect = canvasContainerRef.current.getBoundingClientRect();
    setBrushCursor({
      x: clientX - rect.left,
      y: clientY - rect.top,
      visible: true,
    });
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div className={cn("flex flex-col", className)}>
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-border bg-card/50 px-3 py-1.5">
          <div className="flex items-center gap-1">
            {tools.map((tool) => (
              <Tooltip key={tool.value}>
                <TooltipTrigger asChild>
                  <Button
                    variant={activeTool === tool.value ? "secondary" : "ghost"}
                    size="icon-sm"
                    onClick={() => setActiveTool(tool.value)}
                    aria-label={tool.label}
                  >
                    <tool.icon className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {tool.label}
                  <kbd className="ml-2 rounded border border-border bg-muted px-1 text-[10px]">
                    {tool.shortcut}
                  </kbd>
                </TooltipContent>
              </Tooltip>
            ))}

            <div className="mx-1.5 h-4 w-px bg-border" />

            {(activeTool === "brush" || activeTool === "eraser") && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Size:</span>
                <Slider
                  value={[brushSize]}
                  onValueChange={([v]) => setBrushSize(v)}
                  min={1}
                  max={100}
                  step={1}
                  className="w-24"
                />
                <span className="w-6 text-xs tabular-nums text-muted-foreground">
                  {brushSize}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onUndo}
                  disabled={!canUndo}
                  aria-label="Undo"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Undo
                <kbd className="ml-1 rounded border border-border bg-muted px-1 text-[10px]">
                  Ctrl+Z
                </kbd>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onRedo}
                  disabled={!canRedo}
                  aria-label="Redo"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Redo
                <kbd className="ml-1 rounded border border-border bg-muted px-1 text-[10px]">
                  Ctrl+Shift+Z
                </kbd>
              </TooltipContent>
            </Tooltip>

            <div className="mx-1.5 h-4 w-px bg-border" />

            {/* Rotate / Flip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    onTransformChange({ ...transform, rotation: transform.rotation - 90 })
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Rotate Left</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    onTransformChange({ ...transform, rotation: transform.rotation + 90 })
                  }
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Rotate Right</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    onTransformChange({ ...transform, flipH: !transform.flipH })
                  }
                >
                  <FlipHorizontal className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Flip Horizontal</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    onTransformChange({ ...transform, flipV: !transform.flipV })
                  }
                >
                  <FlipVertical className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Flip Vertical</TooltipContent>
            </Tooltip>

            <div className="mx-1.5 h-4 w-px bg-border" />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={comparisonMode ? "secondary" : "ghost"}
                  size="icon-sm"
                  onClick={() => setComparisonMode(!comparisonMode)}
                >
                  <Layers className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Side-by-Side Compare</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={onToggleOriginal}>
                  {showOriginal ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {showOriginal ? "Show Processed" : "Show Original"}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Canvas area */}
        <div
          ref={canvasContainerRef}
          className={cn(
            "relative flex-1 overflow-hidden",
            activeTool === "move" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
          )}
          onPointerDown={(e) => {
            if (activeTool === "move") handlePanDown(e);
            else handlePointerDown(e);
          }}
          onPointerMove={(e) => {
            if (activeTool === "move") handlePanMove(e);
            else {
              handlePointerMove(e);
              if (!isDrawing.current && (activeTool === "brush" || activeTool === "eraser")) {
                showBrushCursor(e.clientX, e.clientY);
              }
            }
            handleComparisonMove(e);
          }}
          onPointerUp={() => {
            handlePanUp();
            handlePointerUp();
          }}
          onPointerLeave={() => {
            setBrushCursor((c) => ({ ...c, visible: false }));
          }}
          onMouseEnter={() => {
            if (activeTool === "brush" || activeTool === "eraser") {
              setBrushCursor((c) => ({ ...c, visible: true }));
            }
          }}
        >
          {showOriginal && originalSrc ? (
            <div className="flex h-full items-center justify-center bg-muted/30">
              <img
                src={originalSrc}
                alt="Original"
                className="max-h-full max-w-full object-contain"
                style={{
                  transform: `scale(${transform.zoom}) rotate(${transform.rotation}deg) scaleX(${transform.flipH ? -1 : 1}) scaleY(${transform.flipV ? -1 : 1})`,
                  transition: "transform 0.2s ease",
                }}
                draggable={false}
              />
            </div>
          ) : comparisonMode && originalSrc && compositeCanvas ? (
            <div className="relative h-full">
              <canvas
                ref={displayCanvasRef}
                className="absolute inset-0 h-full w-full"
              />
              <div
                className="absolute inset-0 flex items-center justify-center overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - comparisonPos}% 0 0)` }}
              >
                <img
                  src={originalSrc}
                  alt="Original"
                  className="max-h-full max-w-full object-contain"
                  style={{
                    transform: `scale(${transform.zoom * 0.85})`,
                  }}
                  draggable={false}
                />
              </div>
              <div
                className="absolute top-0 bottom-0 z-10 w-0.5 bg-white/80"
                style={{ left: `${comparisonPos}%` }}
              >
                <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg">
                  <GripVertical className="h-3.5 w-3.5 text-zinc-600" />
                </div>
              </div>
              <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
                Original
              </div>
              <div className="pointer-events-none absolute top-3 right-3 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
                Processed
              </div>
            </div>
          ) : (
            <div className="relative h-full bg-muted/10">
              <canvas
                ref={displayCanvasRef}
                className="absolute inset-0 h-full w-full"
              />
            </div>
          )}

          {/* Brush cursor overlay */}
          {brushCursor.visible && (activeTool === "brush" || activeTool === "eraser") && (
            <div
              className="pointer-events-none absolute rounded-full border-2"
              style={{
                width: brushSize * 2,
                height: brushSize * 2,
                left: brushCursor.x - brushSize,
                top: brushCursor.y - brushSize,
                borderColor:
                  activeTool === "brush"
                    ? "rgba(34,197,94,0.7)"
                    : "rgba(239,68,68,0.7)",
                backgroundColor:
                  activeTool === "brush"
                    ? "rgba(34,197,94,0.1)"
                    : "rgba(239,68,68,0.1)",
              }}
            />
          )}

          {/* Zoom indicator */}
          {compositeCanvas && (
            <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs text-white backdrop-blur-sm">
              {zoom}%
            </div>
          )}
        </div>

        {/* Bottom zoom bar */}
        <div className="flex items-center gap-2 border-t border-border bg-card/50 px-3 py-1.5">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setZoom(Math.max(zoom - 10, 25))}
          >
            <ZoomOut className="h-3 w-3" />
          </Button>
          <Slider
            value={[zoom]}
            onValueChange={([v]) => setZoom(v)}
            min={25}
            max={300}
            step={5}
            className="w-32"
          />
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setZoom(Math.min(zoom + 10, 300))}
          >
            <ZoomIn className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => {
              onTransformChange({ ...transform, zoom: 1, panX: 0, panY: 0 });
            }}
          >
            <Maximize2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </TooltipProvider>
  );
}

function drawCheckerboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  const size = 12;
  const light = "#e5e5e5";
  const dark = "#cccccc";

  // Check for dark mode
  if (typeof window !== "undefined") {
    const isDark = document.documentElement.classList.contains("dark");
    if (isDark) {
      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(0, 0, w, h);
      const lightD = "#2a2a2a";
      const darkD = "#222222";
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          ctx.fillStyle = (x / size + y / size) % 2 === 0 ? lightD : darkD;
          ctx.fillRect(x, y, size, size);
        }
      }
      return;
    }
  }

  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      ctx.fillStyle = (x / size + y / size) % 2 === 0 ? light : dark;
      ctx.fillRect(x, y, size, size);
    }
  }
}
