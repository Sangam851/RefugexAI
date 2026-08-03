import { Check, ChevronDown, Cpu, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AiModel } from "@/hooks/useModels";
import { cn } from "@/lib/utils";

interface ModelSelectorProps {
  models: AiModel[];
  active: AiModel | null;
  loading: boolean;
  error: string | null;
  onSelect: (id: string) => void;
  onRetry: () => void;
}

export const ModelSelector = ({
  models,
  active,
  loading,
  error,
  onSelect,
  onRetry,
}: ModelSelectorProps) => {
  if (loading && models.length === 0) {
    return (
      <span className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" />
        Loading models
      </span>
    );
  }

  if (error && models.length === 0) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={onRetry}
        className="h-7 rounded-full border border-destructive/40 px-2.5 text-xs text-destructive"
      >
        AI models unavailable · Retry
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-normal text-muted-foreground hover:text-foreground"
          aria-label="Select AI model"
        >
          <Cpu className="h-3.5 w-3.5" />
          <span className="max-w-[9rem] truncate">{active?.name ?? "Select model"}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Available models
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {models.map((m) => (
          <DropdownMenuItem
            key={m.id}
            onSelect={() => onSelect(m.id)}
            className="flex items-start gap-2"
          >
            <Check
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                active?.id === m.id ? "opacity-100 text-primary" : "opacity-0"
              )}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{m.name}</span>
              <span className="block truncate text-[11px] text-muted-foreground">
                {m.id}
                {m.contextLength ? ` · ${Math.round(m.contextLength / 1000)}K ctx` : ""}
                {m.vision ? " · vision" : ""}
              </span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};