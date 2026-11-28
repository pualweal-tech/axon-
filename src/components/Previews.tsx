import { useState } from "react";
import { Composer, Mark } from "./Shared";
import { example } from "../data/model";
type Props = { open: (s: string, run?: boolean) => void };
export function MiniChat({ open }: Props) {
  const [value, setValue] = useState("");
  return (
    <div className="panel mini-chat">
      <div className="panel-head">
        <div className="inline">
          <Mark />
          <div>
            <strong>AXON 助手</strong>
            <small className="accent">● 在线 · 上下文已就绪</small>
          </div>
        </div>
        <span aria-hidden="true">☷</span>
      </div>
      <div className="user-bubble">
        帮我安排这周：周四有产品评审、去健身房练 3 次，还要抽空把设计系统 Token
        库整理完毕。
      </div>
      <div className="answer">
        <b className="accent">✧  周计划草案已生成</b>
        <p>已为你平衡 3 次健身运动与重点工作模块，以下是为你推荐的时间框架：</p>
        <div className="mini-rows">
          {[
            ["周一 · 09:30", "设计系统 Tokens"],
            ["周二 · 18:30", "健身房力量训练"],
            ["周四 · 14:00", "产品阶段评审会"],
          ].map(([a, b]) => (
            <div key={a}>
              <b>{a}</b>
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="preview-compose">
        <button aria-label="载入示例安排" onClick={() => setValue(example)}>
          ＋
        </button>
        <Composer
          compact
          label="流程示例输入"
          value={value}
          change={setValue}
          send={() => {
            open(value, true);
            setValue("");
          }}
        />
      </div>
    </div>
  );
}
export function Phone({ open, account }: Props & { account: () => void }) {
  const [value, setValue] = useState("");
  return (
    <div className="phone" aria-label="AXON 手机预览">
      <div className="phone-status">
        <span>22:14</span>
        <span aria-hidden="true">▴ ◠ ▰</span>
      </div>
      <div className="phone-head">
        <div className="inline">
          <Mark />
          <div>
            <b>AXON</b>
            <small>🟢 在线 · 情境感知</small>
          </div>
        </div>
        <button aria-label="查看手机演示" onClick={() => open(example)}>
          ···
        </button>
      </div>
      <div className="phone-body">
        <div className="user-bubble">
          规划本周安排——周四要写一篇产品评测，去健身房3次，还需要完成设计系统的开发。
        </div>
        <div className="phone-reply">
          <b>✦</b>
          <div>
            以下是根据
            <br />
            你的优先事项制定的每周计划。我已经平衡好了工作时段和休息时间。
          </div>
        </div>
        <div className="schedule">
          <div className="inline">
            <span>🗓</span>
            <div>
              <b>Weekly Schedule</b>
              <small>4月28日  -  5月2日</small>
            </div>
          </div>
          <small>星期一</small>
          <div className="slot">
            <small>9am</small>设计系统——组件<span>工作</span>
          </div>
          <div className="slot">
            <small>9am</small>健身房 · 推力训练日<span>健康</span>
          </div>
          <small>星期四</small>
          <div className="slot">
            <small>2pm</small>产品阶段评审会
          </div>
        </div>
      </div>
      <div className="phone-input">
        <Composer
          compact
          label="手机预览输入"
          value={value}
          change={setValue}
          send={() => {
            open(value, true);
            setValue("");
          }}
        />
        <div className="phone-modes">
          <span>文本</span>
          <span>周计划</span>
          <span>待办</span>
        </div>
      </div>
      <div className="phone-nav">
        {[
          ["💬", "信息"],
          ["⚡", "行动"],
          ["📂", "工作区"],
          ["👤", "个人"],
        ].map(([i, n], idx) => (
          <button
            key={n}
            onClick={() => {
              if (idx === 3) account();
              else if (idx === 2)
                document.getElementById("workspace")?.scrollIntoView();
              else open(idx === 0 ? "" : example);
            }}
          >
            <span>{i}</span>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
