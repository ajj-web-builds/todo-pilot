export const STORAGE_KEY = "todo-pilot:v1";
export const STORAGE_VERSION = 1;
export const MAX_TITLE_LENGTH = 200;

export type Deadline = { date: string; time: string | null };

export type Task = {
  id: string;
  title: string;
  deadline: Deadline | null;
  completed: boolean;
  order: number;
};

export type Filter = "all" | "active" | "completed";
export type TaskStatus = "overdue" | "due-today" | "none";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseDate(date: string): [number, number, number] | null {
  const m = DATE_RE.exec(date);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(y, mo - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo - 1 || check.getDate() !== d) return null;
  return [y, mo, d];
}

/** Local-time instant of a deadline. A date with no time is the end of that local day. */
export function deadlineToMs(deadline: Deadline): number {
  const parts = parseDate(deadline.date);
  if (!parts) return Number.NaN;
  const [y, mo, d] = parts;
  const t = deadline.time ? TIME_RE.exec(deadline.time) : null;
  if (t) return new Date(y, mo - 1, d, Number(t[1]), Number(t[2]), 0, 0).getTime();
  return new Date(y, mo - 1, d, 23, 59, 59, 999).getTime();
}

export function localDateString(now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Soonest deadline first, no deadline last, ties keep the order added. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const am = a.deadline ? deadlineToMs(a.deadline) : Number.POSITIVE_INFINITY;
    const bm = b.deadline ? deadlineToMs(b.deadline) : Number.POSITIVE_INFINITY;
    if (am !== bm) return am < bm ? -1 : 1;
    return a.order - b.order;
  });
}

export function getStatus(task: Task, now: Date): TaskStatus {
  if (task.completed || !task.deadline) return "none";
  const ms = deadlineToMs(task.deadline);
  if (Number.isNaN(ms)) return "none";
  if (ms < now.getTime()) return "overdue";
  if (task.deadline.date === localDateString(now)) return "due-today";
  return "none";
}

export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  if (filter === "active") return tasks.filter((t) => !t.completed);
  if (filter === "completed") return tasks.filter((t) => t.completed);
  return tasks;
}

export type ValidationResult =
  | { ok: true; title: string; deadline: Deadline | null }
  | { ok: false; error: string };

export function validateTaskInput(title: string, date: string, time: string): ValidationResult {
  const trimmed = title.trim();
  if (!trimmed) return { ok: false, error: "Enter a task title." };
  if (trimmed.length > MAX_TITLE_LENGTH)
    return { ok: false, error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
  if (!date && time) return { ok: false, error: "Choose a date to go with the time." };
  if (!date) return { ok: true, title: trimmed, deadline: null };
  if (!parseDate(date)) return { ok: false, error: "Enter a valid date." };
  if (time && !TIME_RE.test(time)) return { ok: false, error: "Enter a valid time." };
  return { ok: true, title: trimmed, deadline: { date, time: time || null } };
}

export function formatDeadline(deadline: Deadline): string {
  const parts = parseDate(deadline.date);
  if (!parts) return "";
  const [y, mo, d] = parts;
  const dateText = new Date(y, mo - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  if (!deadline.time) return dateText;
  const t = TIME_RE.exec(deadline.time);
  if (!t) return dateText;
  const timeText = new Date(y, mo - 1, d, Number(t[1]), Number(t[2])).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${dateText}, ${timeText}`;
}

export function serializeTasks(tasks: Task[]): string {
  return JSON.stringify({ version: STORAGE_VERSION, tasks });
}

/** Parse stored data. Missing, corrupt or unknown-version data gives an empty list. */
export function parseStoredTasks(raw: string | null): Task[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return [];
    const { version, tasks } = data as { version?: unknown; tasks?: unknown };
    if (version !== STORAGE_VERSION || !Array.isArray(tasks)) return [];
    const out: Task[] = [];
    for (const item of tasks) {
      if (!item || typeof item !== "object") return [];
      const t = item as Record<string, unknown>;
      if (
        typeof t.id !== "string" ||
        typeof t.title !== "string" ||
        typeof t.completed !== "boolean" ||
        typeof t.order !== "number" ||
        !Number.isFinite(t.order)
      )
        return [];
      let deadline: Deadline | null = null;
      if (t.deadline !== null && t.deadline !== undefined) {
        const dl = t.deadline as Record<string, unknown>;
        if (typeof dl !== "object" || typeof dl.date !== "string" || !parseDate(dl.date)) return [];
        if (dl.time !== null && (typeof dl.time !== "string" || !TIME_RE.test(dl.time))) return [];
        deadline = { date: dl.date, time: (dl.time as string | null) ?? null };
      }
      out.push({ id: t.id, title: t.title.slice(0, MAX_TITLE_LENGTH), deadline, completed: t.completed, order: t.order });
    }
    return out;
  } catch {
    return [];
  }
}
