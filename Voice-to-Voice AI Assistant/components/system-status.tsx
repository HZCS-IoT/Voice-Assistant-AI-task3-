"use client"

import { useEffect, useState } from "react"
import { Cpu, Signal, Wifi } from "lucide-react"
import type { AssistantState } from "./audio-visualizer"

type SystemStatusProps = {
  state: AssistantState
}

const STATE_LABEL: Record<AssistantState, string> = {
  idle: "STANDBY",
  listening: "LISTENING",
  thinking: "PROCESSING",
  speaking: "TRANSMITTING",
}

export function SystemStatus({ state }: SystemStatusProps) {
  const [clock, setClock] = useState("--:--:--")
  const [uptime, setUptime] = useState(0)

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setClock(
        now.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      )
    }
    tick()
    const c = setInterval(tick, 1000)
    const u = setInterval(() => setUptime((v) => v + 1), 1000)
    return () => {
      clearInterval(c)
      clearInterval(u)
    }
  }, [])

  return (
    <header className="flex w-full items-center justify-between gap-4 font-mono text-[11px] tracking-widest text-muted-foreground">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
          </span>
          <span className="text-glow-cyan font-display text-sm font-bold tracking-[0.3em] text-primary">
            NOVA
          </span>
        </div>
        <span className="hidden text-border sm:inline">//</span>
        <span className="hidden sm:inline">NEURAL_VOICE_INTERFACE</span>
      </div>

      <div className="flex items-center gap-4">
        <span
          className="rounded border border-border bg-secondary/40 px-2 py-1"
          style={{
            color:
              state === "idle"
                ? "var(--muted-foreground)"
                : state === "speaking"
                  ? "var(--accent)"
                  : "var(--primary)",
          }}
        >
          {STATE_LABEL[state]}
        </span>
        <span className="hidden items-center gap-1.5 md:flex">
          <Cpu className="h-3.5 w-3.5" /> v3.11.0
        </span>
        <span className="hidden items-center gap-1.5 md:flex">
          <Signal className="h-3.5 w-3.5 text-primary" /> 98%
        </span>
        <span className="hidden items-center gap-1.5 lg:flex">
          <Wifi className="h-3.5 w-3.5 text-primary" /> UPLINK
        </span>
        <span className="tabular-nums">{clock}</span>
      </div>
    </header>
  )
}
