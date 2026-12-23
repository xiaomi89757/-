// 同步 B 站视频元数据与封面到本地，供静态站展示。
// 数据源：B 站公开 view 接口（无需登录）；封面下载到 public/media/videos/，
// 页面默认不请求 B 站，点击封面后才加载播放器。
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfgPath = path.join(root, 'content/bilibili.json');
const outPath = path.join(root, 'content/videos.json');
const coverDir = path.join(root, 'public/media/videos');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.bilibili.com/' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchCover(url, bvid) {
  const dest = path.join(coverDir, `${bvid}.jpg`);
  try {
    const s = await stat(dest);
    if (s.size > 10000) return true;
  } catch {}
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.bilibili.com/' } });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 5000) return false;
    await writeFile(dest, buf);
    return true;
  } catch (err) {
    console.warn(`[bilibili] 封面下载失败 ${bvid}: ${err.message}`);
    return false;
  }
}

async function main() {
  const cfg = JSON.parse(await readFile(cfgPath, 'utf8'));
  let prev = { items: [] };
  try {
    prev = JSON.parse(await readFile(outPath, 'utf8'));
  } catch {}
  const prevMap = new Map((prev.items || []).map((v) => [v.bvid, v]));

  await mkdir(coverDir, { recursive: true });
  const items = [];
  let owner = cfg.owner || '';

  for (const bvid of cfg.bvids) {
    const old = prevMap.get(bvid);
    try {
      const j = await getJson(`https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`);
      if (j.code !== 0 || !j.data) throw new Error(`code=${j.code} ${j.message || ''}`);
      const d = j.data;
      owner = d.owner?.name || owner;
      const pic = (d.pic || '').replace(/^http:\/\//, 'https://');
      const saved = await fetchCover(pic, bvid);
      items.push({
        bvid,
        title: d.title,
        pubdate: d.pubdate,
        duration: d.duration,
        cover: saved ? `/media/videos/${bvid}.jpg` : pic,
        remoteCover: pic,
        url: `https://www.bilibili.com/video/${bvid}`,
      });
    } catch (err) {
      console.warn(`[bilibili] 获取失败 ${bvid}: ${err.message}${old ? '（保留旧数据）' : ''}`);
      if (old) items.push(old);
    }
  }

  items.sort((a, b) => b.pubdate - a.pubdate);
  const prevItems = JSON.stringify(prev.items || []);
  if (prev.mid === cfg.mid && prevItems === JSON.stringify(items)) {
    console.log(`[bilibili] no change (${items.length} videos)`);
    return;
  }
  await writeFile(
    outPath,
    JSON.stringify(
      {
        mid: cfg.mid,
        owner,
        updatedAt: new Date().toISOString(),
        source: 'https://api.bilibili.com/x/web-interface/view',
        items,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`[bilibili] synced ${items.length} videos -> content/videos.json`);
}

main().catch((err) => {
  console.error('[bilibili] sync failed:', err);
  process.exit(1);
});
