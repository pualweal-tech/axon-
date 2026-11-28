import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Dialog, Editor, Mark, Workspace } from "./components/Shared";
import { Experience } from "./components/Experience";
import { MiniChat, Phone } from "./components/Previews";
import {
  example,
  initial,
  originalPlan,
  readState,
  storageKey,
  syncTasks,
} from "./data/model";
import wordmark from "./assets/wordmark.svg";
import guest from "./assets/guest.svg";
import privacy from "./assets/privacy.svg";
import controls from "./assets/controls.svg";
import "./style.css";

const preferences = [
  [
    "工作角色与项目偏好",
    "权重 44 分",
    "视觉与设计工程从业者，日常产出偏好结构化卡片与清晰待办，拒绝冗长案牍。",
  ],
  [
    "日程规律：每周三次运动",
    "权重 38 分",
    "倾向在周一、周三或周五晚间 18:30 安排推力或有氧训练。",
  ],
  [
    "周末不安排工作事项提醒",
    "权重 18 分",
    "周六日默认静默工作待办，保留运动与阅读清单。",
  ],
];
const materials: Record<string, string> = {
  隐私政策:
    "本地演示使用当前浏览器的 localStorage 保存对话、计划、待办和偏好。清除本站数据即可移除个人输入。正式隐私政策待发布。",
  服务条款: "当前开放本地交互演示，正式服务条款将在上线时提供。",
  安全与合规: "本版本在浏览器中解析文本。正式安全说明与合规资料待发布。",
};
function App() {
  const [state, setState] = useState(readState),
    [storageOK, setStorageOK] = useState(true);
  const [chat, setChat] = useState<{ seed: string; run: boolean } | null>(null),
    [modal, setModal] = useState(""),
    [menu, setMenu] = useState(false),
    [epoch, setEpoch] = useState(0);
  const nav = useRef<HTMLElement>(null),
    menuBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      setStorageOK(true);
    } catch {
      setStorageOK(false);
    }
  }, [state]);
  useEffect(() => {
    if (!menu || chat || modal) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenu(false);
        menuBtn.current?.focus();
      }
    }
    function outside(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) setMenu(false);
    }
    window.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
    };
  }, [menu, chat, modal]);
  const open = (seed: string, run = false) => setChat({ seed, run });
  const score = state.prefs.reduce(
    (sum, on, i) => sum + (on ? [44, 38, 18][i] : 0),
    0,
  );
  const toggle = (id: string) =>
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  return (
    <>
      <header ref={nav}>
        <div className="container nav-inner">
          <a className="brand" href="#top" aria-label="AXON 首页">
            <Mark />
            <img width="57" height="18" src={wordmark} alt="" />
            <i />
            <span>埃克森 AI</span>
          </a>
          <nav
            id="primary-nav"
            className={menu ? "links expanded" : "links"}
            aria-label="主导航"
          >
            <a href="#workflow" onClick={() => setMenu(false)}>
              使用流程
            </a>
            <a href="#memory" onClick={() => setMenu(false)}>
              记忆管理
            </a>
            <button onClick={() => open(example)}>查看演示</button>
          </nav>
          <div className="nav-actions">
            <button className="pill nav-cta" onClick={() => open("")}>
              立即体验
            </button>
            <button
              className="circle user"
              aria-label="个人入口"
              onClick={() => setModal("访客空间")}
            >
              <img src={guest} alt="" />
            </button>
            <button
              ref={menuBtn}
              className="circle light menu-toggle"
              aria-label="导航菜单"
              aria-expanded={menu}
              aria-controls="primary-nav"
              onClick={() => setMenu(!menu)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>
      <main id="top">
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">
                <i className="dot" />
                AXON 1.0 架构已就绪
              </span>
              <h1>
                把一周的安排，
                <br />
                变成待办。
              </h1>
              <p className="lead">
                告诉 AXON
                你这周要做什么。它会整理出一份按天排列的结构化计划，你可以先修改、增减细节，再一键将条目转化为行动待办。
              </p>
              <div className="actions">
                <a className="pill" href="#workflow">
                  查看使用流程 <span aria-hidden="true">→</span>
                </a>
                <a className="pill light" href="#memory">
                  <img width="16" height="16" src={privacy} alt="" />
                  记忆管理与隐私
                </a>
              </div>
              <div className="metrics">
                {[
                  ["01", "自然语言感知"],
                  ["100%", "上下文双向协同"],
                  ["<3s", "智能按天排布"],
                ].map(([a, b]) => (
                  <div key={a}>
                    <strong>{a}</strong>
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>
            <Phone open={open} account={() => setModal("访客空间")} />
          </div>
        </section>
        <section id="workflow" className="workflow container">
          <div className="intro">
            <span className="eyebrow">01  使用流程 WORKFLOW</span>
            <h2>从自然对话，到井井有条的执行。</h2>
            <p className="lead">
              按一次真实的使用逻辑，体验 AXON
              如何将你随口吐露的碎片想法，瞬间解析为可立即落地的敏捷日程。
            </p>
          </div>
          <article className="flow-card first">
            <div className="copy">
              <b className="step">步骤 01</b>
              <h3>说说这周要做什么</h3>
              <p>
                无需刻意组织格式、无需繁琐填写时间表单。随口说出零碎的待办、会议要求以及健身安排，AXON
                会自主提取时间实体与任务权重。
              </p>
              <small>
                <i className="dot" />  支持文本输入、粘贴本周安排
              </small>
            </div>
            <MiniChat open={open} />
          </article>
          <article className="flow-card reverse">
            <div className="copy">
              <b className="step">步骤 02</b>
              <h3>先看计划，再改细节</h3>
              <p>
                按天清晰排列工作与恢复时段，每张卡片均支持即时编辑。轻点条目即可快速更新名称、调整时间与备注。
              </p>
              <ul className="checks">
                <li>直接行内点击修改日程名称与备注</li>
                <li>确认修改，一键同步到工作台</li>
              </ul>
            </div>
            <Editor
              key={epoch}
              items={state.plan}
              original={originalPlan}
              onConfirm={(plan) =>
                setState((s) => ({
                  ...s,
                  plan,
                  tasks: syncTasks(s.tasks, plan),
                }))
              }
            />
          </article>
          <article id="workspace" className="flow-card third">
            <div className="copy">
              <b className="step">步骤 03</b>
              <h3>把计划转成待办</h3>
              <p>
                点击「确认修改并同步」，计划条目即刻同步至工作台（Workspace）任务看板。前后任务名称严密对应，状态随时勾选归档，彻底告别脱节。
              </p>
              <div className="sync-note">
                <b>⇄</b>
                <div>
                  <strong>双向即时联动</strong>
                  <small>周计划修改后，待办库随确认同步刷新</small>
                </div>
              </div>
            </div>
            <Workspace tasks={state.tasks} toggle={toggle} />
          </article>
        </section>
        <section id="memory" className="memory">
          <div className="container memory-grid">
            <div className="memory-copy">
              <span className="eyebrow">
                <em>02</em> 记忆系统 MEMORY SYSTEM
              </span>
              <h2>
                AXON 记住什么，
                <br />
                完全由你决定。
              </h2>
              <p className="lead">
                你的偏好、习惯与上下文认知都以透明卡片形式呈现。随时查看、一键开关停用，或彻底抹除历史记忆，安全透明，掌控自如。
              </p>
              <div className="memory-tip">
                <img src={privacy} alt="" />
                <div>
                  <b>端到端权限控制</b>
                  <small>演示记忆仅存于本机浏览器，由你管理和清除。</small>
                </div>
              </div>
              <div className="memory-tip">
                <img src={controls} alt="" />
                <div>
                  <b>按项启闭开关</b>
                  <small>对任一习惯条目进行即时冻结，生成新计划时生效。</small>
                </div>
              </div>
            </div>
            <div className="memory-panel">
              <div className="score">
                <div className="between">
                  <span>上下文认知度 (CONTEXT SCORE)</span>
                  <b>演示评分</b>
                </div>
                <strong>
                  {score} <small>%</small>
                </strong>
                <progress aria-label="上下文认知度" max="100" value={score} />
                <div className="between">
                  <span>
                    已启用 {state.prefs.filter(Boolean).length} 项偏好模式
                  </span>
                  <span>按启用偏好加权</span>
                </div>
              </div>
              <div className="memory-title between">
                <b>AXON 记住的偏好 (ACTIVE MEMORY)</b>
                <button onClick={() => setModal("重置所有记忆")}>
                  一键重置所有记忆
                </button>
              </div>
              {preferences.map(([title, tag, detail], i) => (
                <div
                  key={title}
                  className={"preference " + (state.prefs[i] ? "" : "paused")}
                >
                  <div>
                    <strong>{title}</strong>
                    <span className={"chip " + (i === 0 ? "blue" : "")}>
                      {state.prefs[i] ? tag : "已暂停"}
                    </span>
                    <p>{detail}</p>
                  </div>
                  <button
                    role="switch"
                    className="switch"
                    aria-label={title}
                    aria-checked={state.prefs[i]}
                    onClick={() =>
                      setState((s) => ({
                        ...s,
                        prefs: s.prefs.map((p, index) =>
                          i === index ? !p : p,
                        ),
                      }))
                    }
                  >
                    <i />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="closing">
          <Mark size={98} />
          <span className="eyebrow">●  AXON INTELLIGENCE</span>
          <h2>开启全新的周计划工作流。</h2>
          <p className="lead">
            让琐碎零散的日程，在第一次对话中就凝结为专注清晰的行动。不再被待办追赶，重掌一周节奏。
          </p>
          <div className="actions">
            <a href="#workflow" className="pill white">
              回看使用流程 ↑
            </a>
            <button className="pill muted" onClick={() => open("")}>
              立即体验 AXON ↗
            </button>
          </div>
          <div className="benefits">
            {[
              ["极速解析", "从自然语言中提取日程要点。"],
              ["完全受控", "偏好与记忆随时可视化检查与停用。"],
              ["跨端同步", "本地演示周计划与工作台同步，跨设备需登录服务。"],
            ].map(([a, b]) => (
              <div key={a}>
                <h3>{a}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <div className="container between">
          <div className="inline">
            <img width="57" src={wordmark} alt="AXON" />
            <span>© 2024 AXON Intelligence Inc. 保留所有权利。</span>
          </div>
          <nav aria-label="页脚">
            {Object.keys(materials).map((k) => (
              <button key={k} onClick={() => setModal(k)}>
                {k}
              </button>
            ))}
          </nav>
        </div>
      </footer>
      {!storageOK && (
        <p role="status" className="storage-error">
          浏览器存储不可用，当前修改仅在本次会话有效。
        </p>
      )}
      {chat && (
        <Experience
          seed={chat.seed}
          autoRun={chat.run}
          state={state}
          setState={setState}
          storageOK={storageOK}
          onClose={() => setChat(null)}
        />
      )}
      {modal && (
        <Dialog title={modal} onClose={() => setModal("")}>
          <div className="dialog-content">
            {modal === "访客空间" ? (
              <>
                <span className="eyebrow">本地访客</span>
                <p>
                  本浏览器已保存 {state.turns.length} 条对话、
                  {state.tasks.length} 项待办。无需登录即可继续编辑。
                </p>
                <button
                  className="pill light"
                  onClick={() => setModal("清除演示数据")}
                >
                  管理并清除演示数据
                </button>
              </>
            ) : modal === "重置所有记忆" || modal === "清除演示数据" ? (
              <>
                <p>
                  {modal === "重置所有记忆"
                    ? "这会清除本机三项偏好的启用记录，全部暂停，认知度归零。已保存的对话、计划和待办会保留。"
                    : "这会移除本浏览器中的对话、计划修改、待办完成记录和记忆选择，并恢复首次展示的示例。"}
                </p>
                <div className="dialog-actions">
                  <button className="pill light" onClick={() => setModal("")}>
                    取消
                  </button>
                  <button
                    className="pill"
                    onClick={() => {
                      if (modal === "重置所有记忆")
                        setState((s) => ({
                          ...s,
                          prefs: [false, false, false],
                        }));
                      else {
                        setState(initial());
                        setEpoch((e) => e + 1);
                      }
                      setModal("");
                    }}
                  >
                    确认{modal === "重置所有记忆" ? "重置" : "清除"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="eyebrow">演示说明</span>
                <p>{materials[modal]}</p>
                <button className="pill" onClick={() => setModal("")}>
                  知道了
                </button>
              </>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
