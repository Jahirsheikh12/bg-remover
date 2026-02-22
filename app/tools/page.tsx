"use client";

import { Button } from "@/components/ui/button";
import { UploadZone } from "@/components/upload-zone";
import {
  UserCircle,
  ShoppingBag,
  Car,
  Megaphone,
  Share2,
  Palette,
  Camera,
  Briefcase,
  ArrowRight,
  Sparkles,
  Check,
} from "lucide-react";
import Link from "next/link";

const tools = [
  {
    id: "profile",
    icon: UserCircle,
    title: "Profile Pictures",
    subtitle: "Professional headshots made easy",
    description:
      "Create clean, professional headshots for LinkedIn, company websites, resumes, and ID photos. Our AI perfectly handles hair edges and delivers studio-quality results.",
    features: [
      "Perfect hair edge detection",
      "Passport photo compliance",
      "LinkedIn-optimized sizing",
      "Team-friendly review workflow",
    ],
    gradient: "from-blue-500/10 to-indigo-500/10",
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-500",
  },
  {
    id: "ecommerce",
    icon: ShoppingBag,
    title: "E-Commerce Product Photos",
    subtitle: "White backgrounds in seconds",
    description:
      "Meet marketplace requirements with pure white backgrounds for Amazon, Shopify, eBay, and Etsy. Keep every product image clean and consistent.",
    features: [
      "Pure white (#FFFFFF) backgrounds",
      "Amazon & marketplace compliant",
      "Consistent catalog styling",
      "Consistent quality across products",
    ],
    gradient: "from-emerald-500/10 to-teal-500/10",
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-500",
  },
  {
    id: "automotive",
    icon: Car,
    title: "Car Dealership",
    subtitle: "Showcase vehicles professionally",
    description:
      "Remove cluttered backgrounds from vehicle photos. Handle reflective surfaces, chrome details, and glass with precision. Perfect for dealer inventories.",
    features: [
      "Handles reflective surfaces",
      "Glass & chrome detection",
      "Custom showroom backgrounds",
      "Inventory-friendly workflow",
    ],
    gradient: "from-orange-500/10 to-amber-500/10",
    iconBg: "bg-orange-500/10",
    iconColor: "text-orange-500",
  },
  {
    id: "marketing",
    icon: Megaphone,
    title: "Marketing & Advertising",
    subtitle: "Create stunning visuals fast",
    description:
      "Design eye-catching marketing materials, banners, flyers, and promotional content. Extract subjects for compositing into any creative layout.",
    features: [
      "Perfect subject extraction",
      "Custom brand backgrounds",
      "Banner & ad creation ready",
      "Reusable web presets",
    ],
    gradient: "from-pink-500/10 to-rose-500/10",
    iconBg: "bg-pink-500/10",
    iconColor: "text-pink-500",
  },
  {
    id: "social",
    icon: Share2,
    title: "Social Media Content",
    subtitle: "Stand out in the feed",
    description:
      "Create transparent stickers, custom thumbnails, engaging posts, and story content. Make your social media presence pop with clean, professional visuals.",
    features: [
      "Transparent sticker creation",
      "Story & post templates",
      "Thumbnail optimization",
      "Platform-specific sizing",
    ],
    gradient: "from-violet-500/10 to-purple-500/10",
    iconBg: "bg-violet-500/10",
    iconColor: "text-violet-500",
  },
  {
    id: "design",
    icon: Palette,
    title: "Design & Creative",
    subtitle: "Unleash creative freedom",
    description:
      "Extract subjects for compositing, collages, mood boards, and creative projects. Pixel-perfect edges mean less time masking and more time creating.",
    features: [
      "Pixel-perfect extraction",
      "Complex edge handling",
      "Multiple export formats",
      "Figma & Photoshop ready",
    ],
    gradient: "from-amber-500/10 to-yellow-500/10",
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-500",
  },
  {
    id: "photography",
    icon: Camera,
    title: "Photography",
    subtitle: "Post-processing made simple",
    description:
      "Speed up your photo editing workflow. Remove and replace backgrounds for portrait sessions, product shoots, and event photography.",
    features: [
      "Portrait-optimized AI",
      "Background replacement",
      "Session-to-session consistency",
      "RAW & high-res support",
    ],
    gradient: "from-cyan-500/10 to-sky-500/10",
    iconBg: "bg-cyan-500/10",
    iconColor: "text-cyan-500",
  },
  {
    id: "business",
    icon: Briefcase,
    title: "Business & HR",
    subtitle: "Consistent company branding",
    description:
      "Create uniform employee photos for company directories, ID badges, and intranet profiles. Maintain brand consistency across all team photos.",
    features: [
      "Uniform background standards",
      "ID badge formatting",
      "Company directory ready",
      "Team-ready web workflow",
    ],
    gradient: "from-slate-500/10 to-gray-500/10",
    iconBg: "bg-slate-500/10",
    iconColor: "text-slate-500",
  },
];

export default function ToolsPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="text-primary font-medium">Purpose-built tools</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Background Removal for{" "}
            <span className="gradient-text">Every Use Case</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            Specialized tools optimized for your specific needs. Same powerful
            AI, tailored workflows.
          </p>
        </div>

        {/* Tool sections */}
        <div className="mt-20 space-y-24">
          {tools.map((tool, i) => (
            <section
              key={tool.id}
              id={tool.id}
              className="scroll-mt-20"
            >
              <div
                className={`grid items-center gap-10 lg:grid-cols-2 ${
                  i % 2 === 1 ? "lg:direction-rtl" : ""
                }`}
              >
                {/* Content */}
                <div className={i % 2 === 1 ? "lg:order-2" : ""}>
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${tool.iconBg}`}>
                    <tool.icon className={`h-6 w-6 ${tool.iconColor}`} />
                  </div>
                  <p className="mt-3 text-sm font-medium text-primary">
                    {tool.subtitle}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                    {tool.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {tool.description}
                  </p>

                  <ul className="mt-6 space-y-2">
                    {tool.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Check className="h-4 w-4 shrink-0 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 flex gap-3">
                    <Button size="lg" className="gap-2 text-sm font-semibold" asChild>
                      <Link href="/#upload">
                        Try It Now
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>

                {/* Visual */}
                <div className={i % 2 === 1 ? "lg:order-1" : ""}>
                  <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${tool.gradient} p-8 sm:p-12`}>
                    <div className="dot-grid absolute inset-0 opacity-30" />
                    <div className="relative">
                      <UploadZone compact />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
