"use client";

import { Mic, Radio } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionResultLike {
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface VoiceWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface VoiceInputProps {
  onTranscript: (transcript: string) => void;
  onStart: () => void;
  onError: (message: string) => void;
  disabled?: boolean;
  compact?: boolean;
  demoRequest: string;
}

export function VoiceInput({
  onTranscript,
  onStart,
  onError,
  disabled = false,
  compact = false,
  demoRequest,
}: VoiceInputProps) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    const voiceWindow = window as VoiceWindow;
    setIsSupported(
      Boolean(
        voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition,
      ),
    );

    return () => recognitionRef.current?.abort();
  }, []);

  const startListening = () => {
    if (disabled || isListening) return;

    const voiceWindow = window as VoiceWindow;
    const Recognition =
      voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setIsSupported(false);
      return;
    }

    onStart();
    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognitionRef.current = recognition;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const lastResult = event.results[event.results.length - 1];
      const transcript = lastResult?.[0]?.transcript?.trim();
      if (transcript) onTranscript(transcript);
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === "not-allowed") {
        onError("Microphone access was blocked. Please allow it and try again.");
      } else if (event.error !== "aborted") {
        onError("I couldn't hear that clearly. Please try once more.");
      }
    };
    recognition.onend = () => setIsListening(false);

    try {
      recognition.start();
    } catch {
      onError("Voice input is already active. Please wait a moment.");
    }
  };

  const runDemo = () => {
    onStart();
    onTranscript(demoRequest);
  };

  if (compact) {
    return (
      <div className="flex flex-col items-stretch gap-2 sm:items-start">
        <button
          type="button"
          onClick={startListening}
          disabled={disabled}
          className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-300 focus:ring-offset-4 focus:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Mic className="h-4 w-4 transition-transform group-hover:scale-110" />
          {isListening ? "Listening..." : "Talk again"}
        </button>
        {!isSupported && (
          <button
            type="button"
            onClick={runDemo}
            className="px-2 text-left text-xs text-violet-300 underline decoration-violet-300/40 underline-offset-4"
          >
            Voice unavailable - try the demo request
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={startListening}
        disabled={disabled}
        aria-label="Talk to the Event Agent"
        className={`voice-orb group relative grid h-52 w-52 place-items-center rounded-full focus:outline-none focus:ring-2 focus:ring-violet-300 focus:ring-offset-8 focus:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-50 sm:h-60 sm:w-60 ${
          isListening ? "is-listening" : ""
        }`}
      >
        <span className="absolute inset-[-18%] rounded-full border border-violet-400/10 transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute inset-[-8%] rounded-full border border-violet-400/20" />
        <span className="absolute inset-0 rounded-full bg-violet-500/30 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
        <span className="absolute inset-6 rounded-full bg-gradient-to-br from-[#f1c0ff] via-[#ce62ff] to-[#7220c7] shadow-glow transition duration-500 group-hover:scale-[1.035] group-hover:shadow-glow-strong" />
        <span className="absolute inset-[31%] rounded-full bg-black/15 blur-xl" />
        <span className="relative z-10 flex items-center justify-center text-white">
          {isListening ? (
            <span className="flex h-14 items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className="h-12 w-1.5 animate-sound-wave rounded-full bg-white"
                  style={{ animationDelay: `${bar * 90}ms` }}
                />
              ))}
            </span>
          ) : (
            <Mic className="h-16 w-16" strokeWidth={1.45} />
          )}
        </span>
      </button>

      {isListening && (
        <div className="mt-8 flex items-center gap-2 text-sm text-violet-300">
          <Radio className="h-4 w-4 animate-pulse" />
          Tell me what kind of event you&apos;re looking for.
        </div>
      )}

      {!isSupported && !isListening && (
        <div className="mt-7 max-w-sm text-center">
          <p className="text-sm text-white/50">
            Voice input is not supported in this browser.
          </p>
          <button
            type="button"
            onClick={runDemo}
            className="mt-3 text-sm font-medium text-violet-300 underline decoration-violet-300/40 underline-offset-4 transition hover:text-white"
          >
            Try the demo request instead
          </button>
        </div>
      )}
    </div>
  );
}
