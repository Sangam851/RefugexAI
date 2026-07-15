import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { ArrowUp, Camera, FileText, Globe, Image as ImageIcon, Mic, Paperclip, Plus, Square, Telescope, X } from "lucide-react";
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

export type ComposerMode = "chat" | "web" | "research";

interface ChatInputProps {
  onSend: (message: string, mode: ComposerMode) => void;
  disabled?: boolean;
  onStop?: () => void;
  isStreaming?: boolean;
}

const MAX_CHARS = 8000;

export const ChatInput = ({ onSend, disabled, onStop, isStreaming }: ChatInputProps) => {
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mode, setMode] = useState<ComposerMode>("chat");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
    if (message.trim() && !disabled) {
      onSend(message.trim(), mode);
      setMessage("");
      setMode("chat");
    }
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
    setRecording((r) => !r);
    toast(recording ? "Recording stopped" : "Voice input coming soon");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) {
      toast(`${e.dataTransfer.files.length} file(s) ready`, {
        description: "Attachment support ships in Phase 3.",
      });
    }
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
                <DropdownMenuItem onClick={notImplemented("Image upload")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> Upload image
                </DropdownMenuItem>
                <DropdownMenuItem onClick={notImplemented("Camera")}>
                  <Camera className="mr-2 h-4 w-4" /> Camera
                </DropdownMenuItem>
                <DropdownMenuItem onClick={notImplemented("File upload")}>
                  <Paperclip className="mr-2 h-4 w-4" /> Upload file
                </DropdownMenuItem>
                <DropdownMenuItem onClick={notImplemented("PDF analysis")}>
                  <FileText className="mr-2 h-4 w-4" /> Upload PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleMicToggle}
              className={cn("h-9 w-9 rounded-full hover:bg-muted", recording && "text-danger")}
              aria-label="Voice"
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
                disabled={!message.trim() || disabled || overLimit}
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
