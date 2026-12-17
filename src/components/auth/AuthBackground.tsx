import React from "react";

interface AuthBackgroundProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthBackground({ children, className = "" }: AuthBackgroundProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F4F6FB] flex flex-col">
      {/* Subtle architectural ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Soft center spotlight so the auth card stands out cleanly */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.92) 0%, rgba(244,246,251,0.55) 48%, rgba(232,238,248,0.75) 100%)",
          }}
        />

        {/* Soft brand aura accents */}
        <div
          className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(34,162,234,0.14) 0%, rgba(34,162,234,0) 70%)",
          }}
        />
        <div
          className="absolute -bottom-24 -right-24 h-[420px] w-[420px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(243,120,32,0.12) 0%, rgba(243,120,32,0) 70%)",
          }}
        />

        {/* Isometric Stacked Crates (Bottom-Left) */}
        <svg
          viewBox="0 0 180 180"
          fill="none"
          className="animate-crate-float absolute -bottom-6 left-6 hidden h-40 w-40 opacity-75 lg:block"
        >
          {/* Back Crate */}
          <g transform="translate(54, 18)">
            <polygon points="44,8 80,28 44,48 8,28" fill="#E3EEF9" stroke="#B7D2EC" strokeWidth="1.5" />
            <polygon points="8,28 44,48 44,88 8,68" fill="#D0E3F5" stroke="#B7D2EC" strokeWidth="1.5" />
            <polygon points="80,28 44,48 44,88 80,68" fill="#BDD8F2" stroke="#B7D2EC" strokeWidth="1.5" />
          </g>
          {/* Front Accent Crate */}
          <g transform="translate(18, 66)">
            <polygon points="44,8 80,28 44,48 8,28" fill="#FFF3E9" stroke="#F4C7A3" strokeWidth="1.5" />
            <polygon points="8,28 44,48 44,88 8,68" fill="#FDE4CF" stroke="#F4C7A3" strokeWidth="1.5" />
            <polygon points="80,28 44,48 44,88 80,68" fill="#FAD5B8" stroke="#F4C7A3" strokeWidth="1.5" />
            <polygon points="39,11 49,16.5 28,28.5 18,23" fill="#F37820" fillOpacity="0.28" />
          </g>
        </svg>

        {/* Dimensional Isometric Crate (Top-Right) */}
        <svg
          viewBox="0 0 140 140"
          fill="none"
          className="animate-crate-float-slow absolute right-8 top-6 hidden h-32 w-32 opacity-75 lg:block"
        >
          <g transform="translate(24, 18)">
            <polygon points="44,8 80,28 44,48 8,28" fill="#EEF3FA" stroke="#C4D2E6" strokeWidth="1.5" />
            <polygon points="8,28 44,48 44,88 8,68" fill="#DCE5F3" stroke="#C4D2E6" strokeWidth="1.5" />
            <polygon points="80,28 44,48 44,88 80,68" fill="#CCD8EB" stroke="#C4D2E6" strokeWidth="1.5" />
            <polygon points="39,11 49,16.5 28,28.5 18,23" fill="#22A2EA" fillOpacity="0.3" />
          </g>
        </svg>
      </div>

      {/* Foreground Page Content */}
      <div className={`relative z-10 flex-1 ${className}`}>
        {children}
      </div>
    </div>
  );
}
