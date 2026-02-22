"use client";

import Link from "next/link";
import { Scissors, Github, Twitter, Linkedin, Mail, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const footerLinks = {
  Product: [
    { label: "Background Remover", href: "/" },
    { label: "Image Editor", href: "/editor" },
    { label: "Web Tools", href: "/tools" },
    { label: "Pricing", href: "/pricing" },
    { label: "Dashboard", href: "/dashboard" },
  ],
  "Use Cases": [
    { label: "E-Commerce", href: "/tools#ecommerce" },
    { label: "Profile Photos", href: "/tools#profile" },
    { label: "Car Dealership", href: "/tools#automotive" },
    { label: "Marketing", href: "/tools#marketing" },
    { label: "Social Media", href: "/tools#social" },
  ],
  Resources: [
    { label: "Help Center", href: "/contact" },
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Contact", href: "/contact" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Careers", href: "/about" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Contact", href: "/contact" },
  ],
};

export function Footer() {
  return (
    <footer className="relative border-t border-border bg-muted/30">
      <div className="dot-grid absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Newsletter section */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-border py-12 md:flex-row md:items-center">
          <div className="max-w-md">
            <h3 className="font-display text-lg font-bold">
              Stay in the loop
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Get product updates, tips, and new features delivered to your
              inbox.
            </p>
          </div>
          <div className="flex w-full max-w-sm gap-2">
            <input
              type="email"
              placeholder="you@email.com"
              className="h-8 flex-1 rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <Button size="lg">
              Subscribe
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Links grid */}
        <div className="grid grid-cols-2 gap-8 py-12 sm:grid-cols-4">
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-sm font-semibold">{category}</h4>
              <ul className="mt-4 space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border py-6 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
              <Scissors className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="font-display text-sm font-bold">ClearCut</span>
            <span className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {[
              { icon: Twitter, label: "Twitter", href: "https://x.com" },
              { icon: Github, label: "GitHub", href: "https://github.com" },
              { icon: Linkedin, label: "LinkedIn", href: "https://www.linkedin.com" },
              { icon: Mail, label: "Email", href: "mailto:support@clearcut.app" },
            ].map((social) => (
              <Button
                key={social.label}
                variant="ghost"
                size="icon"
                asChild
              >
                <a
                  href={social.href}
                  aria-label={social.label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <social.icon className="h-4 w-4" />
                </a>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
