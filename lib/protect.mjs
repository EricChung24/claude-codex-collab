// ── 受保護的檔案 ─────────────────────────────────────────────
// 比喻：家裡的保險箱。AI 可以在資料夾裡自由做事，但只要碰到保險箱裡的東西
// （密碼檔、金鑰、自動部署設定……），或一次丟掉一大堆檔案，就先停下來等你點頭。
// 規則寫在 .collab/PROTECT.txt，一行一個，可以自己加減。

export const MAX_DELETES = 5;

export const DEFAULT_PROTECT_ZH = `# 受保護的檔案（SoCollab）
# AI 只要新增、修改或刪除符合下面任一行的檔案，這一棒做完就會先停下來，等你決定：
#   繼續／把這些檔案還原再繼續／緊急停止
# 另外，同一棒一次刪掉超過 ${MAX_DELETES} 個檔案，也會停下來等你。
#
# 寫法：一行一個規則，# 開頭是說明。
#   沒有 / 的規則：比對檔名，不管在哪一層資料夾（例如 .env）
#   有 / 的規則：從工作資料夾開始比對（例如 secrets/**）
#   *  代表任意幾個字（不含 /）
#   ** 代表任意幾層資料夾
# 改了這個檔案，下次啟動才生效（避免 AI 在跑的途中自己改掉）。

.env
.env.*
*.pem
*.key
*.pfx
*.p12
id_rsa*
id_ed25519*
secrets/**
.github/workflows/**
`;
export const DEFAULT_PROTECT_EN = `# Protected files (SoCollab)
# When an AI adds, changes or deletes a file matching any line below, it stops after that turn and waits for you:
#   continue / revert these files, then continue / emergency stop
# It also stops if one turn deletes more than ${MAX_DELETES} files at once.
#
# How to write it: one rule per line; lines starting with # are comments.
#   A rule without /: matches the file name in any folder (for example .env)
#   A rule with /: matches from the workspace root (for example secrets/**)
#   *  means any characters (except /)
#   ** means any number of folders
# Changes to this file take effect at the next start (so an AI can't change it mid-run).

.env
.env.*
*.pem
*.key
*.pfx
*.p12
id_rsa*
id_ed25519*
secrets/**
.github/workflows/**
`;
/** 照目前語言的預設清單 */
export const defaultProtect = () => (process.env.SOCOLLAB_LANG === "en" ? DEFAULT_PROTECT_EN : DEFAULT_PROTECT_ZH);
export const DEFAULT_PROTECT = DEFAULT_PROTECT_ZH;


/** 把一行規則變成正規表示式 */
export function globToRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === "*") {
      if (glob[i + 1] === "*") {
        i++;
        if (glob[i + 1] === "/") {
          i++;
          re += "(?:.*/)?"; // **/ 可以是零層或好幾層
        } else re += ".*";
      } else re += "[^/]*";
    } else if (ch === "?") re += "[^/]";
    else re += ch.replace(/[\\^$.|+()[\]{}]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, process.platform === "win32" ? "i" : "");
}

export function parseProtect(text) {
  const out = [];
  for (let line of String(text ?? "").split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith("#")) continue;
    line = line.replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\//, "");
    if (!line) continue;
    out.push({ raw: line, re: globToRegExp(line), base: !line.includes("/") });
  }
  return out;
}

export function matchRule(file, rules) {
  const base = file.split("/").pop();
  return rules.find((r) => r.re.test(r.base ? base : file)) ?? null;
}

/** 這一棒的改動裡，哪些要你批准。回傳 [{ path, status, why }] */
export function findProtected(changes, rules, maxDeletes = MAX_DELETES) {
  const hits = new Map();
  const add = (f, status, why) => {
    if (!hits.has(f)) hits.set(f, { path: f, status, why });
  };
  for (const [list, status] of [[changes.added, "added"], [changes.modified, "modified"], [changes.deleted, "deleted"]]) {
    for (const f of list) {
      const r = matchRule(f, rules);
      if (r) add(f, status, process.env.SOCOLLAB_LANG === "en" ? `matches protection rule ${r.raw}` : `符合保護規則 ${r.raw}`);
    }
  }
  if (changes.deleted.length > maxDeletes) {
    for (const f of changes.deleted) add(f, "deleted", process.env.SOCOLLAB_LANG === "en" ? `${changes.deleted.length} files deleted at once (more than ${maxDeletes})` : `一次刪除 ${changes.deleted.length} 個檔案（超過 ${maxDeletes} 個）`);
  }
  return [...hits.values()];
}
