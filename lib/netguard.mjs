// 頁面上每一個 fetch 都有時間上限：程式那邊卡住或結束時，按鈕不會無聲無息地一直等。
// 預先包住 window.fetch，所以各個面板原本的 fetch 不用改；逾時會丟出錯誤，由原本的 catch 顯示「連線中斷」之類的原因。
// 即時更新的連線（/api/events）不包；自己帶 signal 的也不包。
export const FETCH_TIMEOUT_MS = 45000;
export const FETCH_GUARD_JS = String.raw`(function(){
  var f = window.fetch;
  if (!f || !window.AbortController || f.__guarded) return;
  var g = function (u, o) {
    o = o || {};
    if (o.signal || /\/api\/events/.test(String(u))) return f.call(window, u, o);
    var c = new AbortController();
    var ms = /report\.pdf|\/api\/report/.test(String(u)) ? 180000 : ${FETCH_TIMEOUT_MS};
    var t = setTimeout(function () { c.abort(); }, ms);
    var p = f.call(window, u, Object.assign({}, o, { signal: c.signal }));
    p.then(function (r) { if (!r || !r.body) clearTimeout(t); }, function () { clearTimeout(t); });
    return p;
  };
  g.__guarded = true;
  window.fetch = g;
})();`;
