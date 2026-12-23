import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { site, status, formatDate } from '../lib/content';

const NAV = [
  { to: '/', label: '首页', end: true },
  { to: '/projects', label: '项目' },
  { to: '/notes', label: '笔记' },
  { to: '/videos', label: '视频' },
  { to: '/tools', label: '工具箱' },
  { to: '/about', label: '关于' },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function Layout() {
  const year = new Date().getFullYear();
  return (
    <>
      <ScrollToTop />
      <header className="site-header">
        <div className="wrap nav">
          <Link className="brand" to="/" aria-label="返回首页">
            <span className="mark">EHS</span>
            <span className="brand-stack">
              <span className="brand-name">业余实验室</span>
              <span className="brand-sub">A SAFETY OFFICER'S LAB</span>
            </span>
          </Link>
          <nav className="links" aria-label="主导航">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <a className="rss" href="/rss.xml" target="_blank" rel="noreferrer">RSS</a>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="foot-top">
            <div>
              <p className="foot-big">安全是正业，<br /><em>折腾是业余。</em></p>
              <p className="foot-note">这里只有文章和纯前端小工具，没有可访问的服务入口。不放内网地址、真实台账和不能公开的稿件。</p>
            </div>
            <div className="foot-links">
              <a href="/rss.xml">RSS 订阅</a>
              <a href={site.links.github} target="_blank" rel="noreferrer">GitHub</a>
              <Link to="/about">关于这个站</Link>
            </div>
          </div>
          <div className="foot-status">
            轻量状态自动同步于 {formatDate(status.updatedAt)} · 文章 {status.counts.posts} · 项目 {status.counts.projects} · 视频 {status.counts.videos}
          </div>
          <div className="foot-bottom">
            <span>© {year} {site.name} · EHSHUB.COM.CN</span>
            <span>PAPER EDITION / 纯静态站</span>
          </div>
        </div>
      </footer>
    </>
  );
}
