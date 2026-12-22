import { useState, memo, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Check, Copy, FileText as FileIcon, Pencil, RefreshCw, ThumbsDown, ThumbsUp, Share2 } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { parseMessage, parseSearchMeta } from "@/lib/attachment";
import { FollowUps, SearchSources } from "./SearchSources";
import { LiveCodePreview, TelemetryOutput } from "./StructuredOutput";
import { parseTelemetry } from "@/lib/command";

interface ChatMessageProps {
  content: string;
  isUser: boolean;
  timestamp?: string;
  isStreaming?: boolean;
  isLast?: boolean;
  onRegenerate?: () => void;
  onEdit?: (newContent: string) => void;
  onFollowUp?: (question: string) => void;
}

function CodeBlock({ inline, className, children, isDark, streaming }: { inline?: boolean; className?: string; children?: ReactNode; isDark: boolean; streaming?: boolean }) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const codeString = String(children).replace(/\n$/, "");

  if (inline) return <code className={className}>{children}</code>;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="group relative my-3 overflow-hidden rounded-xl border border-border bg-muted/40">
      <div className="flex items-center justify-between border-b border-border bg-muted/60 px-3 py-1.5 text-xs">
        <span className="font-mono text-muted-foreground">{match?.[1] ?? "text"}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-muted-foreground transition hover:text-foreground"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={match?.[1] ?? "text"}
        style={isDark ? oneDark : oneLight}
        customStyle={{ margin: 0, padding: "1rem", background: "transparent", fontSize: "0.85rem" }}
        PreTag="div"
      >
        {codeString}
      </SyntaxHighlighter>
      {!streaming && <LiveCodePreview code={codeString} language={match?.[1] ?? 'text'} />}
    </div>
  );
}

export const ChatMessage = memo(function ChatMessage({
  content,
  isUser,
  timestamp,
  isStreaming,
  isLast,
  onRegenerate,
  onEdit,
  onFollowUp,
}: ChatMessageProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState<"up" | "down" | null>(null);
  const [editing, setEditing] = useState(false);
  const assistant = isUser ? null : parseSearchMeta(content);
  const parsed = isUser
    ? parseMessage(content)
    : { text: assistant!.text, fileName: undefined, imageUrl: undefined };
  if (isUser) parsed.text = parsed.text.split('\n\n[Command workspace context')[0];
  const sources = assistant?.meta?.sources ?? [];
  // Turn inline [n] markers into clickable links to the matching source.
  const answerText = sources.length
    ? parsed.text.replace(/\[(\d{1,2})\]/g, (m, n) => {
        const src = sources[Number(n) - 1];
        return src ? `[${n}](${src.url})` : m;
      })
    : parsed.text;
  const telemetry = !isUser && !isStreaming ? parseTelemetry(answerText) : null;
  const [draft, setDraft] = useState(parsed.text);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(isUser ? content : parsed.text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: isUser ? content : parsed.text, title: "Sajilox.AI" });
      } else {
        await navigator.clipboard.writeText(isUser ? content : parsed.text);
        toast.success("Copied — ready to share");
      }
    } catch { /* user cancelled */ }
  };

  return (
    <div className={cn("group flex w-full animate-fade-in-up", isUser ? "justify-end" : "justify-start")}>
      <div className={cn("flex max-w-full flex-col gap-1.5", isUser ? "items-end" : "items-start w-full")}>
        {isUser ? (
          editing ? (
            <div className="w-full max-w-2xl rounded-2xl border border-primary/40 bg-card p-3 shadow-soft">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full resize-none rounded-lg bg-transparent p-2 text-sm outline-none"
                rows={Math.min(8, Math.max(2, draft.split("\n").length))}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => { setDraft(content); setEditing(false); }}>
                  Cancel
                </Button>
                <Button size="sm" onClick={() => { setEditing(false); onEdit?.(draft); }}>
                  Send
                </Button>
              </div>
            </div>
          ) : (
            // One bubble per message: image, file chip and text live together.
            <div className="max-w-[85%] overflow-hidden rounded-2xl rounded-br-md bg-primary text-primary-foreground shadow-soft md:max-w-[70%]">
              {parsed.imageUrl && (
                <img
                  src={parsed.imageUrl}
                  alt={parsed.text || "Attached photo"}
                  loading="lazy"
                  className="block max-h-72 w-full bg-muted object-contain"
                />
              )}
              {(parsed.fileName || parsed.text) && (
                <div className="flex flex-col items-end gap-1.5 px-4 py-2.5">
                  {parsed.fileName && (
                    <div className="inline-flex max-w-full items-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-1 text-xs">
                      <FileIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{parsed.fileName}</span>
                    </div>
                  )}
                  {parsed.text && (
                    <p className="w-full whitespace-pre-wrap text-left text-sm leading-relaxed">
                      {parsed.text}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        ) : (
          <div className="w-full max-w-full">
            {sources.length > 0 && <SearchSources sources={sources} />}
            <div className="prose-chat w-full">
              {telemetry ? <TelemetryOutput data={telemetry} /> :
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code: (props) => <CodeBlock {...props} isDark={isDark} streaming={isStreaming} />,
                  a: ({ href, children, ...rest }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
                      {children}
                    </a>
                  ),
                }}
              >
                {answerText || (isStreaming ? "" : " ")}
              </ReactMarkdown>}
              {isStreaming && <span className="stream-caret" />}
            </div>
            {!isStreaming && (
              <FollowUps questions={assistant?.meta?.followups ?? []} onSelect={onFollowUp} />
            )}
          </div>
        )}

        {/* Action bar */}
        {!isStreaming && (
          <div
            className={cn(
              "flex items-center gap-0.5 text-muted-foreground opacity-0 transition-opacity",
              "group-hover:opacity-100 focus-within:opacity-100",
              isUser ? "justify-end" : "justify-start"
            )}
          >
            <button onClick={handleCopy} aria-label="Copy" className="rounded-md p-1.5 hover:bg-muted hover:text-foreground">
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            {isUser && onEdit && (
              <button onClick={() => setEditing(true)} aria-label="Edit" className="rounded-md p-1.5 hover:bg-muted hover:text-foreground">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {!isUser && (
              <>
                {isLast && onRegenerate && (
                  <button onClick={onRegenerate} aria-label="Regenerate" className="rounded-md p-1.5 hover:bg-muted hover:text-foreground">
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={() => setLiked(liked === "up" ? null : "up")}
                  aria-label="Like"
                  className={cn("rounded-md p-1.5 hover:bg-muted hover:text-foreground", liked === "up" && "text-success")}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setLiked(liked === "down" ? null : "down")}
                  aria-label="Dislike"
                  className={cn("rounded-md p-1.5 hover:bg-muted hover:text-foreground", liked === "down" && "text-danger")}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </button>
                <button onClick={handleShare} aria-label="Share" className="rounded-md p-1.5 hover:bg-muted hover:text-foreground">
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {timestamp && <span className="ml-1 text-[10px]">{timestamp}</span>}
          </div>
        )}
      </div>
    </div>
  );
});
