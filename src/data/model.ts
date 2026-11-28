export const example =
  "周四下午两点有产品评审，这周想健身三次，还要在周五前整理完设计系统 Token 库。";
export const days = [
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
  "周日",
  "待确认",
];
export type Item = {
  id: string;
  title: string;
  day: string;
  time: string;
  note: string;
};
export type Task = Item & { done: boolean };
export type Turn = {
  id: string;
  input: string;
  status: "generating" | "stopped" | "ready";
  items: Item[];
  original: Item[];
};
export type State = {
  version: 1;
  prefs: boolean[];
  plan: Item[];
  tasks: Task[];
  turns: Turn[];
};
export const originalPlan: Item[] = [
  {
    id: "sample-token",
    title: "设计系统 — 完成 Token 库导出",
    day: "周一",
    time: "09:30",
    note: "整理设计系统变量，检查导出文件。",
  },
  {
    id: "sample-fitness",
    title: "健身房 · 推力训练",
    day: "周一",
    time: "18:30",
    note: "下班后进行力量训练。",
  },
  {
    id: "sample-review",
    title: "产品评审材料整理与演示排练",
    day: "周二",
    time: "待确认",
    note: "回顾本周产品评审重点。",
  },
];
export function initial(): State {
  return {
    version: 1,
    prefs: [true, true, false],
    plan: originalPlan.map((x) => ({ ...x })),
    tasks: originalPlan.map((x, i) => ({ ...x, done: i === 0 })),
    turns: [],
  };
}
export const storageKey = "axon.weekly.v1";
function record(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === "object";
}
function item(x: unknown): x is Item {
  return (
    record(x) &&
    ["id", "title", "day", "time", "note"].every(
      (k) => typeof x[k] === "string",
    ) &&
    !!x.id &&
    !!x.title
  );
}
function list<T>(x: unknown, check: (v: unknown) => v is T): x is T[] {
  return Array.isArray(x) && x.every(check);
}
function task(x: unknown): x is Task {
  return item(x) && "done" in x && typeof x.done === "boolean";
}
function turn(x: unknown): x is Turn {
  return (
    record(x) &&
    typeof x.id === "string" &&
    typeof x.input === "string" &&
    ["generating", "stopped", "ready"].includes(String(x.status)) &&
    list(x.items, item) &&
    list(x.original, item)
  );
}
export function readState(): State {
  try {
    const x = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (
      x?.version === 1 &&
      Array.isArray(x.prefs) &&
      x.prefs.length === 3 &&
      x.prefs.every((v: unknown) => typeof v === "boolean") &&
      list(x.plan, item) &&
      x.plan.length &&
      list(x.tasks, task) &&
      list(x.turns, turn)
    ) {
      return {
        ...x,
        turns: x.turns.map((t: Turn) => ({
          ...t,
          status: t.status === "generating" ? "stopped" : t.status,
        })),
      };
    }
  } catch {
    /* A fresh demo also works when storage is unavailable. */
  }
  return initial();
}
export function syncTasks(tasks: Task[], items: Item[]): Task[] {
  const indexed = new Map(tasks.map((t) => [t.id, t]));
  for (const it of items)
    indexed.set(it.id, { ...it, done: indexed.get(it.id)?.done ?? false });
  return [...indexed.values()];
}
export function sorted(items: Item[]) {
  const rank = (day: string) => (days.includes(day) ? days.indexOf(day) : 7);
  return [...items].sort(
    (a, b) =>
      rank(a.day) - rank(b.day) ||
      a.day.localeCompare(b.day, "zh-CN") ||
      a.time.localeCompare(b.time, "zh-CN"),
  );
}
