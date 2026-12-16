// 把 AI 叫出來的所有程序都記下來，停止時一個都不放過
// 比喻：派一組人去工地，工頭（claude / codex）又叫了小工（node、bash、codex.exe…）。
// 只叫工頭回家不夠，小工會繼續做；有些小工的工頭已經先走了，名單上就找不到他們的上司。
// 所以工作中每隔一陣子點一次名（誰是誰叫來的），停止時照名單全部叫回來。
//   Windows：taskkill /T /F（連子孫一起）＋名單上的每一個
//   Mac / Linux：整組程序先送 SIGTERM，幾秒後還在就 SIGKILL，名單上的也一樣

import { execFile, spawn } from "node:child_process";
import path from "node:path";

const isWin = process.platform === "win32";

/** taskkill 用完整路徑，不靠 PATH（有些環境的 PATH 被改過） */
export function taskkillPath() {
  const root = process.env.SystemRoot || process.env.windir || "C:\\Windows";
  return path.win32.join(root, "System32", "taskkill.exe");
}

/** 目前所有程序：pid → 父程序 pid。拿不到回 null */
export function listProcs(timeoutMs = 8000) {
  return new Promise((resolve) => {
    const done = (out) => {
      const map = new Map();
      for (const line of String(out ?? "").split(/\r?\n/)) {
        const m = /^\s*(\d+)\s+(\d+)\s*$/.exec(line);
        if (m) map.set(Number(m[1]), Number(m[2]));
      }
      resolve(map.size ? map : null);
    };
    try {
      if (isWin) {
        const ps = path.win32.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
        execFile(ps, ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { [string]$_.ProcessId + ' ' + [string]$_.ParentProcessId }"], { windowsHide: true, timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024 }, (err, out) => done(err ? "" : out));
      } else {
        execFile("ps", ["-A", "-o", "pid=,ppid="], { timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024 }, (err, out) => done(err ? "" : out));
      }
    } catch {
      resolve(null);
    }
  });
}

// 定期點名時，同一時間有好幾個 AI（或子代理）在跑也只查一次：
// Windows 每查一次要開一個 PowerShell，很吃 CPU，會讓終端機跟著慢
let sharedList = null;
let sharedAt = 0;
function sharedProcs() {
  const now = Date.now();
  if (sharedList && now - sharedAt < 3000) return sharedList;
  sharedAt = now;
  sharedList = listProcs();
  return sharedList;
}

/** 從 root 往下找所有子孫 */
export function descendants(map, root) {
  const kids = new Map();
  for (const [pid, ppid] of map) {
    if (!kids.has(ppid)) kids.set(ppid, []);
    kids.get(ppid).push(pid);
  }
  const out = new Set();
  const stack = [root];
  while (stack.length) {
    const p = stack.pop();
    for (const k of kids.get(p) ?? []) {
      if (k === root || out.has(k)) continue;
      out.add(k);
      stack.push(k);
    }
  }
  return out;
}

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === "EPERM";
  }
};

function killPid(pid, hard) {
  if (!pid || pid === process.pid) return;
  try {
    if (isWin) {
      const k = spawn(taskkillPath(), ["/pid", String(pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
      k.on("error", () => {
        try {
          process.kill(pid);
        } catch {}
      });
    } else process.kill(pid, hard ? "SIGKILL" : "SIGTERM");
  } catch {}
}

function killGroup(pid, hard) {
  if (isWin || !pid) return;
  try {
    process.kill(-pid, hard ? "SIGKILL" : "SIGTERM");
  } catch {}
}

// 正在跑的每一組，和已經跑完但留下程序的（例如 AI 開的開發伺服器）
const running = new Set();
const leftovers = new Set();
const pending = new Set(); // 關到一半的（還在等寬限時間）

/**
 * 盯一個子程序和它叫出來的所有程序。
 * watch() 開始定期點名；kill() 全部關掉；release() 正常結束時呼叫。
 * 名單記的是「誰 → 他的上司」，關之前會再對一次：同一個號碼但上司不一樣，代表號碼被別的程式重複用了，就不碰。
 */
export class ProcTree {
  constructor(child, { intervalMs = Number(process.env.COLLAB_PROC_SCAN_MS ?? 10000) } = {}) {
    this.child = child;
    this.root = child?.pid;
    this.known = new Map(); // pid → ppid
    this.timer = null;
    this.intervalMs = intervalMs;
    this.killed = false;
    if (this.root) running.add(this);
  }
  absorb(map) {
    if (!map) return;
    for (const p of descendants(map, this.root)) this.known.set(p, map.get(p));
    // 名單上的人如果又叫了別人，也一起記下來（上司已經走掉的那種）
    for (const p of [...this.known.keys()]) for (const d of descendants(map, p)) this.known.set(d, map.get(d));
  }
  async scan() {
    if (!this.root || this.killed) return;
    this.absorb(await sharedProcs());
  }
  watch() {
    if (!this.root || this.intervalMs <= 0) return this;
    this.first = setTimeout(() => this.scan(), Math.min(1500, this.intervalMs));
    this.first.unref?.();
    this.timer = setInterval(() => this.scan(), this.intervalMs);
    this.timer.unref?.();
    return this;
  }
  /** 名單上、而且現在還是同一個上司的那些 */
  targets(map) {
    const out = [];
    for (const [pid, ppid] of this.known) {
      if (!map) out.push(pid);
      else if (map.has(pid) && map.get(pid) === ppid) out.push(pid);
    }
    return out;
  }
  /** 全部關掉。先溫和（POSIX 是 SIGTERM），graceMs 之後還在的就強制 */
  kill(opts) {
    const p = this._kill(opts);
    pending.add(p);
    p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  }
  async _kill({ graceMs = 2500 } = {}) {
    if (!this.root) return;
    this.killed = true;
    this.stopWatching();
    // 關之前再點一次名，把最新叫出來的也抓到
    let map = null;
    try {
      map = await listProcs(5000);
    } catch {}
    const rootAlive = this.child && this.child.exitCode === null && this.child.signalCode === null;
    if (map && rootAlive) this.absorb(map);
    const list = this.targets(map);
    if (rootAlive) list.unshift(this.root);
    if (rootAlive) killGroup(this.root, false);
    for (const p of list) killPid(p, isWin);
    running.delete(this);
    leftovers.delete(this);
    if (isWin) return; // taskkill /F 已經是強制的
    await new Promise((r) => setTimeout(r, graceMs));
    if (rootAlive) killGroup(this.root, true);
    for (const p of list) if (alive(p)) killPid(p, true);
  }
  stopWatching() {
    clearInterval(this.timer);
    clearTimeout(this.first);
    this.timer = null;
  }
  /** 正常結束：不再點名，但留在名單上（緊急停止或任務失敗時，它留下的程序也會一起關） */
  release() {
    this.stopWatching();
    running.delete(this);
    if (this.known.size) leftovers.add(this);
  }
  /** 這一組還有沒有活著的（測試用） */
  aliveList() {
    return [this.root, ...this.known.keys()].filter((p) => p && alive(p));
  }
}

/** 緊急停止、任務失敗時：把還在跑的、和之前留下來的程序全部收掉 */
export async function killAllRunning({ includeLeftovers = true } = {}) {
  const list = [...running, ...(includeLeftovers ? leftovers : [])];
  await Promise.all([...list.map((t) => t.kill({ graceMs: 1500 }).catch(() => {})), ...[...pending].map((p) => p.catch(() => {}))]);
  for (const t of list) {
    running.delete(t);
    leftovers.delete(t);
  }
  return list.length;
}
export const runningCount = () => running.size;
