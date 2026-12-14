"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * Rendered width of an element in CSS pixels, kept current with a ResizeObserver. Charts draw
 * at this width so their text and marks stay at real pixel sizes instead of being scaled with a
 * fixed viewBox (which shrank labels to ~5px on phones). `fallback` is used until measured,
 * including in the server render.
 */
export function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
