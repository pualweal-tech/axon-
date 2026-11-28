import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Composer, Dialog, Editor, Workspace, Mark } from "./Shared";
import { syncTasks, type State, type Turn } from "../data/model";
import { localPlanner } from "../services/planner";

export function Experience({
  seed,
  autoRun,
  state,
  setState,
  onClose,
  storageOK,
}: {
  seed: string;
  autoRun: boolean;
  state: State;
  setState: Dispatch<SetStateAction<State>>;
  onClose: () => void;
  storageOK: boolean;
}) {
  const [value, setValue] = useState(seed),
    [busy, setBusy] = useState(false);
  const ctrl = useRef<AbortController | null>(null),
    flow = useRef<HTMLDivElement>(null),
    follow = useRef(true);
  useEffect(() => {
    if (autoRun) void send(seed);
    return () => ctrl.current?.abort();
  }, []);
  useLayoutEffect(() => {
    if (follow.current && flow.current)
      flow.current.scrollTop = flow.current.scrollHeight;
  }, [state.turns]);
  function updateTurn(id: string, fn: (t: Turn) => Turn) {
    setState((s) => ({
      ...s,
      turns: s.turns.map((t) => (t.id === id ? fn(t) : t)),
    }));
  }
  async function send(input = value, retry?: string) {
    const text = input.trim();
    if (!text || ctrl.current) return;
    const id = retry ?? crypto.randomUUID(),
      controller = new AbortController();
    ctrl.current = controller;
    setBusy(true);
    if (!retry) setValue("");
    const turn: Turn = {
      id,
      input: text,
      status: "generating",
      items: [],
      original: [],
    };
    setState((s) => ({
      ...s,
      turns: retry
        ? s.turns.map((t) => (t.id === retry ? turn : t))
        : [...s.turns, turn],
    }));
    try {
      for await (const item of localPlanner.generate(
        text,
        state.prefs,
        id,
        controller.signal,
      )) {
        updateTurn(id, (t) => ({
          ...t,
          items: [...t.items, item],
          original: [...t.original, item],
        }));
      }
      updateTurn(id, (t) => ({ ...t, status: "ready" }));
    } catch {
      updateTurn(id, (t) => ({ ...t, status: "stopped" }));
    } finally {
      ctrl.current = null;
      setBusy(false);
    }
  }
  return (
    <Dialog
      wide
      title="AXON 周计划助手"
      onClose={() => {
        ctrl.current?.abort();
        onClose();
      }}
    >
      <div className="chat-label">
        <i className="dot" />
        本地演示 ·{" "}
        {storageOK ? "仅保存在此浏览器" : "存储不可用，仅本次会话有效"}
      </div>
      <div
        className="chat-flow"
        ref={flow}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.clientHeight - el.scrollTop < 90;
        }}
      >
        {!state.turns.length && (
          <div className="chat-welcome">
            <Mark size={48} />
            <h3>这周想完成什么？</h3>
            <p>告诉我任务和时间，我会整理成可以修改的周计划。</p>
          </div>
        )}
        {state.turns.map((t) => {
          const ids = new Set(t.items.map((i) => i.id)),
            tasks = state.tasks.filter((it) => ids.has(it.id));
          return (
            <article className="turn" key={t.id}>
              <div className="user-bubble">{t.input}</div>
              <div className="assistant-label">
                <Mark size={21} />
                <b>AXON</b>
                <span role="status">
                  {t.status === "generating"
                    ? "正在逐项整理…"
                    : t.status === "stopped"
                      ? "已停止生成"
                      : "周计划草案已生成"}
                </span>
              </div>
              {t.status === "ready" ? (
                <Editor
                  items={t.items}
                  original={t.original}
                  onConfirm={(items) =>
                    setState((s) => ({
                      ...s,
                      tasks: syncTasks(s.tasks, items),
                      turns: s.turns.map((x) =>
                        x.id === t.id ? { ...x, items } : x,
                      ),
                    }))
                  }
                />
              ) : (
                <div className="partial">
                  {t.items.map((it) => (
                    <p key={it.id}>
                      {it.day} · {it.time}　{it.title}
                    </p>
                  ))}
                </div>
              )}
              {t.status === "stopped" && (
                <button
                  className="pill light small"
                  disabled={busy}
                  onClick={() => send(t.input, t.id)}
                >
                  重新生成
                </button>
              )}
              {!!tasks.length && (
                <Workspace
                  tasks={tasks}
                  toggle={(id) =>
                    setState((s) => ({
                      ...s,
                      tasks: s.tasks.map((x) =>
                        x.id === id ? { ...x, done: !x.done } : x,
                      ),
                    }))
                  }
                />
              )}
            </article>
          );
        })}
      </div>
      <div className="chat-foot">
        <Composer
          value={value}
          change={setValue}
          send={() => send()}
          busy={busy}
          stop={() => ctrl.current?.abort()}
        />
        <small>Enter 发送 · Shift + Enter 换行</small>
      </div>
    </Dialog>
  );
}
