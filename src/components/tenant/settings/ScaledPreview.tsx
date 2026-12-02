"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Renders children at a fixed "device" width and scales them down to fit the available width,
 * so a desktop page can be previewed inside a card or a narrow editor pane. Because the site
 * renderer lays out with container queries, the content behaves exactly as at that real width.
 */
export function ScaledPreview({
  width,
  maxHeight,
  interactive = false,
  className,
  children,
}: {
  width: number;
  /** Clip the scaled preview to this many on-screen pixels. */
  maxHeight?: number;
  interactive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const s = Math.min(1, o.clientWidth / width);
      setScale(s);
      setHeight(i.scrollHeight * s);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div
      ref={outer}
      className={cn("relative w-full overflow-hidden", className)}
      style={{ height: maxHeight ? Math.min(height, maxHeight) : height || undefined }}
    >
      <div
        ref={inner}
        inert={!interactive}
        className={cn("absolute top-0 left-0 origin-top-left", !interactive && "pointer-events-none select-none")}
        style={{ width, transform: `scale(${scale})`, opacity: scale ? 1 : 0 }}
      >
        {children}
      </div>
    </div>
  );
}
