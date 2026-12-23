import { Link } from 'react-router-dom';
import { site, status, formatDate } from '../lib/content';
import { usePageTitle } from '../lib/usePageTitle';

export default function About() {
  usePageTitle('关于');
  const a = site.about;
  return (
    <>
      <header className="wrap page-head">
        <div className="crumbs"><Link to="/">首页</Link> / 关于</div>
        <h1>关于这个站</h1>
        <p className="lead">一个安全员的公开笔记本：安全是正业，折腾是业余。</p>
      </header>

      <section className="wrap about-page">
        <div className="about-grid">
          <div className="about-copy">
            <p className="about-lead">{a.lead}</p>
            {a.paragraphs.map((p) => <p key={p.slice(0, 12)}>{p}</p>)}

            <h2>为什么叫“业余实验室”</h2>
            <p>
              实验室不是指这里有可访问的服务，而是指一种记录方式：先试，再写清楚为什么这么选。
              这里没有登录、没有会员、没有需要联网调用的“实验环境”，只有文章、案例和两个纯前端小工具。
            </p>

            <h2>这个站怎么更新</h2>
            <p>
              站点是纯静态的：本地写 Markdown 和 JSON，推到 GitHub，Cloudflare Pages 自动构建。首页的“最近在折腾”与页脚状态由
              GitHub Actions 每 30 分钟同步一次——最新文章、B 站视频和 GitHub 提交会自动汇总，不需要手动改首页。
            </p>
            <p>
              最近一次状态同步：<b>{formatDate(status.updatedAt)}</b>。文章 {status.counts.posts} 篇，项目 {status.counts.projects} 个，视频 {status.counts.videos} 个。
            </p>

            <h2>联系</h2>
            <p>
              公开渠道只有 GitHub 与 RSS，不公开个人邮箱和单位信息。站内没有留言板与评论：没有后端，也不想把审核和广告垃圾带进来。
            </p>
            <p>
              <a className="sec-link" href={site.links.github} target="_blank" rel="noreferrer">GitHub 主页 ↗</a>
              {'　'}
              <a className="sec-link" href="/rss.xml">RSS 订阅</a>
            </p>
          </div>

          <aside className="about-side">
            <h2>经历</h2>
            <ul className="timeline">
              {a.timeline.map((t) => (
                <li key={t.time}>
                  <span className="time">{t.time}</span>
                  <span>{t.text}</span>
                </li>
              ))}
            </ul>

            <h2>技能标签</h2>
            <div className="skill-tags">
              {a.skills.map((s) => <span key={s}>{s}</span>)}
            </div>

            <h2>资质</h2>
            <ul className="cert-list">
              {a.certs.map((c) => <li key={c}>{c}</li>)}
            </ul>

            <h2>公开边界</h2>
            <ul className="boundary-list">
              {a.boundaries.map((b) => <li key={b}>{b}</li>)}
            </ul>

            <div className="note-box">
              技术栈：Vite + React · 纯静态构建 · Cloudflare Pages · GitHub Actions 同步轻量状态 · 无后端 · 无评论 · 无跟踪统计。
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
