// ── 遮擋檢查（開發用）──────────────────────────────────────
// 網址後面加 #overlap（例如 dashboard 網址…#overlap、展示頁 en.html#overlap），頁面會自己從上到下捲一遍，
// 找出「被別的東西蓋住」的字、按鈕、輸入框，以及字被切掉的地方，結果顯示在左下角的小框框。
// 平常不會跑；不會送任何資料出去。
// 判斷方式：
// - 被蓋住：在每個有字的元素上取幾個點，問瀏覽器「這個點最上面是誰」，如果是不相干的別的元素，就算被蓋住
//   （裝飾用的粒子畫布不接收點擊，本來就不會擋到操作；光暈、陰影不算）
// - 被切掉：設了 overflow:hidden 又沒有「…」的元素，裡面的字比框還寬或還高
//
// 對齊檢查：網址加 #align（可以和 #overlap 一起用，例如 #overlap-align），找「差一點點沒對齊」的地方：
// - 同一排的區塊（面板、卡片、儀表格、計數小格、工具列按鈕）：上緣、下緣差 1～6px
// - 上下疊在一起的區塊：左緣、右緣差 1～6px
// 差 0 是對齊，差很多是刻意的排法；只有「差一點點」最難看，也最難用眼睛找。結果一樣顯示在左下角。

export const OVERLAP_JS = String.raw`
(function () {
  if (!/overlap|align/.test(location.hash)) return;
  var doOverlap = /overlap/.test(location.hash), doAlign = /align/.test(location.hash);
  var SEL = "button,a,input,select,textarea,label,summary,h1,h2,h3,h4,th,td,li,.pill,.v,.k,.hz,.tbtn,.name,.hat,.job,.now,.phase,.round,.meta,.msg,small,b,span,p,div";
  function own(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) return true;
    return /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
  }
  function visible(el) {
    if (el.closest("[hidden],#ovl-report")) return false;
    // 收起來的 <details> 裡面的東西沒有畫出來（標題 summary 除外），不算
    var d = el.closest("details:not([open])");
    if (d && !el.closest("summary")) return false;
    if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true })) return false;
    var cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.05) return false;
    // 不接收點擊的東西（例如淡入淡出的小提示）問不到「最上面是誰」，略過，免得誤報
    if (cs.pointerEvents === "none") return false;
    var r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  }
  function related(a, b) { return a === b || a.contains(b) || b.contains(a); }
  function name(el) {
    var s = el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
    var t = (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 24);
    return s + (t ? " “" + t + "”" : "");
  }
  var covered = new Map(), clipped = new Map();
  // 元素真正露出來的範圍：會被捲動框、overflow 切掉的部分不算
  function shown(el, vw, vh) {
    var r = el.getBoundingClientRect();
    var a = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(vw, r.right), b: Math.min(vh, r.bottom) };
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.overflow !== "visible" || cs.overflowX !== "visible" || cs.overflowY !== "visible") {
        var q = p.getBoundingClientRect();
        a = { l: Math.max(a.l, q.left), t: Math.max(a.t, q.top), r: Math.min(a.r, q.right), b: Math.min(a.b, q.bottom) };
      }
      if (cs.position === "fixed") break;
    }
    return a.r - a.l > 2 && a.b - a.t > 2 ? a : null;
  }
  function fixedOf(el) {
    for (var p = el; p && p !== document.body; p = p.parentElement) { var ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") return p; }
    return null;
  }
  function fixedOnly(el) {
    for (var p = el; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).position === "fixed") return p;
    return null;
  }
  function scan() {
    var vh = innerHeight, vw = innerWidth;
    var maxY = document.documentElement.scrollHeight - vh, sy = window.scrollY;
    document.querySelectorAll(SEL).forEach(function (el) {
      if (!own(el) || !visible(el)) return;
      // 固定在畫面上的東西（例如下面的停止列）超出視窗：怎麼捲都看不到，算被切掉
      if (fixedOnly(el)) {
        var fb = el.getBoundingClientRect();
        if (fb.width > 1 && fb.height > 1 && (fb.bottom > vh + 1 || fb.top < -1 || fb.right > vw + 1 || fb.left < -1)) clipped.set(el, true);
      }
      var r = shown(el, vw, vh);
      if (!r) return;
      // 自己是不是在固定條裡（position:fixed）；黏在捲動內容裡的表頭（sticky）還是會跟著內容捲到停止列下面，照一般內容算
      var mine = fixedOf(el);
      if (mine && getComputedStyle(mine).position === "sticky" && !fixedOnly(mine)) mine = null;
      // 被蓋住：看露出來的範圍裡的 5 個點
      var pts = [[0.5, 0.5], [0.15, 0.3], [0.85, 0.3], [0.15, 0.75], [0.85, 0.75]];
      var hits = 0, by = null;
      for (var i = 0; i < pts.length; i++) {
        var x = r.l + (r.r - r.l) * pts[i][0], y = r.t + (r.b - r.t) * pts[i][1];
        var top = document.elementFromPoint(x, y);
        if (!top || related(el, top) || top.id === "ovl-report" || top.closest("#ovl-report")) continue;
        // 同一個可點的東西裡面（例如按鈕裡的小圖示）不算
        var ctl = el.closest("button,a,label,summary,.tbtn");
        if (ctl && ctl.contains(top)) continue;
        // 固定在畫面上的條（例如下面的停止列）蓋到捲動中的內容：只要捲一下就看得到，不算；
        // 捲到最底（或最上面）還蓋著，才算真的被擋住
        var bar = fixedOf(top);
        if (bar && bar !== mine && !mine) {
          var stuck = (sy >= maxY - 2 && y > vh / 2) || (sy <= 2 && y < vh / 2);
          if (!stuck) continue;
        }
        hits++; by = top;
      }
      // 掃描途中被換掉的元素（例如數字剛好更新）不算
      if (hits >= 2 && el.isConnected && by && by.isConnected && !covered.has(el)) covered.set(el, by);
      // 被切掉
      var cs = getComputedStyle(el);
      if ((cs.overflow === "hidden" || cs.overflowX === "hidden" || cs.overflowY === "hidden") && cs.textOverflow !== "ellipsis" && !/BUTTON|INPUT|SELECT|TEXTAREA/.test(el.tagName)) {
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 3) clipped.set(el, true);
      }
      // 下拉選單：選到的那一項字比框還寬，會被切掉一截（例如「規劃審查：Clau」）
      if (el.tagName === "SELECT" && el.selectedIndex >= 0) {
        var txt = el.options[el.selectedIndex].text;
        var cv = scan.cv || (scan.cv = document.createElement("canvas").getContext("2d"));
        cv.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        var room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (cv.measureText(txt).width > room + 1) clipped.set(el, true);
      }
    });
  }
  // ── 對齊檢查 ──
  var near = [];
  var BLOCKS = ".wrap > *, .track > *, .hud > .hud-cell, .pmwrap > *, .nums > .num, header .tools .tbtn, header .tools summary, .stopbar > button, .tabbar > .tab, .wrap > .card, .grid2 > *, .row > *";
  function box(el) { var r = el.getBoundingClientRect(); return { l: r.left + scrollX, r: r.right + scrollX, t: r.top + scrollY, b: r.bottom + scrollY, h: r.height, w: r.width }; }
  function alignScan() {
    var els = [];
    document.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.id === "ovl-report") return;
      if (el.closest("[hidden]") || el.closest("details:not([open])") && !el.closest("summary")) return;
      var cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "absolute" || cs.position === "fixed" && !el.closest(".stopbar")) return;
      // 正在播一次性動畫的（例如接棒時卡片彈一下）量到的是半途的大小，略過；不會停的動畫照算
      if (el.getAnimations && el.getAnimations().some(function (a) { var t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null; return a.playState === "running" && t && t.iterations !== Infinity; })) return;
      var b = box(el);
      if (b.w < 8 || b.h < 8) return;
      els.push({ el: el, b: b, p: el.parentElement });
    });
    var seen = new Set();
    function add(a, c, what, d) {
      var k = what + "|" + name(a.el) + "|" + name(c.el);
      if (seen.has(k)) return; seen.add(k);
      near.push(what + " " + d.toFixed(1) + "px: " + name(a.el) + "  vs  " + name(c.el));
    }
    for (var i = 0; i < els.length; i++) for (var j = i + 1; j < els.length; j++) {
      var a = els[i], c = els[j];
      if (a.p !== c.p) continue;
      if (a.el.contains(c.el) || c.el.contains(a.el)) continue;
      var rowish = Math.min(a.b.b, c.b.b) - Math.max(a.b.t, c.b.t) > Math.min(a.b.h, c.b.h) * 0.5;
      var colish = Math.min(a.b.r, c.b.r) - Math.max(a.b.l, c.b.l) > Math.min(a.b.w, c.b.w) * 0.5;
      if (rowish) {
        var dt = Math.abs(a.b.t - c.b.t), db = Math.abs(a.b.b - c.b.b);
        if (dt > 0.75 && dt <= 6) add(a, c, "top", dt);
        if (db > 0.75 && db <= 6 && Math.abs(a.b.h - c.b.h) <= 6) add(a, c, "bottom", db);
      }
      if (colish) {
        var dl = Math.abs(a.b.l - c.b.l), dr = Math.abs(a.b.r - c.b.r);
        if (dl > 0.75 && dl <= 6) add(a, c, "left", dl);
        if (dr > 0.75 && dr <= 6) add(a, c, "right", dr);
      }
    }
  }
  function report() {
    var box = document.createElement("div");
    box.id = "ovl-report";
    box.setAttribute("translate", "no");
    box.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;max-width:min(560px,calc(100vw - 16px));max-height:45vh;overflow:auto;padding:10px 12px;border-radius:10px;font:12px/1.5 ui-monospace,Consolas,monospace;background:color-mix(in oklab, var(--bg) 94%, transparent);color:var(--fg);border:1px solid " + (covered.size || clipped.size ? "var(--danger)" : "var(--success)");
    var bad = covered.size || clipped.size || near.length;
    box.style.borderColor = bad ? "var(--danger)" : "var(--success)";
    var lines = [];
    if (doOverlap) {
      lines.push("OVERLAP CHECK " + innerWidth + "px: covered=" + covered.size + " clipped=" + clipped.size);
      covered.forEach(function (by, el) { lines.push("covered: " + name(el) + "  under  " + name(by)); });
      clipped.forEach(function (v, el) { lines.push("clipped: " + name(el)); });
    }
    if (doAlign) {
      lines.push("ALIGN CHECK " + innerWidth + "px: near=" + near.length);
      near.forEach(function (x) { lines.push("near " + x); });
    }
    box.textContent = lines.join("\n");
    box.style.whiteSpace = "pre-wrap";
    document.body.appendChild(box);
    window.__OVERLAP__ = { covered: covered.size, clipped: clipped.size, near: near.length, lines: lines };
  }
  // 等畫面和重播跑一下再掃；從上到下捲一遍，每一段都看
  var wait = Number((/overlap=(\d+)/.exec(location.hash) || [])[1] || 4) * 1000;
  setTimeout(function () {
    var maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight), step = Math.max(200, innerHeight * 0.8), ys = [];
    for (var y = 0; y < maxY; y += step) ys.push(y);
    ys.push(maxY);
    var k = 0;
    (function next() {
      window.scrollTo({ top: ys[k], left: 0, behavior: "instant" });
      setTimeout(function () {
        if (doOverlap) scan();
        k++;
        if (k < ys.length) next();
        else { if (doAlign) alignScan(); window.scrollTo({ top: 0, left: 0, behavior: "instant" }); report(); }
      }, 150);
    })();
  }, wait);
})();
`;
