"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const API_BASE = "http://localhost:8000";

type AssistantState = "idle" | "recording" | "thinking" | "speaking";

type Message = {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
};

type ProcessAudioResponse = {
  user_text: string;
  ai_reply: string;
  audio_url: string;
};

function getSupportedMimeType(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export default function VoiceAssistant() {
  const [state, setState] = useState<AssistantState>("idle");
  const [messages, setMessages] = useState<Message[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recordingStartedAtRef = useRef<number>(0);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, state, scrollToBottom]);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    setState("idle");
  }, []);

  const processRecording = useCallback(async (blob: Blob, durationMs: number) => {
    if (durationMs < 1200) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "error",
          text: "التسجيل قصير جداً. تحدث لمدة 2-3 ثوانٍ على الأقل ثم أوقف التسجيل.",
        },
      ]);
      setState("idle");
      return;
    }

    if (blob.size < 8000) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "error",
          text: "لم يُلتقط صوت واضح. جرّب التحدث بصوت أعلى وبمكان هادئ.",
        },
      ]);
      setState("idle");
      return;
    }

    setState("thinking");

    const formData = new FormData();
    formData.append("file", blob, "recording.webm");

    try {
      const response = await fetch(`${API_BASE}/api/process-audio`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = "فشل معالجة الصوت.";
        try {
          const errorBody = await response.json();
          if (errorBody.detail) {
            errorMessage =
              typeof errorBody.detail === "string"
                ? errorBody.detail
                : "حدث خطأ في الخادم.";
          }
        } catch {
          // ignore JSON parse errors
        }

        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "error",
            text: errorMessage,
          },
        ]);
        setState("idle");
        return;
      }

      const data: ProcessAudioResponse = await response.json();

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "user", text: data.user_text },
        { id: crypto.randomUUID(), role: "assistant", text: data.ai_reply },
      ]);

      setState("speaking");

      const audio = new Audio(`${API_BASE}${data.audio_url}`);
      audioRef.current = audio;

      audio.onended = () => {
        audioRef.current = null;
        setState("idle");
      };

      audio.onerror = () => {
        audioRef.current = null;
        setState("idle");
      };

      await audio.play();
    } catch (error) {
      console.error("Voice processing failed:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "error",
          text: "تعذر الاتصال بالخادم. تأكد أن backend يعمل على http://localhost:8000",
        },
      ]);
      setState("idle");
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 48000,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];
      recordingStartedAtRef.current = Date.now();

      const mimeType = getSupportedMimeType();
      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, {
            mimeType,
            audioBitsPerSecond: 128000,
          })
        : new MediaRecorder(stream, { audioBitsPerSecond: 128000 });

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const durationMs = Date.now() - recordingStartedAtRef.current;
        const blob = new Blob(chunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });
        mediaRecorderRef.current = null;
        stopStream();
        void processRecording(blob, durationMs);
      };

      mediaRecorder.start(250);
      setState("recording");
    } catch (error) {
      console.error("Microphone access failed:", error);
      stopStream();
      setState("idle");
    }
  }, [processRecording, stopStream]);

  const stopRecording = useCallback(() => {
    const mediaRecorder = mediaRecorderRef.current;
    if (mediaRecorder?.state === "recording") {
      mediaRecorder.requestData();
      mediaRecorder.stop();
    }
  }, []);

  const handleMicClick = () => {
    if (state === "idle") {
      void startRecording();
    } else if (state === "recording") {
      stopRecording();
    }
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      stopStream();
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [stopStream]);

  const statusLabel: Record<AssistantState, string> = {
    idle: "اضغط للتحدث",
    recording: "جاري التسجيل... تحدث بوضوح 2-3 ثوانٍ",
    thinking: "ORION يفكر...",
    speaking: "ORION يتحدث...",
  };

  const micDisabled = state === "thinking" || state === "speaking";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#050510] px-4 text-white">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold tracking-widest text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.8)]">
          ORION
        </h1>
        <p className="mt-2 text-sm text-cyan-200/70">{statusLabel[state]}</p>
      </div>

      <div className="mb-8 h-[420px] w-full max-w-2xl overflow-y-auto rounded-2xl border border-cyan-500/20 bg-black/40 p-4 backdrop-blur-sm">
        {messages.length === 0 && state === "idle" ? (
          <p className="text-center text-sm text-white/40">
            ابدأ محادثة صوتية مع ORION — سيظهر كلامك وردّه كنص على الشاشة
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((message) => {
              if (message.role === "error") {
                return (
                  <div
                    key={message.id}
                    className="self-center max-w-[90%] rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-center text-sm text-red-200"
                  >
                    {message.text}
                  </div>
                );
              }

              const isUser = message.role === "user";

              return (
                <div
                  key={message.id}
                  className={`flex max-w-[85%] flex-col gap-1 ${
                    isUser ? "self-end items-end" : "self-start items-start"
                  }`}
                >
                  <span
                    className={`text-xs font-semibold ${
                      isUser ? "text-cyan-400" : "text-purple-400"
                    }`}
                  >
                    {isUser ? "أنت" : "ORION"}
                  </span>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-cyan-500/20 text-cyan-50"
                        : "bg-purple-500/20 text-purple-50"
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              );
            })}

            {state === "thinking" && (
              <div className="flex max-w-[85%] flex-col gap-1 self-start items-start">
                <span className="text-xs font-semibold text-purple-400">ORION</span>
                <div className="rounded-2xl bg-purple-500/10 px-4 py-3 text-sm text-purple-200/80">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-purple-400" />
                    جاري تحويل صوتك إلى نص وتوليد الرد...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="mb-8 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={handleMicClick}
          disabled={micDisabled}
          aria-label={state === "recording" ? "Stop recording" : "Start recording"}
          className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 transition-all duration-300 ${
            micDisabled
              ? "cursor-not-allowed border-white/20 opacity-50"
              : state === "recording"
                ? "border-red-400 bg-red-500/10 shadow-[0_0_30px_rgba(248,113,113,0.8)]"
                : "border-cyan-400 bg-cyan-500/10 shadow-[0_0_30px_rgba(34,211,238,0.8)] hover:scale-105"
          }`}
        >
          <span
            className={`absolute inset-0 rounded-full ${
              state === "recording"
                ? "animate-ping bg-red-400/30"
                : state === "thinking"
                  ? "animate-pulse bg-cyan-400/20"
                  : state === "speaking"
                    ? "animate-pulse bg-purple-400/30"
                    : ""
            }`}
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className={`relative h-10 w-10 ${
              state === "recording" ? "text-red-400" : "text-cyan-400"
            }`}
          >
            <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z" />
            <path d="M19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.92V21H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-3.08A7 7 0 0 0 19 11Z" />
          </svg>
        </button>

        {state === "speaking" && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="rounded-full border border-red-400/60 bg-red-500/15 px-6 py-2 text-sm font-medium text-red-200 shadow-[0_0_20px_rgba(248,113,113,0.35)] transition hover:bg-red-500/25"
          >
            إيقاف كلام ORION
          </button>
        )}
      </div>
    </div>
  );
}
