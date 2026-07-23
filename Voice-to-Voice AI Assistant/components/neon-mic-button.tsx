"use client"

import { Mic, Square, Loader2, AudioLines } from "lucide-react"
import type { AssistantState } from "./audio-visualizer"

type NeonMicButtonProps = {
  state: AssistantState
  onToggle: () => void
}

export function NeonMicButton({ state, onToggle }: NeonMicButtonProps) {
  const isActive = state === "listening"
  const isThinking = state === "thinking"
  const isSpeaking = state === "speaking"

  const label =
    state === "listening"
      ? "Stop listening"
      : state === "thinking"
        ? "Processing"
        : state === "speaking"
          ? "NOVA is speaking"
          : "Start listening"

  return (
    <div className="relative flex items-center justify-center">
      {/* Pulsing expansion rings when listening */}
      {isActive && (
        <>
          <span className="animate-pulse-ring absolute h-32 w-32 rounded-full border border-primary/60" />
          <span
            className="animate-pulse-ring absolute h-32 w-32 rounded-full border border-accent/50"
            style={{ animationDelay: "0.8s" }}
          />
          <span
            className="animate-pulse-ring absolute h-32 w-32 rounded-full border border-primary/40"
            style={{ animationDelay: "1.6s" }}
          />
        </>
      )}

      {/* Rotating decorative rings */}
      <span className="animate-slow-spin absolute h-44 w-44 rounded-full border border-dashed border-primary/20" />
      <span className="animate-reverse-spin absolute h-52 w-52 rounded-full border border-accent/15" />

      <button
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-pressed={isActive}
        disabled={isThinking}
        className="group relative flex h-32 w-32 items-center justify-center rounded-full outline-none transition-transform duration-300 hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background active:scale-95 disabled:cursor-not-allowed"
      >
        {/* Outer glow */}
        <span
          className="absolute inset-0 rounded-full blur-xl transition-all duration-500"
          style={{
            background: isSpeaking
              ? "oklch(0.68 0.25 350 / 55%)"
              : "oklch(0.85 0.16 195 / 55%)",
            transform: isActive || isSpeaking ? "scale(1.15)" : "scale(0.9)",
            opacity: state === "idle" ? 0.5 : 1,
          }}
        />

        {/* Glass core */}
        <span
          className="glass relative flex h-full w-full items-center justify-center rounded-full border-2 transition-colors duration-500"
          style={{
            borderColor: isSpeaking
              ? "oklch(0.68 0.25 350 / 70%)"
              : "oklch(0.85 0.16 195 / 70%)",
            boxShadow: isSpeaking
              ? "inset 0 0 30px oklch(0.68 0.25 350 / 40%), 0 0 40px oklch(0.68 0.25 350 / 30%)"
              : "inset 0 0 30px oklch(0.85 0.16 195 / 40%), 0 0 40px oklch(0.85 0.16 195 / 30%)",
          }}
        >
          {isThinking ? (
            <Loader2 className="h-11 w-11 animate-spin text-primary" strokeWidth={1.5} />
          ) : isSpeaking ? (
            <AudioLines className="h-11 w-11 text-accent" strokeWidth={1.5} />
          ) : isActive ? (
            <Square
              className="h-9 w-9 fill-primary text-primary"
              strokeWidth={1.5}
            />
          ) : (
            <Mic className="h-11 w-11 text-primary" strokeWidth={1.5} />
          )}
        </span>
      </button>
    </div>
  )
}
