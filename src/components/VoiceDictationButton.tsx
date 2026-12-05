"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface VoiceDictationButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

/**
 * Dictado de voz a texto en el navegador (Web Speech API).
 * Solo transcribe localmente al campo de texto: no almacena audio ni actúa como chatbot (respeta P2).
 */
export function VoiceDictationButton({
  onTranscript,
  disabled = false,
}: VoiceDictationButtonProps) {
  const { locale, dict } = useI18n();
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    setSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  if (!supported) {
    return null;
  }

  function handleToggle() {
    if (disabled) return;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = locale === "en" ? "en-US" : "es-PE";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const pieces: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          pieces.push(res[0].transcript.trim());
        }
      }
      const joined = pieces.join(" ").trim();
      if (joined) {
        onTranscript(joined);
      }
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={listening}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-heading text-[11px] font-bold transition disabled:opacity-50 ${
        listening
          ? "border-error bg-red-50 text-error"
          : "border-azul-cobalto/30 bg-crema text-azul-cobalto hover:bg-azul-cobalto hover:text-crema"
      }`}
    >
      <svg
        className="h-3.5 w-3.5 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10a7 7 0 0 0 14 0" strokeLinecap="round" />
        <path d="M12 17v4M8 21h8" strokeLinecap="round" />
      </svg>
      <span>{listening ? dict.voice.listening : dict.voice.start}</span>
    </button>
  );
}
