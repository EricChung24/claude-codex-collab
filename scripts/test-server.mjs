#!/usr/bin/env node
// 儀表板伺服器的穩定度測試：不用 AI、幾秒就跑完
//   node scripts/test-server.mjs
// 檢查：沒有通行碼擋掉、別的網域名稱擋掉、壞掉的 JSON 和 null 回 400、
//       某個按鈕的處理程式出錯只回錯誤（伺服器還活著）、太大的內容擋掉
import { mkdtempSync, readFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { startDashboard } from "../lib/dashboard.mjs";

// 設定檔（語言、音效）寫到暫存資料夾，不動你自己的設定
const tmpSet = mkdtempSync(path.join(os.tmpdir(), "socollab-srv-"));
process.env.COLLAB_ACCOUNTS_DIR = path.join(tmpSet, "accounts");

let failed = 0;
const ok = (cond, name) => {
  console.log(`${cond ? "✔" : "✖"} ${name}`);
  if (!cond) failed++;
};

const state = { runId: "t1", goal: "測試", status: "running", lead: "Claude", coder: "Codex", turns: [], notes: [], lang: "zh" };
const boom = () => {
  throw new Error("故意出錯");
};
const { server, urls, token, error, notify, close } = await startDashboard({
  port: 0,
  lan: false,
  getState: () => state,
  onStop: () => {},
  onPause: () => ({ ok: true }),
  onNote: (text) => ({ ok: true, text }),
  getDiff: boom, // 讀差異時出錯
  onPm: boom, // PM 處理時出錯
});
if (error || !server) {
  console.log("✖ 儀表板開不起來：" + (error?.message ?? error));
  process.exit(1);
}
const port = new URL(urls[0]).port;

function req(method, path, { host = `127.0.0.1:${port}`, body } = {}) {
  return new Promise((resolve) => {
    const r = http.request({ host: "127.0.0.1", port, method, path, headers: { host, "content-type": "application/json" } }, (res) => {
      let data = "";
      res.setEncoding("utf8");
      res.on("data", (d) => (data += d));
      res.on("end", () => resolve({ code: res.statusCode, data }));
    });
    r.on("error", (e) => resolve({ code: 0, data: String(e.message) }));
    if (body != null) r.write(body);
    r.end();
  });
}
const t = `t=${token}`;

ok((await req("GET", "/api/state")).code === 403, "沒有通行碼：擋掉");
ok((await req("GET", `/api/state?${t}`, { host: `evil.example:${port}` })).code === 403, "網址不是本機（像 DNS rebinding）：擋掉");
ok((await req("GET", `/api/state?${t}`, { host: `localhost:${port}` })).code === 200, "localhost 可以");
ok((await req("GET", `/api/state?${t}`)).code === 200, "127.0.0.1 可以");
ok((await req("POST", `/api/note?${t}`, { body: "{壞掉" })).code === 400, "壞掉的 JSON：400");
ok((await req("POST", `/api/note?${t}`, { body: "null" })).code === 400, "內容是 null：400（不會讓程式出錯）");
ok((await req("POST", `/api/note?${t}`, { body: "[1,2]" })).code === 400, "內容是陣列：400");
ok((await req("POST", `/api/note?${t}`, { body: JSON.stringify({ text: "x".repeat(90000) }) })).code === 400, "內容太大：400");
const pm = await req("POST", `/api/pm?${t}`, { body: JSON.stringify({ text: "hi" }) });
ok(pm.code === 400 && /故意出錯/.test(pm.data), "PM 處理出錯：只回錯誤訊息");
const diff = await req("GET", `/api/diff?${t}&n=1&f=a.txt`);
ok(diff.code === 500 && /故意出錯/.test(diff.data), "讀差異出錯：回 500");
ok((await req("GET", `/api/state?${t}`)).code === 200, "出錯之後伺服器還活著");
ok((await req("GET", `/%E0%A4%A?${t}`)).code !== 0, "奇怪的網址不會讓伺服器掛掉");
ok((await req("GET", `/api/state?${t}`)).code === 200, "還是活著");
ok((await req("POST", `/api/sound?${t}`, { body: JSON.stringify({ on: "yes", vol: 3 }) })).code === 400, "音效設定亂填：400");
const snd = await req("POST", `/api/sound?${t}`, { body: JSON.stringify({ on: false, vol: 0.35 }) });
ok(snd.code === 200 && JSON.parse(readFileSync(path.join(tmpSet, "settings.json"), "utf8")).sound.vol === 0.35, "音效開關和音量存進 settings.json");
ok(/window\.__SOUND__=\{"on":false,"vol":0\.35\}/.test((await req("GET", `/?${t}`)).data), "下次打開頁面就用存好的音效設定");

// 即時推送：一連上就拿到目前狀態；有新的一行時，不用等一秒就推過來
{
  const got = [];
  let buf = "";
  const t0 = Date.now();
  const r = http.request({ host: "127.0.0.1", port, method: "GET", path: `/api/events?${t}`, headers: { host: `127.0.0.1:${port}` } });
  const res = await new Promise((resolve) => { r.on("response", resolve); r.on("error", () => resolve(null)); r.end(); });
  ok(res && res.statusCode === 200 && /event-stream/.test(res.headers["content-type"] || ""), "即時推送：連得上");
  if (res) {
    res.setEncoding("utf8");
    res.on("data", (d) => {
      buf += d;
      let k;
      while ((k = buf.indexOf("\n\n")) >= 0) {
        const block = buf.slice(0, k); buf = buf.slice(k + 2);
        const line = block.split("\n").find((x) => x.startsWith("data: "));
        if (line) got.push({ at: Date.now(), s: JSON.parse(line.slice(6)) });
      }
    });
    const wait = (fn, ms) => new Promise((ok2) => { const end = Date.now() + ms; const tick = () => (fn() ? ok2(true) : Date.now() > end ? ok2(false) : setTimeout(tick, 10)); tick(); });
    ok(await wait(() => got.length >= 1, 2000), "即時推送：一連上就拿到目前狀態");
    const t1 = Date.now();
    state.turns.push({ n: 1, agent: "Claude", role: "plan", status: "running", lines: [{ text: "hello" }] });
    notify();
    ok(await wait(() => got.some((g) => g.s.turns && g.s.turns.length === 1), 1500), "即時推送：有新的一行就推過來");
    const g = got.find((x) => x.s.turns && x.s.turns.length === 1);
    ok(g && g.at - t1 < 400, `即時推送：不用等一秒（${g ? g.at - t1 : "-"} 毫秒）`);
    const n0 = got.length;
    await req("POST", `/api/pause?${t}`, { body: '{"paused":true}' });
    ok(await wait(() => got.length > n0, 1500), "即時推送：按了按鈕馬上推新狀態");
    void t0;
  }
  r.destroy();
}
close();
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
