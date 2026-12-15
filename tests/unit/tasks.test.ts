import { describe, expect, it } from "vitest";
import {
  deadlineToMs,
  filterTasks,
  getStatus,
  parseStoredTasks,
  serializeTasks,
  sortTasks,
  validateTaskInput,
  type Task,
} from "@/lib/tasks";

const task = (id: string, order: number, deadline: Task["deadline"], completed = false): Task => ({
  id,
  title: id,
  deadline,
  completed,
  order,
});

describe("sorting", () => {
  it("AC-9: soonest first, no deadline last, ties keep insertion order", () => {
    const tasks = [
      task("none1", 0, null),
      task("late", 1, { date: "2030-01-02", time: null }),
      task("tieA", 2, { date: "2030-01-01", time: "10:00" }),
      task("tieB", 3, { date: "2030-01-01", time: "10:00" }),
      task("none2", 4, null),
      task("dateOnly", 5, { date: "2030-01-01", time: null }),
    ];
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(["tieA", "tieB", "dateOnly", "late", "none1", "none2"]);
  });
});

describe("status", () => {
  const now = new Date(2030, 5, 15, 12, 0, 0);
  it("AC-10: date-only deadline is due until the end of that local day", () => {
    const t = task("a", 0, { date: "2030-06-15", time: null });
    expect(getStatus(t, new Date(2030, 5, 15, 23, 59, 59, 0))).toBe("due-today");
    expect(getStatus(t, new Date(2030, 5, 16, 0, 0, 0, 0))).toBe("overdue");
    expect(deadlineToMs(t.deadline!)).toBe(new Date(2030, 5, 15, 23, 59, 59, 999).getTime());
  });
  it("AC-10: past deadline is overdue, today's is due today, future is neither", () => {
    expect(getStatus(task("a", 0, { date: "2030-06-14", time: null }), now)).toBe("overdue");
    expect(getStatus(task("a", 0, { date: "2030-06-15", time: "08:00" }), now)).toBe("overdue");
    expect(getStatus(task("a", 0, { date: "2030-06-15", time: "18:00" }), now)).toBe("due-today");
    expect(getStatus(task("a", 0, { date: "2030-06-16", time: null }), now)).toBe("none");
    expect(getStatus(task("a", 0, null), now)).toBe("none");
  });
  it("AC-10: completed tasks are neither overdue nor due today", () => {
    expect(getStatus(task("a", 0, { date: "2030-06-14", time: null }, true), now)).toBe("none");
    expect(getStatus(task("a", 0, { date: "2030-06-15", time: "18:00" }, true), now)).toBe("none");
  });
});

describe("validation", () => {
  it("AC-4: rejects empty and whitespace titles", () => {
    expect(validateTaskInput("", "", "").ok).toBe(false);
    expect(validateTaskInput("   ", "", "").ok).toBe(false);
    expect(validateTaskInput("  Milk ", "", "")).toEqual({ ok: true, title: "Milk", deadline: null });
  });
  it("AC-5: keeps the chosen date and rejects a time without a date", () => {
    expect(validateTaskInput("a", "2030-03-04", "09:30")).toEqual({
      ok: true,
      title: "a",
      deadline: { date: "2030-03-04", time: "09:30" },
    });
    expect(validateTaskInput("a", "", "09:30").ok).toBe(false);
    expect(validateTaskInput("a", "2030-02-31", "").ok).toBe(false);
  });
});

describe("filters", () => {
  it("AC-12: filters active and completed", () => {
    const tasks = [task("a", 0, null), task("b", 1, null, true)];
    expect(filterTasks(tasks, "all")).toHaveLength(2);
    expect(filterTasks(tasks, "active").map((t) => t.id)).toEqual(["a"]);
    expect(filterTasks(tasks, "completed").map((t) => t.id)).toEqual(["b"]);
  });
});

describe("storage", () => {
  it("AC-13: round-trips tasks", () => {
    const tasks = [task("a", 0, { date: "2030-01-01", time: "10:00" }, true), task("b", 1, null)];
    expect(parseStoredTasks(serializeTasks(tasks))).toEqual(tasks);
  });
  it("AC-13: missing, corrupt or unknown-version data gives an empty list", () => {
    expect(parseStoredTasks(null)).toEqual([]);
    expect(parseStoredTasks("{not json")).toEqual([]);
    expect(parseStoredTasks("42")).toEqual([]);
    expect(parseStoredTasks(JSON.stringify({ version: 99, tasks: [] }))).toEqual([]);
    expect(parseStoredTasks(JSON.stringify({ version: 1, tasks: [{ id: 1 }] }))).toEqual([]);
    expect(parseStoredTasks(JSON.stringify({ version: 1, tasks: "x" }))).toEqual([]);
  });
});
