"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/footer";

export function ConditionalFooter() {
  const pathname = usePathname();

  // Hide footer on full-screen pages
  if (pathname === "/editor") return null;

  return <Footer />;
}
