# Acceptance criteria

Every item is testable, has an ID, and links to the test that proves it. A PR is not done until its items have passing tests. Tests include the ID in their name.

| ID | Criterion (given / when / then) | Spec ref | Test |
| --- | --- | --- | --- |
| AC-1 | The home page loads and shows an h1 heading. | P-1 | tests/e2e/smoke.spec.ts |
| AC-2 | GET /api/health returns 200 with status "ok". | n/a | tests/unit/health.test.ts, tests/e2e/smoke.spec.ts |
| AC-3 | The home page has no horizontal scroll on mobile and desktop. | P-1 | tests/e2e/smoke.spec.ts, tests/e2e/todo.spec.ts |
| AC-4 | Adding a task with a title shows it in the list; an empty or whitespace title is rejected with a visible message. | P-2 | tests/e2e/todo.spec.ts, tests/unit/tasks.test.ts |
| AC-5 | A task can be given a deadline date, and optionally a time; it shows in local time and stays on the chosen date (no UTC day shift). | P-2, P-6 | tests/e2e/todo.spec.ts, tests/unit/tasks.test.ts |
| AC-6 | A task's title and deadline can be edited, including clearing the deadline; cancel leaves it unchanged. | P-3 | tests/e2e/todo.spec.ts |
| AC-7 | A task can be marked complete and then uncompleted. | P-4 | tests/e2e/todo.spec.ts |
| AC-8 | A task can be deleted, and stays deleted after reload. | P-5 | tests/e2e/todo.spec.ts |
| AC-9 | (unit) Tasks sort by soonest deadline first, no-deadline tasks last, ties keep insertion order. | P-7 | tests/unit/tasks.test.ts, tests/e2e/todo.spec.ts |
| AC-10 | (unit) A date-only deadline is due until the end of that local day; a past deadline is overdue; today's deadline is due today; completed tasks are neither. | P-8 | tests/unit/tasks.test.ts |
| AC-11 | Overdue and due-today tasks show a text label in addition to color; completed tasks are not highlighted. | P-8 | tests/e2e/todo.spec.ts |
| AC-12 | Filters All, Active, Completed show the right tasks and indicate the selected filter. | P-9 | tests/e2e/todo.spec.ts, tests/unit/tasks.test.ts |
| AC-13 | Tasks, deadlines and completion state persist after reload without an intermediate empty write; corrupt stored data falls back to an empty list without crashing. | P-10 | tests/e2e/todo.spec.ts, tests/unit/tasks.test.ts |

## Always-on quality gates (enforced by CI)
- Lint, typecheck, unit tests and build pass.
- Lighthouse performance, accessibility and best-practices are 90 or more.
- No high or critical npm audit findings. No secrets in the repo.
