"use client";

import { useEffect, useRef, useState } from "react";
import {
  STORAGE_KEY,
  filterTasks,
  formatDeadline,
  getStatus,
  parseStoredTasks,
  serializeTasks,
  sortTasks,
  validateTaskInput,
  type Filter,
  type Task,
} from "@/lib/tasks";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

const inputClass =
  "w-full rounded-md border-2 border-neutral-500 bg-transparent px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const buttonClass =
  "rounded-md border-2 border-neutral-500 px-3 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const primaryClass =
  "rounded-md border-2 border-blue-800 bg-blue-800 px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export default function TodoApp() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [filter, setFilter] = useState<Filter>("all");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editError, setEditError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const nextOrder = useRef(0);

  useEffect(() => {
    let stored: Task[] = [];
    try {
      stored = parseStoredTasks(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      stored = [];
    }
    nextOrder.current = stored.reduce((m, t) => Math.max(m, t.order + 1), 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load once from localStorage after mount
    setTasks(stored);
    setNow(new Date());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeTasks(tasks));
    } catch {
      // Storage unavailable or full: keep working in memory.
    }
  }, [tasks, loaded]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    const result = validateTaskInput(title, date, time);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setNow(new Date());
    setTasks((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: result.title,
        deadline: result.deadline,
        completed: false,
        order: nextOrder.current++,
      },
    ]);
    setTitle("");
    setDate("");
    setTime("");
    setAnnouncement(`Added task: ${result.title}`);
  }

  function toggle(task: Task) {
    setNow(new Date());
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t)));
    setAnnouncement(`${task.title} marked ${task.completed ? "not done" : "done"}`);
  }

  function remove(task: Task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setAnnouncement(`Deleted task: ${task.title}`);
  }

  function startEdit(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDate(task.deadline?.date ?? "");
    setEditTime(task.deadline?.time ?? "");
    setEditError("");
  }

  function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    const result = validateTaskInput(editTitle, editDate, editTime);
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    setNow(new Date());
    setTasks((prev) =>
      prev.map((t) => (t.id === editingId ? { ...t, title: result.title, deadline: result.deadline } : t)),
    );
    setEditingId(null);
    setAnnouncement(`Saved task: ${result.title}`);
  }

  const visible = sortTasks(filterTasks(tasks, filter));

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={addTask} noValidate className="flex flex-col gap-3" aria-label="Add a task">
        <div>
          <label htmlFor="new-title" className="mb-1 block font-medium">
            Task
          </label>
          <input
            id="new-title"
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "add-error" : undefined}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <div>
            <label htmlFor="new-date" className="mb-1 block font-medium">
              Deadline date (optional)
            </label>
            <input id="new-date" type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label htmlFor="new-time" className="mb-1 block font-medium">
              Deadline time (optional)
            </label>
            <input id="new-time" type="time" className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        {error && (
          <p id="add-error" role="alert" className="font-semibold text-red-800 dark:text-red-300">
            {error}
          </p>
        )}
        <button type="submit" className={primaryClass}>
          Add
        </button>
      </form>

      <div role="group" aria-label="Filter tasks" className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`${buttonClass} ${filter === f.value ? "border-blue-800 bg-blue-800 text-white" : ""}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p>{loaded ? "No tasks to show." : "Loading…"}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((task) => {
            const status = getStatus(task, now);
            if (editingId === task.id) {
              return (
                <li key={task.id} className="rounded-md border-2 border-neutral-500 p-3">
                  <form onSubmit={saveEdit} noValidate className="flex flex-col gap-3" aria-label={`Edit ${task.title}`}>
                    <div>
                      <label htmlFor={`edit-title-${task.id}`} className="mb-1 block font-medium">
                        Edit task title
                      </label>
                      <input
                        id={`edit-title-${task.id}`}
                        className={inputClass}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={200}
                        autoFocus
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                      <div>
                        <label htmlFor={`edit-date-${task.id}`} className="mb-1 block font-medium">
                          Edit deadline date
                        </label>
                        <input
                          id={`edit-date-${task.id}`}
                          type="date"
                          className={inputClass}
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor={`edit-time-${task.id}`} className="mb-1 block font-medium">
                          Edit deadline time
                        </label>
                        <input
                          id={`edit-time-${task.id}`}
                          type="time"
                          className={inputClass}
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                        />
                      </div>
                    </div>
                    {editError && (
                      <p role="alert" className="font-semibold text-red-800 dark:text-red-300">
                        {editError}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <button type="submit" className={primaryClass}>
                        Save
                      </button>
                      <button type="button" className={buttonClass} onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </li>
              );
            }
            return (
              <li
                key={task.id}
                data-status={status}
                className={`rounded-md border-2 p-3 ${
                  status === "overdue"
                    ? "border-red-800 dark:border-red-300"
                    : status === "due-today"
                      ? "border-amber-700 dark:border-amber-300"
                      : "border-neutral-500"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    id={`done-${task.id}`}
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggle(task)}
                    className="mt-1 h-6 w-6 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`done-${task.id}`}
                      className={`block break-words font-medium ${task.completed ? "line-through" : ""}`}
                    >
                      {task.title}
                      {task.completed && <span className="sr-only"> (done)</span>}
                    </label>
                    {task.deadline && (
                      <p className="text-sm">
                        Due: <span>{formatDeadline(task.deadline)}</span>
                      </p>
                    )}
                    {status === "overdue" && (
                      <p className="text-sm font-bold text-red-800 dark:text-red-300">⚠ Overdue</p>
                    )}
                    {status === "due-today" && (
                      <p className="text-sm font-bold text-amber-800 dark:text-amber-300">Due today</p>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex gap-2 pl-9">
                  <button type="button" className={buttonClass} onClick={() => startEdit(task)} aria-label={`Edit ${task.title}`}>
                    Edit
                  </button>
                  <button type="button" className={buttonClass} onClick={() => remove(task)} aria-label={`Delete ${task.title}`}>
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
