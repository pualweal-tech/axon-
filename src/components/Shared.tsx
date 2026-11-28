import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import mark from "../assets/axon.svg";
import { days, sorted, type Item, type Task } from "../data/model";
export function Mark({ size = 29 }: { size?: number }) {
  return (
    <img className="mark" width={size} height={size} src={mark} alt="AXON" />
  );
}
export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useLayoutEffect(() => {
    const el = ref.current!,
      trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = overflow;
      trigger?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={wide ? "dialog wide" : "dialog"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-head">
        <div className="inline">
          <Mark />
          <h2 id={id}>{title}</h2>
        </div>
        <button
          className="circle light close"
          aria-label="关闭弹窗"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Composer({
  value,
  change,
  send,
  busy = false,
  stop,
  compact = false,
  label = "输入本周安排",
}: {
  value: string;
  change: (s: string) => void;
  send: () => void;
  busy?: boolean;
  stop?: () => void;
  compact?: boolean;
  label?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null),
    composing = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 132) + "px";
    }
  }, [value]);
  return (
    <form
      className={"composer " + (compact ? "compact" : "")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && value.trim()) send();
      }}
    >
      <textarea
        rows={1}
        ref={ref}
        aria-label={label}
        placeholder={compact ? "输入任何需求或下达指令…" : "说说这周要做什么…"}
        value={value}
        onChange={(e) => change(e.target.value)}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
        }}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing &&
            !composing.current &&
            e.nativeEvent.keyCode !== 229
          ) {
            e.preventDefault();
            if (value.trim() && !busy && !e.repeat) send();
          }
        }}
      />
      {busy ? (
        <button
          type="button"
          className="circle"
          onClick={stop}
          aria-label="停止生成"
        >
          ■
        </button>
      ) : (
        <button
          className="circle"
          type="submit"
          aria-label="发送安排"
          disabled={!value.trim()}
        >
          ↑
        </button>
      )}
    </form>
  );
}
export function Editor({
  items,
  original,
  onConfirm,
}: {
  items: Item[];
  original: Item[];
  onConfirm: (items: Item[]) => void;
}) {
  const [draft, setDraft] = useState(items),
    [active, setActive] = useState(""),
    [msg, setMsg] = useState("");
  useEffect(() => {
    setDraft(items);
  }, [items]);
  function edit(id: string, patch: Partial<Item>) {
    setDraft((old) => old.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    setMsg("");
  }
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const row = draft.find((i) => i.id === item.id) ?? item;
    const group = groups.get(item.day) || [];
    group.push(row);
    groups.set(item.day, group);
  }
  return (
    <div className="panel editor">
      <div className="panel-head">
        <strong>▦  每周计划检视视图</strong>
        <span className="chip blue">
          {msg === "已同步到 Workspace" ? "已同步" : "编辑模式中"}
        </span>
      </div>
      {[...groups].map(([day, rows], g) => (
        <div className="group" key={day}>
          <div className="between metadata">
            <b>{day}</b>
            <span className={!g ? "accent" : ""}>
              {g ? "常规日程" : "建议专注时段"}
            </span>
          </div>
          {rows.map((it, index) => (
            <div
              className={"edit-box " + (!g && !index ? "highlight" : "")}
              key={it.id}
            >
              <div className="edit-row">
                <i />
                <button
                  className="edit-trigger"
                  aria-label={"编辑 " + it.title}
                  aria-expanded={active === it.id}
                  onClick={() => setActive(active === it.id ? "" : it.id)}
                >
                  {it.title}
                  <small className="row-time">
                    {it.note.startsWith("截止要求") ? "截止 · " : ""}
                    {it.time === "待确认" ? "时间待确认" : it.time}
                  </small>
                </button>
                <span className="chip">
                  {/健身/.test(it.title)
                    ? "运动"
                    : /设计/.test(it.title)
                      ? "设计"
                      : "工作"}
                </span>
              </div>
              {active === it.id && (
                <div className="fields">
                  <label>
                    名称
                    <input
                      autoFocus
                      value={it.title}
                      onChange={(e) => edit(it.id, { title: e.target.value })}
                    />
                  </label>
                  <div className="field-pair">
                    <label>
                      日期
                      <input
                        list={"days-" + it.id}
                        value={it.day}
                        onChange={(e) => edit(it.id, { day: e.target.value })}
                      />
                      <datalist id={"days-" + it.id}>
                        {days.map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </datalist>
                    </label>
                    <label>
                      时间
                      <input
                        value={it.time}
                        onChange={(e) => edit(it.id, { time: e.target.value })}
                      />
                    </label>
                  </div>
                  <label>
                    备注
                    <input
                      value={it.note}
                      onChange={(e) => edit(it.id, { note: e.target.value })}
                    />
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
      <div className="edit-actions">
        <span role="status">{msg}</span>
        <button
          className="pill light small"
          onClick={() => {
            setDraft(original.map((i) => ({ ...i })));
            setActive("");
            setMsg("已还原建议，待确认");
          }}
        >
          重置建议
        </button>
        <button
          className="pill small"
          disabled={draft.some((it) => !it.title.trim())}
          onClick={() => {
            onConfirm(
              sorted(
                draft.map((it) => ({
                  ...it,
                  title: it.title.trim(),
                  day: it.day.trim() || "待确认",
                  time: it.time.trim() || "待确认",
                })),
              ),
            );
            setActive("");
            setMsg("已同步到 Workspace");
          }}
        >
          确认修改并同步
        </button>
      </div>
    </div>
  );
}
export function Workspace({
  tasks,
  toggle,
}: {
  tasks: Task[];
  toggle: (id: string) => void;
}) {
  const done = tasks.filter((t) => t.done).length;
  return (
    <div className="panel workspace">
      <div className="panel-head">
        <div>
          <strong>工作台 · Workspace</strong>
          <small>今日活跃待办流</small>
        </div>
        <div className="counts">
          {[
            [tasks.length, "任务"],
            [tasks.length - done, "待办"],
            [done, "完成"],
          ].map(([n, l]) => (
            <span key={l}>
              <b>{n}</b>
              {l}
            </span>
          ))}
        </div>
      </div>
      <div className="group">
        <div className="between metadata">
          <b>
            <em>☑</em>  待办任务 (Tasks)
          </b>
          <span>已同步来自周计划</span>
        </div>
        {tasks.map((t) => (
          <label key={t.id} className="task">
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => toggle(t.id)}
            />
            <span>
              <strong>{t.title}</strong>
              <small>
                来源：周计划 · {t.day} · {t.time}
              </small>
              {t.note && <span className="task-note">{t.note}</span>}
            </span>
            <span className={"chip " + (t.done ? "" : "blue")}>
              {t.done ? "已完成" : "待处理"}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
