import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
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
  X,
  CheckSquare,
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
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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
import { groupThreads, relativeTime } from "@/lib/threadList";
import logo from "@/assets/logo.png";

interface AppSidebarProps {
  threads: Thread[];
  activeThreadId?: string;
  onNewChat: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export function AppSidebar({ threads, activeThreadId, onNewChat, onRename, onDelete, onTogglePin }: AppSidebarProps) {
  const [query, setQuery] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [sheetThread, setSheetThread] = useState<Thread | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();
  const { toggleSidebar, state, isMobile, openMobile, setOpenMobile } = useSidebar();
  const nav = useNavigate();
  const collapsed = state === "collapsed" && !isMobile;

  // Swipe right from the left screen edge opens the mobile drawer.
  useEffect(() => {
    if (!isMobile || openMobile) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      tracking = t.clientX < 24;
      startX = t.clientX;
      startY = t.clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      const t = e.touches[0];
      if (Math.abs(t.clientY - startY) > 40) { tracking = false; return; }
      if (t.clientX - startX > 60) {
        tracking = false;
        setOpenMobile(true);
      }
    };
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
    };
  }, [isMobile, openMobile, setOpenMobile]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => t.title.toLowerCase().includes(q));
  }, [threads, query]);

  const pinned = useMemo(
    () => filtered.filter((t) => t.pinned).sort((a, b) => b.updatedAt - a.updatedAt),
    [filtered]
  );
  const groups = useMemo(() => groupThreads(filtered.filter((t) => !t.pinned)), [filtered]);

  const exitSelect = () => {
    setSelectMode(false);
    setSelected([]);
  };
  const toggleSelected = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const bulkDelete = () => {
    selected.forEach((id) => onDelete(id));
    if (activeThreadId && selected.includes(activeThreadId)) nav("/");
    exitSelect();
  };

  const openRename = (t: Thread) => {
    setRenameId(t.id);
    setRenameValue(t.title);
  };
  const submitRename = () => {
    if (renameId) onRename(renameId, renameValue);
    setRenameId(null);
  };

  const rowProps = (t: Thread) => ({
    thread: t,
    active: t.id === activeThreadId,
    collapsed,
    isMobile,
    selectMode,
    selected: selected.includes(t.id),
    revealed: openRowId === t.id,
    onReveal: (open: boolean) => setOpenRowId(open ? t.id : null),
    onToggleSelected: () => toggleSelected(t.id),
    onLongPress: () => {
      setSelectMode(true);
      setSelected([t.id]);
    },
    onOpenSheet: () => setSheetThread(t),
    onNavigate: () => isMobile && setOpenMobile(false),
    onRename: () => openRename(t),
    onDelete: () => onDelete(t.id),
    onTogglePin: () => onTogglePin(t.id),
  });

  const hasResults = pinned.length > 0 || groups.length > 0;

  return (
    <>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="gap-3 px-3 py-3">
          {selectMode ? (
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={exitSelect} aria-label="Cancel selection">
                <X className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium">{selected.length} selected</span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="Select all"
                  onClick={() => setSelected(filtered.map((t) => t.id))}
                >
                  <CheckSquare className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-danger"
                  aria-label="Delete selected"
                  disabled={!selected.length}
                  onClick={bulkDelete}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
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
          )}

          <Button
            onClick={() => {
              onNewChat();
              if (isMobile) setOpenMobile(false);
            }}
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
                    <ThreadRow key={t.id} {...rowProps(t)} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {groups.map((g) => (
            <SidebarGroup key={g.label}>
              {!collapsed && <SidebarGroupLabel>{g.label}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {g.threads.map((t) => (
                    <ThreadRow key={t.id} {...rowProps(t)} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}

          {!collapsed && !hasResults && query.trim() && (
            <div className="mx-2 mt-6 text-center text-xs text-muted-foreground">No chats found</div>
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

      {/* Mobile bottom sheet for chat options */}
      <Sheet open={!!sheetThread} onOpenChange={(o) => !o && setSheetThread(null)}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-8">
          <SheetHeader className="text-left">
            <SheetTitle className="truncate text-base">{sheetThread?.title}</SheetTitle>
          </SheetHeader>
          <div className="mt-3 flex flex-col">
            <button
              className="flex items-center gap-3 rounded-xl px-3 py-4 text-left text-base hover:bg-muted"
              onClick={() => {
                if (sheetThread) onTogglePin(sheetThread.id);
                setSheetThread(null);
              }}
            >
              {sheetThread?.pinned ? <PinOff className="h-5 w-5" /> : <Pin className="h-5 w-5" />}
              {sheetThread?.pinned ? "Unpin" : "Pin"}
            </button>
            <button
              className="flex items-center gap-3 rounded-xl px-3 py-4 text-left text-base hover:bg-muted"
              onClick={() => {
                if (sheetThread) openRename(sheetThread);
                setSheetThread(null);
              }}
            >
              <Pencil className="h-5 w-5" /> Rename
            </button>
            <button
              className="flex items-center gap-3 rounded-xl px-3 py-4 text-left text-base text-danger hover:bg-muted"
              onClick={() => {
                if (sheetThread) {
                  onDelete(sheetThread.id);
                  if (sheetThread.id === activeThreadId) nav("/");
                }
                setSheetThread(null);
              }}
            >
              <Trash2 className="h-5 w-5" /> Delete
            </button>
          </div>
        </SheetContent>
      </Sheet>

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

interface ThreadRowProps {
  thread: Thread;
  active: boolean;
  collapsed: boolean;
  isMobile: boolean;
  selectMode: boolean;
  selected: boolean;
  revealed: boolean;
  onReveal: (open: boolean) => void;
  onToggleSelected: () => void;
  onLongPress: () => void;
  onOpenSheet: () => void;
  onNavigate: () => void;
  onRename: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}

function ThreadRow({
  thread,
  active,
  collapsed,
  isMobile,
  selectMode,
  selected,
  revealed,
  onReveal,
  onToggleSelected,
  onLongPress,
  onOpenSheet,
  onNavigate,
  onRename,
  onDelete,
  onTogglePin,
}: ThreadRowProps) {
  const navigate = useNavigate();
  const start = useRef<{ x: number; y: number } | null>(null);
  const axis = useRef<"none" | "x" | "y">("none");
  const pressTimer = useRef<number | null>(null);

  const clearPress = () => {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY };
    axis.current = "none";
    clearPress();
    pressTimer.current = window.setTimeout(() => {
      onLongPress();
      start.current = null;
    }, 500);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!start.current) return;
    const t = e.touches[0];
    const dx = t.clientX - start.current.x;
    const dy = t.clientY - start.current.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) clearPress();
    if (axis.current === "none") {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) axis.current = "y";
      else if (Math.abs(dx) > 8) axis.current = "x";
    }
    if (axis.current !== "x") return;
    if (dx < -40) onReveal(true);
    else if (dx > 40) onReveal(false);
  };
  const onTouchEnd = () => {
    clearPress();
    start.current = null;
  };

  const actions = (
    <>
      <button
        className="flex h-8 w-8 items-center justify-center rounded-md bg-sidebar-accent text-muted-foreground"
        aria-label={thread.pinned ? "Unpin chat" : "Pin chat"}
        onClick={() => { onTogglePin(); onReveal(false); }}
      >
        {thread.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
      </button>
      <button
        className="flex h-8 w-8 items-center justify-center rounded-md bg-sidebar-accent text-muted-foreground"
        aria-label="Rename chat"
        onClick={() => { onRename(); onReveal(false); }}
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        className="flex h-8 w-8 items-center justify-center rounded-md bg-sidebar-accent text-danger"
        aria-label="Delete chat"
        onClick={() => {
          onDelete();
          onReveal(false);
          if (active) navigate("/");
        }}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </>
  );

  return (
    <SidebarMenuItem>
      <div
        className="group/thread relative flex items-center overflow-hidden"
        onTouchStart={isMobile ? onTouchStart : undefined}
        onTouchMove={isMobile ? onTouchMove : undefined}
        onTouchEnd={isMobile ? onTouchEnd : undefined}
      >
        {isMobile && (
          <div className="absolute right-1 top-1/2 z-0 flex -translate-y-1/2 items-center gap-1">{actions}</div>
        )}

        <div
          className={cn(
            "relative z-10 flex w-full items-center bg-sidebar transition-transform duration-200",
            isMobile && revealed && "-translate-x-[116px]"
          )}
        >
          {selectMode && !collapsed && (
            <Checkbox
              checked={selected}
              onCheckedChange={onToggleSelected}
              className="ml-1 mr-1 shrink-0"
              aria-label={`Select ${thread.title}`}
            />
          )}

          <SidebarMenuButton
            asChild={!selectMode}
            isActive={active}
            onClick={selectMode ? onToggleSelected : undefined}
            className={cn(
              "group h-auto min-h-9 flex-1 rounded-lg py-1.5 text-sm",
              active && "bg-sidebar-accent text-sidebar-accent-foreground"
            )}
          >
            {selectMode ? (
              <div className="flex min-w-0 flex-col items-start">
                <span className="w-full truncate">{thread.title}</span>
                {!collapsed && (
                  <span className="w-full text-left text-[10px] text-muted-foreground">{relativeTime(thread.updatedAt)}</span>
                )}
              </div>
            ) : (
              <NavLink
                to={`/c/${thread.id}`}
                onClick={onNavigate}
                className="flex min-w-0 flex-col items-start gap-0"
              >
                <span className="w-full truncate">{thread.title}</span>
                {!collapsed && (
                  <span className="w-full text-left text-[10px] text-muted-foreground">{relativeTime(thread.updatedAt)}</span>
                )}
              </NavLink>
            )}
          </SidebarMenuButton>

          {!collapsed && !selectMode && (
            isMobile ? (
              <button
                onClick={(e) => { e.stopPropagation(); onOpenSheet(); }}
                className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md bg-sidebar text-muted-foreground"
                aria-label="Chat options"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            ) : (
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
            )
          )}
        </div>
      </div>
    </SidebarMenuItem>
  );
}
