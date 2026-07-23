"use client"

import { useEffect, useRef } from "react"
import { Terminal, User } from "lucide-react"

export type Message = {
  id: string
  role: "user" | "nova"
  text: string
  time: string
}

type TranscriptPanelProps = {
  messages: Message[]
  interim: string
}

export function TranscriptPanel({ messages, interim }: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, interim])

  return (
    <section
      aria-label="Conversation log"
      className="glass flex h-full min-h-0 flex-col rounded-2xl"
    >
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-primary">
          <Terminal className="h-4 w-4" />
          <span>TRANSCRIPT_LOG</span>
        </div>
        <span className="font-mono text-[10px] tracking-widest text-muted-foreground">
          {messages.length} ENTRIES
        </span>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4 [scrollbar-width:thin]"
      >
        {messages.length === 0 && !interim && (
          <p className="mt-6 text-center font-mono text-xs leading-relaxed text-muted-foreground">
            {"// Awaiting input."}
            <br />
            {"// Press the mic and speak to NOVA."}
          </p>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className="animate-text-fade-up flex gap-3"
            data-role={m.role}
          >
            <div
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border"
              style={{
                borderColor:
                  m.role === "nova"
                    ? "oklch(0.85 0.16 195 / 50%)"
                    : "oklch(0.68 0.25 350 / 50%)",
                background:
                  m.role === "nova"
                    ? "oklch(0.85 0.16 195 / 12%)"
                    : "oklch(0.68 0.25 350 / 12%)",
              }}
            >
              {m.role === "nova" ? (
                <Terminal className="h-3.5 w-3.5 text-primary" />
              ) : (
                <User className="h-3.5 w-3.5 text-accent" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2 font-mono text-[10px] tracking-widest text-muted-foreground">
                <span
                  className={
                    m.role === "nova" ? "text-primary" : "text-accent"
                  }
                >
                  {m.role === "nova" ? "NOVA" : "USER"}
                </span>
                <span>{m.time}</span>
              </div>
              <p className="text-pretty text-sm leading-relaxed text-foreground/90">
                {m.text}
              </p>
            </div>
          </div>
        ))}

        {interim && (
          <div className="flex gap-3 opacity-70">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-accent/50 bg-accent/10">
              <User className="h-3.5 w-3.5 text-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 font-mono text-[10px] tracking-widest text-accent">
                USER // LIVE
              </div>
              <p className="text-sm italic leading-relaxed text-foreground/70">
                {interim}
                <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-accent align-middle" />
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
