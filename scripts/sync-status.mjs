// 轻量状态全自动同步（A 档）：
//   1. 读取最新文章、项目、视频（B 站同步结果）
//   2. 拉取 GitHub 最近提交（过滤掉订阅源同步等机器提交）
//   3. 生成 content/status.json，供首页「最近在折腾」与页脚显示
// 由 GitHub Actions 定时执行；失败时保留上一份 status.json，不会阻断构建。
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(root, 'content/status.json');
const repo = process.env.GITHUB_REPOSITORY || 'xiaomi89757/-';

function dateCN(input) {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

async function readJson(p, fallback) {
  try {
    return JSON.parse(await readFile(p, 'utf8'));
  } catch {
    return fallback;
  }
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return { data: {} };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, ''));
    } else {
      v = v.replace(/^['"]|['"]$/g, '');
    }
    data[k] = v;
  }
  return { data };
}

function cleanCommit(message = '') {
  return message
    .split(/\r?\n/)[0]
    .replace(/^(feat|fix|docs|style|refactor|chore|content|perf)(\([^)]*\))?:\s*/i, '')
    .trim();
}

async function latestPost() {
  const dir = path.join(root, 'content/posts');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));
  const posts = [];
  for (const f of files) {
    const raw = await readFile(path.join(dir, f), 'utf8');
    const { data } = parseFrontmatter(raw);
    posts.push({
      slug: f.replace(/\.md$/, ''),
      title: data.title || f,
      date: data.date || '',
      summary: data.summary || '',
    });
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  return posts
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.date) && p.date <= today)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

async function githubCommits() {
  const headers = { 'User-Agent': 'ehs-hub-status-sync', Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=20`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const list = await res.json();
  return list
    .filter((c) => {
      const msg = c.commit?.message || '';
      if (/^(\w+)\((sync|tv|status)\):/i.test(msg)) return false;
      if (/^Merge /i.test(msg)) return false;
      return true;
    })
    .map((c) => ({
      sha: c.sha,
      message: cleanCommit(c.commit?.message),
      date: c.commit?.author?.date || c.commit?.committer?.date,
      url: c.html_url,
    }));
}

async function main() {
  const prev = await readJson(outPath, {});
  const posts = await latestPost();
  const projects = await readJson(path.join(root, 'content/projects.json'), []);
  const videos = await readJson(path.join(root, 'content/videos.json'), { items: [] });
  const site = await readJson(path.join(root, 'content/site.json'), {});

  let commit = prev.latestCommit || null;
  try {
    const commits = await githubCommits();
    if (commits.length) commit = commits[0];
    else if (process.env.GITHUB_SHA) {
      commit = {
        sha: process.env.GITHUB_SHA,
        message: cleanCommit(process.env.GITHUB_ACTION_SHA_MESSAGE || ''),
        date: new Date().toISOString(),
        url: `https://github.com/${repo}/commit/${process.env.GITHUB_SHA}`,
      };
    }
  } catch (err) {
    console.warn('[status] GitHub commits unavailable:', err.message);
  }

  const post = posts[0] || null;
  const video = (videos.items || [])[0] || null;

  const now = [];
  if (post) {
    now.push({
      idx: '01',
      label: '刚写完',
      title: post.title,
      meta: `${post.date} · 笔记`,
      status: '已发布',
      done: true,
      href: `/notes/${post.slug}`,
    });
  }
  if (video) {
    now.push({
      idx: '02',
      label: '刚上传',
      title: video.title,
      meta: `${dateCN(video.pubdate * 1000)} · 视频`,
      status: 'B 站',
      done: false,
      href: '/videos',
    });
  }
  if (commit) {
    now.push({
      idx: '03',
      label: '最近改动',
      title: commit.message || '更新站点内容',
      meta: `${dateCN(commit.date)} · GitHub`,
      status: '已提交',
      done: true,
      href: commit.url,
    });
  }

  const status = {
    updatedAt: new Date().toISOString(),
    commit,
    latestPost: post,
    latestVideo: video,
    counts: {
      posts: posts.length,
      projects: Array.isArray(projects) ? projects.length : 0,
      videos: (videos.items || []).length,
    },
    now,
    site: { name: site.name || '' },
  };

  const { updatedAt: _prevUpdated, ...prevRest } = prev || {};
  const { updatedAt: _nextUpdated, ...nextRest } = status;
  if (JSON.stringify(prevRest) === JSON.stringify(nextRest)) {
    console.log('[status] no change');
    return;
  }
  status.updatedAt = new Date().toISOString();
  await writeFile(outPath, JSON.stringify(status, null, 2) + '\n');
  console.log('[status] updated content/status.json');
}

main().catch((err) => {
  console.error('[status] sync failed (keep previous):', err);
  process.exit(0);
});
