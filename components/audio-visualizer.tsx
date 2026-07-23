"use client"

import { useEffect, useRef } from "react"

export type AssistantState = "idle" | "listening" | "thinking" | "speaking"

type AudioVisualizerProps = {
  state: AssistantState
  className?: string
}

const BARS = 72

export function AudioVisualizer({ state, className }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<AssistantState>(state)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener("resize", resize)

    // Smoothed amplitudes for each bar
    const amps = new Array(BARS).fill(0.08)
    const seeds = new Array(BARS).fill(0).map(() => Math.random() * 100)

    const intensityFor = (s: AssistantState) => {
      switch (s) {
        case "listening":
          return 0.9
        case "speaking":
          return 1
        case "thinking":
          return 0.45
        default:
          return 0.12
      }
    }

    const render = (t: number) => {
      const time = t / 1000
      const cx = width / 2
      const cy = height / 2
      const radius = Math.min(width, height) * 0.28
      const intensity = intensityFor(stateRef.current)

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < BARS; i++) {
        const angle = (i / BARS) * Math.PI * 2 - Math.PI / 2
        // Layered sine waves for organic movement
        const wave =
          Math.sin(time * 2.4 + seeds[i]) * 0.5 +
          Math.sin(time * 5.1 + seeds[i] * 1.7) * 0.3 +
          Math.sin(time * 9.3 + i) * 0.2
        const target = (0.5 + wave * 0.5) * intensity + 0.06
        // smoothing
        amps[i] += (target - amps[i]) * 0.18

        const barLen = amps[i] * radius * 1.5
        const inner = radius
        const outer = radius + barLen

        const x1 = cx + Math.cos(angle) * inner
        const y1 = cy + Math.sin(angle) * inner
        const x2 = cx + Math.cos(angle) * outer
        const y2 = cy + Math.sin(angle) * outer

        // color blend between cyan and magenta based on position
        const mix = (Math.sin(i / BARS * Math.PI * 2 + time) + 1) / 2
        const cyan = [34, 224, 235]
        const magenta = [235, 64, 180]
        const r = Math.round(cyan[0] + (magenta[0] - cyan[0]) * mix)
        const g = Math.round(cyan[1] + (magenta[1] - cyan[1]) * mix)
        const b = Math.round(cyan[2] + (magenta[2] - cyan[2]) * mix)
        const alpha = 0.35 + amps[i] * 0.65

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
        ctx.lineWidth = 2.5
        ctx.lineCap = "round"
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.8)`
        ctx.shadowBlur = 12
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
      }
      ctx.shadowBlur = 0

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden
      style={{ width: "100%", height: "100%" }}
    />
  )
}
