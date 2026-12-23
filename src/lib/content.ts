import { marked } from 'marked';
import siteJson from '../../content/site.json';
import projectsJson from '../../content/projects.json';
import videosJson from '../../content/videos.json';
import statusJson from '../../content/status.json';

export type Site = typeof siteJson;
export type Project = (typeof projectsJson)[number] & {
  sections: { heading: string; body: string }[];
};
export type VideoItem = {
  bvid: string;
  title: string;
  pubdate: number;
  duration: number;
  cover: string;
  remoteCover?: string;
  url: string;
};
export type Status = {
  updatedAt: string;
  commit?: { sha: string; message: string; date: string; url: string } | null;
  now: { idx: string; label: string; title: string; meta: string; status: string; done: boolean; href: string }[];
  counts: { posts: number; projects: number; videos: number };
};

export type Post = {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  body: string;
  html: string;
  readingMinutes: number;
};

export const site = siteJson as Site;
export const projects = projectsJson as Project[];
export const videos = (videosJson as { updatedAt: string; owner: string; items: VideoItem[] }).items;
export const status = statusJson as Status;

const rawPosts = import.meta.glob('../../content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function parseFrontmatter(raw: string): { data: Record<string, unknown>; body: string } {
  const m = raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, unknown> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      val = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean) as unknown as string;
    } else {
      val = val.replace(/^['"]|['"]$/g, '');
    }
    data[key] = val;
  }
  return { data, body: raw.slice(m[0].length) };
}

export function renderMarkdown(md: string): string {
  return marked.parse(md, { gfm: true, breaks: false, async: false }) as string;
}

function countReadingMinutes(md: string): number {
  const text = md.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*`\-|:[\]()]/g, ' ');
  const cn = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return Math.max(1, Math.ceil(cn / 300));
}

// 定时发布：date 晚于今天（北京时间）的文章暂不进入站点列表 / RSS / 详情页，
// 每天 00:00 后由 sync-light-status 工作流检测到最新文章变化并触发重建，自动“解锁”当天一篇。
export function todayCN(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
}

function isReleased(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= todayCN();
}

export const posts: Post[] = Object.entries(rawPosts)
  .map(([filePath, raw]) => {
    const { data, body } = parseFrontmatter(raw);
    const slug = filePath.split('/').pop()!.replace(/\.md$/, '');
    const tags = Array.isArray(data.tags) ? (data.tags as string[]) : [];
    return {
      slug,
      title: String(data.title || slug),
      date: String(data.date || ''),
      tags,
      summary: String(data.summary || ''),
      body,
      html: renderMarkdown(body),
      readingMinutes: countReadingMinutes(body),
    };
  })
  .filter((p) => p.title && isReleased(p.date))
  .sort((a, b) => b.date.localeCompare(a.date));

export function getPost(slug?: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

export function getProject(slug?: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function formatDate(date: string | number | Date): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return String(date);
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
  return parts.replace(/-/g, '.');
}

export function formatShortDate(date: string): string {
  return date ? date.slice(5).replace('-', '.') : '';
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function allTags(): { tag: string; count: number }[] {
  const map = new Map<string, number>();
  for (const p of posts) for (const t of p.tags) map.set(t, (map.get(t) || 0) + 1);
  return [...map.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
}
