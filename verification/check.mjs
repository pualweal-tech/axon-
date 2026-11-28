import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = process.env.AXON_URL || "http://127.0.0.1:5173";
const browser = await chromium.launch({
  channel: process.env.AXON_BROWSER || "chrome",
  headless: true,
  args: ["--no-proxy-server"],
});
const output = new URL("./browser/", import.meta.url);
await mkdir(output, { recursive: true });
const page = await browser.newPage({ reducedMotion: "reduce" });
const errors = [],
  report = { widths: {}, checks: [] };
page.on("pageerror", (e) => errors.push(e.message));
const byButton = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
const dialog = page.getByRole("dialog");
const data = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("axon.weekly.v1")));
const save = async (name) =>
  page.screenshot({
    path: fileURLToPath(new URL(name, output)),
    fullPage: true,
  });
async function visible(locator) {
  await locator.waitFor({ state: "visible" });
}
try {
  for (const width of [390, 768, 1296, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 920 });
    await page.goto(base);
    await visible(page.getByRole("heading", { level: 1 }));
    await page.evaluate(() => document.fonts.ready);
    report.widths[width] = await page.evaluate(() => {
      const box = (sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      };
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        hero: box(".hero"),
        phone: box(".phone"),
        first: box(".first"),
        second: box(".reverse"),
        third: box(".third"),
        memory: box(".memory"),
        closing: box(".closing"),
      };
    });
    assert.equal(report.widths[width].overflow, 0);
    await save("home-" + width + ".png");
    if (width <= 768) {
      await byButton(page, "导航菜单").click();
      await byButton(page, "查看演示").click();
      await visible(dialog);
      assert.equal(
        await dialog.evaluate((e) => e.scrollWidth > e.clientWidth),
        false,
      );
      const send = byButton(dialog, "发送安排");
      assert(await send.isVisible());
      if (width === 390) {
        await page.screenshot({
          path: fileURLToPath(new URL("chat-390.png", output)),
        });
      }
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert(
        await byButton(page, "查看演示").evaluate(
          (el) => el === document.activeElement,
        ),
      );
      await page.keyboard.press("Escape");
      assert.equal(
        await byButton(page, "导航菜单").getAttribute("aria-expanded"),
        "false",
      );
    }
  }
  await page.setViewportSize({ width: 1296, height: 920 });
  await byButton(page, "查看演示").click();
  const input = dialog.getByRole("textbox", { name: "输入本周安排" });
  assert((await input.inputValue()).includes("周四下午两点"));
  await input.press("Enter");
  await visible(dialog.getByText("正在逐项整理…"));
  await visible(dialog.locator(".editor"));
  let state = await data();
  assert.equal(state.turns[0].items.length, 5);
  assert.equal(
    state.turns[0].items.filter((it) => it.title.includes("健身")).length,
    3,
  );
  assert(
    state.turns[0].items.some(
      (it) =>
        it.day === "周四" &&
        it.time === "14:00" &&
        it.title.includes("产品评审"),
    ),
  );
  assert(
    state.turns[0].items.some(
      (it) =>
        it.day === "周五" &&
        it.title.includes("Token") &&
        it.note.includes("截止"),
    ),
  );
  const review = dialog.getByRole("button", { name: /编辑 .*评审/ });
  await review.click();
  await dialog.getByLabel("名称", { exact: true }).fill("产品评审终稿");
  await dialog.getByLabel("时间", { exact: true }).fill("15:15");
  await dialog.getByLabel("备注", { exact: true }).fill("携带最新原型");
  await byButton(dialog, "确认修改并同步").click();
  const row = dialog.locator(".task").filter({ hasText: "产品评审终稿" });
  await row.getByRole("checkbox").check();
  await byButton(dialog, "编辑 产品评审终稿").click();
  await dialog.getByLabel("时间", { exact: true }).fill("16:00");
  await byButton(dialog, "确认修改并同步").click();
  assert.equal(await dialog.locator(".task").count(), 5);
  assert(await row.getByRole("checkbox").isChecked());
  await page.keyboard.press("Escape");
  assert(
    await byButton(page, "查看演示").evaluate(
      (el) => el === document.activeElement,
    ),
  );
  await page.reload();
  await byButton(page, "立即体验").click();
  assert(await row.getByRole("checkbox").isChecked());
  assert((await row.innerText()).includes("16:00"));
  assert(
    (await data()).turns[0].items.some((it) => it.note === "携带最新原型"),
  );
  report.checks.push(
    "示例拆出五项、确认编辑、重复同步、勾选、刷新恢复和焦点归还",
  );
  assert(await byButton(dialog, "发送安排").isDisabled());
  await input.fill("周二上午十点去图书馆");
  await input.press("Shift+Enter");
  await input.press("End");
  await input.pressSequentially("Book");
  assert((await input.inputValue()).includes("\n"));
  await input.fill("周二上午十点去图书馆，周六16:30排练，买咖啡");
  await input.dispatchEvent("compositionstart");
  await input.dispatchEvent("keydown", {
    key: "Enter",
    code: "Enter",
    keyCode: 229,
    isComposing: true,
    bubbles: true,
  });
  assert.equal((await data()).turns.length, 1);
  await input.dispatchEvent("compositionend");
  await input.press("Enter");
  await visible(dialog.locator(".partial p").first());
  await byButton(dialog, "停止生成").click();
  await visible(byButton(dialog, "重新生成"));
  assert((await data()).turns[1].items.length > 0);
  await byButton(dialog, "重新生成").click();
  await visible(dialog.locator(".turn").nth(1).locator(".editor"));
  const custom = (await data()).turns[1].items;
  assert(
    custom.some(
      (it) =>
        it.day === "周二" && it.time === "10:00" && it.title.includes("图书馆"),
    ),
  );
  assert(
    custom.some(
      (it) =>
        it.day === "周六" && it.time === "16:30" && it.title.includes("排练"),
    ),
  );
  assert(custom.some((it) => it.title === "买咖啡" && it.day === "待确认"));
  report.checks.push(
    "空输入、Shift+Enter、IME composition 事件、中文时间、自定义安排、停止保留与重试",
  );
  await page.keyboard.press("Escape");
  const homeEditor = page.locator(".reverse .editor");
  await homeEditor.locator(".edit-trigger").first().click();
  await homeEditor.getByLabel("名称", { exact: true }).fill("新版设计系统");
  await byButton(homeEditor, "确认修改并同步").click();
  await byButton(homeEditor, "确认修改并同步").click();
  assert.equal(
    await page
      .locator("#workspace .task")
      .filter({ hasText: "新版设计系统" })
      .count(),
    1,
  );
  await byButton(homeEditor, "重置建议").click();
  assert((await homeEditor.innerText()).includes("完成 Token 库导出"));
  const pref = page.getByRole("switch").first();
  await pref.click();
  await page.reload();
  assert.equal(await pref.getAttribute("aria-checked"), "false");
  assert.equal(await page.locator("progress").getAttribute("value"), "38");
  await byButton(page, "一键重置所有记忆").click();
  await byButton(dialog, "取消").click();
  assert.equal(await page.locator("progress").getAttribute("value"), "38");
  await byButton(page, "一键重置所有记忆").click();
  await byButton(dialog, "确认重置").click();
  assert.equal(await page.locator("progress").getAttribute("value"), "0");
  assert.equal((await data()).turns.length, 2);
  report.checks.push("官网步骤联动、重置建议、偏好持久化、取消及确认记忆重置");
  for (const title of ["隐私政策", "服务条款", "安全与合规"]) {
    await byButton(page, title).click();
    await visible(dialog.getByText("演示说明"));
    await page.keyboard.press("Escape");
  }
  await byButton(page, "个人入口").click();
  await byButton(dialog, "管理并清除演示数据").click();
  await byButton(dialog, "确认清除").click();
  assert.equal((await data()).turns.length, 0);
  await page.evaluate(() => localStorage.setItem("axon.weekly.v1", "{"));
  await page.reload();
  assert.equal((await data()).tasks.length, 3);
  assert.equal((await data()).prefs.filter(Boolean).length, 2);
  report.checks.push("页脚说明、访客数据管理、损坏存储恢复");
  await page.setViewportSize({ width: 390, height: 844 });
  await byButton(page, "导航菜单").click();
  await byButton(page, "查看演示").click();
  await byButton(dialog, "发送安排").click();
  await visible(dialog.locator(".turn .editor"));
  await byButton(dialog, "确认修改并同步").click();
  assert.equal(await dialog.locator(".task").count(), 5);
  await dialog.locator(".task input").first().check();
  const stream = dialog.locator(".chat-flow");
  await stream.evaluate((el) => { el.scrollTop = 0; });
  await page.waitForFunction(() => document.querySelector(".chat-flow").scrollTop === 0);
  await input.fill("周一写文案，周二改稿，周三校对");
  await input.press("Enter");
  await visible(dialog.locator(".turn").nth(1).locator(".editor"));
  assert((await stream.evaluate(el => el.scrollTop)) < 80);
  await stream.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await page.waitForFunction(() => {
    const el = document.querySelector(".chat-flow");
    return el.scrollHeight - el.scrollTop - el.clientHeight < 4;
  });
  await input.fill("周五14:00开会");
  await input.press("Enter");
  await visible(dialog.locator(".turn").nth(2).locator(".editor"));
  assert((await stream.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop)) < 10);
  await page.screenshot({path:fileURLToPath(new URL("chat-plan-390.png", output))});
  assert.equal(await dialog.evaluate(el => el.scrollWidth > el.clientWidth), false);
  report.checks.push("390px 实际发送与同步、上翻保持阅读位置、回到底部后跟随生成");
  assert.deepEqual(errors, []);
  report.errors = errors;
  await writeFile(
    new URL("results.json", output),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
