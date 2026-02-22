"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Palette,
  ImageIcon,
  Droplets,
  Check,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

const solidColors = [
  "transparent",
  "#ffffff",
  "#000000",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#f43f5e",
  "#64748b",
  "#1e293b",
  "#fef3c7",
  "#d1fae5",
  "#dbeafe",
  "#ede9fe",
];

const gradients = [
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
  "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
  "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
  "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
  "linear-gradient(135deg, #0c0c0c 0%, #1a1a2e 100%)",
];

const photoBackgrounds = [
  { label: "Office", color: "#e2e8f0" },
  { label: "Studio", color: "#f1f5f9" },
  { label: "Nature", color: "#bbf7d0" },
  { label: "Sky", color: "#bae6fd" },
  { label: "Sunset", color: "#fed7aa" },
  { label: "Night", color: "#1e293b" },
];

interface BackgroundPickerProps {
  selectedBackground: string;
  onBackgroundChange: (bg: string) => void;
  blurAmount: number;
  onBlurChange: (val: number) => void;
  className?: string;
}

export function BackgroundPicker({
  selectedBackground,
  onBackgroundChange,
  blurAmount,
  onBlurChange,
  className,
}: BackgroundPickerProps) {
  const bgUploadRef = React.useRef<HTMLInputElement>(null);

  const handleCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error("Image must be under 12MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      onBackgroundChange(dataUrl);
      toast.success("Custom background applied!");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div className={cn("space-y-4", className)}>
      <h3 className="text-sm font-semibold">Background</h3>

      <Tabs defaultValue="color" className="w-full">
        <TabsList className="w-full">
          <TabsTrigger value="color" className="flex-1 gap-1.5">
            <Palette className="h-3 w-3" />
            Color
          </TabsTrigger>
          <TabsTrigger value="gradient" className="flex-1 gap-1.5">
            <Droplets className="h-3 w-3" />
            Gradient
          </TabsTrigger>
          <TabsTrigger value="photo" className="flex-1 gap-1.5">
            <ImageIcon className="h-3 w-3" />
            Photo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="color" className="mt-3">
          <div className="grid grid-cols-6 gap-2">
            {solidColors.map((color) => (
              <button
                key={color}
                onClick={() => onBackgroundChange(color)}
                className={cn(
                  "group relative h-8 w-full rounded-lg border transition-all hover:scale-105",
                  selectedBackground === color
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-primary/50",
                  color === "transparent" && "checkerboard"
                )}
                style={
                  color !== "transparent"
                    ? { backgroundColor: color }
                    : undefined
                }
                aria-label={
                  color === "transparent" ? "Transparent" : `Color ${color}`
                }
              >
                {selectedBackground === color && (
                  <Check
                    className={cn(
                      "absolute inset-0 m-auto h-3.5 w-3.5",
                      color === "#000000" || color === "#1e293b"
                        ? "text-white"
                        : "text-zinc-800"
                    )}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <label className="text-xs text-muted-foreground">Custom color</label>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={
                  selectedBackground.startsWith("#")
                    ? selectedBackground
                    : "#ffffff"
                }
                onChange={(e) => onBackgroundChange(e.target.value)}
                className="h-8 w-8 cursor-pointer rounded-md border border-border"
              />
              <input
                type="text"
                value={selectedBackground}
                onChange={(e) => onBackgroundChange(e.target.value)}
                placeholder="#hex or color name"
                className="h-8 flex-1 rounded-md border border-border bg-background px-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="gradient" className="mt-3">
          <div className="grid grid-cols-3 gap-2">
            {gradients.map((grad, i) => (
              <button
                key={i}
                onClick={() => onBackgroundChange(grad)}
                className={cn(
                  "h-16 w-full rounded-lg border transition-all hover:scale-105",
                  selectedBackground === grad
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-primary/50"
                )}
                style={{ background: grad }}
                aria-label={`Gradient ${i + 1}`}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="photo" className="mt-3">
          <div className="grid grid-cols-3 gap-2">
            {photoBackgrounds.map((bg) => (
              <button
                key={bg.label}
                onClick={() => onBackgroundChange(bg.color)}
                className={cn(
                  "flex h-16 flex-col items-center justify-center rounded-lg border text-xs font-medium transition-all hover:scale-105",
                  selectedBackground === bg.color
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-primary/50"
                )}
                style={{ backgroundColor: bg.color }}
              >
                <span
                  className={cn(
                    bg.color === "#1e293b" ? "text-white" : "text-zinc-700"
                  )}
                >
                  {bg.label}
                </span>
              </button>
            ))}
          </div>

          <input
            ref={bgUploadRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleCustomBgUpload}
            className="hidden"
          />
          <Button
            variant="outline"
            size="lg"
            className="mt-3 w-full gap-2"
            onClick={() => bgUploadRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Custom Background
          </Button>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium">Blur Original Background</label>
              <span className="text-xs text-muted-foreground">{blurAmount}px</span>
            </div>
            <Slider
              value={[blurAmount]}
              onValueChange={([val]) => onBlurChange(val)}
              max={30}
              step={1}
              className="mt-2"
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
