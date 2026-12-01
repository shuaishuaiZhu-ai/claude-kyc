// Chrome serializes this function before running it in the active tab.
export async function queryOrganizations() {
  if (location.origin !== "https://claude.ai") return { error: "请在 claude.ai 标签页打开扩展。" };

  async function read(path) {
    let response;
    try {
      response = await fetch(new URL(path, location.origin), {
        mode: "same-origin", credentials: "same-origin", redirect: "error",
        cache: "no-store", headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15000)
      });
    } catch {
      throw new Error("无法连接 Claude，请检查页面是否已登录，再重试。");
    }
    if (response.status === 401) throw new Error("登录已失效，请登录 Claude 后重试（401）。");
    if (response.status === 403) throw new Error("Claude 拒绝了此次访问（403）。请在当前页面确认访问权限。");
    if (response.status === 429) throw new Error("查询过于频繁，请稍后重试（429）。");
    if (!response.ok) throw new Error("查询失败，HTTP " + response.status + "。");
    try { return await response.json(); }
    catch { throw new Error("接口未返回 JSON，请检查当前 Claude 页面。"); }
  }

  function provider(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      if (url.protocol === "https:") {
        if (url.hostname === "withpersona.com" || url.hostname.endsWith(".withpersona.com")) return "Persona";
        if (url.hostname === "portal.anthropic.com") return "Anthropic Portal";
      }
    } catch { /* Display only a category, never the verification URL. */ }
    return "未知来源";
  }

  function textField(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  const base = "/api/organizations";
  try {
    const data = await read(base);
    const organizations = Array.isArray(data) ? data :
      data?.organizations ?? data?.data ?? (data?.uuid ? [data] : null);
    if (!Array.isArray(organizations)) throw new Error("组织列表格式已变化，无法读取。");
    const items = [];
    for (const org of organizations) {
      const id = org?.uuid || org?.id;
      const item = {
        name: org?.name || "未命名组织",
        id: typeof id === "string" ? id : "",
        plan: textField(org?.plan),
        organizationType: textField(org?.organization_type),
        billingType: textField(org?.billing_type),
        rateLimitTier: typeof org?.rate_limit_tier === "number"
          ? String(org.rate_limit_tier) : textField(org?.rate_limit_tier),
        capabilities: Array.isArray(org?.capabilities) ? org.capabilities.filter(x => typeof x === "string") : []
      };
      items.push(item);
      if (!/^[a-zA-Z0-9_-]+$/.test(item.id)) {
        item.error = "缺少有效组织标识。";
        continue;
      }
      try {
        const kyc = await read(base + "/" + item.id + "/kyc_status");
        if (typeof kyc?.status !== "string" || !kyc.status.trim()) throw new Error("接口未提供 KYC 状态。");
        item.status = kyc.status;
        item.provider = provider(kyc.vendor_inquiry_url);
        item.kind = typeof kyc.check_kind === "string" ? kyc.check_kind : "";
        item.created = textField(kyc.created_at);
        item.updated = textField(kyc.updated_at);
        item.completed = textField(kyc.completed_at);
      } catch (err) {
        item.error = err.message;
      }
    }
    return { items };
  } catch (err) {
    return { error: err.message };
  }
}
