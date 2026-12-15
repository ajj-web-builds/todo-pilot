import { expect, test, type Page } from "@playwright/test";

async function add(page: Page, title: string, date = "", time = "") {
  await page.getByLabel("Task", { exact: true }).fill(title);
  if (date) await page.getByLabel(/Deadline date/).fill(date);
  if (time) await page.getByLabel(/Deadline time/).fill(time);
  await page.getByRole("button", { name: "Add", exact: true }).click();
}

function ymd(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("AC-3: no horizontal scroll with tasks listed", async ({ page }) => {
  await add(page, "A very long task title ".repeat(8), ymd(-1), "08:00");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("AC-4: add a task; empty or whitespace title is rejected", async ({ page }) => {
  await add(page, "   ");
  await expect(page.locator("#add-error")).toContainText("Enter a task title");
  await add(page, "Buy milk");
  await expect(page.getByRole("list").getByText("Buy milk")).toBeVisible();
  await expect(page.locator("#add-error")).toHaveCount(0);
  // Enter key also adds
  await page.getByLabel("Task", { exact: true }).fill("Walk dog");
  await page.getByLabel("Task", { exact: true }).press("Enter");
  await expect(page.getByRole("list").getByText("Walk dog")).toBeVisible();
});

test("AC-5: deadline shows on the chosen date, time without date rejected", async ({ page }) => {
  await add(page, "Bad", "", "10:00");
  await expect(page.locator("#add-error")).toContainText("date");
  await add(page, "Pay rent", "2031-03-04", "09:30");
  const item = page.getByRole("listitem").filter({ hasText: "Pay rent" });
  await expect(item).toContainText("Mar 4, 2031");
  await expect(item).toContainText(/9:30/);
});

test("AC-6: edit title and deadline, clear deadline, cancel leaves unchanged", async ({ page }) => {
  await add(page, "Report", "2031-03-04");
  const item = () => page.getByRole("listitem").filter({ hasText: /Report|Final/ });
  await page.getByRole("button", { name: "Edit Report" }).click();
  await page.getByLabel("Edit task title").fill("Changed");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(item()).toContainText("Report");
  await expect(item()).toContainText("Mar 4, 2031");

  await page.getByRole("button", { name: "Edit Report" }).click();
  await page.getByLabel("Edit task title").fill("Final report");
  await page.getByLabel("Edit deadline date").fill("2031-04-05");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(item()).toContainText("Final report");
  await expect(item()).toContainText("Apr 5, 2031");

  await page.getByRole("button", { name: "Edit Final report" }).click();
  await page.getByLabel("Edit deadline date").fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(item()).not.toContainText("Due:");
});

test("AC-7: complete and uncomplete", async ({ page }) => {
  await add(page, "Task one");
  const box = page.getByRole("checkbox", { name: "Task one" });
  await box.check();
  await expect(box).toBeChecked();
  await expect(page.locator("label[for^=done-]", { hasText: "Task one" })).toHaveCSS("text-decoration-line", "line-through");
  await box.uncheck();
  await expect(box).not.toBeChecked();
});

test("AC-8: delete stays deleted after reload", async ({ page }) => {
  await add(page, "Temp");
  await page.getByRole("button", { name: "Delete Temp" }).click();
  await expect(page.getByRole("list").getByText("Temp", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("list").getByText("Temp", { exact: true })).toHaveCount(0);
});

test("AC-9: list is sorted soonest first, no deadline last", async ({ page }) => {
  await add(page, "NoDate");
  await add(page, "Later", ymd(10));
  await add(page, "Sooner", ymd(2));
  const items = page.getByRole("listitem");
  await expect(items.nth(0)).toContainText("Sooner");
  await expect(items.nth(1)).toContainText("Later");
  await expect(items.nth(2)).toContainText("NoDate");
});

test("AC-11: overdue and due-today have text labels; completed are not highlighted", async ({ page }) => {
  await add(page, "Old", ymd(-2));
  await add(page, "Today", ymd(0), "23:59");
  const old = page.getByRole("listitem").filter({ hasText: "Old" });
  const today = page.getByRole("listitem").filter({ hasText: "Today" });
  await expect(old).toContainText("Overdue");
  await expect(today).toContainText("Due today");
  await page.getByRole("checkbox", { name: "Old" }).check();
  await expect(old).not.toContainText("Overdue");
  await page.getByRole("checkbox", { name: "Today" }).check();
  await expect(today).not.toContainText("Due today");
});

test("AC-12: filters show the right tasks and indicate selection", async ({ page }) => {
  await add(page, "Open one");
  await add(page, "Done one");
  await page.getByRole("checkbox", { name: "Done one" }).check();
  const all = page.getByRole("button", { name: "All", exact: true });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Active" }).click();
  await expect(page.getByRole("button", { name: "Active" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("list").getByText("Open one")).toBeVisible();
  await expect(page.getByRole("list").getByText("Done one")).toHaveCount(0);
  await page.getByRole("button", { name: "Completed" }).click();
  await expect(page.getByRole("list").getByText("Done one")).toBeVisible();
  await expect(page.getByRole("list").getByText("Open one")).toHaveCount(0);
});

test("AC-13: tasks persist after reload; corrupt data falls back to empty", async ({ page }) => {
  await add(page, "Keep me", "2031-03-04", "09:30");
  await page.getByRole("checkbox", { name: "Keep me" }).check();
  await page.reload();
  const item = page.getByRole("listitem").filter({ hasText: "Keep me" });
  await expect(item).toContainText("Mar 4, 2031");
  await expect(page.getByRole("checkbox", { name: "Keep me" })).toBeChecked();

  await page.evaluate(() => localStorage.setItem("todo-pilot:v1", "{corrupt"));
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("No tasks to show.")).toBeVisible();
});

test("AC-13: reload never writes an empty list over saved tasks", async ({ page }) => {
  await add(page, "Saved task");
  const readTasks = () => page.evaluate(() => localStorage.getItem("todo-pilot:v1"));
  await expect.poll(readTasks).toContain("Saved task");
  const saved = await readTasks();

  // Observe even transient writes that a later save could hide.
  await page.addInitScript(() => {
    const writes: string[] = [];
    Object.assign(window, { taskWrites: writes });
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key === "todo-pilot:v1") writes.push(value);
      setItem.call(this, key, value);
    };
  });

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Saved task" })).toBeVisible();
  const writes = await page.evaluate(() => (window as typeof window & { taskWrites: string[] }).taskWrites);
  expect(writes.length).toBeGreaterThan(0);
  for (const write of writes) expect(write).toBe(saved);
});
