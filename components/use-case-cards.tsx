"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

interface UseCase {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
  gradient: string;
}

interface UseCaseCardsProps {
  useCases: UseCase[];
  className?: string;
}

export function UseCaseCards({ useCases, className }: UseCaseCardsProps) {
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
        className
      )}
    >
      {useCases.map((uc, i) => (
        <Link
          key={i}
          href={uc.href}
          className={cn(
            "group relative overflow-hidden rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1",
            "animate-fade-up opacity-0"
          )}
          style={{ animationDelay: `${i * 100}ms`, animationFillMode: "forwards" }}
        >
          {/* Background gradient */}
          <div
            className={cn(
              "absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100",
              uc.gradient
            )}
          />

          <div className="relative">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/20">
              <uc.icon className="h-6 w-6 text-primary" />
            </div>

            <h3 className="font-display text-base font-semibold">
              {uc.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {uc.description}
            </p>

            <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-all group-hover:opacity-100">
              Learn more
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
