// ── 操作收據（journal）和檔案快照 ─────────────────────────────
// 比喻：每一棒開工、收工都蓋一次章，寫在 .collab/journal.jsonl（一行一筆，只會往後加）。
// 電腦當機、視窗被關、按了緊急停止，收據都還在，下次用 --resume 就知道停在哪。

import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const SKIP_DIRS = new Set([".collab", ".git", "node_modules"]);
const MAX_FILES = 20000;
const HASH_LIMIT = 5 * 1024 * 1024; // 5MB 以下的檔案算雜湊，比較準
const BLOB_LIMIT = 512 * 1024; // 512KB 以下的文字檔另存一份內容，用來逐行比較和還原

export class Journal {
  constructor(collabDir) {
    this.dir = collabDir;
    this.file = path.join(collabDir, "journal.jsonl");
    this.turnsDir = path.join(collabDir, "turns");
    this.snapDir = path.join(collabDir, "snapshots");
    this.blobDir = path.join(collabDir, "blobs");
    this.diffDir = path.join(collabDir, "diffs");
    mkdirSync(this.turnsDir, { recursive: true });
    mkdirSync(this.snapDir, { recursive: true });
    mkdirSync(this.blobDir, { recursive: true });
    mkdirSync(this.diffDir, { recursive: true });
  }

  /** 讀一份存起來的檔案內容（文字）；沒有存（二進位或太大）就回傳 undefined */
  readBlob(hash) {
    if (!/^[0-9a-f]{40}$/.test(String(hash))) return undefined;
    try {
      return readFileSync(path.join(this.blobDir, hash), "utf8");
    } catch {
      return undefined;
    }
  }

  /** 讀一份存起來的檔案內容（原始位元組，還原時用，不會弄壞非 UTF-8 的檔案） */
  readBlobBuffer(hash) {
    if (!/^[0-9a-f]{40}$/.test(String(hash))) return undefined;
    try {
      return readFileSync(path.join(this.blobDir, hash));
    } catch {
      return undefined;
    }
  }

  saveDiff(name, data) {
    writeFileSync(path.join(this.diffDir, name), JSON.stringify(data), "utf8");
  }

  readDiff(name) {
    if (!/^[\w.-]+$/.test(name)) return null;
    try {
      return JSON.parse(readFileSync(path.join(this.diffDir, name), "utf8"));
    } catch {
      return null;
    }
  }

  write(event) {
    const rec = { at: new Date().toISOString(), ...event };
    appendFileSync(this.file, JSON.stringify(rec) + "\n", "utf8");
    return rec;
  }

  readAll() {
    if (!existsSync(this.file)) return [];
    const out = [];
    for (const line of readFileSync(this.file, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        out.push(JSON.parse(line));
      } catch {
        /* 寫到一半就當機的最後一行，略過 */
      }
    }
    return out;
  }

  /** 最近一次任務的所有收據 */
  lastRun() {
    const all = this.readAll();
    let start = -1;
    for (let i = all.length - 1; i >= 0; i--) {
      if (all[i].type === "run_start") {
        start = i;
        break;
      }
    }
    if (start < 0) return null;
    const events = all.slice(start).filter((e) => e.runId === all[start].runId);
    return { start: all[start], events };
  }

  saveTurnText(runId, turnNo, agent, role, text) {
    const name = `${runId}-${String(turnNo).padStart(3, "0")}-${agent}-${role}.md`;
    writeFileSync(path.join(this.turnsDir, name), text, "utf8");
    return name;
  }

  readTurnText(name) {
    try {
      return readFileSync(path.join(this.turnsDir, name), "utf8");
    } catch {
      return "";
    }
  }

  saveSnapshot(runId, turnNo, snap) {
    const name = `${runId}-${String(turnNo).padStart(3, "0")}-before.json`;
    writeFileSync(path.join(this.snapDir, name), JSON.stringify(snap), "utf8");
    return name;
  }

  readSnapshot(name) {
    try {
      return JSON.parse(readFileSync(path.join(this.snapDir, name), "utf8"));
    } catch {
      return null;
    }
  }
}

/** 拍一張工作資料夾的「照片」：每個檔案的大小和指紋。
 *  有給 blobDir 的話，小的文字檔會另存一份內容（同樣內容只存一次），之後可以逐行比較、也能還原。 */
export function snapshot(root, blobDir) {
  const files = {};
  let count = 0;
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (count >= MAX_FILES) return;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) walk(full);
      } else if (e.isFile()) {
        const rel = path.relative(root, full).split(path.sep).join("/");
        try {
          const st = statSync(full);
          if (st.size <= HASH_LIMIT) {
            const buf = readFileSync(full);
            const h = createHash("sha1").update(buf).digest("hex");
            files[rel] = h;
            if (blobDir && st.size <= BLOB_LIMIT && !buf.subarray(0, 8000).includes(0)) {
              const bp = path.join(blobDir, h);
              if (!existsSync(bp)) writeFileSync(bp, buf);
            }
          } else files[rel] = `${st.size}:${st.mtimeMs}`;
          count++;
        } catch {
          /* 檔案剛好被刪掉，略過 */
        }
      }
    }
  };
  walk(root);
  return files;
}

/** 比較兩張照片：新增、修改、刪除了哪些檔案 */
export function diffSnapshots(before, after) {
  const added = [];
  const modified = [];
  const deleted = [];
  for (const [f, h] of Object.entries(after)) {
    if (!(f in before)) added.push(f);
    else if (before[f] !== h) modified.push(f);
  }
  for (const f of Object.keys(before)) if (!(f in after)) deleted.push(f);
  return { added: added.sort(), modified: modified.sort(), deleted: deleted.sort() };
}

export function describeChanges(ch) {
  const parts = [];
  const en = process.env.SOCOLLAB_LANG === "en";
  // 一次多出幾千個檔（例如虛擬環境）時只列前 12 個，終端機和給 AI 的說明才不會被洗版
  const list = (a) => (a.length > 12 ? `${a.slice(0, 12).join(", ")}${en ? ` and ${a.length - 12} more` : ` 等共 ${a.length} 個`}` : a.join(", "));
  if (ch.added.length) parts.push(`${en ? "added" : "新增"} ${list(ch.added)}`);
  if (ch.modified.length) parts.push(`${en ? "changed" : "修改"} ${list(ch.modified)}`);
  if (ch.deleted.length) parts.push(`${en ? "deleted" : "刪除"} ${list(ch.deleted)}`);
  return parts.join(en ? "; " : "；") || (en ? "no files changed" : "沒有改動檔案");
}
