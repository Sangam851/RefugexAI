import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

const getCtor = (): (new () => SpeechRecognitionLike) | undefined =>
  (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;

interface Options {
  lang?: string;
  /** Called with the final + interim text so the caller can fill the input. */
  onTranscript: (text: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
}

export const useSpeechRecognition = ({ lang = "ne-NP", onTranscript, onError }: Options) => {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = typeof window !== "undefined" && !!getCtor();

  const stop = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    setListening(false);
    setInterim("");
  }, []);

  useEffect(() => () => recRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      onError?.("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (recRef.current) return;

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interimText += res[0].transcript;
      }
      setInterim(interimText);
      if (finalText) onTranscript(finalText, true);
      else if (interimText) onTranscript(interimText, false);
    };

    rec.onerror = (event: any) => {
      const code = event?.error;
      const message =
        code === "not-allowed" || code === "service-not-allowed"
          ? "Microphone access was blocked. Allow it in your browser settings."
          : code === "no-speech"
          ? "We didn't catch that — try speaking again."
          : "Voice input stopped unexpectedly. Please try again.";
      onError?.(message);
      stop();
    };

    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      setInterim("");
    };

    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      stop();
    }
  }, [lang, onTranscript, onError, stop]);

  const toggle = useCallback(() => (listening ? stop() : start()), [listening, start, stop]);

  return { supported, listening, interim, start, stop, toggle };
};
