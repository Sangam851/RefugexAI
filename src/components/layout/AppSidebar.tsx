import { useMemo, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import {
  MessageSquarePlus,
  Search,
  Pin,
  PinOff,
  MoreHorizontal,
  Pencil,
  Trash2,
  Settings,
  Info,
  Sun,
  Moon,
  Monitor,
  Folder,
  PanelLeft,
  Crown,
  HardDrive,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import type { Thread } from "@/hooks/useThreads";
import logo from "@/assets/logo.png";
import { useNavigate } from "react-router-dom";

interface AppSidebarProps {
  threads: Thread[];
  activeThreadId?: string;
  onNewChat: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
}

function groupByRecency(threads: Thread[]) {
  const now = Date.now();
  const day = 86400000;
  const groups: Record<string, Thread[]> = { Today: [], Yesterday: [], "Previous 7 days": [], Older: [] };
  for (const t of threads) {
    const age = now - t.updatedAt;
    if (age < day) groups.Today.push(t);
    else if (age < 2 * day) groups.Yesterday.push(t);
    else if (age < 7 * day) groups["Previous 7 days"].push(t);
    else groups.Older.push(t);
  }
  return groups;
}

export function AppSidebar({ threads, activeThreadId, onNewChat, onRename, onDelete, onTogglePin }: AppSidebarProps) {
  const [query, setQuery] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const { theme, setTheme } = useTheme();
  const { toggleSidebar, state } = useSidebar();
  const nav = useNavigate();
  const collapsed = state === "collapsed";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [threads, query]);

  const pinned = filtered.filter((t) => t.pinned);
  const unpinned = filtered.filter((t) => !t.pinned).sort((a, b) => b.updatedAt - a.updatedAt);
  const grouped = groupByRecency(unpinned);

  const openRename = (t: Thread) => {
    setRenameId(t.id);
    setRenameValue(t.title);
  };
  const submitRename = () => {
    if (renameId) onRename(renameId, renameValue);
    setRenameId(null);
  };

  return (
    <>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="gap-3 px-3 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card ring-1 ring-border">
                <img src={logo} alt="Sajilox.AI" width={32} height={32} className="h-full w-full object-contain" />
              </div>
              {!collapsed && <span className="font-serif text-lg tracking-tight">Sajilox<span className="text-primary">.AI</span></span>}
            </div>
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="h-8 w-8" aria-label="Toggle sidebar">
              <PanelLeft className="h-4 w-4" />
            </Button>
          </div>

          <Button
            onClick={onNewChat}
            className={cn(
              "group h-9 justify-start gap-2 rounded-xl bg-card text-foreground shadow-xs ring-1 ring-border hover:bg-muted",
              collapsed && "w-9 justify-center px-0"
            )}
          >
            <MessageSquarePlus className="h-4 w-4 text-primary" />
            {!collapsed && <span className="text-sm font-medium">New chat</span>}
          </Button>

          {!collapsed && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chats"
                className="h-8 border-transparent bg-sidebar-accent/60 pl-8 text-sm placeholder:text-muted-foreground focus-visible:border-primary/40 focus-visible:bg-card"
              />
            </div>
          )}
        </SidebarHeader>

        <SidebarContent className="scrollbar-thin px-2">
          {pinned.length > 0 && !collapsed && (
            <SidebarGroup>
              <SidebarGroupLabel className="flex items-center gap-1.5">
                <Pin className="h-3 w-3" /> Pinned
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {pinned.map((t) => (
                    <ThreadRow
                      key={t.id}
                      thread={t}
                      active={t.id === activeThreadId}
                      onRename={() => openRename(t)}
                      onDelete={() => onDelete(t.id)}
                      onTogglePin={() => onTogglePin(t.id)}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {Object.entries(grouped).map(([label, list]) =>
            list.length ? (
              <SidebarGroup key={label}>
                {!collapsed && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
                <SidebarGroupContent>
                  <SidebarMenu>
                    {list.map((t) => (
                      <ThreadRow
                        key={t.id}
                        thread={t}
                        active={t.id === activeThreadId}
                        onRename={() => openRename(t)}
                        onDelete={() => onDelete(t.id)}
                        onTogglePin={() => onTogglePin(t.id)}
                      />
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ) : null
          )}

          {threads.length === 0 && !collapsed && (
            <div className="mx-2 mt-6 rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              <Folder className="mx-auto mb-2 h-5 w-5 opacity-50" />
              No conversations yet.
              <br />
              Start a new chat to begin.
            </div>
          )}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          {!collapsed && (
            <div className="mb-2 rounded-xl border border-border bg-card/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <HardDrive className="h-3 w-3" /> Storage
                </div>
                <span className="text-[11px] tabular-nums text-muted-foreground">2.1 / 10 GB</span>
              </div>
              <Progress value={21} className="h-1.5" />
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-sidebar-accent">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-xs font-semibold text-primary-foreground">
                YO
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-medium">You</p>
                  <Badge className="h-4 gap-0.5 rounded-full bg-gradient-to-r from-primary to-accent px-1.5 text-[9px] font-semibold uppercase tracking-wide text-primary-foreground">
                    <Crown className="h-2.5 w-2.5" /> Pro
                  </Badge>
                </div>
                <p className="truncate text-[11px] text-muted-foreground">Free plan</p>
              </div>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Menu">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={() => setTheme("light")}>
                  <Sun className="mr-2 h-4 w-4" /> Light {theme === "light" && "✓"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("dark")}>
                  <Moon className="mr-2 h-4 w-4" /> Dark {theme === "dark" && "✓"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("system")}>
                  <Monitor className="mr-2 h-4 w-4" /> System {theme === "system" && "✓"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => nav("/settings")}>
                  <Settings className="mr-2 h-4 w-4" /> Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => nav("/about")}>
                  <Info className="mr-2 h-4 w-4" /> About
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </SidebarFooter>
      </Sidebar>

      <Dialog open={!!renameId} onOpenChange={(o) => !o && setRenameId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename conversation</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitRename()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenameId(null)}>Cancel</Button>
            <Button onClick={submitRename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ThreadRow({
  thread,
  active,
  onRename,
  onDelete,
  onTogglePin,
}: {
  thread: Thread;
  active: boolean;
  onRename: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}) {
  const navigate = useNavigate();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  return (
    <SidebarMenuItem>
      <div className="group/thread relative flex items-center">
        <SidebarMenuButton
          asChild
          isActive={active}
          className={cn(
            "group h-9 rounded-lg text-sm",
            active && "bg-sidebar-accent text-sidebar-accent-foreground"
          )}
        >
          <NavLink to={`/c/${thread.id}`} className="flex items-center gap-2">
            <span className="truncate">{thread.title}</span>
          </NavLink>
        </SidebarMenuButton>
        {!collapsed && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground opacity-0 transition hover:bg-background hover:text-foreground",
                  "group-hover/thread:opacity-100 data-[state=open]:opacity-100",
                  active && "opacity-100"
                )}
                aria-label="Chat options"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={onTogglePin}>
                {thread.pinned ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}
                {thread.pinned ? "Unpin" : "Pin"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onRename}>
                <Pencil className="mr-2 h-4 w-4" /> Rename
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-danger focus:text-danger"
                onClick={() => {
                  onDelete();
                  if (active) navigate("/");
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </SidebarMenuItem>
  );
}