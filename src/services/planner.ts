import { days, sorted, type Item } from "../data/model";

const digits: Record<string, number> = {
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};
function number(text: string): number {
  if (/^\d+$/.test(text)) return Number(text);
  const [t, u] = text.split("十");
  return text.includes("十")
    ? (digits[t] || 1) * 10 + (digits[u] || 0)
    : digits[text];
}
const weekday = /(下下|下|本|这)?(?:周|星期|礼拜)([一二三四五六日天])/;
const datePattern =
  /\d{4}-\d{1,2}-\d{1,2}|(?:\d{4}年)?\d{1,2}月\d{1,2}[日号]?|后天|明天|今天|今晚/;
const clockPattern =
  /(凌晨|早上|清晨|上午|中午|下午|傍晚|晚上|晚)?\s*([\d零一二两三四五六七八九十]{1,3})(?:[:：](\d{2})|[点时](半|一刻|三刻|[\d零一二三四五六七八九十]+分?)?)/;
function extractTime(s: string, tonight: boolean) {
  const match = s.match(clockPattern);
  if (!match)
    return {
      token: "",
      time:
        s.match(/凌晨|早上|上午|中午|下午|傍晚|晚上/)?.[0] ||
        (tonight ? "晚上" : "待确认"),
    };
  let hour = number(match[2]);
  if (
    (/下午|晚上|晚|傍晚/.test(match[1] || "") ||
      (match[1] === "中午" && hour < 11) ||
      tonight) &&
    hour < 12
  )
    hour += 12;
  const part = match[4];
  const minute = match[3]
    ? Number(match[3])
    : part === "半"
      ? 30
      : part === "一刻"
        ? 15
        : part === "三刻"
          ? 45
          : part
            ? number(part.replace("分", ""))
            : 0;
  const time =
    hour < 24 && minute < 60
      ? [hour, minute].map((x) => String(x).padStart(2, "0")).join(":")
      : "待确认";
  return { time, token: match[0] };
}
function parse(input: string, prefs: boolean[], id: string) {
  const items: Item[] = [];
  for (const raw of input
    .split(/[，,。；;、\n]+|(?:然后|另外|并且|还有)(?=\S)/u)
    .map((x) => x.trim())
    .filter(Boolean)) {
    const week = raw.match(weekday),
      date = raw.match(datePattern);
    const day = week
      ? (week[1]?.startsWith("下") ? week[1] : "") +
        "周" +
        week[2].replace("天", "日")
      : date?.[0] || "待确认";
    const body = raw.replace(weekday, "").replace(datePattern, "");
    const { token, time } = extractTime(body, raw.includes("今晚"));
    const deadline = /(?:前|之前|截止|截至)/.test(raw);
    const count = raw.match(/健身\s*([一二两三四五六七八九十\d]+)次/);
    const times = count ? Math.max(1, Math.min(14, number(count[1]) || 1)) : 1;
    const stripped = body
      .replace(token, "")
      .replace(
        /^(这周|本周|我|还要|需要|打算|计划|想要|想|要|在|之前|前|有|去|安排|上午|下午|晚上|早上)+/g,
        "",
      )
      .trim();
    for (let n = 0; n < times; n++) {
      const suggest = !!count && prefs[1] && day === "待确认";
      const scheduled = suggest ? days[[0, 2, 4][n % 3]] : day;
      const notes = [
        deadline ? "截止要求：" + raw : "",
        suggest ? "按运动偏好建议，可调整日期和时间。" : "",
        prefs[0] && /设计|评审/.test(raw) ? "保留为独立工作条目。" : "",
        prefs[2] && ["周六", "周日"].includes(scheduled) && !count
          ? "周末工作提醒已暂停。"
          : "",
      ].filter(Boolean);
      items.push({
        id: id + "-" + items.length,
        title: count
          ? "健身训练（" + (n + 1) + "/" + times + "）"
          : stripped || raw,
        day: scheduled,
        time: suggest && time === "待确认" ? "18:30" : time,
        note: notes.join(" "),
      });
    }
  }
  return sorted(items);
}
export interface PlanService {
  generate(
    input: string,
    prefs: boolean[],
    id: string,
    signal: AbortSignal,
  ): AsyncIterable<Item>;
}
function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });
}
export const localPlanner: PlanService = {
  async *generate(input, prefs, id, signal) {
    const items = parse(input, prefs, id);
    if (!items.length)
      items.push({
        id: id + "-0",
        title: input,
        day: "待确认",
        time: "待确认",
        note: "请补充任务名称和时间。",
      });
    await wait(350, signal);
    for (const it of items) {
      await wait(285, signal);
      yield it;
    }
  },
};
