import type { Thread } from "@/hooks/useThreads";

const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

/** "3 minutes ago" / "5 hours ago" within 24h, otherwise "Jul 26". */
export function relativeTime(ts: number, now = Date.now()): string {
  const diff = Math.max(0, now - ts);
  if (diff < MIN) return "Just now";
  if (diff < HOUR) {
    const m = Math.floor(diff / MIN);
    return `${m} minute${m === 1 ? "" : "s"} ago`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  const d = new Date(ts);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export interface ThreadGroup {
  label: string;
  threads: Thread[];
}

function startOfDay(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Groups unpinned threads into Today / Yesterday / Previous 7 Days /
 *  Previous 30 Days / "<Month> <Year>" buckets, newest first. */
export function groupThreads(threads: Thread[], now = Date.now()): ThreadGroup[] {
  const sorted = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);
  const today = startOfDay(now);
  const order: string[] = [];
  const map = new Map<string, Thread[]>();

  const push = (label: string, t: Thread) => {
    if (!map.has(label)) {
      map.set(label, []);
      order.push(label);
    }
    map.get(label)!.push(t);
  };

  for (const t of sorted) {
    const day = startOfDay(t.updatedAt);
    if (day >= today) push("Today", t);
    else if (day >= today - DAY) push("Yesterday", t);
    else if (day > today - 7 * DAY) push("Previous 7 Days", t);
    else if (day > today - 30 * DAY) push("Previous 30 Days", t);
    else
      push(
        new Date(t.updatedAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }),
        t
      );
  }

  return order.map((label) => ({ label, threads: map.get(label)! }));
}
