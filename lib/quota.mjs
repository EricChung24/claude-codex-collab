// ── 額度用完了：認出來、看什麼時候恢復 ───────────────────────
// Claude Code 和 Codex 用完方案額度時，錯誤訊息長得不一樣，這裡把常見的說法都認出來。

const QUOTA_RE = /usage limit|limit reached|hit your (usage |weekly |daily )?limit|rate[_ -]?limit|quota|insufficient_quota|out of (credits|usage)|credit balance is too low|too many requests|\b429\b|usage_limit_reached|RESOURCE_EXHAUSTED|exceeded your current quota|額度/i;

export function looksOutOfQuota(text) {
  const t = String(text ?? "");
  if (/context (window|length)|maximum context|token limit for this conversation/i.test(t)) return false; // 對話太長，不是額度
  return QUOTA_RE.test(t);
}

/** 從錯誤訊息裡找「什麼時候恢復」，找不到回傳空字串 */
export function resetHint(text, now = Date.now()) {
  const t = String(text ?? "");
  const epoch = t.match(/limit reached\|(\d{10})/i);
  if (epoch) return new Date(Number(epoch[1]) * 1000).toLocaleString("zh-TW", { hour12: false });
  const resets = t.match(/resets?\s*(?:at|in|on)?\s*([0-9][^\n|.,;)]{0,40})/i);
  if (resets) return resets[1].trim();
  const again = t.match(/try again (?:in|at|after)\s*([^\n|.;)]{1,50})/i);
  if (again) return again[1].trim();
  const retry = t.match(/retry[- ]after[:\s]*(\d+)/i);
  if (retry) return new Date(now + Number(retry[1]) * 1000).toLocaleString("zh-TW", { hour12: false });
  return "";
}
