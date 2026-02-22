"use client";

import * as React from "react";
import { UploadZone } from "@/components/upload-zone";
import { HomepageResult } from "@/components/homepage-result";
import { StatsCounter } from "@/components/stats-counter";
import { FAQAccordion } from "@/components/faq-accordion";
import { TestimonialCarousel } from "@/components/testimonial-carousel";
import { UseCaseCards } from "@/components/use-case-cards";
import { Button } from "@/components/ui/button";
import {
  Zap,
  Shield,
  Sparkles,
  Clock,
  Code2,
  Layers,
  ArrowRight,
  UserCircle,
  ShoppingBag,
  Car,
  Megaphone,
  Share2,
  Palette,
  Check,
  Play,
} from "lucide-react";
import Link from "next/link";

const stats = [
  { value: 32, suffix: "M+", label: "Images Processed" },
  { value: 150, suffix: "K+", label: "Happy Users" },
  { value: 99, suffix: "%", label: "Accuracy Rate" },
  { value: 5, suffix: "s", label: "Average Speed" },
];

const features = [
  {
    icon: Zap,
    title: "Lightning Fast",
    description:
      "Remove backgrounds in under 5 seconds. Our AI processes images instantly with no waiting.",
  },
  {
    icon: Sparkles,
    title: "Pixel Perfect",
    description:
      "Advanced edge detection handles fine details like hair, fur, and transparent objects flawlessly.",
  },
  {
    icon: Shield,
    title: "Privacy First",
    description:
      "Your images are processed securely and automatically deleted. We never store or share your data.",
  },
  {
    icon: Layers,
    title: "Smart Backgrounds",
    description:
      "Replace with solid colors, gradients, custom images, or keep it transparent for full flexibility.",
  },
  {
    icon: Code2,
    title: "Browser-First Workflow",
    description:
      "Everything runs through the ClearCut web app with account-based jobs, history, and secure downloads.",
  },
  {
    icon: Clock,
    title: "Fast Turnaround",
    description:
      "Server-side processing keeps your browser light and delivers polished cutouts in seconds.",
  },
];

const steps = [
  {
    step: "01",
    title: "Upload Your Image",
    description:
      "Drag & drop, paste from clipboard, or enter a URL. Supports PNG, JPEG, WebP and BMP formats.",
  },
  {
    step: "02",
    title: "AI Removes Background",
    description:
      "Our AI instantly detects the subject and removes the background with pixel-perfect precision.",
  },
  {
    step: "03",
    title: "Customize & Download",
    description:
      "Add a new background, fine-tune edges, and download in HD. Multiple formats available.",
  },
];

const useCases = [
  {
    title: "Profile Pictures",
    description:
      "Create professional headshots with clean backgrounds for LinkedIn, resumes, and social media.",
    icon: UserCircle,
    href: "/tools#profile",
    gradient: "bg-gradient-to-br from-blue-500/5 to-purple-500/5",
  },
  {
    title: "E-Commerce",
    description:
      "Product photos with pure white backgrounds. Perfect for Amazon, Shopify, and online stores.",
    icon: ShoppingBag,
    href: "/tools#ecommerce",
    gradient: "bg-gradient-to-br from-emerald-500/5 to-teal-500/5",
  },
  {
    title: "Car Dealership",
    description:
      "Remove messy backgrounds from vehicle photos. Showcase cars with clean, professional backdrops.",
    icon: Car,
    href: "/tools#automotive",
    gradient: "bg-gradient-to-br from-orange-500/5 to-red-500/5",
  },
  {
    title: "Marketing",
    description:
      "Create eye-catching marketing visuals, banners, and promotional materials in seconds.",
    icon: Megaphone,
    href: "/tools#marketing",
    gradient: "bg-gradient-to-br from-pink-500/5 to-rose-500/5",
  },
  {
    title: "Social Media",
    description:
      "Design engaging social content with transparent stickers, overlays, and custom backgrounds.",
    icon: Share2,
    href: "/tools#social",
    gradient: "bg-gradient-to-br from-violet-500/5 to-indigo-500/5",
  },
  {
    title: "Design & Creative",
    description:
      "Extract subjects for compositing, collages, and creative projects with pixel-perfect edges.",
    icon: Palette,
    href: "/tools#design",
    gradient: "bg-gradient-to-br from-amber-500/5 to-yellow-500/5",
  },
];

const testimonials = [
  {
    name: "Sarah Chen",
    role: "E-Commerce Manager",
    company: "StyleHub",
    content:
      "ClearCut has transformed our product photography workflow. We process hundreds of images daily and the quality is incredible. It handles even the trickiest edges like jewelry and transparent materials.",
    rating: 5,
    avatar: "SC",
  },
  {
    name: "Marcus Johnson",
    role: "Freelance Designer",
    company: "Self-employed",
    content:
      "I've tried every background removal tool out there. ClearCut is by far the most accurate. The edge detection on hair and fur is mind-blowing. Saves me hours of manual masking in Photoshop.",
    rating: 5,
    avatar: "MJ",
  },
  {
    name: "Emily Rodriguez",
    role: "Marketing Director",
    company: "GrowthLab",
    content:
      "Our team creates 50+ social media posts per week. ClearCut made background cleanup dramatically faster and keeps our visual style consistent.",
    rating: 5,
    avatar: "ER",
  },
  {
    name: "David Park",
    role: "Car Dealer",
    company: "AutoPrime",
    content:
      "We photograph 200+ vehicles monthly. ClearCut handles reflective surfaces and complex car shapes perfectly. Our listings look professional and consistent now.",
    rating: 4,
    avatar: "DP",
  },
];

const faqs = [
  {
    question: "How accurate is the background removal?",
    answer:
      "Our AI achieves 99%+ accuracy on most images. It excels at handling fine details like hair, fur, transparent objects, and complex edges. For the rare cases that need adjustment, our built-in editor lets you fine-tune the results.",
  },
  {
    question: "What image formats are supported?",
    answer:
      "We support PNG, JPEG, WebP, and BMP formats for upload. You can download results as PNG (with transparency), JPEG, or WebP. The maximum file size is 12MB, and we support images up to 25 megapixels.",
  },
  {
    question: "Is there a free plan?",
    answer:
      "Yes. The free plan includes 1 image per month at preview resolution (up to 0.25 megapixels). Upgrade for more monthly jobs and higher-resolution downloads.",
  },
  {
    question: "Do I need to install software?",
    answer:
      "No installation required. ClearCut runs in your browser and offloads heavy processing to secure servers, so you can upload, edit, and download directly on the web.",
  },
  {
    question: "Is my data secure?",
    answer:
      "Absolutely. All images are processed over encrypted connections and automatically deleted from our servers within 1 hour. We never use your images for training or share them with third parties.",
  },
  {
    question: "How long are files stored?",
    answer:
      "Uploaded and processed files are automatically deleted within 1 hour. Metadata is retained for usage tracking and billing history.",
  },
];

const trustedLogos = [
  "Shopify",
  "Amazon",
  "Etsy",
  "Adobe",
  "Canva",
  "Figma",
  "WordPress",
  "WooCommerce",
];

export default function HomePage() {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  return (
    <div className="relative">
      {/* ===== HERO SECTION ===== */}
      <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-28">
        {/* Background effects */}
        <div className="pointer-events-none absolute inset-0">
          <div className="dot-grid absolute inset-0 opacity-40" />
          <div className="absolute top-0 left-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[120px]" />
          <div className="absolute top-1/4 right-0 h-[400px] w-[400px] translate-x-1/2 rounded-full bg-primary/5 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Badge */}
          <div className="flex justify-center animate-fade-down">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-primary font-medium">AI-Powered Background Removal</span>
            </div>
          </div>

          {/* Heading */}
          <h1 className="mx-auto mt-8 max-w-4xl text-center font-display text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl animate-fade-up">
            Remove Image{" "}
            <span className="gradient-text">Backgrounds</span>
            <br />
            in Seconds
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg animate-fade-up delay-100">
            100% automatic. Pixel-perfect precision. Powered by advanced AI that
            handles hair, fur, and complex edges with surgical accuracy.
          </p>

          {/* CTA buttons - only show when no file is selected */}
          {!selectedFile && (
            <div className="mt-8 flex items-center justify-center gap-3 animate-fade-up delay-200">
              <Button size="lg" className="h-11 gap-2 px-6 text-sm font-semibold shadow-lg shadow-primary/25" asChild>
                <Link href="#upload">
                  <Sparkles className="h-4 w-4" />
                  Remove Background Free
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="h-11 gap-2 px-6 text-sm" asChild>
                <Link href="/tools">
                  <Play className="h-3.5 w-3.5" />
                  Explore Tools
                </Link>
              </Button>
            </div>
          )}

          {/* Upload Zone / Result */}
          <div id="upload" className="mt-16 animate-scale-in delay-300">
            {selectedFile ? (
              <HomepageResult
                file={selectedFile}
                onReset={() => setSelectedFile(null)}
              />
            ) : (
              <UploadZone onFileSelect={(file) => setSelectedFile(file)} />
            )}
          </div>

          {/* Trusted by */}
          <div className="mt-16 animate-fade-up delay-500">
            <p className="mb-6 text-center text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Trusted by teams at
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              {trustedLogos.map((logo) => (
                <span
                  key={logo}
                  className="text-sm font-semibold text-muted-foreground/50 transition-colors hover:text-muted-foreground"
                >
                  {logo}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS ===== */}
      <section className="border-y border-border bg-muted/30 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StatsCounter stats={stats} />
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              How It Works
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Three simple steps to a perfect result.
            </p>
          </div>

          <div className="mt-16 grid gap-8 sm:grid-cols-3">
            {steps.map((step, i) => (
              <div
                key={i}
                className="group relative rounded-2xl border border-border bg-card p-8 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
              >
                <span className="font-display text-5xl font-bold text-primary/15 transition-colors group-hover:text-primary/25">
                  {step.step}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
                {i < steps.length - 1 && (
                  <ArrowRight className="absolute -right-4 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-muted-foreground/30 sm:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section className="relative overflow-hidden border-y border-border bg-muted/30 py-24">
        <div className="pointer-events-none absolute inset-0">
          <div className="dot-grid absolute inset-0 opacity-30" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Why Choose ClearCut?
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Built for professionals who demand precision and speed.
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <div
                key={i}
                className="group rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== USE CASES ===== */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Built for Every Use Case
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              From product photos to creative design, ClearCut handles it all.
            </p>
          </div>

          <div className="mt-16">
            <UseCaseCards useCases={useCases} />
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="border-y border-border bg-muted/30 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Loved by Professionals
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              See what our users have to say about ClearCut.
            </p>
          </div>

          <div className="mt-12">
            <TestimonialCarousel testimonials={testimonials} />
          </div>
        </div>
      </section>

      {/* ===== PRICING TEASER ===== */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 p-10 text-center sm:p-16">
            <div className="pointer-events-none absolute inset-0">
              <div className="dot-grid absolute inset-0 opacity-20" />
            </div>
            <div className="relative">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Start Removing Backgrounds Today
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
                Free to start, with powerful Pro features for professionals.
                No credit card required.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {[
                  "1 free image/month",
                  "No watermarks",
                  "Instant processing",
                  "Web-based workflow",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-primary" />
                    {item}
                  </div>
                ))}
              </div>
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button
                  size="lg"
                  className="h-11 gap-2 px-8 text-sm font-semibold shadow-lg shadow-primary/25"
                  asChild
                >
                  <Link href="/pricing">View Pricing</Link>
                </Button>
                <Button variant="outline" size="lg" className="h-11 px-8 text-sm" asChild>
                  <Link href="#upload">Try It Free</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="border-t border-border bg-muted/30 py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Everything you need to know about ClearCut.
            </p>
          </div>

          <div className="mt-12">
            <FAQAccordion items={faqs} />
          </div>
        </div>
      </section>
    </div>
  );
}
