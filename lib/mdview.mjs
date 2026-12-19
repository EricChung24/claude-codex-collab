// Markdown 排版：PRD、規格書、PM 的說明、規則、交接文件都用它顯示
//   - 標題、段落、粗體斜體刪除線、行內程式碼、連結、清單（可巢狀、可打勾）、引言、分隔線、表格、程式碼區塊
//   - ```mermaid 的 flowchart / graph 會畫成流程圖（其他種類的圖先顯示原始文字）
// 安全：所有文字都先跳脫，只產生固定的幾種標籤；連結只接受 http(s)、mailto 和 #，不會執行文件裡的任何程式。
// renderMarkdown 會原封不動塞進網頁（用 toString），所以裡面不能用到這個檔案外面的東西。

export function renderMarkdown(src, opts) {
  const MAX = 200000;
  const o = opts || {};
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const BT = String.fromCharCode(96); // 反引號
  let text = String(src == null ? "" : src).replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
  if (text.length > MAX) text = text.slice(0, MAX) + "\n\n…（太長了，後面沒有顯示）";

  const safeUrl = (u) => {
    u = String(u || "").trim().replace(/^<|>$/g, "");
    if (/^(https?:\/\/|mailto:)/i.test(u) && !/[\s"'<>]/.test(u)) return u;
    if (/^#[\w\-一-鿿]*$/.test(u)) return u;
    return "";
  };
  // 電腦裡的檔案連結（AI 常寫成 [style.css](</C:/Users/.../style.css:15>)）：網頁打不開，改顯示成「檔名:行號」小標籤，完整路徑放在滑鼠提示裡
  const localFile = (label, url) => {
    let u = String(url || "").trim().replace(/^<|>$/g, "");
    if (!u || /^(https?|mailto):/i.test(u) || u[0] === "#") return "";
    const drive = /^\/?[A-Za-z]:[\\/]/.test(u);
    if (!drive && /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(u) && !/^file:/i.test(u)) return "";
    u = u.replace(/^file:\/\/\/?/i, "").replace(/^\/([A-Za-z]:[\\/])/, "$1");
    let line = "";
    const m = /(?::(\d+)(?::\d+)?|#L(\d+)(?:-L?\d+)?)$/.exec(u);
    if (m) { line = m[1] || m[2]; u = u.slice(0, m.index); }
    const name = u.split(/[\\/]/).filter(Boolean).pop() || u;
    const shown = label || esc(name);
    const hasLine = line && new RegExp(":" + line + "\\b").test(shown);
    return '<span class="md-file" title="' + esc(u + (line ? ":" + line : "")) + '">' + shown + (line && !hasLine ? '<span class="md-line">:' + line + "</span>" : "") + "</span>";
  };
  const link = (label, url) => {
    const f = localFile(label, url);
    if (f) return f;
    const u = safeUrl(url);
    if (!u) return label + (url ? '<span class="md-muted">（' + esc(url) + "）</span>" : "");
    return '<a href="' + esc(u) + '"' + (u[0] === "#" ? "" : ' target="_blank" rel="noopener noreferrer"') + ">" + label + "</a>";
  };

  function inline(s) {
    const keep = [];
    const hold = (html) => "\u0000" + (keep.push(html) - 1) + "\u0000";
    // 行內程式碼先收起來，裡面的符號不處理
    s = s.replace(new RegExp("(" + BT + "+)([^" + BT + "]|[^" + BT + "][\\s\\S]*?[^" + BT + "])\\1(?!" + BT + ")", "g"), (m, t, c) => hold("<code>" + esc(c.trim()) + "</code>"));
    // 圖片：網頁不載外部圖片，改成連結
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, alt, url) => hold(link("🖼 " + esc(alt || "圖片"), url)));
    // [文字](<網址或路徑>)：角括號裡可以有空白
    s = s.replace(/\[([^\]]+)\]\(<([^<>\n]+)>\)/g, (m, label, url) => hold(link(inlineNoLink(label), url)));
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, label, url) => hold(link(inlineNoLink(label), url)));
    s = s.replace(/<(https?:\/\/[^\s<>]+)>/g, (m, url) => hold(link(esc(url), url)));
    s = s.replace(/(^|[\s(（])(https?:\/\/[^\s<>()（）"']+[^\s<>()（）"'.,，。;:!?])/g, (m, pre, url) => pre + hold(link(esc(url), url)));
    s = esc(s);
    s = emph(s);
    s = s.replace(/ {2,}\n|\\\n/g, "<br>");
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[Number(i)]);
  }
  function inlineNoLink(s) {
    return emph(esc(s));
  }
  function emph(s) {
    return s
      .replace(/\*\*\*([^*\n]+?)\*\*\*/g, "<b><i>$1</i></b>")
      .replace(/\*\*([^*\n]+?)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^\w])__([^_\n]+?)__(?!\w)/g, "$1<b>$2</b>")
      .replace(/(^|[^*\w])\*([^*\s][^*\n]*?)\*(?!\*)/g, "$1<i>$2</i>")
      .replace(/(^|[^\w])_([^_\s][^_\n]*?)_(?!\w)/g, "$1<i>$2</i>")
      .replace(/~~([^~\n]+?)~~/g, "<s>$1</s>")
      .replace(/==([^=\n]+?)==/g, "<mark>$1</mark>");
  }

  // ── 流程圖（mermaid flowchart / graph 的常用寫法）──
  function flowchart(code) {
    const lines = code.split(/\n|;/).map((l) => l.replace(/%%.*$/, "").trim()).filter(Boolean);
    const head = /^(flowchart|graph)\s*(TD|TB|LR|RL|BT)?\s*$/i.exec(lines[0] || "");
    if (!head) return null;
    const dir = (head[2] || "TD").toUpperCase();
    const nodes = new Map();
    const order = [];
    const edges = [];
    const SHAPES = [["((", "))", "circle"], ["([", "])", "round"], ["[(", ")]", "db"], ["[[", "]]", "rect"], ["{{", "}}", "hex"], ["[/", "/]", "para"], ["[\\", "\\]", "para"], ["[", "]", "rect"], ["(", ")", "round"], ["{", "}", "diamond"], [">", "]", "flag"]];
    const clean = (t) => String(t).replace(/^"|"$/g, "").replace(/<br\s*\/?>/gi, " ").replace(/&quot;/g, '"').trim();
    function node(tok) {
      tok = tok.trim().replace(/:::\w+$/, "");
      const m = /^([\w一-鿿.\-]+)\s*(.*)$/.exec(tok);
      if (!m) return null;
      const id = m[1];
      let label = null;
      let shape = null;
      const rest = m[2].trim();
      if (rest) {
        for (const sh of SHAPES) {
          if (rest.startsWith(sh[0]) && rest.endsWith(sh[1]) && rest.length >= sh[0].length + sh[1].length) {
            label = clean(rest.slice(sh[0].length, rest.length - sh[1].length));
            shape = sh[2];
            break;
          }
        }
      }
      if (!nodes.has(id)) {
        nodes.set(id, { id, label: label == null ? id : label, shape: shape || "rect" });
        order.push(id);
      } else if (label != null) {
        nodes.get(id).label = label;
        nodes.get(id).shape = shape;
      }
      return id;
    }
    const ARROW = /\s*(<?-->|<?--x|<?--o|<?---|<?-\.->|<?-\.-|<?==>|<?===|--\s*[^->][^-]*?\s*-->|-\.\s*[^.][^.]*?\s*\.->|==\s*[^=][^=]*?\s*==>)\s*(\|[^|]*\|)?\s*/;
    for (const raw of lines.slice(1)) {
      if (/^(subgraph|end$|classDef|class\s|style\s|linkStyle|click\s|direction\s)/i.test(raw)) continue;
      let rest = raw;
      let prev = null;
      let guard = 0;
      while (rest && guard++ < 50) {
        const m = ARROW.exec(rest);
        const left = m ? rest.slice(0, m.index) : rest;
        const ids = left.split(/\s+&\s+/).map(node).filter(Boolean);
        if (prev && prev.arrow) {
          for (const a of prev.ids) for (const b of ids) edges.push({ a, b, label: prev.label, style: prev.style, back: prev.back });
        }
        if (!m) break;
        const arrow = m[1];
        let label = m[2] ? clean(m[2].slice(1, -1)) : "";
        const mid = /^(?:--|-\.|==)\s*(.+?)\s*(?:-->|\.->|==>)$/.exec(arrow);
        if (mid && !/^(-->|-\.->|==>)$/.test(arrow)) label = clean(mid[1]);
        const style = /\./.test(arrow) ? "dot" : /==/.test(arrow) ? "thick" : "line";
        prev = { ids, arrow: true, label, style, back: arrow.startsWith("<") };
        rest = rest.slice(m.index + m[0].length);
        if (!/[>xo]$/.test(arrow) && !/-->|==>|\.->/.test(arrow)) prev.plain = true;
      }
    }
    if (!nodes.size) return null;
    if (nodes.size > 80) return null;
    // 分層：從起點算最長路徑（遇到迴圈的邊不算）
    const rank = new Map(order.map((id) => [id, 0]));
    const out = new Map(order.map((id) => [id, []]));
    const indeg = new Map(order.map((id) => [id, 0]));
    for (const e of edges) {
      out.get(e.a).push(e.b);
      indeg.set(e.b, indeg.get(e.b) + 1);
    }
    const seen = new Set();
    const onStack = new Set();
    const backEdge = new Set();
    const dfs = (id) => {
      seen.add(id);
      onStack.add(id);
      for (const nx of out.get(id)) {
        if (onStack.has(nx)) backEdge.add(id + "→" + nx);
        else if (!seen.has(nx)) dfs(nx);
      }
      onStack.delete(id);
    };
    for (const id of order) if (!seen.has(id) && indeg.get(id) === 0) dfs(id);
    for (const id of order) if (!seen.has(id)) dfs(id);
    for (let k = 0; k < nodes.size; k++) {
      let changed = false;
      for (const e of edges) {
        if (backEdge.has(e.a + "→" + e.b) || e.a === e.b) continue;
        if (rank.get(e.b) < rank.get(e.a) + 1) {
          rank.set(e.b, rank.get(e.a) + 1);
          changed = true;
        }
      }
      if (!changed) break;
    }
    const layers = [];
    for (const id of order) (layers[rank.get(id)] = layers[rank.get(id)] || []).push(id);
    // 同一層照上一層的位置排，線比較不會交叉
    const pos = new Map();
    layers.forEach((ids, r) => {
      if (r > 0) {
        const parentAvg = (id) => {
          const ps = edges.filter((e) => e.b === id && pos.has(e.a)).map((e) => pos.get(e.a));
          return ps.length ? ps.reduce((x, y) => x + y, 0) / ps.length : 1e9;
        };
        ids.sort((x, y) => parentAvg(x) - parentAvg(y));
      }
      ids.forEach((id, i) => pos.set(id, i));
    });
    // 尺寸
    const tw = (t) => {
      let w = 0;
      for (const ch of t) w += /[⺀-￿]/.test(ch) ? 14 : 7.4;
      return w;
    };
    for (const n of nodes.values()) {
      const t = n.label.length > 28 ? n.label.slice(0, 27) + "…" : n.label;
      n.text = t;
      n.w = Math.max(56, Math.min(260, tw(t) + 28));
      n.h = n.shape === "diamond" ? 54 : n.shape === "circle" ? Math.max(48, n.w * 0.55) : 38;
      if (n.shape === "diamond") n.w += 26;
      if (n.shape === "circle") n.h = n.w = Math.max(n.w * 0.8, 52);
    }
    const horiz = dir === "LR" || dir === "RL";
    const GAP_R = horiz ? 70 : 56;
    const GAP_I = horiz ? 22 : 26;
    const rankSize = layers.map((ids) => Math.max(...ids.map((id) => (horiz ? nodes.get(id).w : nodes.get(id).h))));
    const lineSize = layers.map((ids) => ids.reduce((s, id) => s + (horiz ? nodes.get(id).h : nodes.get(id).w), 0) + GAP_I * (ids.length - 1));
    const across = Math.max(...lineSize);
    let along = 20;
    layers.forEach((ids, r) => {
      let c = 20 + (across - lineSize[r]) / 2;
      for (const id of ids) {
        const n = nodes.get(id);
        const sz = horiz ? n.h : n.w;
        const main = along + rankSize[r] / 2;
        const cross = c + sz / 2;
        n.x = horiz ? main : cross;
        n.y = horiz ? cross : main;
        c += sz + GAP_I;
      }
      along += rankSize[r] + GAP_R;
    });
    const W = horiz ? along - GAP_R + 20 : across + 40;
    const H = horiz ? across + 40 : along - GAP_R + 20;
    if (dir === "RL" || dir === "BT") for (const n of nodes.values()) {
      if (dir === "RL") n.x = W - n.x;
      else n.y = H - n.y;
    }
    // 線從框的邊緣出發
    const edgePt = (n, tx, ty) => {
      const dx = tx - n.x, dy = ty - n.y;
      if (!dx && !dy) return [n.x, n.y];
      const hw = n.w / 2, hh = n.h / 2;
      let s;
      if (n.shape === "diamond") s = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
      else if (n.shape === "circle") s = hw / Math.hypot(dx, dy);
      else s = Math.min(Math.abs(dx) ? hw / Math.abs(dx) : 1e9, Math.abs(dy) ? hh / Math.abs(dy) : 1e9);
      return [n.x + dx * s, n.y + dy * s];
    };
    const f = (v) => Math.round(v * 10) / 10;
    let svg = '<svg class="md-flow" viewBox="0 0 ' + f(W) + " " + f(H) + '" width="' + f(W) + '" role="img" aria-label="流程圖"><defs><marker id="mdArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="md-arrow"/></marker></defs>';
    for (const e of edges) {
      const A = nodes.get(e.a), B = nodes.get(e.b);
      if (!A || !B) continue;
      let p1, p2, d;
      if (A === B) {
        p1 = [A.x + A.w / 2, A.y - 6];
        d = "M" + f(p1[0]) + " " + f(p1[1]) + " c 30 -30 30 30 0 12";
      } else {
        p1 = edgePt(A, B.x, B.y);
        p2 = edgePt(B, A.x, A.y);
        const back = backEdge.has(e.a + "→" + e.b);
        if (back) {
          const mx = (p1[0] + p2[0]) / 2 + (horiz ? 0 : 60), my = (p1[1] + p2[1]) / 2 + (horiz ? 50 : 0);
          d = "M" + f(p1[0]) + " " + f(p1[1]) + " Q" + f(mx) + " " + f(my) + " " + f(p2[0]) + " " + f(p2[1]);
        } else d = "M" + f(p1[0]) + " " + f(p1[1]) + " L" + f(p2[0]) + " " + f(p2[1]);
      }
      svg += '<path d="' + d + '" class="md-edge ' + e.style + '"' + (e.plain ? "" : ' marker-end="url(#mdArr)"') + (e.back ? ' marker-start="url(#mdArr)"' : "") + "/>";
      if (e.label && A !== B) {
        const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
        const lw = tw(e.label) + 12;
        svg += '<g class="md-elabel"><rect x="' + f(mx - lw / 2) + '" y="' + f(my - 10) + '" width="' + f(lw) + '" height="20" rx="6"/><text x="' + f(mx) + '" y="' + f(my + 4.5) + '">' + esc(e.label) + "</text></g>";
      }
    }
    for (const id of order) {
      const n = nodes.get(id);
      const x = n.x - n.w / 2, y = n.y - n.h / 2;
      let shape;
      if (n.shape === "diamond") shape = '<path d="M' + f(n.x) + " " + f(y) + " L" + f(x + n.w) + " " + f(n.y) + " L" + f(n.x) + " " + f(y + n.h) + " L" + f(x) + " " + f(n.y) + 'Z"/>';
      else if (n.shape === "circle") shape = '<circle cx="' + f(n.x) + '" cy="' + f(n.y) + '" r="' + f(n.w / 2) + '"/>';
      else if (n.shape === "hex") shape = '<path d="M' + f(x + 12) + " " + f(y) + " H" + f(x + n.w - 12) + " L" + f(x + n.w) + " " + f(n.y) + " L" + f(x + n.w - 12) + " " + f(y + n.h) + " H" + f(x + 12) + " L" + f(x) + " " + f(n.y) + 'Z"/>';
      else shape = '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(n.w) + '" height="' + f(n.h) + '" rx="' + (n.shape === "round" || n.shape === "db" ? 18 : 7) + '"/>';
      svg += '<g class="md-node ' + n.shape + '"><title>' + esc(n.label) + "</title>" + shape + '<text x="' + f(n.x) + '" y="' + f(n.y + 4.5) + '">' + esc(n.text) + "</text></g>";
    }
    return '<div class="md-diagram">' + svg + "</svg></div>";
  }

  function codeBlock(lang, code) {
    lang = String(lang || "").trim().split(/\s+/)[0].toLowerCase();
    if (lang === "mermaid" || (!lang && /^(flowchart|graph)\s+(TD|TB|LR|RL|BT)\b/i.test(code))) {
      let fc = null;
      try {
        fc = flowchart(code);
      } catch {
        fc = null;
      }
      if (fc) return fc + '<details class="md-src"><summary>流程圖的原始文字</summary><pre><code>' + esc(code) + "</code></pre></details>";
      return '<div class="md-muted">（這種圖還畫不出來，先顯示原始文字）</div><pre class="md-code"><code>' + esc(code) + "</code></pre>";
    }
    // 子代理的分工計畫（AI 寫的 JSON）：排成一張表，不要顯示成一長串程式碼
    if (lang === "subtasks") {
      let arr = null;
      try {
        arr = JSON.parse(code);
      } catch {
        arr = null;
      }
      if (arr && !Array.isArray(arr) && Array.isArray(arr.subtasks)) arr = arr.subtasks;
      if (Array.isArray(arr) && arr.length && arr.every((x) => x && typeof x === "object")) {
        const cell = (v) => esc(Array.isArray(v) ? v.join(" ") : v == null ? "" : String(v));
        const rows = arr.slice(0, 12).map((x, k) => "<tr><td>" + (k + 1) + "</td><td><b>" + cell(x.title) + "</b>" + (x.detail ? '<div class="md-muted">' + cell(x.detail) + "</div>" : "") + "</td><td>" + (cell(x.module) || "—") + "</td><td>" + (cell(x.role) || "—") + "</td><td>" + (cell(x.ids) || "—") + "</td><td>" + (Array.isArray(x.deps) && x.deps.length ? x.deps.map((d) => "#" + cell(d)).join(" ") : "—") + "</td><td>" + (Array.isArray(x.files) && x.files.length ? x.files.map((f) => "<code>" + cell(f) + "</code>").join(" ") : "—") + "</td></tr>").join("");
        return '<div class="md-subtasks"><div class="md-muted" translate="yes">🧬 分工計畫</div><div class="md-tablewrap"><table class="md-table"><thead translate="yes"><tr><th>#</th><th>負責</th><th>模組</th><th>角色</th><th>案號</th><th>等誰</th><th>檔案</th></tr></thead><tbody>' + rows + '</tbody></table></div><details class="md-src"><summary translate="yes">分工計畫的原始文字</summary><pre><code>' + esc(code) + "</code></pre></details></div>";
      }
    }
    return '<pre class="md-code"' + (lang ? ' data-lang="' + esc(lang) + '"' : "") + "><code>" + esc(code) + "</code></pre>";
  }

  // ── 區塊 ──
  const isHr = (l) => /^ {0,3}([-*_])( *\1){2,} *$/.test(l);
  const isFence = (l) => /^ {0,3}(\x60{3,}|~{3,})/.exec(l);
  const listRe = /^( *)([-*+]|\d{1,9}[.)])( +|$)(.*)$/;
  const isTableSep = (l) => /^ *\|? *:?-+:? *(\| *:?-+:? *)+\|? *$/.test(l) || /^ *\| *:?-+:? *\| *$/.test(l);
  const cells = (l) => {
    let t = l.trim();
    if (t.startsWith("|")) t = t.slice(1);
    if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
    return t.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  };

  let ids = 0;
  function blocks(lines, depth) {
    if (depth > 12) return "<p>" + esc(lines.join("\n")) + "</p>";
    let html = "";
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) {
        i++;
        continue;
      }
      const fm = isFence(l);
      if (fm) {
        const fence = fm[1];
        const lang = l.slice(l.indexOf(fence) + fence.length);
        const body = [];
        i++;
        while (i < lines.length && !new RegExp("^ {0,3}" + (fence[0] === "~" ? "~" : "\\x60") + "{" + fence.length + ",} *$").test(lines[i])) body.push(lines[i++]);
        i++;
        html += codeBlock(lang, body.join("\n"));
        continue;
      }
      let m = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l);
      if (m) {
        const lv = m[1].length;
        html += "<h" + lv + ' class="md-h" id="md-' + ++ids + '">' + inline(m[2]) + "</h" + lv + ">";
        i++;
        continue;
      }
      if (isHr(l)) {
        html += "<hr>";
        i++;
        continue;
      }
      if (/^ {0,3}>/.test(l)) {
        const q = [];
        while (i < lines.length && lines[i].trim() && /^ {0,3}>/.test(lines[i])) q.push(lines[i++].replace(/^ {0,3}> ?/, ""));
        html += "<blockquote>" + blocks(q, depth + 1) + "</blockquote>";
        continue;
      }
      if (l.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        const head = cells(l);
        const al = cells(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : /^:-/.test(c) ? "left" : ""));
        i += 2;
        let t = '<div class="md-tablewrap"><table class="md-table"><thead><tr>' + head.map((c, k) => "<th" + (al[k] ? ' style="text-align:' + al[k] + '"' : "") + ">" + inline(c) + "</th>").join("") + "</tr></thead><tbody>";
        let rows = 0;
        while (i < lines.length && lines[i].trim() && lines[i].includes("|") && rows < 2000) {
          const r = cells(lines[i++]);
          rows++;
          t += "<tr>" + head.map((_, k) => "<td" + (al[k] ? ' style="text-align:' + al[k] + '"' : "") + ">" + inline(r[k] || "") + "</td>").join("") + "</tr>";
        }
        html += t + "</tbody></table></div>";
        continue;
      }
      m = listRe.exec(l);
      if (m) {
        const base = m[1].length;
        const ordered = /\d/.test(m[2]);
        const start = ordered ? parseInt(m[2], 10) : 1;
        const items = [];
        let cur = null;
        let loose = false;
        let blank = false;
        while (i < lines.length) {
          const li = lines[i];
          const mm = listRe.exec(li);
          if (mm && mm[1].length >= base && (!cur || mm[1].length < cur.indent) && /\d/.test(mm[2]) === ordered) {
            if (blank && cur) loose = true;
            cur = { lines: [mm[4]], indent: mm[1].length + mm[2].length + (mm[3] ? mm[3].length : 1) };
            items.push(cur);
            blank = false;
            i++;
            continue;
          }
          if (!li.trim()) {
            blank = true;
            i++;
            continue;
          }
          const ind = /^ */.exec(li)[0].length;
          if (cur && ind > base) {
            if (blank) cur.lines.push("");
            cur.lines.push(li.slice(Math.min(ind, cur.indent)));
            blank = false;
            i++;
            continue;
          }
          if (cur && !blank && !mm && !isFence(li) && !/^ {0,3}(#|>)/.test(li) && !isHr(li)) {
            cur.lines.push(li.trim()); // 延續上一行的文字
            i++;
            continue;
          }
          break;
        }
        let t = ordered ? "<ol" + (start !== 1 ? ' start="' + start + '"' : "") + ">" : "<ul>";
        for (const it of items) {
          let first = it.lines[0];
          let box = "";
          const cb = /^\[( |x|X)\]\s+(.*)$/.exec(first);
          if (cb) {
            box = '<span class="md-check' + (cb[1] === " " ? "" : " on") + '">' + (cb[1] === " " ? "" : "✓") + "</span>";
            first = cb[2];
          }
          const rest = [first].concat(it.lines.slice(1));
          const simple = rest.length === 1 || (!loose && rest.slice(1).every((x) => x.trim() && !listRe.test(x) && !isFence(x) && !/^\s*>/.test(x)) && rest.length < 6);
          const inner = simple && !rest.slice(1).some((x) => listRe.test(x)) ? inline(rest.join("\n")).replace(/\n/g, "<br>") : blocks(rest, depth + 1);
          t += "<li" + (box ? ' class="md-task"' : "") + ">" + box + (simple || !loose ? inner.replace(/^<p>([\s\S]*?)<\/p>/, "$1") : inner) + "</li>";
        }
        html += t + (ordered ? "</ol>" : "</ul>");
        continue;
      }
      // 段落：連續的幾行
      const para = [];
      while (i < lines.length && lines[i].trim() && !isFence(lines[i]) && !/^ {0,3}(#{1,6}\s|>)/.test(lines[i]) && !(para.length && (listRe.test(lines[i]) || (isHr(lines[i]) && !/^ {0,3}-+ *$/.test(lines[i]))))) {
        if (para.length && /^ {0,3}(=+|-+) *$/.test(lines[i])) {
          // Setext 標題
          const lv = lines[i].trim()[0] === "=" ? 1 : 2;
          html += "<h" + lv + ' class="md-h" id="md-' + ++ids + '">' + inline(para.join(" ")) + "</h" + lv + ">";
          para.length = 0;
          i++;
          break;
        }
        if (para.length && lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) break;
        para.push(lines[i++].trim());
      }
      if (para.length) html += "<p>" + inline(para.join("\n")).replace(/\n/g, "<br>") + "</p>";
      else if (i < lines.length && lines[i] === l) {
        html += "<p>" + inline(l) + "</p>";
        i++;
      }
    }
    return html;
  }
  const out = blocks(text.split("\n"), 0);
  return o.wrap === false ? out : '<div class="md-doc">' + out + "</div>";
}

/** 放進網頁 <script> 的版本 */
export const MD_JS = "const renderMarkdown = " + renderMarkdown.toString() + ";\n";

export const MD_CSS = String.raw`
  /* ── Markdown 排版 ── */
  .md-doc { line-height: 1.7; font-size: 15px; color: var(--ink); word-break: break-word; }
  .md-doc > :first-child { margin-top: 0; }
  .md-doc h1, .md-doc h2, .md-doc h3, .md-doc h4, .md-doc h5, .md-doc h6 { margin: 1.1em 0 .45em; line-height: 1.35; font-weight: 700; }
  .md-doc h1 { font-size: 1.5em; padding-bottom: .25em; border-bottom: 1px solid var(--line2); }
  .md-doc h2 { font-size: 1.28em; padding-bottom: .2em; border-bottom: 1px solid var(--line); }
  .md-doc h3 { font-size: 1.12em; } .md-doc h4 { font-size: 1em; } .md-doc h5, .md-doc h6 { font-size: .92em; color: var(--muted); }
  .md-doc p { margin: .5em 0; }
  .md-doc ul, .md-doc ol { margin: .4em 0; padding-left: 1.6em; }
  .md-doc li { margin: .15em 0; }
  .md-doc li.md-task { list-style: none; margin-left: -1.3em; }
  .md-check { display: inline-grid; place-items: center; width: 15px; height: 15px; margin-right: 7px; vertical-align: -2px; border-radius: 4px; border: 1.5px solid var(--line2); font-size: 11px; color: var(--on-bright); }
  .md-check.on { background: var(--ok); border-color: var(--ok); }
  .md-doc blockquote { margin: .6em 0; padding: .3em 1em; border-left: 3px solid var(--plan); background: color-mix(in oklab, var(--accent) 8%, transparent); border-radius: 0 8px 8px 0; color: var(--muted); }
  .md-doc hr { border: 0; border-top: 1px solid var(--line2); margin: 1.2em 0; }
  .md-doc .md-file { font-family: var(--mono, ui-monospace, Menlo, Consolas, monospace); font-size: .9em; padding: .05em .45em; border-radius: 5px; color: var(--codex-hi); background: color-mix(in oklab, var(--accent) 12%, transparent); border: 1px solid color-mix(in oklab, var(--accent) 28%, transparent); cursor: help; white-space: nowrap; }
  .md-doc .md-file .md-line { color: var(--muted); }
  .md-doc code { font-family: var(--mono, ui-monospace, Menlo, Consolas, monospace); font-size: .9em; background: color-mix(in oklab, var(--bg) 65%, transparent); padding: .1em .4em; border-radius: 5px; border: 1px solid var(--line); }
  .md-doc pre.md-code { position: relative; margin: .6em 0; padding: 12px 14px; overflow: auto; max-height: 480px; border-radius: 10px; background: color-mix(in oklab, var(--bg) 78%, transparent); border: 1px solid var(--line2); }
  .md-doc pre.md-code code { background: none; border: 0; padding: 0; font-size: 13px; line-height: 1.55; white-space: pre; }
  .md-doc pre.md-code[data-lang]::before { content: attr(data-lang); position: absolute; top: 4px; right: 8px; font-size: 11px; color: var(--muted); }
  .md-doc a { color: var(--codex-hi); text-decoration: underline; text-underline-offset: 2px; }
  .md-doc mark { background: color-mix(in oklab, var(--warning) 28%, transparent); color: inherit; padding: 0 .2em; border-radius: 3px; }
  .md-tablewrap { overflow: auto; margin: .6em 0; border-radius: 10px; border: 1px solid var(--line2); }
  .md-table { border-collapse: collapse; width: 100%; font-size: 14px; }
  .md-table th, .md-table td { padding: 6px 10px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
  .md-table th { background: color-mix(in oklab, var(--info) 8%, transparent); font-weight: 700; white-space: nowrap; }
  .md-table tr:nth-child(even) td { background: color-mix(in oklab, var(--fg) 2%, transparent); }
  .md-muted { color: var(--muted); font-size: .92em; }
  .md-diagram { margin: .7em 0; padding: 10px; overflow: auto; border-radius: 12px; border: 1px dashed var(--line2); background: radial-gradient(circle at 30% 0, color-mix(in oklab, var(--info) 7%, transparent), transparent 60%), color-mix(in oklab, var(--bg) 50%, transparent); text-align: center; }
  .md-flow { max-width: 100%; height: auto; }
  .md-flow .md-node rect, .md-flow .md-node path, .md-flow .md-node circle { fill: color-mix(in oklab, var(--surface) 92%, transparent); stroke: var(--codex-hi); stroke-width: 1.4; }
  .md-flow .md-node.diamond path { stroke: var(--review); fill: color-mix(in oklab, var(--surface-2) 90%, transparent); }
  .md-flow .md-node.round rect, .md-flow .md-node.circle circle { stroke: var(--ok); }
  .md-flow text { fill: var(--ink); font-size: 13px; text-anchor: middle; font-family: inherit; }
  .md-flow .md-edge { fill: none; stroke: color-mix(in oklab, var(--codex) 75%, transparent); stroke-width: 1.5; }
  .md-flow .md-edge.dot { stroke-dasharray: 5 4; }
  .md-flow .md-edge.thick { stroke-width: 2.8; }
  .md-flow .md-arrow { fill: color-mix(in oklab, var(--codex) 90%, transparent); }
  .md-flow .md-elabel rect { fill: color-mix(in oklab, var(--bg) 95%, transparent); stroke: var(--line2); }
  .md-flow .md-elabel text { font-size: 12px; fill: var(--muted); }
  details.md-src { margin: -.3em 0 .6em; font-size: 13px; color: var(--muted); }
  details.md-src summary { cursor: pointer; }

  /* 文件檢視器（排版／原文切換） */
  .docview .dv-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .docview .dv-tabs button { font: inherit; font-size: 13px; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--surface) 60%, transparent); color: var(--muted); cursor: pointer; }
  .docview .dv-tabs button.on { color: var(--ink); border-color: var(--codex-hi); box-shadow: 0 0 10px -2px color-mix(in oklab, var(--info) 60%, transparent); }
  .docview .dv-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; color: var(--muted); font-size: 13px; }
  .docview .dv-bar .sp { flex: 1; }
  .seg { display: inline-flex; border: 1px solid var(--line2); border-radius: 9px; overflow: hidden; }
  .seg button { font: inherit; font-size: 13px; padding: 3px 11px; border: 0; background: none; color: var(--muted); cursor: pointer; }
  .seg button.on { background: color-mix(in oklab, var(--info) 16%, transparent); color: var(--ink); }
  .docview pre.dv-raw { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: var(--mono, ui-monospace, Menlo, Consolas, monospace); font-size: 13px; line-height: 1.6; padding: 12px 14px; border-radius: 10px; background: color-mix(in oklab, var(--bg) 70%, transparent); border: 1px solid var(--line2); }
`;
