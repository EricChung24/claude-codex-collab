// 把每一組測試都跑完（不會第一組沒過就停），最後列出哪幾組沒過。
//   node scripts/run-tests.mjs            全部
//   node scripts/run-tests.mjs close v25  只跑名字裡有這些字的
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SUITES = ["test-server", "test-sfx", "test-smoke", "test-stop", "test-v14", "test-v17", "test-v18", "test-v19", "test-v20", "test-v22", "test-v23", "test-v24", "test-v25", "test-v26", "test-v28", "test-close", "check-timeouts", "test-colors", "test-pagejs", "test-landing"];
const want = process.argv.slice(2);
const list = want.length ? SUITES.filter((s) => want.some((w) => s.includes(w))) : SUITES;
// 測試預設用中文跑（macOS 的系統語言是英文時也一樣）；要測英文的測試自己會加 --lang en
const failed = [];
for (const s of list) {
  const t0 = Date.now();
  console.log(`\n━━ ${s} ━━`);
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, "scripts", s + ".mjs")], { stdio: "inherit", cwd: ROOT, env: { ...process.env, COLLAB_LANG: process.env.COLLAB_LANG || "zh" } });
    // 一組測試最多 15 分鐘：卡住就算失敗，不會讓整個檢查無聲掛著
    const timer = setTimeout(() => { console.log(`✖ ${s} 超過 15 分鐘，強制結束`); child.kill(); }, 15 * 60 * 1000);
    child.on("close", (c) => { clearTimeout(timer); resolve(c); });
    child.on("error", () => { clearTimeout(timer); resolve(-1); });
  });
  console.log(`── ${s}：${code === 0 ? "通過" : "沒過"}（${((Date.now() - t0) / 1000).toFixed(0)} 秒）`);
  if (code !== 0) failed.push(s);
}
console.log(failed.length ? `\n✖ 沒過的：${failed.join("、")}` : `\n✔ ${list.length} 組全部通過`);
process.exit(failed.length ? 1 : 0);
