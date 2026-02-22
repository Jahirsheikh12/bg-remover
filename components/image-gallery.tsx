"use client";
/* eslint-disable @next/next/no-img-element */

import * as React from "react";
import { cn } from "@/lib/utils";
import { BeforeAfterSlider } from "./before-after-slider";

interface GalleryItem {
  before: string;
  after: string;
  label: string;
}

interface ImageGalleryProps {
  items: GalleryItem[];
  className?: string;
}

export function ImageGallery({ items, className }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  return (
    <div className={cn("space-y-6", className)}>
      {/* Main display */}
      <BeforeAfterSlider
        beforeSrc={items[activeIndex].before}
        afterSrc={items[activeIndex].after}
        className="mx-auto max-w-3xl"
      />

      {/* Thumbnail strip */}
      <div className="flex justify-center gap-3">
        {items.map((item, i) => (
          <button
            key={i}
            onClick={() => setActiveIndex(i)}
            className={cn(
              "group relative overflow-hidden rounded-lg transition-all duration-300",
              i === activeIndex
                ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                : "opacity-60 hover:opacity-100"
            )}
          >
            <div className="h-16 w-24 sm:h-20 sm:w-28">
              <img
                src={item.before}
                alt={item.label}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-3">
              <span className="text-[10px] font-medium text-white">
                {item.label}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
