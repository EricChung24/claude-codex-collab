#!/usr/bin/env node
// v0.25：品質守門（改 B 不壞 A）
//   node scripts/test-v25.mjs
// 不連網路、不叫真的 AI（用 --mock）。

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-v25-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (c, msg) => { console.log((c ? "✔ " : "✖ ") + msg); if (!c) bad++; };
const q = await import("../lib/quality.mjs");
const mods = await import("../lib/modules.mjs");

// ── 1. 模組欄位 ──
ok(JSON.stringify(q.parseField("檔案：src/ui/**, index.html、docs/")) === JSON.stringify({ key: "files", value: ["src/ui/**", "index.html", "docs/**"] }), "「檔案：」拆成好幾個路徑，資料夾補上 **");
ok(q.parseField("Interface: render(data)").key === "api" && q.parseField("測試: npm run test:ui").value === "npm run test:ui", "介面、測試欄位中英文都認得");
ok(q.parseField("- [ ] A01 頁面") === null && q.parseField("今天天氣：晴") === null, "不是欄位的行不會被當成欄位");
ok(q.parseAllTests("# 全部測試：註解\n全部測試: npm test") === "npm test" && q.parseAllTests("All tests: pytest") === "pytest", "全部測試的指令（註解不算）");
const planMods = mods.parseModules("### A 畫面\n檔案：src/ui/**\n介面：render()\n- [ ] A01 頁面\n### B 後端\nFiles: api/\nTest: npm run test:api\n- [ ] B01 api");
ok(planMods[0].files[0] === "src/ui/**" && planMods[0].api === "render()" && planMods[1].test === "npm run test:api", "規劃寫的模組標題底下的欄位會讀進來");
const on = mods.modulesFileText(planMods, false, { allTests: "npm test", guard: true });
const back = mods.parseModulesFile(on);
ok(back[0].files[0] === "src/ui/**" && back[1].test === "npm run test:api" && q.parseAllTests(on) === "npm test", "MODULES.md 寫出去再讀回來一樣");
const off = mods.modulesFileText(planMods, false);
ok(off.split("\n").filter((l) => !l.startsWith("#") && l.trim()).join("|") === "A 畫面|B 後端" && !/檔案|測試/.test(off.replace(/^#.*$/gm, "")), "沒開品質守門：MODULES.md 和以前一樣一行一個模組");
const merged = mods.ensureModules([{ letter: "A", name: "畫面", files: ["x/**"] }], [], [{ letter: "A", name: "畫面", files: ["y/**"] }]);
ok(merged[0].files[0] === "y/**", "AI 寫的檔案清單會更新");
const mine = mods.ensureModules([{ letter: "A", name: "畫面", files: ["x/**"] }], [], [{ letter: "A", name: "畫面", files: ["mine/**"], byUser: true }]);
ok(mods.ensureModules(mine, [], [{ letter: "A", name: "畫面", files: ["ai/**"] }])[0].files[0] === "mine/**", "你在 MODULES.md 寫的檔案清單，AI 不會蓋掉");
ok(!/Files:|檔案：/.test(mods.modulesRule([], true)) && /Files:/.test(mods.modulesRule([], true, { fields: true })), "只有開品質守門，規劃才被要求寫模組負責的檔案");

// ── 2. 跨模組 ──
const M = [{ letter: "A", name: "畫面", files: ["src/ui/**", "index.html"] }, { letter: "B", name: "後端", files: ["src/api/**"] }];
ok(q.ownerOf("src/api/user.js", M) === "B" && q.ownerOf("index.html", M) === "A" && q.ownerOf("docs/x.md", M) === "", "照「檔案：」找出檔案歸哪個模組");
const ch = { added: ["src/ui/new.js"], modified: ["src/api/user.js"], deleted: [] };
ok(JSON.stringify(q.crossModule(ch, M, ["A"])) === JSON.stringify([{ path: "src/api/user.js", owner: "B" }]), "做 A 卻改到 B 的檔案：標出來");
ok(q.crossModule(ch, M, ["A", "B"]).length === 0 && q.crossModule(ch, M, []).length === 0, "兩個模組都在做、或不知道在做哪個：不標");
ok(JSON.stringify(q.touchedModules(ch, M)) === '["A","B"]', "這一棒動到哪些模組");

// ── 3. 測試指令 ──
const t1 = path.join(tmp, "t1");
mkdirSync(t1, { recursive: true });
ok(q.detectTestCmd(t1) === "", "沒有測試：不跑");
writeFileSync(path.join(t1, "package.json"), JSON.stringify({ scripts: { test: 'echo "Error: no test specified" && exit 1' } }));
ok(q.detectTestCmd(t1) === "", "npm 預設的假 test 不算");
writeFileSync(path.join(t1, "package.json"), JSON.stringify({ scripts: { test: "node t.mjs" } }));
ok(q.detectTestCmd(t1) === "npm test", "package.json 有 test：npm test");
const t2 = path.join(tmp, "t2");
mkdirSync(path.join(t2, "tests"), { recursive: true });
writeFileSync(path.join(t2, "tests", "test_x.py"), "");
ok(q.detectTestCmd(t2) === "python -m pytest -q", "Python 的 tests/test_*.py：pytest");
const plan = q.testPlan([{ letter: "A", test: "npm run a" }, { letter: "B", test: "npm test" }], ["A", "B"], "npm test");
ok(JSON.stringify(plan.map((p) => p.cmd)) === '["npm run a","npm test"]', "先跑動到的模組自己的測試，再跑整套；一樣的只跑一次");
const env = q.testEnv({ PATH: "/bin", ANTHROPIC_API_KEY: "sk-x", GITHUB_TOKEN: "t", DB_PASSWORD: "p", HOME: "/h" });
ok(env.PATH === "/bin" && env.HOME === "/h" && !env.ANTHROPIC_API_KEY && !env.GITHUB_TOKEN && !env.DB_PASSWORD && env.CI === "1", "跑測試時拿掉金鑰、密碼類的環境變數");
const pass = await q.runTest(`"${process.execPath}" -e "console.log('ok')"`, { cwd: t1 });
ok(pass.ok && pass.code === 0 && /ok/.test(pass.out), "測試通過：ok");
const fail = await q.runTest(`"${process.execPath}" -e "console.error('boom');process.exit(2)"`, { cwd: t1 });
ok(!fail.ok && fail.code === 2 && /boom/.test(fail.out), "測試沒過：帶回輸出");
const slow = await q.runTest(`"${process.execPath}" -e "setTimeout(()=>{},60000)"`, { cwd: t1, timeoutMs: 800 });
ok(!slow.ok && slow.timedOut && slow.secs < 10, "測試超時：會被關掉");
const leak = await q.runTest(`"${process.execPath}" -e "console.log(process.env.ANTHROPIC_API_KEY||'none')"`, { cwd: t1, env: q.testEnv({ ...process.env, ANTHROPIC_API_KEY: "sk-secret" }) });
ok(/none/.test(leak.out) && !/sk-secret/.test(leak.out), "測試程式看不到 API key");

// ── 4. 重複的程式碼 ──
const d = path.join(tmp, "dup");
mkdirSync(path.join(d, "src"), { recursive: true });
mkdirSync(path.join(d, "node_modules", "x"), { recursive: true });
const body = ["function total(items) {", "  let sum = 0;", "  for (const it of items) {", "    if (!it) continue;", "    sum += it.price * it.qty;", "  }", "  const tax = sum * 0.05;", "  return Math.round((sum + tax) * 100) / 100;", "}"].join("\n");
writeFileSync(path.join(d, "src", "cart.js"), "// cart\n" + body.replace("total", "cartTotal") + "\n");
writeFileSync(path.join(d, "src", "order.js"), "import x from './x';\n\n" + body.replace("total", "orderTotal") + "\n");
writeFileSync(path.join(d, "node_modules", "x", "i.js"), body);
writeFileSync(path.join(d, "src", "other.js"), "export const a = 1;\nexport const b = 2;\n");
const files = ["src/cart.js", "src/order.js", "src/other.js", "node_modules/x/i.js"];
const dup = q.findDupes(d, files, ["src/order.js"]);
ok(dup.length === 1 && dup[0].a.file === "src/order.js" && dup[0].b.file === "src/cart.js" && dup[0].lines >= 6, "找到兩個檔案裡一樣的一段（node_modules 不算）");
ok(q.findDupes(d, files, ["src/other.js"]).length === 0, "沒有重複就不報");
ok(q.findDupes(d, files, ["README.md"]).length === 0, "不是程式檔不比");

// ── 5. 給 AI 的文字 ──
const rep = q.guardReport({ tests: [{ ok: false, cmd: "npm test", secs: 1, out: "1 failed", letter: "" }], cross: [{ path: "src/api/a.js", owner: "B" }], dupes: dup, mods: M }, false);
ok(/不可以寫 APPROVED/.test(rep) && /1 failed/.test(rep) && /屬於 B 後端/.test(rep) && /行一樣/.test(rep), "給審查者的自動檢查：測試輸出、跨模組、重複都寫進去");
const repEn = q.guardReport({ tests: [{ ok: true, cmd: "npm test", secs: 1, out: "", letter: "A" }] }, true);
ok(/all 1 passed/.test(repEn) && !/[\u4e00-\u9fff]/.test(repEn + q.leanRules(true) + q.leanReviewAsk(true)), "英文的守門文字沒有中文");
ok(/先重用/.test(q.leanRules(false)) && /不加新套件/.test(q.leanRules(false)), "實作者的精簡守則");

// ── 6. 實際跑（假的 AI） ──
async function run(name, args, seed) {
  const ws = path.join(tmp, name);
  mkdirSync(ws, { recursive: true });
  seed?.(ws);
  const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--no-open", "--no-dashboard", "--auto-close", ...args, "-w", ws, "做一個顯示今天日期的 hello 網頁"], {
    cwd: tmp, env: { ...process.env, COLLAB_MOCK_DELAY: "20", COLLAB_DASH_LINGER_MS: "0", NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  child.stdout.on("data", (x) => (out += x));
  child.stderr.on("data", (x) => (out += x));
  const code = await new Promise((r) => child.on("exit", r));
  const j = readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const turns = path.join(ws, ".collab", "turns");
  const prompts = existsSync(turns) ? readdirSync(turns).filter((f) => /prompt/.test(f)).map((f) => readFileSync(path.join(turns, f), "utf8")).join("\n") : "";
  return { ws, code, out, j, prompts, modulesMd: readFileSync(path.join(ws, ".collab", "MODULES.md"), "utf8") };
}
const dateTest = (ws) => {
  writeFileSync(path.join(ws, "package.json"), JSON.stringify({ scripts: { test: "node check.mjs" } }));
  writeFileSync(path.join(ws, "check.mjs"), 'import { existsSync, readFileSync } from "node:fs";\nconst h = existsSync("index.html") ? readFileSync("index.html", "utf8") : "";\nif (!/toLocaleDateString/.test(h)) { console.log("✗ no date"); process.exit(1); }\nconsole.log("✓ date");\n');
};
const alwaysFail = (ws) => {
  writeFileSync(path.join(ws, "package.json"), JSON.stringify({ scripts: { test: "node check.mjs" } }));
  writeFileSync(path.join(ws, "check.mjs"), 'console.log("✗ always fails"); process.exit(1);\n');
};

// 6a. 打開，測試第一輪沒過、第二輪過 → 通過
const a = await run("guard-pass", ["--guard", "-r", "3"], dateTest);
const ga = a.j.filter((e) => e.type === "guard");
ok(a.code === 0 && a.j.some((e) => e.type === "turn_end" && e.approved), "打開：跑完，最後驗收通過");
ok(ga.length >= 2 && ga[0].tests[0].ok === false && ga.at(-1).tests[0].ok === true, "打開：每一棒實作完都跑測試（第一次沒過、修好後通過）");
ok(/程式要精簡/.test(a.prompts) && /實作完的自動檢查/.test(a.prompts) && /上一次實作完，這些測試沒過/.test(a.prompts), "打開：工單裡有精簡守則、自動檢查結果、沒過的測試輸出");
ok(/檔案: index\.html, style\.css/.test(a.modulesMd), "打開：MODULES.md 記下每個模組負責的檔案");

// 6b. 打開，測試一直沒過 → 審查寫 APPROVED 也不算
const b = await run("guard-block", ["--guard", "-r", "2"], alwaysFail);
const rb = b.j.filter((e) => e.type === "turn_end" && e.role === "review");
const lastReview = rb.at(-1);
const lastText = lastReview ? readFileSync(path.join(b.ws, ".collab", "turns", path.basename(lastReview.textFile)), "utf8") : "";
ok(/APPROVED\s*$/.test(lastText.trim()) && lastReview.approved === false, "打開：測試沒過時，審查寫了 APPROVED 也不算通過");
ok(b.code === 3 && !b.j.some((e) => e.type === "turn_end" && e.approved), "打開：沒有一輪算通過，任務以「還沒通過」結束");
ok(/測試還沒過/.test(b.out), "打開：終端機說明為什麼不算");

// 6c. 關閉（預設）：同一個一直失敗的測試，流程和以前一樣
const c = await run("guard-off", ["-r", "2"], alwaysFail);
ok(c.code === 0 && c.j.some((e) => e.type === "turn_end" && e.approved), "關閉：和以前一樣，第二輪驗收通過");
ok(!c.j.some((e) => e.type === "guard") && !/程式要精簡|實作完的自動檢查|測試還沒過/.test(c.prompts + c.out), "關閉：不跑測試、工單裡沒有守門的字");
ok(!/檔案:|全部測試/.test(c.modulesMd.replace(/^#.*$/gm, "")), "關閉：MODULES.md 和以前一樣");

// 6d. 英文
const e = await run("guard-en", ["--guard", "--lang", "en", "-r", "3"], dateTest);
ok(e.code === 0 && /Write lean code/.test(e.prompts) && /Automatic checks after the build/.test(e.prompts) && /Files: index\.html/.test(e.modulesMd), "英文：守門的工單、MODULES.md 都是英文");

// 6e. --no-tests：打開守門但不跑測試
const f = await run("guard-notests", ["--guard", "--no-tests", "-r", "2"], alwaysFail);
ok(f.code === 0 && f.j.filter((x) => x.type === "guard").every((x) => !x.tests.length), "--no-tests：不跑測試，照常驗收");

// ── 7. 啟動頁、儀表板 ──
const L = readFileSync(path.join(ROOT, "lib", "launcher.mjs"), "utf8");
ok(L.includes('id="guardmode"') && L.includes('args.push("--guard")'), "啟動頁有品質守門開關，打開才加 --guard");
const home = await import("../lib/home.mjs");
const envH = { ...process.env, COLLAB_ACCOUNTS_DIR: path.join(tmp, "h", "accounts") };
home.saveFormPrefs({ guard: true }, envH);
ok(home.readFormPrefs(envH).guard === "true", "品質守門的開關存在設定資料夾");
const ui = readFileSync(path.join(ROOT, "lib", "guard-ui.mjs"), "utf8");
const js = ui.slice(ui.indexOf("String.raw`") + 11, ui.lastIndexOf("`"));
ok(!js.includes("`") && !js.includes("${"), "儀表板的守門程式沒有反引號和錢字號大括號");
const dash = readFileSync(path.join(ROOT, "lib", "dashboard.mjs"), "utf8");
ok(dash.includes("guardBtns(t)") && dash.includes("guardNote(t)"), "每一棒的卡片會畫測試、跨模組、重複");

try { rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(bad ? `\n✖ ${bad} 項沒過` : "\n✔ 全部通過");
process.exit(bad ? 1 : 0);
