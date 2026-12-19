// ── 蜂群模式（預設關閉，--swarm 或啟動頁打開才會用） ──
// 女王（規劃的 AI）照模組分工，派出工蜂（子代理）：
//   - 每隻工蜂的資料夾只放「自己模組的檔案 + 不屬於任何模組的共用檔」，別的模組的檔案不給
//   - 工蜂改到別的模組的檔案不放回正本（改 B 不壞 A）
//   - 每隻做完合併回正本，馬上跑自己模組的測試；全部做完再跑整套回歸測試，沒過不能驗收
//   - 保守的數量上限：同時最多 SWARM_MAX 隻、同一個 AI 最多 SWARM_PER_AI 隻
import { ownerOf } from "./quality.mjs";

const isEn = () => process.env.SOCOLLAB_LANG === "en";

export const SWARM_MAX = 4;
export const SWARM_PER_AI = 2;
/** 沒設子代理時，蜂群預設派幾隻（實作的那位 AI 的分身） */
export const SWARM_DEFAULT = 2;

/** 模組有沒有寫「檔案：」：沒寫的模組沒辦法隔離，工蜂只能拿整份資料夾 */
export const hasFiles = (mods, letter) => Boolean((mods || []).find((m) => m.letter === letter)?.files?.length);

/**
 * 工蜂的資料夾要放哪些檔案：自己模組的 + 不屬於任何模組的。
 * 回傳 (rel) => boolean；模組沒寫檔案（或沒有模組）就全部都給（回傳 null）。
 */
export function swarmFilter(mods, letter) {
  if (!letter || !hasFiles(mods, letter)) return null;
  return (rel) => {
    const owner = ownerOf(rel, mods);
    return !owner || owner === letter;
  };
}

/** 合併時：這隻工蜂改到別的模組的檔案（不放回）。回傳擁有者字母或 "" */
export function foreignOwner(rel, mods, letter) {
  if (!letter) return "";
  const owner = ownerOf(rel, mods);
  return owner && owner !== letter ? owner : "";
}

/** 這一棒蜂群的份數：設了子代理照設的（最多 SWARM_MAX），沒設就派 SWARM_DEFAULT 隻 */
export function swarmSize(configured) {
  return Math.max(2, Math.min(SWARM_MAX, configured || SWARM_DEFAULT));
}

/** 給女王（規劃者）的話：照模組分、一份一個模組、寫清楚每個模組的檔案和介面 */
export function queenAsk(en = isEn()) {
  return en
    ? `\n\nSwarm mode is on: you are the queen. Split the build by module (one part per module where you can), because each worker only gets the files of its own module plus shared files that belong to no module. So under each module in the task list write "Files:" (the files or folders it owns), "Interface:" (what other modules may call) and, if it has tests, "Test:" (the command). A worker's changes to another module's files are not put back.`
    : `\n\n蜂群模式已打開：你是女王。請照模組分工（盡量一份一個模組），因為每隻工蜂只拿得到自己模組的檔案和不屬於任何模組的共用檔。所以任務清單每個模組底下要寫「檔案：」（這個模組負責的檔案或資料夾）、「介面：」（給別的模組用的東西），有測試就寫「測試：」（測試指令）。工蜂改到別的模組的檔案不會放回去。`;
}

/** 給工蜂的話：只拿到自己模組的檔案 */
export function workerAsk({ letter, isolated, count }, en = isEn()) {
  if (!isolated) return en
    ? `\n\nSwarm mode: module ${letter || "?"} has no "Files:" in MODULES.md, so you got the whole folder. Still change only your own part.`
    : `\n\n蜂群模式：模組 ${letter || "?"} 在 MODULES.md 沒寫「檔案：」，所以你拿到整份資料夾。還是只改你這一份。`;
  return en
    ? `\n\nSwarm mode: your folder holds only module ${letter}'s files and shared files (${count} files). Other modules' files are left out on purpose; use their "Interface:" from .collab/MODULES.md instead of opening them. Changes to another module's files won't be put back. When you're done, your module's tests run in the main folder.`
    : `\n\n蜂群模式：你的資料夾只有模組 ${letter} 的檔案和共用檔（${count} 個檔案）。別的模組的檔案故意沒給；要用的話照 .collab/MODULES.md 寫的「介面：」，不要去開它們。改到別的模組的檔案不會放回去。做完後會在正本跑你這個模組的測試。`;
}
