// ── 逐行比較（像 git diff）─────────────────────────────────────
// 比喻：把改之前和改之後的兩份稿子並排，用紅筆標出刪掉的行（−），綠筆標出加上的行（+）。
// 演算法是 Myers diff（git 預設用的那一種）的簡單版，自己寫的，不用任何套件。

const MAX_LINES = 20000; // 兩邊加起來超過這麼多行就不逐行比，只給統計
const MAX_EDITS = 4000; // 改動太多（幾乎整個重寫）就不逐行比

export function splitLines(text) {
  if (text === "" || text == null) return [];
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  if (lines.at(-1) === "") lines.pop(); // 檔案最後的換行不算一行
  return lines;
}

/** 回傳每一行的操作：[" ", 行] 沒變、["-", 行] 刪掉、["+", 行] 加上；太大回傳 null */
export function diffLines(a, b) {
  // 先去掉頭尾相同的部分，大部分修改只動到中間幾行，這樣快很多
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const head = a.slice(0, start).map((l) => [" ", l]);
  const tail = a.slice(endA).map((l) => [" ", l]);
  const A = a.slice(start, endA);
  const B = b.slice(start, endB);
  if (A.length + B.length > MAX_LINES) return null;
  const mid = myers(A, B);
  if (!mid) return null;
  return head.concat(mid, tail);
}

function myers(a, b) {
  const n = a.length;
  const m = b.length;
  if (!n) return b.map((l) => ["+", l]);
  if (!m) return a.map((l) => ["-", l]);
  const max = Math.min(n + m, MAX_EDITS);
  const off = max + 1;
  let v = new Int32Array(2 * max + 3);
  const trace = [];
  let found = -1;
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
    if (found >= 0) break;
  }
  if (found < 0) return null;
  // 從終點往回走，還原出每一步
  const out = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const vv = trace[d];
    const k = x - y;
    const prevK = k === -d || (k !== d && vv[off + k - 1] < vv[off + k + 1]) ? k + 1 : k - 1;
    const prevX = vv[off + prevK];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) out.push([" ", a[--x]]), y--;
    if (x === prevX) out.push(["+", b[--y]]);
    else out.push(["-", a[--x]]);
  }
  while (x > 0 && y > 0) out.push([" ", a[--x]]), y--;
  return out.reverse();
}

/** 把逐行結果切成一段一段（只留改動附近 context 行），像 git diff 的 @@ 區塊 */
export function toHunks(ops, context = 3, maxLines = 1500) {
  const hunks = [];
  let oldNo = 1;
  let newNo = 1;
  let cur = null;
  let shown = 0;
  let truncated = false;
  const pos = ops.map((op) => {
    const p = { op, oldNo, newNo };
    if (op[0] !== "+") oldNo++;
    if (op[0] !== "-") newNo++;
    return p;
  });
  const changeIdx = pos.map((p, i) => (p.op[0] === " " ? -1 : i)).filter((i) => i >= 0);
  if (!changeIdx.length) return { hunks: [], truncated: false };
  const keep = new Uint8Array(pos.length);
  for (const i of changeIdx) for (let j = Math.max(0, i - context); j <= Math.min(pos.length - 1, i + context); j++) keep[j] = 1;
  for (let i = 0; i < pos.length; i++) {
    if (!keep[i]) {
      cur = null;
      continue;
    }
    if (shown >= maxLines) {
      truncated = true;
      break;
    }
    if (!cur) {
      cur = { oldStart: pos[i].oldNo, newStart: pos[i].newNo, lines: [] };
      hunks.push(cur);
    }
    cur.lines.push(pos[i].op);
    shown++;
  }
  return { hunks, truncated };
}

/** 一個檔案的改動：給儀表板顯示用 */
export function fileDiff(pathName, beforeText, afterText, status) {
  if (beforeText === undefined || afterText === undefined) {
    return { path: pathName, status, note: "這個檔案是二進位檔或太大（超過 512 KB），只記錄有改動，不逐行比較" };
  }
  const a = splitLines(beforeText ?? "");
  const b = splitLines(afterText ?? "");
  const ops = diffLines(a, b);
  if (!ops) {
    return { path: pathName, status, note: `改動太多，不逐行顯示（改之前 ${a.length} 行，改之後 ${b.length} 行）` };
  }
  let add = 0;
  let del = 0;
  for (const [t] of ops) {
    if (t === "+") add++;
    else if (t === "-") del++;
  }
  const { hunks, truncated } = toHunks(ops);
  return { path: pathName, status, add, del, hunks, truncated };
}
