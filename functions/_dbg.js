// 临时诊断函数：/_dbg?u=<encoded url>&ua=browser  测试 Cloudflare 边缘到上游的可达性（用完删除）
export async function onRequest(context) {
  const u = new URL(context.request.url);
  const target = u.searchParams.get("u");
  if (!target) return new Response("usage: /_dbg?u=<encodedURL>");
  const out = [];
  const headers = u.searchParams.get("ua") === "browser"
    ? { "User-Agent": "Mozilla/5.0 (Linux; Android 10; TBox) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36", "Accept": "*/*" }
    : { "User-Agent": "okhttp/3.15", "Accept": "*/*" };
  try {
    const ac = new AbortController();
    const t0 = Date.now();
    const timer = setTimeout(() => ac.abort(), 15000);
    const r = await fetch(target, { headers, redirect: "follow", signal: ac.signal });
    clearTimeout(timer);
    const b = await r.text();
    out.push("fetch ok status=" + r.status + " len=" + b.length + " ms=" + (Date.now() - t0));
    out.push("headers=" + JSON.stringify(Object.fromEntries(r.headers.entries())).slice(0, 400));
    out.push("body=" + b.slice(0, 500).replace(/\s+/g, " "));
  } catch (e) {
    out.push("fetch ERR name=" + (e && e.name) + " msg=" + (e && e.message) + " cause=" + (e && e.cause ? String(e.cause) : "") + " stack=" + String(e && e.stack).slice(0, 200));
  }
  return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
