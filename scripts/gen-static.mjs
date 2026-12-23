// 构建后生成 RSS / sitemap / robots，并做上线前的硬检查：
// tvbox.json 与 live.txt 必须原样出现在 dist 且字节一致。
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

function esc(s = '') {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  const data = {};
  if (!m) return { data, body: raw };
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (v.startsWith('[') && v.endsWith(']')) v = v.slice(1, -1).split(',').map((s) => s.trim());
    else v = v.replace(/^['"]|['"]$/g, '');
    data[k] = v;
  }
  return { data, body: raw.slice(m[0].length) };
}

async function loadPosts() {
  const dir = path.join(root, 'content/posts');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));
  const posts = [];
  for (const f of files) {
    const raw = await readFile(path.join(dir, f), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    posts.push({
      slug: f.replace(/\.md$/, ''),
      title: data.title || f,
      date: data.date || '',
      tags: data.tags || [],
      summary: data.summary || '',
      draft: data.draft === true || data.draft === 'true',
      body,
    });
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  return posts
    .filter((p) => !p.draft && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && p.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function rfc822(date) {
  const d = new Date(`${date}T08:00:00+08:00`);
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

function iso(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date(date).toISOString().slice(0, 10);
}

async function main() {
  const site = JSON.parse(await readFile(path.join(root, 'content/site.json'), 'utf8'));
  const projects = JSON.parse(await readFile(path.join(root, 'content/projects.json'), 'utf8'));
  const posts = await loadPosts();
  const base = site.url.replace(/\/$/, '');

  // --- 硬检查：电视订阅文件必须原样进入 dist ---
  for (const rel of ['usghgdfdra/tvbox.json', 'usghgdfdra/live.txt']) {
    const src = await readFile(path.join(root, 'public', rel));
    let out;
    try {
      out = await readFile(path.join(dist, rel));
    } catch {
      throw new Error(`构建产物缺少 public/${rel}，禁止发布`);
    }
    if (!src.equals(out)) throw new Error(`构建产物 ${rel} 与源文件不一致，禁止发布`);
  }

  // --- RSS ---
  const items = posts
    .slice(0, 20)
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${base}/notes/${p.slug}</link>
      <guid isPermaLink="true">${base}/notes/${p.slug}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <description>${esc(p.summary)}</description>
      <category>${esc((p.tags || []).join('/'))}</category>
    </item>`,
    )
    .join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(site.name)}</title>
    <link>${base}/</link>
    <description>${esc(site.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  // --- sitemap ---
  const staticPaths = ['/', '/projects/', '/notes/', '/videos/', '/tools/', '/about/'];
  const urls = [
    ...staticPaths.map((p) => `  <url><loc>${base}${p}</loc></url>`),
    ...projects.map((p) => `  <url><loc>${base}/projects/${p.slug}</loc></url>`),
    ...posts.map((p) => `  <url><loc>${base}/notes/${p.slug}</loc><lastmod>${iso(p.date)}</lastmod></url>`),
  ].join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  const robots = `User-agent: *
Allow: /
Disallow: /usghgdfdra/

Sitemap: ${base}/sitemap.xml
`;

  await writeFile(path.join(dist, 'rss.xml'), rss);
  await writeFile(path.join(dist, 'sitemap.xml'), sitemap);
  await writeFile(path.join(dist, 'robots.txt'), robots);

  console.log(`[static] rss=${posts.length} posts, sitemap=${staticPaths.length + projects.length + posts.length} urls, tvbox check OK`);
}

main().catch((err) => {
  console.error('[static] failed:', err.message);
  process.exit(1);
});
