// ── 遮擋檢查（開發用）──────────────────────────────────────
// 網址後面加 #overlap（例如 dashboard 網址…#overlap、展示頁 en.html#overlap），頁面會自己從上到下捲一遍，
// 找出「被別的東西蓋住」的字、按鈕、輸入框，以及字被切掉的地方，結果顯示在左下角的小框框。
// 平常不會跑；不會送任何資料出去。
// 判斷方式：
// - 被蓋住：在每個有字的元素上取幾個點，問瀏覽器「這個點最上面是誰」，如果是不相干的別的元素，就算被蓋住
//   （裝飾用的粒子畫布不接收點擊，本來就不會擋到操作；光暈、陰影不算）
// - 被切掉：設了 overflow:hidden 又沒有「…」的元素，裡面的字比框還寬或還高

export const OVERLAP_JS = String.raw`
(function () {
  if (!/overlap/.test(location.hash)) return;
  var SEL = "button,a,input,select,textarea,label,summary,h1,h2,h3,h4,th,td,li,.pill,.v,.k,.hz,.tbtn,.name,.hat,.job,.now,.phase,.round,.meta,.msg,small,b,span,p,div";
  function own(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) return true;
    return /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
  }
  function visible(el) {
    if (el.closest("[hidden],#ovl-report")) return false;
    var cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.05) return false;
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
  function scan() {
    var vh = innerHeight, vw = innerWidth;
    document.querySelectorAll(SEL).forEach(function (el) {
      if (!own(el) || !visible(el)) return;
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      // 被蓋住：看元素裡的 5 個點
      var pts = [[0.5, 0.5], [0.15, 0.3], [0.85, 0.3], [0.15, 0.75], [0.85, 0.75]];
      var hits = 0, by = null;
      for (var i = 0; i < pts.length; i++) {
        var x = r.left + r.width * pts[i][0], y = r.top + r.height * pts[i][1];
        if (x < 1 || y < 1 || x > vw - 1 || y > vh - 1) continue;
        var top = document.elementFromPoint(x, y);
        if (!top || related(el, top) || top.id === "ovl-report" || top.closest("#ovl-report")) continue;
        // 同一個可點的東西裡面（例如按鈕裡的小圖示）不算
        var ctl = el.closest("button,a,label,summary,.tbtn");
        if (ctl && ctl.contains(top)) continue;
        hits++; by = top;
      }
      if (hits >= 2 && !covered.has(el)) covered.set(el, by);
      // 被切掉
      var cs = getComputedStyle(el);
      if ((cs.overflow === "hidden" || cs.overflowX === "hidden" || cs.overflowY === "hidden") && cs.textOverflow !== "ellipsis" && !/BUTTON|INPUT|SELECT|TEXTAREA/.test(el.tagName)) {
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 3) clipped.set(el, true);
      }
    });
  }
  function report() {
    var box = document.createElement("div");
    box.id = "ovl-report";
    box.setAttribute("translate", "no");
    box.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;max-width:min(560px,calc(100vw - 16px));max-height:45vh;overflow:auto;padding:10px 12px;border-radius:10px;font:12px/1.5 ui-monospace,Consolas,monospace;background:rgba(6,10,20,.94);color:#e8f0ff;border:1px solid " + (covered.size || clipped.size ? "#ff6b8a" : "#3ee6a6");
    var lines = ["OVERLAP CHECK " + innerWidth + "px: covered=" + covered.size + " clipped=" + clipped.size];
    covered.forEach(function (by, el) { lines.push("covered: " + name(el) + "  under  " + name(by)); });
    clipped.forEach(function (v, el) { lines.push("clipped: " + name(el)); });
    box.textContent = lines.join("\n");
    box.style.whiteSpace = "pre-wrap";
    document.body.appendChild(box);
    window.__OVERLAP__ = { covered: covered.size, clipped: clipped.size, lines: lines };
  }
  // 等畫面和重播跑一下再掃；從上到下捲一遍，每一段都看
  var wait = Number((/overlap=(\d+)/.exec(location.hash) || [])[1] || 4) * 1000;
  setTimeout(function () {
    var H = document.documentElement.scrollHeight, step = Math.max(200, innerHeight * 0.8), y = 0;
    (function next() {
      window.scrollTo(0, y);
      setTimeout(function () {
        scan();
        y += step;
        if (y < H) next();
        else { window.scrollTo(0, 0); report(); }
      }, 120);
    })();
  }, wait);
})();
`;
