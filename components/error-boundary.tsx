"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error boundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center px-4 py-12">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <h2 className="font-display text-lg font-bold">
            {this.props.fallbackTitle || "Something went wrong"}
          </h2>
          <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
            {this.state.error?.message || "An unexpected error occurred. Please try again."}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </Button>
            <Button variant="ghost" className="gap-1.5" asChild>
              <Link href="/">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
