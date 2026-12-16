// 金鑰保護（內建，不用另外設定）
//   1. 金鑰類檔案一律受保護：AI 動到就先停下來問你（不管 PROTECT.txt 怎麼寫）
//   2. 掃描 AI 這一棒新增或修改的檔案，看到像金鑰的字串就停下來問你
//   3. 儀表板、交接簿、報告裡出現像金鑰的字串，一律遮起來
// 規則參考 gitleaks / GitHub secret scanning 常見的格式；寧可多擋一點，不放過明顯的金鑰。

import { readFileSync, statSync } from "node:fs";
import path from "node:path";

/** 一定受保護的檔名（和 PROTECT.txt 合併使用） */
export const BUILTIN_SECRET_FILES = [
  ".env", ".env.*", "*.pem", "*.key", "*.p12", "*.pfx", "*.jks", "*.keystore", "*.ppk",
  "id_rsa*", "id_dsa*", "id_ecdsa*", "id_ed25519*",
  "credentials", "credentials.json", "*credentials*.json", "secrets.*", "*.secret", "*.secrets",
  "service-account*.json", ".npmrc", ".pypirc", ".netrc", ".htpasswd",
  ".aws/**", ".ssh/**", ".gnupg/**", ".config/gcloud/**", ".azure/**", ".kube/config", ".docker/config.json",
  "secrets/**",
];
/** 範例檔不算（.env.example 這類本來就該提交，但內容一樣會掃） */
export const SECRET_FILE_EXCEPTIONS = /(^|\/)\.env\.(example|sample|template|dist)$|\.example$/i;

const RULES = [
  { name: "私鑰（PRIVATE KEY）", re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/g },
  { name: "AWS access key", re: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g },
  { name: "GitHub token", re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/g },
  { name: "GitLab token", re: /\bglpat-[A-Za-z0-9_-]{20,}\b/g },
  { name: "Anthropic API key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/g },
  { name: "OpenAI API key", re: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/g },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: "Slack token", re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/g },
  { name: "Slack webhook", re: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/]{20,}/g },
  { name: "Stripe key", re: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}/g },
  { name: "Twilio key", re: /\bSK[0-9a-fA-F]{32}\b/g },
  { name: "SendGrid key", re: /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g },
  { name: "npm token", re: /\bnpm_[A-Za-z0-9]{36}\b/g },
  { name: "Hugging Face token", re: /\bhf_[A-Za-z0-9]{30,}\b/g },
  { name: "JWT", re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { name: "連線字串裡的密碼", re: /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s:@/]{1,64}:[^\s@/]{6,}@[^\s/]+/gi },
  // 一般寫法：API_KEY = "長長的字串"（排除明顯的佔位字）
  { name: "寫死的金鑰或密碼", re: /\b(?:api[_-]?key|apikey|secret|secret[_-]?key|client[_-]?secret|access[_-]?token|auth[_-]?token|token|password|passwd|pwd)\b["']?\s*[:=]\s*["']([^"'\s]{12,})["']/gi, generic: true },
];

const PLACEHOLDER = /^(?:x+|\*+|\.+|<.*>|\$\{.*\}|\{\{.*\}\}|%.*%|your|changeme|change_me|example|sample|dummy|placeholder|test|fake|todo|redacted|none|null)/i;
const looksPlaceholder = (v) => PLACEHOLDER.test(v) || /process\.env|os\.environ|getenv|import\.meta\.env|your[_-]|example|placeholder|xxxx/i.test(v) || new Set(v).size < 6;

/** 找出文字裡像金鑰的地方：[{ name, index, line, sample }] */
export function findSecrets(text, max = 20) {
  const s = String(text ?? "");
  const out = [];
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    let m;
    while ((m = rule.re.exec(s)) && out.length < max) {
      const val = rule.generic ? m[1] : m[0];
      if (rule.generic && looksPlaceholder(val)) continue;
      if (rule.name === "連線字串裡的密碼" && /:\/\/[^:]+:(?:password|pass|\$\{|<|\*+|x+)@/i.test(m[0])) continue;
      const line = s.slice(0, m.index).split("\n").length;
      out.push({ name: rule.name, index: m.index, line, sample: mask(val) });
    }
  }
  return out;
}

const EN = () => process.env.SOCOLLAB_LANG === "en";
const KEY_EN = { "私鑰（PRIVATE KEY）": "private key (PRIVATE KEY)", 連線字串裡的密碼: "password in a connection string", 寫死的金鑰或密碼: "hard-coded key or password" };
const keyName = (n) => KEY_EN[n] ?? n;

/** 只留前 4 個字，其他換成 *（給人看「是哪一個」，又不洩漏） */
export function mask(v) {
  v = String(v);
  return v.length <= 8 ? "****" : EN() ? `${v.slice(0, 4)}… (${v.length - 4} chars hidden)` : `${v.slice(0, 4)}…（已遮住 ${v.length - 4} 字）`;
}

/** 把文字裡像金鑰的地方遮起來 */
export function redact(text) {
  let s = String(text ?? "");
  if (s.length > 2_000_000) return s; // 太大的不掃（只會出現在檔案內容，不在畫面）
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    s = s.replace(rule.re, (m, g1) => {
      if (rule.generic) return looksPlaceholder(g1) ? m : m.replace(g1, EN() ? "[hidden key]" : "[已遮住的金鑰]");
      if (rule.name === "連線字串裡的密碼") return m.replace(/:\/\/([^:@/]+):([^@/]+)@/, EN() ? "://$1:[hidden]@" : "://$1:[已遮住]@");
      if (rule.name.startsWith("私鑰")) return EN() ? "[hidden private key]" : "[已遮住的私鑰]";
      return `${m.slice(0, 4)}${EN() ? "[hidden]" : "[已遮住]"}`;
    });
  }
  return s;
}

const TEXT_SKIP = /(^|\/)(node_modules|\.git|\.collab|dist|build|\.next|vendor)\//;
const BIN_EXT = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|tgz|7z|rar|woff2?|ttf|otf|mp[34]|mov|wasm|exe|dll|so|dylib|bin|lock)$/i;

/** 掃這一棒新增或修改的檔案，回傳要你批准的：[{ path, status, why }] */
export function scanChangedFiles(root, changes, { maxBytes = 1_000_000 } = {}) {
  const hits = [];
  for (const [list, status] of [[changes.added, "added"], [changes.modified, "modified"]]) {
    for (const rel of list) {
      if (TEXT_SKIP.test(rel) || BIN_EXT.test(rel)) continue;
      const full = path.join(root, rel);
      try {
        if (statSync(full).size > maxBytes) continue;
        const found = findSecrets(readFileSync(full, "utf8"), 5);
        if (found.length) {
          hits.push({ path: rel, status, why: EN() ? `Content looks like it has a key: ${[...new Set(found.map((f) => `${keyName(f.name)} (line ${f.line})`))].slice(0, 3).join(", ")}` : `內容看起來有金鑰：${[...new Set(found.map((f) => `${f.name}（第 ${f.line} 行）`))].slice(0, 3).join("、")}` });
        }
      } catch {}
    }
  }
  return hits;
}

/** 內建的金鑰規則（加進 RULES.md） */
export const SECRET_RULES_ZH = `## 金鑰與密碼（內建）
17. 金鑰、密碼、token 一律不寫死在程式碼或設定檔裡，從環境變數讀（例如 process.env.API_KEY）。
18. 需要設定時，提供 .env.example（只放變數名稱和假的範例值），真正的 .env 放進 .gitignore，不要提交。
19. 不要在回覆、交接簿、測試輸出或錯誤訊息裡印出金鑰的內容；要說明時只講變數名稱。
20. 不要讀取或修改 .env、私鑰、雲端帳號設定（.aws、.ssh、gcloud 等），除非目標明確要求。
21. 發現程式碼裡已經有寫死的金鑰：不要複製它，在回覆裡提醒使用者換掉（輪替）並改用環境變數。
22. 不要為了讓檢查通過而加「忽略這行」的註解、改掃描設定，或用 --no-verify 跳過 git 的檢查。
23. 金鑰如果已經被提交或推送：最先要做的是到該服務撤銷並換一把新的；從 git 歷史移除是第二步，要先問使用者。
`;
export const SECRET_RULES_EN = `## Keys and passwords (built in)
17. Never hard-code keys, passwords or tokens in code or config files; read them from environment variables (for example process.env.API_KEY).
18. When setup is needed, provide .env.example (variable names and fake example values only); put the real .env in .gitignore and never commit it.
19. Never print a key's value in replies, the handoff log, test output or error messages; mention only the variable name.
20. Don't read or change .env, private keys or cloud account settings (.aws, .ssh, gcloud and so on) unless the goal clearly asks for it.
21. If the code already has a hard-coded key: don't copy it; tell the user in your reply to replace it (rotate it) and switch to an environment variable.
22. Don't add "ignore this line" comments, change scanner settings, or skip git checks with --no-verify to make a check pass.
23. If a key was already committed or pushed: first revoke it at the service and get a new one; removing it from git history comes second, and ask the user first.
`;
/** 照目前語言的內建金鑰規則 */
export const secretRules = () => (process.env.SOCOLLAB_LANG === "en" ? SECRET_RULES_EN : SECRET_RULES_ZH);
export const SECRET_RULES = SECRET_RULES_ZH;

