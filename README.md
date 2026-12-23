# 一名安全员的业余实验室 · ehshub.com.cn

纸感杂志风格的个人站：安全管理工作笔记、项目案例、业余折腾视频与两个纯前端小工具。
**纯静态站**（Vite + React），由 Cloudflare Pages 自动构建，无后端、无数据库

## 目录结构

```text
content/
  site.json          站点文案：Hero、自述、时间线、技能、公开边界
  projects.json      5 个项目案例（背景 / 做法 / 结果 / 复盘）
  posts/*.md         笔记文章（frontmatter + Markdown）
  bilibili.json      B 站视频清单（mid + bvid 列表）
  videos.json        由脚本生成的视频元数据（勿手改）
  status.json        由脚本生成的轻量状态（勿手改）
public/
  usghgdfdra/        ⚠️ 电视订阅源（tvbox.json / live.txt）——构建时原样保留，禁止改动
  media/videos/      本地视频封面（脚本下载）
  _headers           Cloudflare 响应头（保留订阅源不缓存规则）
  _redirects         SPA 回退（静态文件优先，不会吞掉订阅源路径）
  sw.js              新版 Service Worker（接管并清理旧版缓存）
scripts/
  sync-bilibili.mjs  同步 B 站视频元数据与封面
  sync-status.mjs    汇总最新文章 / 视频 / 提交 → 首页「最近在折腾」
  gen-static.mjs     生成 rss.xml / sitemap.xml / robots.txt，并校验订阅源文件
.github/workflows/sync.yml   每 30 分钟自动同步轻量状态
App.tsx / index.tsx / src/     页面与组件
```

## 本地开发

```bash
npm install
npm run dev        # 本地开发
npm run build      # 构建到 dist，并生成 RSS / sitemap / robots
npm run preview    # 预览 dist
npm run sync       # 手动同步 B 站视频与轻量状态
```

## 自动更新（A 档：轻量状态全自动）

- **每 30 分钟** GitHub Actions 运行 `sync-bilibili.mjs` 与 `sync-status.mjs`：
  - 刷新 B 站视频标题、时长与本地封面；
  - 汇总最新文章、最新视频、最近一次有意义的 Git 提交；
  - 写入 `content/status.json` 与 `content/videos.json`。
- **只有内容真的变化才提交**（`chore(sync): 更新轻量状态`），Cloudflare Pages 随后自动重建。
- 首页「最近在折腾」、页脚同步时间、文章/项目/视频计数均来自 `status.json`，不需要手动改首页。
- 新增视频：把 BVID 加进 `content/bilibili.json` 的 `bvids`，跑一次 `npm run sync` 即可；
  B 站投稿列表接口有风控，新投稿的自动发现需借助已登录浏览器，暂由人工补 BVID。

## 写一篇新笔记

在 `content/posts/` 新建 `slug.md`：

```markdown
---
title: 标题
date: 2026-12-24
tags: [安全管理, 知识库]
summary: 一句话摘要，会用在列表、RSS 和分享描述里。
---

正文（Markdown）。
```

提交后自动进入首页、`/notes`、RSS 与 sitemap；同时 `sync-status.mjs` 会在下一次同步时把它推到「最近在折腾」。

## 上线前硬检查（`npm run build` 已内置）

- `dist/usghgdfdra/tvbox.json` 与 `dist/usghgdfdra/live.txt` 必须存在且与 `public/` 源文件字节一致，否则构建失败；
- 注意 `.txt` 在 `.gitignore` 中有例外规则，保留 `live.txt` 的追踪；
- 公开内容红线：内网 IP、NAS 地址、订阅源配置、真实台账、证件编号、人员信息、体检信息、监控画面一律不出现；
- 截图示例全部使用虚构数据；`robots.txt` 屏蔽 `/usghgdfdra/`。

## 旧版迁移说明

旧版「第二炼钢厂综合管理平台」的 20 余个页面已全部下线删除，只保留一个项目案例页；旧 Service Worker 缓存由新版 `sw.js` 接管清理。
