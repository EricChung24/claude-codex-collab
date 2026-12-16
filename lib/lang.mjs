// 現在用哪種語言（給產生文字的地方用：規則、給 AI 的工單、PM、假 AI、報告）
// collab.mjs 一開始和切換語言時會設定 SOCOLLAB_LANG；子程序也會繼承。
export const isEn = () => process.env.SOCOLLAB_LANG === "en";
/** 依語言選一段文字：LL("中文", "English") */
export const LL = (zh, en) => (isEn() ? en : zh);
/** 照語言的日期時間（英文版不出現中文的「上午／下午」） */
export const fmtDateTime = (d = new Date()) => (isEn() ? new Date(d).toLocaleString("en-US", { hour12: false }) : new Date(d).toLocaleString("zh-TW", { hour12: false }));
