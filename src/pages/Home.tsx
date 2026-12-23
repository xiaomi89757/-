import { Link } from 'react-router-dom';
import { site, projects, videos, posts, status, formatShortDate, formatDate, formatDuration } from '../lib/content';
import VideoEmbed from '../components/VideoEmbed';
import ProjectViz from '../components/ProjectViz';
import { usePageTitle } from '../lib/usePageTitle';

function NowLink({ href, children }: { href: string; children: React.ReactNode }) {
  if (/^https?:\/\//.test(href)) {
    return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
  }
  return <Link to={href}>{children}</Link>;
}

export default function Home() {
  usePageTitle();
  const lead = posts[0];
  const rest = posts.slice(1, 5);
  const latestVideos = videos.slice(0, 3);

  return (
    <>
      <section className="wrap hero">
        <div className="eyebrow mono">{site.hero.eyebrow}</div>
        <div className="hero-grid">
          <h1>
            <span className="line">{site.hero.lines[0]}<span className="end">，</span></span>
            <span className="line outline">{site.hero.lines[1]}。</span>
          </h1>
          <aside className="hero-aside">
            <div className="role mono">{site.hero.role}</div>
            <p>{site.hero.intro}</p>
            <div className="actions">
              <Link className="btn btn-dark" to="/projects">看项目 <span className="arrow">→</span></Link>
              <Link className="btn btn-ghost" to="/notes">读笔记</Link>
            </div>
          </aside>
        </div>
        <div className="ledger mono">
          {site.hero.ledger.map((item) => (
            <span key={item.k}><b>{item.k}</b> / {item.v}</span>
          ))}
        </div>
      </section>

      <section className="wrap block">
        <div className="sec-head">
          <div className="sec-title">
            <span className="num">00 / NOW</span>
            <h2>最近在折腾</h2>
          </div>
          <a className="sec-link" href={status.commit?.url || site.links.github} target="_blank" rel="noreferrer">全部记录 →</a>
        </div>
        <div className="recent">
          {status.now.map((item) => (
            <article className="recent-item" key={item.idx}>
              <span className="idx">{item.idx} <em>/ {item.label}</em></span>
              <h3><NowLink href={item.href}>{item.title}</NowLink></h3>
              <div className="meta">
                <span className={`status${item.done ? ' done' : ''}`}>
                  <i />{item.status}
                </span>
                <span className="mono" style={{ color: 'var(--muted)', fontSize: 10 }}>{item.meta}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap block">
        <div className="sec-head">
          <div className="sec-title">
            <span className="num">01 / PROJECTS</span>
            <h2>项目</h2>
          </div>
          <Link className="sec-link" to="/projects">全部项目 →</Link>
        </div>
        <div className="bento">
          {projects.map((p) => (
            <Link key={p.slug} to={`/projects/${p.slug}`} className={`card ${p.size}`}>
              <div className="card-top">
                <span className="tag">{p.tag}</span>
                <span className="year">{p.year}</span>
              </div>
              <ProjectViz kind={p.viz} />
              <h3>{p.title}</h3>
              <p>{p.blurb}</p>
              <span className="go">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap block">
        <div className="sec-head">
          <div className="sec-title">
            <span className="num">02 / WATCH</span>
            <h2>视频</h2>
          </div>
          <Link className="sec-link" to="/videos">全部视频 →</Link>
        </div>
        <p className="video-lead">电动叉车安全操作，8 分钟讲透。封面存在本地，页面不请求 B 站；点开封面之后才加载播放器。</p>
        {latestVideos.length === 1 ? (
          <article className="video-feature">
            <VideoEmbed video={latestVideos[0]} />
            <div className="video-feature-body">
              <div className="meta mono">{formatDate(latestVideos[0].pubdate * 1000)} · {formatDuration(latestVideos[0].duration)} · B 站</div>
              <h3><Link to="/videos">{latestVideos[0].title}</Link></h3>
              <p>电叉安静、起步快，从背后过来可能一点声音都听不见；电池就在座位底下，撞一下当时没事，过两天就冒烟。</p>
              <Link className="read" to="/videos">在视频页观看 →</Link>
            </div>
          </article>
        ) : (
          <div className="video-grid">
            {latestVideos.map((v) => (
              <article className="video-card" key={v.bvid}>
                <VideoEmbed video={v} />
                <Link to="/videos" className="video-title">{v.title}</Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {lead && (
        <section className="wrap block">
          <div className="sec-head">
            <div className="sec-title">
              <span className="num">03 / NOTES</span>
              <h2>最新笔记</h2>
            </div>
            <Link className="sec-link" to="/notes">全部笔记 →</Link>
          </div>
          <div className="notes-grid">
            <article className="lead-note">
              <div className="meta mono">
                <span className="dot">{lead.tags[0]}</span>
                <span>{lead.readingMinutes} 分钟</span>
              </div>
              <h3><Link to={`/notes/${lead.slug}`}>{lead.title}</Link></h3>
              <p>{lead.summary}</p>
              <Link className="read" to={`/notes/${lead.slug}`}>读全文 <span className="arrow">→</span></Link>
            </article>
            <div className="note-list">
              {rest.map((p, i) => (
                <Link className="note-row" key={p.slug} to={`/notes/${p.slug}`}>
                  <span className="n">{String(i + 2).padStart(2, '0')}</span>
                  <div>
                    <h4>{p.title}</h4>
                    <p>{p.summary}</p>
                  </div>
                  <span className="date">{formatShortDate(p.date)}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
