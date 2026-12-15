# Spec

> Owner: Nori (PM). Builders: do not change this file except to record clarified facts in the same PR as the work.

## Goal
A simple personal to-do list where each task can have a deadline, so Anthony can see at a glance what is due soon, due today, or overdue. Success: it works on a phone, keeps tasks after a reload, and passes every CI check.

## Users
Anthony, mostly on his phone (360px wide and up), sometimes on desktop. He wants to add a task quickly, give it a deadline if it has one, and check it off.

## Pages and features
| ID | Page or feature | Behavior | Priority |
| --- | --- | --- | --- |
| P-1 | Task list (home) | Replace the starter page with the to-do list. One h1. | Must |
| P-2 | Add task | Title input (required) plus optional deadline date and optional deadline time. Adding with Enter or the Add button works. Empty or whitespace-only titles are rejected with a visible message. A time without a date is not allowed. | Must |
| P-3 | Edit task | Change a task's title and its deadline (add, change, or clear the deadline). Cancel leaves it unchanged. | Must |
| P-4 | Complete / uncomplete | A checkbox toggles done. Completed tasks are marked as done (strikethrough plus the checked state), not by color alone. | Must |
| P-5 | Delete task | Removes the task. No confirm, no undo. | Must |
| P-6 | Deadlines | A deadline is a date, optionally with a time. It is read and shown in the browser's local time zone, never shifted to UTC. A date with no time counts as due at the end of that local day (23:59:59.999 local). | Must |
| P-7 | Sorting | Soonest deadline first. Tasks with no deadline come last. Ties keep the order the tasks were added. Completed tasks follow the same sort within whatever filter is shown. | Must |
| P-8 | Overdue and due today | An active task is overdue when its deadline is before now, and due today when its deadline falls on today's local date and it is not overdue. Completed tasks are never highlighted. Each state shows text ("⚠ Overdue", "Due today"), so it does not rely on color alone. Rechecked on page load and when the page becomes visible again. | Must |
| P-9 | Filters | All, Active, Completed as buttons with aria-pressed. Default is All. Sorting applies inside each filter. | Must |
| P-10 | Persistence | Tasks are saved in localStorage under the versioned key `todo-pilot:v1` and restored on reload. Missing, corrupt, or unknown-version data starts an empty list. | Must |

## Design direction
Clean and simple, mobile-first at 360px, no horizontal scroll. Bold status labels. WCAG 2.2 AA: semantic HTML, labeled inputs, visible focus, keyboard operable, AA contrast. Added, deleted, completed and saved changes are announced politely through an aria-live region.

## Data
Each task: id, title (max 200 characters), deadline (null, or local date `YYYY-MM-DD` plus optional local time `HH:mm`), completed flag, created order. Stored only in localStorage on the user's device. No backend, no auth, no external services, no analytics, no secrets, no env vars.

## Integrations
None.

## Out of scope
Accounts, sync across devices, notifications or reminders, recurring tasks, subtasks, tags or priorities, drag-and-drop reordering.
