"use client";

import type React from "react";
import { brandStyle } from "@/lib/branding/brand-style";

export function BrandProvider({
  color,
  children,
}: {
  color?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div style={brandStyle(color)} className="contents">
      {children}
    </div>
  );
}
