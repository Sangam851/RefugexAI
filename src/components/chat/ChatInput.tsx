import { KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Camera, FileText, Globe, Image as ImageIcon, Loader2, Mic, Paperclip, Plus, Square, Telescope, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { extractTextFromFile, FileExtractionError, SUPPORTED_EXTENSIONS } from "@/lib/fileText";
import { appendOcrText, buildMessageWithFile, buildMessageWithImage } from "@/lib/attachment";
import { fileToCompressedDataUrl, ImageError } from "@/lib/image";
import { ocrImage } from "@/lib/ocr";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

export type ComposerMode = "chat" | "web" | "research";

interface ChatInputProps {
  onSend: (message: string, mode: ComposerMode) => void;
  disabled?: boolean;
  onStop?: () => void;
  isStreaming?: boolean;
}

const MAX_CHARS = 8000;

interface Attachment {
  name: string;
  content: string;
}

interface ImageAttachment {
  name: string;
  dataUrl: string;
}

export const ChatInput = ({ onSend, disabled, onStop, isStreaming }: ChatInputProps) => {
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<ComposerMode>("chat");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [image, setImage] = useState<ImageAttachment | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [ocrText, setOcrText] = useState("");
  const [ocrRunning, setOcrRunning] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const baseTextRef = useRef("");

  const handleTranscript = useCallback((text: string, isFinal: boolean) => {
    if (isFinal) {
      baseTextRef.current = `${baseTextRef.current}${baseTextRef.current ? " " : ""}${text.trim()}`;
      setMessage(baseTextRef.current);
    } else {
      setMessage(`${baseTextRef.current}${baseTextRef.current ? " " : ""}${text}`);
    }
  }, []);

  const { supported: micSupported, listening, toggle: toggleMic, stop: stopMic } =
    useSpeechRecognition({
      onTranscript: handleTranscript,
      onError: (m) => toast.error(m),
    });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 240) + "px";
  }, [message]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSend = () => {
    const text = message.trim();
    if ((!text && !attachment && !image) || disabled || extracting || loadingImage) return;
    if (listening) stopMic();
    const fallback = image
      ? "What's in this image?"
      : `Please analyze the attached file "${attachment?.name}".`;
    onSend(
      appendOcrText(
        buildMessageWithImage(
          buildMessageWithFile(text || fallback, attachment ?? undefined),
          image?.dataUrl
        ),
        image ? ocrText : ""
      ),
      mode
    );
    setMessage("");
    baseTextRef.current = "";
    setAttachment(null);
    setImage(null);
    setOcrText("");
    setMode("chat");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const notImplemented = (feature: string) => () =>
    toast(`${feature} coming soon`, { description: "Wired in the next update." });

  const handleMicToggle = () => {
    if (!micSupported) {
      toast.error("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    baseTextRef.current = message.trim();
    toggleMic();
  };

  const handleImageFile = useCallback(async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setLoadingImage(true);
    setOcrText("");
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setImage({ name: file.name || "photo.jpg", dataUrl });
      textareaRef.current?.focus();
      setOcrRunning(true);
      void ocrImage(dataUrl)
        .then(setOcrText)
        .finally(() => setOcrRunning(false));
    } catch (err) {
      toast.error(err instanceof ImageError ? err.message : "We couldn't attach that photo.");
    } finally {
      setLoadingImage(false);
    }
  }, []);

  const handleFiles = useCallback(async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      await handleImageFile(files);
      return;
    }
    setExtracting(true);
    try {
      const content = await extractTextFromFile(file);
      setAttachment({ name: file.name, content });
      toast.success(`Attached ${file.name}`);
      textareaRef.current?.focus();
    } catch (err) {
      toast.error(
        err instanceof FileExtractionError ? err.message : "We couldn't read that file."
      );
    } finally {
      setExtracting(false);
    }
  }, [handleImageFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
  };

  const charCount = message.length;
  const overLimit = charCount > MAX_CHARS;

  const modeChip =
    mode === "web"
      ? { label: "Web Search", icon: Globe, hint: "Live web results with sources" }
      : mode === "research"
      ? { label: "Deep Research", icon: Telescope, hint: "Multi-source structured report" }
      : null;

  const placeholder =
    mode === "web"
      ? "Search the web with Sajilox.AI…"
      : mode === "research"
      ? "Research a topic in depth…"
      : "Message Sajilox.AI…";

  return (
    <div className="px-3 pb-3 pt-2 md:px-4 md:pb-4">
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_EXTENSIONS.join(",")}
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleImageFile(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleImageFile(e.target.files);
          e.target.value = "";
        }}
      />
      {modeChip && (
        <div className="mx-auto mb-2 flex w-full max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <modeChip.icon className="h-3.5 w-3.5" />
            <span>{modeChip.label}</span>
            <span className="hidden text-primary/70 sm:inline">· {modeChip.hint}</span>
            <button
              type="button"
              onClick={() => setMode("chat")}
              className="ml-1 rounded-full p-0.5 hover:bg-primary/20"
              aria-label="Turn off"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
      {(attachment || extracting || listening || image || loadingImage || ocrRunning) && (
        <div className="mx-auto mb-2 flex w-full max-w-3xl flex-wrap items-center gap-2">
          {extracting && (
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Reading file…
            </div>
          )}
          {loadingImage && (
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Preparing photo…
            </div>
          )}
          {ocrRunning && (
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Reading text in photo…
            </div>
          )}
          {image && (
            <div className="group/img relative">
              <img
                src={image.dataUrl}
                alt={image.name}
                className="h-16 w-16 rounded-xl border border-border object-cover shadow-soft"
              />
              <button
                type="button"
                onClick={() => { setImage(null); setOcrText(""); }}
                className="absolute -right-1.5 -top-1.5 rounded-full border border-border bg-card p-0.5 text-muted-foreground shadow-soft hover:text-foreground"
                aria-label="Remove photo"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          {attachment && (
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs">
              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">{attachment.name}</span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="rounded-full p-0.5 hover:bg-muted"
                aria-label="Remove attachment"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          {listening && (
            <div className="inline-flex items-center gap-2 rounded-full border border-danger/30 bg-danger/10 px-3 py-1 text-xs font-medium text-danger">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-danger" />
              </span>
              Listening… tap the mic to stop
            </div>
          )}
        </div>
      )}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative mx-auto flex w-full max-w-3xl flex-col rounded-3xl border bg-card shadow-soft transition-all",
          "border-border focus-within:border-primary/50 focus-within:shadow-md-brand",
          dragging && "border-primary bg-primary/5"
        )}
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          className="max-h-60 min-h-[52px] w-full resize-none rounded-3xl bg-transparent px-5 pt-4 pb-1 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-between px-3 pb-2 pt-1">
          <div className="flex items-center gap-0.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-muted" aria-label="Attach">
                  <Plus className="h-4.5 w-4.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem
                  onClick={() => setMode(mode === "web" ? "chat" : "web")}
                  className={cn(mode === "web" && "bg-primary/10 text-primary")}
                >
                  <Globe className="mr-2 h-4 w-4" /> Web Search
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setMode(mode === "research" ? "chat" : "research")}
                  className={cn(mode === "research" && "bg-primary/10 text-primary")}
                >
                  <Telescope className="mr-2 h-4 w-4" /> Deep Research
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => imageInputRef.current?.click()}>
                  <ImageIcon className="mr-2 h-4 w-4" /> Upload image
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => cameraInputRef.current?.click()}>
                  <Camera className="mr-2 h-4 w-4" /> Camera
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                  <Paperclip className="mr-2 h-4 w-4" /> Upload file (.txt, .docx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                  <FileText className="mr-2 h-4 w-4" /> Upload PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleMicToggle}
              className={cn(
                "h-9 w-9 rounded-full hover:bg-muted",
                listening && "bg-danger/10 text-danger animate-pulse"
              )}
              aria-label={listening ? "Stop voice input" : "Start voice input"}
              aria-pressed={listening}
            >
              <Mic className="h-4.5 w-4.5" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                "text-[11px] tabular-nums text-muted-foreground",
                charCount > MAX_CHARS * 0.9 && "text-warning",
                overLimit && "text-danger"
              )}
            >
              {charCount > MAX_CHARS * 0.5 && `${charCount}/${MAX_CHARS}`}
            </span>
            {isStreaming ? (
              <Button
                onClick={onStop}
                size="icon"
                className="h-9 w-9 rounded-full bg-foreground text-background hover:bg-foreground/90"
                aria-label="Stop"
              >
                <Square className="h-4 w-4 fill-current" />
              </Button>
            ) : (
              <Button
                onClick={handleSend}
                disabled={
                  (!message.trim() && !attachment && !image) ||
                  disabled ||
                  overLimit ||
                  extracting ||
                  loadingImage
                }
                size="icon"
                className={cn(
                  "h-9 w-9 rounded-full gradient-brand text-primary-foreground shadow-soft transition-all",
                  "hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
                )}
                aria-label="Send"
              >
                <ArrowUp className="h-4.5 w-4.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
      <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">
        Sajilox.AI can make mistakes. Verify important information.
      </p>
    </div>
  );
};
