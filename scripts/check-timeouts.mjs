// 檢查：程式裡每一個「等別人」的地方都有時間上限，不允許無聲卡住。
//   1. spawnSync / execSync / execFileSync：選項裡一定要有 timeout
//   2. spawn（非同步）：附近要有 setTimeout 到時把它關掉，或在前一行寫 // no-timeout: 原因（例如互動登入、你自己看得到進度的安裝）
//   3. 伺服器端的 fetch：一定要帶 signal（例如 AbortSignal.timeout）
//   4. 網頁：儀表板和啟動頁一定要先載入 FETCH_GUARD_JS（頁面上每個 fetch 都有時間上限）
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = ["collab.mjs", ...readdirSync(path.join(root, "lib")).filter((f) => f.endsWith(".mjs")).map((f) => "lib/" + f)];
const bad = [];
for (const rel of files) {
  const src = readFileSync(path.join(root, rel), "utf8");
  const lines = src.split("\n");
  const pageJs = src.includes("String.raw`");
  const usesProcs = /from "node:child_process"/.test(src); // 沒用到 child_process 的 spawn() 是別的東西（例如畫面上的粒子）
  lines.forEach((line, i) => {
    if (/^\s*\/\//.test(line)) return;
    const near = (a, b) => lines.slice(Math.max(0, i - a), i + b).join("\n");
    if (/\b(spawnSync|execSync|execFileSync)\(/.test(line)) {
      // 選項可能跨好幾行：往下看到這個呼叫結束為止（最多 6 行）
      if (!/timeout/.test(near(0, 6))) bad.push(`${rel}:${i + 1} 同步執行外部程式沒有 timeout`);
    }
    if (usesProcs && /(?<![\w.])spawn\(/.test(line) && !/function spawn|import/.test(line)) {
      const ok = /\/\/\s*no-timeout:/.test(lines[i - 1] ?? "") || /setTimeout\([^)]*\b(kill|abort)|\.kill\(|timer|timeout/i.test(near(20, 30));
      if (!ok) bad.push(`${rel}:${i + 1} 非同步 spawn 附近找不到逾時（setTimeout→kill），也沒有寫 // no-timeout: 原因`);
    }
    if (!pageJs && /(?<![\w.])fetch\(/.test(line) && !/signal/.test(near(0, 4))) bad.push(`${rel}:${i + 1} 伺服器端的 fetch 沒有 signal（逾時）`);
  });
}
for (const rel of ["lib/dashboard.mjs", "lib/launcher.mjs"]) {
  const src = readFileSync(path.join(root, rel), "utf8");
  if (!/<script>\$\{FETCH_GUARD_JS\}<\/script>/.test(src)) bad.push(`${rel} 頁面沒有先載入 FETCH_GUARD_JS`);
}
if (bad.length) {
  console.log(`✖ 有 ${bad.length} 個等待沒有時間上限：`);
  for (const b of bad) console.log("  " + b);
  process.exit(1);
}
console.log(`✔ 所有等待都有時間上限（看了 ${files.length} 個檔案）`);
