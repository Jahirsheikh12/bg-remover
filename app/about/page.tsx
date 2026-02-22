"use client";

import { StatsCounter } from "@/components/stats-counter";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Target,
  Heart,
  Lightbulb,
  Shield,
  Globe,
  ArrowRight,
  Mail,
  MapPin,
  Twitter,
  Github,
  Linkedin,
} from "lucide-react";
import Link from "next/link";

const stats = [
  { value: 32, suffix: "M+", label: "Images Processed" },
  { value: 150, suffix: "K+", label: "Users Worldwide" },
  { value: 45, suffix: "+", label: "Countries Served" },
  { value: 99, suffix: ".7%", label: "Uptime SLA" },
];

const values = [
  {
    icon: Target,
    title: "Precision",
    description:
      "We obsess over pixel-perfect results. Every edge, every strand of hair, every transparent surface matters.",
  },
  {
    icon: Heart,
    title: "Simplicity",
    description:
      "Powerful technology shouldn't be complicated. We make professional-grade tools accessible to everyone.",
  },
  {
    icon: Shield,
    title: "Privacy",
    description:
      "Your images are yours. We process them securely, never store them, and never use them for training.",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description:
      "We continuously push the boundaries of what AI can do with image processing and edge detection.",
  },
];

const team = [
  { name: "Alex Rivera", role: "CEO & Co-founder", avatar: "AR" },
  { name: "Sam Chen", role: "CTO & Co-founder", avatar: "SC" },
  { name: "Jordan Park", role: "Head of AI", avatar: "JP" },
  { name: "Maya Singh", role: "Head of Product", avatar: "MS" },
  { name: "Leo Zhang", role: "Lead Engineer", avatar: "LZ" },
  { name: "Ava Williams", role: "Head of Design", avatar: "AW" },
];

const milestones = [
  { year: "2021", event: "Founded with a mission to democratize image editing" },
  { year: "2022", event: "Launched the web product and processed 1M images in the first month" },
  { year: "2023", event: "Reached 10M images processed, launched Pro plan" },
  { year: "2024", event: "50M+ images processed, launched Enterprise tier" },
  { year: "2025", event: "Introduced next-gen AI model with 99%+ accuracy" },
];

export default function AboutPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="text-primary font-medium">Our Story</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Making Professional Image Editing{" "}
            <span className="gradient-text">Accessible to Everyone</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            ClearCut was born from a simple frustration: removing image
            backgrounds shouldn&apos;t require expensive software or hours of
            manual work. We built an AI that does it in seconds, with precision
            that rivals professional designers.
          </p>
        </div>

        {/* Stats */}
        <div className="mt-16 rounded-2xl border border-border bg-muted/30 p-10">
          <StatsCounter stats={stats} />
        </div>

        {/* Mission */}
        <section className="mt-24">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Our Mission
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                We believe everyone should have access to professional-grade image
                editing tools. Whether you&apos;re an e-commerce seller
                photographing products on your kitchen table, a student creating a
                presentation, or an enterprise processing millions of images
                &mdash; ClearCut delivers the same pixel-perfect results.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Our AI is trained on millions of diverse images to handle every
                edge case: fine hair, transparent objects, complex patterns, and
                challenging lighting conditions. We&apos;re constantly improving
                our models to push the boundaries of what&apos;s possible.
              </p>
            </div>
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 p-10">
              <div className="dot-grid absolute inset-0 opacity-30" />
              <div className="relative space-y-4 text-center">
                <Globe className="mx-auto h-12 w-12 text-primary/50" />
                <p className="font-display text-lg font-bold">
                  Serving users in 45+ countries
                </p>
                <p className="text-sm text-muted-foreground">
                  From solo creators to Fortune 500 companies
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="mt-24">
          <h2 className="text-center font-display text-2xl font-bold sm:text-3xl">
            Our Values
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <div
                key={v.title}
                className="group rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <v.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold">
                  {v.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {v.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Team */}
        <section className="mt-24">
          <h2 className="text-center font-display text-2xl font-bold sm:text-3xl">
            Meet the Team
          </h2>
          <p className="mt-3 text-center text-sm text-muted-foreground">
            A passionate team of engineers, designers, and AI researchers.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => (
              <div
                key={member.name}
                className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-md"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-lg font-bold text-primary transition-colors group-hover:bg-primary/20">
                  {member.avatar}
                </div>
                <div>
                  <p className="font-semibold">{member.name}</p>
                  <p className="text-xs text-muted-foreground">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Timeline */}
        <section className="mt-24">
          <h2 className="text-center font-display text-2xl font-bold sm:text-3xl">
            Our Journey
          </h2>
          <div className="relative mt-10 mx-auto max-w-2xl">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border sm:left-1/2" />
            <div className="space-y-8">
              {milestones.map((m, i) => (
                <div
                  key={m.year}
                  className={`relative flex items-start gap-6 sm:gap-0 ${
                    i % 2 === 0
                      ? "sm:flex-row"
                      : "sm:flex-row-reverse"
                  }`}
                >
                  <div className={`hidden sm:block sm:w-1/2 ${i % 2 === 0 ? "sm:pr-10 sm:text-right" : "sm:pl-10"}`}>
                    <span className="font-display text-lg font-bold text-primary">
                      {m.year}
                    </span>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {m.event}
                    </p>
                  </div>
                  <div className="absolute left-4 -translate-x-1/2 sm:left-1/2">
                    <div className="h-3 w-3 rounded-full border-2 border-primary bg-background" />
                  </div>
                  <div className="pl-10 sm:hidden">
                    <span className="font-display text-lg font-bold text-primary">
                      {m.year}
                    </span>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {m.event}
                    </p>
                  </div>
                  <div className={`hidden sm:block sm:w-1/2 ${i % 2 === 0 ? "sm:pl-10" : "sm:pr-10 sm:text-right"}`} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="mt-24">
          <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 p-10 sm:p-16">
            <div className="dot-grid absolute inset-0 opacity-20" />
            <div className="relative mx-auto max-w-2xl text-center">
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Get in Touch
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Have questions, partnership inquiries, or want to learn more?
                We&apos;d love to hear from you.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4 text-primary" />
                  hello@clearcut.ai
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" />
                  San Francisco, CA
                </div>
              </div>
              <div className="mt-6 flex items-center justify-center gap-2">
                {[Twitter, Github, Linkedin].map((Icon, i) => (
                  <Button key={i} variant="outline" size="icon">
                    <Icon className="h-4 w-4" />
                  </Button>
                ))}
              </div>
              <div className="mt-6">
                <Button size="lg" className="gap-2 text-sm font-semibold" asChild>
                  <Link href="/#upload">
                    Try ClearCut Free
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
