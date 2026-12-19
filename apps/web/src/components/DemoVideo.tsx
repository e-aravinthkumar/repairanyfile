"use client";

import { useEffect, useRef } from "react";

interface DemoVideoProps {
  src: string;
  poster: string;
  label: string;
  width: number;
  height: number;
  className?: string;
}

/**
 * Silent looping demo clip that downloads nothing until it scrolls into view,
 * plays only while visible, and stays on its poster for reduced-motion users.
 */
export function DemoVideo({ src, poster, label, width, height, className }: DemoVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!video.src) video.src = src;
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [src]);

  return (
    <video
      ref={ref}
      poster={poster}
      width={width}
      height={height}
      loop
      muted
      playsInline
      preload="none"
      aria-label={label}
      className={className}
    />
  );
}
