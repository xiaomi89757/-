// Cloudflare Pages Function: /usghgdfdra/p/*
// 公网版点播去广告代理 —— NAS 上 vod_proxy.py 的云端等价实现（2026-12-21 新增）
//
// 为什么需要：内网去广告代理 http://192.168.1.250:8082 公网电视访问不到；公网配置原本
// 直连上游，既拿不到 .m3u8 改写也剥不掉片中赌场广告。这里把同样的改写/剥离逻辑搬到
// Cloudflare 边缘（复用 ehshub.com.cn 这个已接 GitHub 自动构建的 Pages 项目），
// 公网电视只要读 https://ehshub.com.cn/usghgdfdra/tvbox.json 就能用上。
//
// 路由（全部 GET）：
//   /usghgdfdra/p/ffzy?<query>       → 非凡资源 API（上游带 from/ffm3u8 过滤，只回 m3u8 直链线）
//   /usghgdfdra/p/360?<query>        → 360 资源 API
//   /usghgdfdra/p/m/<b64url>.m3u8    → 抓上游 m3u8 → 去广告分片块 → 分片/KEY/MAP 绝对化
//   /usghgdfdra/p/s/<b64url>.m3u8    → 非凡 /share/<id> 网页 → 解析签名 m3u8 → 同上
//
// 与 NAS 版规则完全一致：只改写播放列表，视频分片仍由电视直连上游 CDN（零额外带宽）。
// 去广告规则 stripAds：A. 异域名分片块  B. EXT-X-DISCONTINUITY 分隔的 2~10 段 10~24s 短块
// C. 重复 URL 短块；安全阀：删除后剩余时长 < 原 50% 则放弃。

const PUBLIC_BASE = "https://ehshub.com.cn/usghgdfdra/p";
const UA = "okhttp/3.15";
const SHARE_UA = "Mozilla/5.0 (Linux; Android 10; TBox) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

const SITES = {
  ffzy: "https://api.ffzyapi.com/api.php/provide/vod/from/ffm3u8/",
  "360": "https://360zyzz.com/api.php/provide/vod",
};

// ---------- base64url（UTF-8 安全的 btoa/atob） ----------
function b64e(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64d(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "=".repeat((4 - (s.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 上游抓取 ----------
async function fetchText(url, retries = 2, ua = UA) {
  let last;
  for (let i = 0; i <= retries; i++) {
    let ctl, timer;
    try {
      ctl = new AbortController();
      timer = setTimeout(() => ctl.abort(), 20000);
      const r = await fetch(url, {
        headers: { "User-Agent": ua, "Accept": "*/*" },
        redirect: "follow",
        signal: ctl.signal,
      });
      if (r.status >= 400 && r.status < 500) {
        const e = new Error("HTTP " + r.status);
        e.code = r.status;
        throw e;
      }
      if (!r.ok) {
        last = new Error("HTTP " + r.status);
        if (i < retries) { await sleep(500); continue; }
        throw last;
      }
      return { final: r.url || url, text: await r.text() };
    } catch (e) {
      last = e;
      if (e && e.code >= 400 && e.code < 500) throw e;
      if (i < retries) await sleep(500);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw last;
}

// ---------- JSON 改写（对应 python: rewrite_play_urls_in_json） ----------
function rewriteOneUrl(u) {
  if (!(u.startsWith("http://") || u.startsWith("https://"))) return [u, ""];
  if (u.toLowerCase().includes(".m3u8")) {
    return [PUBLIC_BASE + "/m/" + b64e(u) + ".m3u8", "m3u8"];
  }
  let path = "";
  try { path = new URL(u).pathname; } catch (e) {}
  if (path.includes("/share/")) return [PUBLIC_BASE + "/s/" + b64e(u) + ".m3u8", "share"];
  return [u, ""];
}

function rewritePlayUrlsInJson(obj) {
  if (Array.isArray(obj)) {
    for (const it of obj) rewritePlayUrlsInJson(it);
    return;
  }
  if (!obj || typeof obj !== "object") return;
  if (typeof obj.vod_play_url === "string") {
    const flags = typeof obj.vod_play_from === "string" ? obj.vod_play_from.split("$$$") : [];
    const groups = obj.vod_play_url.split("$$$");
    const newGroups = [];
    const kinds = [];
    for (const grp of groups) {
      let kind = "";
      const out = [];
      for (const item of grp.split("#")) {
        const pos = item.indexOf("$");
        if (pos < 0) { out.push(item); continue; }
        const name = item.slice(0, pos);
        const url = item.slice(pos + 1).trim();
        const [nu, k] = rewriteOneUrl(url);
        if (k === "m3u8") kind = kind || "m3u8";
        else if (k === "share" && !kind) kind = "share";
        out.push(k ? name + "$" + nu : item);
      }
      newGroups.push(out.join("#"));
      kinds.push(kind);
    }
    if (groups.length > 1 && flags.length === groups.length && kinds.includes("m3u8") && kinds.includes("share")) {
      const order = groups.map((_, i) => i).sort((a, b) => (kinds[a] === "m3u8" ? 0 : 1) - (kinds[b] === "m3u8" ? 0 : 1));
      obj.vod_play_from = order.map((i) => flags[i]).join("$$$");
      obj.vod_play_url = order.map((i) => newGroups[i]).join("$$$");
    } else {
      obj.vod_play_url = newGroups.join("$$$");
    }
  }
  for (const k of Object.keys(obj)) {
    if (k !== "vod_play_url" && k !== "vod_play_from") rewritePlayUrlsInJson(obj[k]);
  }
}

// ---------- share 网页解析（对应 python: resolve_share） ----------
async function resolveShare(shareUrl) {
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(shareUrl, {
        headers: { "User-Agent": SHARE_UA, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8" },
        redirect: "follow",
      });
      const html = await r.text();
      const m = html.match(/const\s+url\s*=\s*"([^"]+)"/);
      if (m) {
        const rel = m[1].replace(/&amp;/g, "&");
        return new URL(rel, r.url || shareUrl).toString();
      }
      last = new Error("no media url in share page (len=" + html.length + ")");
    } catch (e) {
      last = e;
    }
    await sleep(400);
  }
  throw last;
}

// ---------- m3u8 解析 / 去广告 / 重写（对应 python parse_media / strip_ads / rewrite_*） ----------
function hostOf(u) {
  try { return new URL(u).host; } catch (e) { return ""; }
}

function absUriAttr(tag, baseUrl) {
  const m = tag.match(/URI="([^"]+)"/);
  if (m) {
    const absu = new URL(m[1].replace(/&amp;/g, "&"), baseUrl).toString();
    tag = tag.slice(0, m.index + 5) + absu + tag.slice(m.index + 5 + m[1].length);
  }
  return tag;
}

function parseMedia(text, baseUrl) {
  const header = [];
  const entries = [];
  let seenFirst = false;
  let preTags = [];
  let dur = 0;
  let disc = false;
  for (const raw of text.split(/\r?\n/)) {
    const s = raw.trim();
    if (!s || s === "#EXTM3U") continue;
    if (s.startsWith("#EXTINF:")) {
      seenFirst = true;
      const v = parseFloat(s.slice(8).split(",")[0]);
      dur = isNaN(v) ? 0 : v;
    } else if (s.startsWith("#EXT-X-DISCONTINUITY")) {
      disc = true;
    } else if (s.startsWith("#EXT-X-KEY") || s.startsWith("#EXT-X-MAP")) {
      const tag = absUriAttr(s, baseUrl);
      if (!seenFirst) header.push(tag);
      else preTags.push(tag);
    } else if (s.startsWith("#")) {
      continue;
    } else {
      let absu;
      try { absu = new URL(s, baseUrl).toString(); } catch (e) { absu = s; }
      entries.push({ dur, url: absu, disc, tags: preTags });
      dur = 0;
      disc = false;
      preTags = [];
    }
  }
  return { header, entries };
}

function stripAds(entries) {
  const n = entries.length;
  if (n < 10) return { kept: entries, dropped: [], note: "" };
  const hosts = {};
  for (const e of entries) {
    const h = hostOf(e.url);
    hosts[h] = (hosts[h] || 0) + 1;
  }
  let dominant = "";
  let best = -1;
  for (const h of Object.keys(hosts)) if (hosts[h] > best) { best = hosts[h]; dominant = h; }

  const blocks = [];
  let cur = [];
  for (let i = 0; i < n; i++) {
    const e = entries[i];
    if (i > 0 && e.disc && cur.length) { blocks.push(cur); cur = []; }
    cur.push(i);
  }
  if (cur.length) blocks.push(cur);
  const bdur = (b) => b.reduce((s, i) => s + entries[i].dur, 0);
  const isAdBlock = (b) => {
    const nb = b.length;
    if (nb < 2 || nb > 10) return false;
    let other = 0;
    for (const i of b) if (hostOf(entries[i].url) !== dominant) other++;
    if (other >= Math.max(1, Math.floor(nb / 2))) return true;
    const d = bdur(b);
    return d >= 10.0 && d <= 24.0;
  };

  const drop = new Set();
  const notes = [];
  if (blocks.length > 1) {
    blocks.forEach((b, bi) => {
      if (isAdBlock(b)) {
        for (const i of b) drop.add(i);
        notes.push("块" + bi + "(" + bdur(b).toFixed(1) + "s/" + b.length + "段)");
      }
    });
  }

  // 无 DISC 站点的重复短块
  const seen = new Map();
  entries.forEach((e, i) => {
    if (!seen.has(e.url)) seen.set(e.url, []);
    seen.get(e.url).push(i);
  });
  const dup = new Set();
  entries.forEach((e, i) => { if (seen.get(e.url).length > 1) dup.add(i); });
  let i = 0;
  while (i < n) {
    if (dup.has(i) && !drop.has(i)) {
      let j = i;
      let d = 0;
      while (j < n && dup.has(j) && !drop.has(j)) { d += entries[j].dur; j++; }
      if (j - i >= 2 && d >= 10.0 && d <= 24.0) {
        for (let k = i; k < j; k++) drop.add(k);
        notes.push("重复块" + i + "-" + (j - 1) + "(" + d.toFixed(1) + "s)");
      }
      i = j;
    } else i++;
  }

  if (!drop.size) return { kept: entries, dropped: [], note: "" };
  const kept = entries.filter((_, idx) => !drop.has(idx));
  const dropped = entries.filter((_, idx) => drop.has(idx));
  const keptDur = kept.reduce((s, e) => s + e.dur, 0);
  const allDur = entries.reduce((s, e) => s + e.dur, 0);
  if (keptDur < 0.5 * allDur) return { kept: entries, dropped: [], note: "安全阀触发(删除过半)，放弃" };
  return { kept, dropped, note: notes.join(";") };
}

function rewriteMedia(text, baseUrl) {
  const { header, entries } = parseMedia(text, baseUrl);
  if (!entries.length) return text;
  const { kept, dropped } = stripAds(entries);
  const out = ["#EXTM3U", ...header];
  let lastTags = null;
  for (const e of kept) {
    if (e.disc) out.push("#EXT-X-DISCONTINUITY");
    const key = e.tags.join("\n");
    if (e.tags.length && key !== lastTags) {
      out.push(...e.tags);
      lastTags = key;
    } else if (!e.tags.length) {
      lastTags = null;
    }
    out.push("#EXTINF:" + e.dur.toFixed(6) + ",");
    out.push(e.url);
  }
  if (text.includes("#EXT-X-ENDLIST")) out.push("#EXT-X-ENDLIST");
  return out.join("\n") + "\n";
}

async function rewritePlaylist(url, depth = 0) {
  const { final, text } = await fetchText(url);
  if (!text.includes("#EXTM3U")) return text;
  if (text.includes("#EXT-X-STREAM-INF")) {
    if (depth > 2) return text;
    const out = ["#EXTM3U"];
    const lines = text.split(/\r?\n/);
    let i = 0;
    while (i < lines.length) {
      const l = lines[i].trim();
      if (l.startsWith("#EXT-X-STREAM-INF")) {
        out.push(l);
        let j = i + 1;
        while (j < lines.length && (!lines[j].trim() || lines[j].trim().startsWith("#"))) {
          if (lines[j].trim().startsWith("#")) out.push(lines[j].trim());
          j++;
        }
        if (j < lines.length) {
          let vu;
          try { vu = new URL(lines[j].trim(), final).toString(); } catch (e) { vu = lines[j].trim(); }
          out.push(PUBLIC_BASE + "/m/" + b64e(vu) + ".m3u8");
          i = j + 1;
          continue;
        }
      } else if (l && !l.startsWith("#")) {
        let vu;
        try { vu = new URL(l, final).toString(); } catch (e) { vu = l; }
        out.push(PUBLIC_BASE + "/m/" + b64e(vu) + ".m3u8");
      } else if (l && l !== "#EXTM3U") {
        out.push(l);
      }
      i++;
    }
    return out.join("\n") + "\n";
  }
  return rewriteMedia(text, final);
}

// ---------- HTTP 入口 ----------
const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" };
const M3U8_HEADERS = { "Content-Type": "application/vnd.apple.mpegurl", "Access-Control-Allow-Origin": "*" };

function jsonErr(msg) {
  return new Response(JSON.stringify({ code: 1, msg, list: [] }), { status: 200, headers: JSON_HEADERS });
}

export async function onRequest(context) {
  const { request, params } = context;
  const url = new URL(request.url);
  let seg = params && params.path;
  if (!Array.isArray(seg)) seg = typeof seg === "string" && seg ? seg.split("/") : [];
  if (!seg.length) {
    const rest = url.pathname.replace(/^\/usghgdfdra\/p\/?/, "");
    seg = rest ? rest.split("/").filter(Boolean) : [];
  }
  const head = seg[0] || "";

  // 1) 采集站 API 反代
  if (seg.length === 1 && Object.prototype.hasOwnProperty.call(SITES, head)) {
    const upstream = SITES[head];
    const target = url.search ? upstream + (upstream.includes("?") ? "&" : "?") + url.search.slice(1) : upstream;
    try {
      const { text } = await fetchText(target, 1);
      const data = JSON.parse(text);
      rewritePlayUrlsInJson(data);
      return new Response(JSON.stringify(data), { headers: JSON_HEADERS });
    } catch (e) {
      return jsonErr("upstream error: " + (e && e.message ? e.message : e));
    }
  }

  // 2) m3u8 改写（m=直链，s=share 网页）
  if ((head === "m" || head === "s") && seg.length >= 2) {
    let token = seg[1].replace(/\.m3u8$/i, "");
    let target;
    try {
      target = b64d(token);
    } catch (e) {
      return new Response("bad token", { status: 400, headers: { "Content-Type": "text/plain" } });
    }
    try {
      const start = head === "s" ? await resolveShare(target) : target;
      const out = await rewritePlaylist(start);
      return new Response(out, { headers: M3U8_HEADERS });
    } catch (e) {
      return new Response("fetch error: " + (e && e.message ? e.message : e), {
        status: 502,
        headers: { "Content-Type": "text/plain" },
      });
    }
  }

  return new Response("not found", { status: 404, headers: { "Content-Type": "text/plain" } });
}
