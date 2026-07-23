"use client"

type AmbientBackgroundProps = {
  active: boolean
}

export function AmbientBackground({ active }: AmbientBackgroundProps) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {/* Deep radial base glow */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{
          background:
            "radial-gradient(120% 80% at 50% 40%, oklch(0.2 0.06 250 / 55%), transparent 60%)",
          opacity: active ? 1 : 0.65,
        }}
      />

      {/* Animated grid floor */}
      <div
        className="cyber-grid absolute inset-x-0 bottom-0 h-[55vh] opacity-40"
        style={{
          maskImage: "linear-gradient(to top, black, transparent)",
          WebkitMaskImage: "linear-gradient(to top, black, transparent)",
          transform: "perspective(500px) rotateX(60deg)",
          transformOrigin: "bottom",
        }}
      />

      {/* Neon corner blooms */}
      <div
        className="absolute -left-40 top-1/4 h-96 w-96 rounded-full blur-[120px] transition-opacity duration-700"
        style={{
          background: "oklch(0.85 0.16 195 / 22%)",
          opacity: active ? 0.9 : 0.4,
        }}
      />
      <div
        className="absolute -right-40 top-1/3 h-96 w-96 rounded-full blur-[120px] transition-opacity duration-700"
        style={{
          background: "oklch(0.68 0.25 350 / 20%)",
          opacity: active ? 0.9 : 0.35,
        }}
      />

      {/* Moving scanline */}
      <div className="animate-scan absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-primary/10 to-transparent" />

      {/* Scanline texture */}
      <div className="scanline-overlay absolute inset-0 opacity-40" />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(100% 100% at 50% 50%, transparent 55%, oklch(0.08 0.02 255 / 85%) 100%)",
        }}
      />
    </div>
  )
}
