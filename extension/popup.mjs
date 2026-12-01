import { queryOrganizations } from "./query.mjs";

const $ = id => document.getElementById(id);
const summary = $("summary"), results = $("results"), refresh = $("refresh"), copy = $("copy");
const labels = new Map([
  ["not_required", ["当前无需验证", "success"]], ["verified", ["验证已通过", "success"]],
  ["approved", ["验证已通过", "success"]], ["pending", ["待验证或审核中", "pending"]],
  ["denied", ["验证已拒绝", "error"]]
]);
let lastItems = [];

function append(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function showItem(item) {
  const card = document.createElement("article");
  results.append(card);
  append(card, "h2", item.name);
  const [label, tone] = item.error ? [item.error, "error"] :
    labels.get(item.status) ?? ["未识别状态 · " + item.status, ""];
  append(card, "span", label).className = "status " + tone;
  const details = document.createElement("details");
  card.append(details);
  append(details, "summary", "组织详情");
  for (const [name, value] of [
    ["组织 ID", item.id], ["组织类型", item.organizationType], ["套餐", item.plan],
    ["计费类型", item.billingType], ["限流层级", item.rateLimitTier], ["账号能力", item.capabilities?.join("、")],
    ["状态码", item.status], ["验证服务", item.provider], ["检查类型", item.kind],
    ["验证记录创建时间", item.created], ["验证记录更新时间", item.updated], ["验证完成时间", item.completed]
  ]) {
    if (value) append(details, "div", name + " · " + value);
  }
}

async function check() {
  refresh.disabled = true;
  results.replaceChildren();
  lastItems = [];
  copy.hidden = true;
  $("open").hidden = true;
  summary.textContent = "正在查询组织状态…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url || new URL(tab.url).origin !== "https://claude.ai") {
      $("open").hidden = false;
      summary.textContent = "请打开并登录 Claude，然后在该标签页点击扩展图标。";
      return;
    }
    const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: queryOrganizations });
    if (!frame?.result) throw new Error();
    const { items, error } = frame.result;
    if (error) { summary.textContent = error; return; }
    items.forEach(showItem);
    const failures = items.filter(item => item.error).length;
    summary.textContent = items.length ? "共 " + items.length + " 个组织，已取得 " + (items.length - failures) + " 个状态。" : "当前账号没有可查询的组织。";
    lastItems = items;
    copy.hidden = !items.length;
  } catch {
    summary.textContent = "无法读取当前标签页，请回到 Claude 页面重新打开扩展。";
  } finally {
    refresh.disabled = false;
    refresh.textContent = "重新查询";
  }
}
refresh.addEventListener("click", check);
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(lastItems, null, 2));
    summary.textContent = "组织状态摘要已复制。";
  } catch { summary.textContent = "剪贴板不可用，请展开组织详情查看。"; }
});
check();
