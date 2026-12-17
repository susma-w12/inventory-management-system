"use client";

import React, { useState, useEffect, useRef } from "react";
import { ZoomIn } from "lucide-react";

interface ScaledA4PreviewProps {
  children: React.ReactNode;
  baseWidth?: number;
  onClick?: () => void;
  className?: string;
}

export function ScaledA4Preview({
  children,
  baseWidth = 750,
  onClick,
  className,
}: ScaledA4PreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    let rafId: number | null = null;

    const updateDimensions = () => {
      if (!containerRef.current || !contentRef.current) return;
      // Subtract padding of the gray container (16px left + 16px right = 32px)
      const containerWidth = containerRef.current.clientWidth - 32;

      if (containerWidth > 0) {
        const newScale = Number(
          Math.min(1, Math.max(0.2, containerWidth / baseWidth)).toFixed(4)
        );
        const naturalHeight = contentRef.current.offsetHeight || 1060;
        const newHeight = Math.ceil(naturalHeight * newScale);

        setScale((prev) => (prev === newScale ? prev : newScale));
        setScaledHeight((prev) => (prev === newHeight ? prev : newHeight));
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateDimensions);
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    if (contentRef.current) resizeObserver.observe(contentRef.current);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [baseWidth]);

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? "Click to enlarge invoice preview" : undefined}
      style={{ scrollbarGutter: "stable" }}
      className={`w-full bg-slate-100/70 p-4 rounded-xl border border-slate-200 shadow-inner flex justify-center overflow-x-hidden overflow-y-auto max-h-[calc(100vh-110px)] relative group transition-colors ${
        onClick
          ? "cursor-zoom-in hover:border-slate-300 hover:bg-slate-100/90 focus:outline-none focus:ring-2 focus:ring-slate-400/40"
          : ""
      } ${className || ""}`}
    >
      {onClick && (
        <div className="absolute top-3 right-3 z-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-slate-900/85 text-white text-[11px] font-medium px-2.5 py-1 rounded-full shadow-md flex items-center gap-1.5 backdrop-blur-xs">
          <ZoomIn className="w-3.5 h-3.5" />
          <span>Click to enlarge</span>
        </div>
      )}
      <div
        style={{
          width: `${Math.floor(baseWidth * scale)}px`,
          height: scaledHeight ? `${scaledHeight}px` : "auto",
        }}
        className="relative shrink-0 flex justify-center"
      >
        <div
          ref={contentRef}
          style={{
            width: `${baseWidth}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className="absolute top-0 left-0"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
