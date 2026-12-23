import { Link } from 'react-router-dom';
import { videos, formatDate, formatDuration } from '../lib/content';
import VideoEmbed from '../components/VideoEmbed';
import { usePageTitle } from '../lib/usePageTitle';

export default function Videos() {
  usePageTitle('视频');
  return (
    <>
      <header className="wrap page-head">
        <div className="crumbs"><Link to="/">首页</Link> / 视频</div>
        <h1>视频</h1>
        <p className="lead">安全现场视频的存档，全部来自 B 站。封面存在站内，页面加载时不请求第三方；点开封面之后才创建播放器。</p>
        <div className="tabs">
          <Link className="tab" to="/notes">文章</Link>
          <span className="tab active">视频</span>
        </div>
      </header>

      <section className="wrap videos-page">
        <div className="video-grid">
          {videos.map((v) => (
            <article className="video-card" key={v.bvid}>
              <VideoEmbed video={v} />
              <h2 className="video-title">{v.title}</h2>
              <div className="meta">
                <span>{formatDate(v.pubdate * 1000)}</span>
                <span>{formatDuration(v.duration)}</span>
                <a href={v.url} target="_blank" rel="noreferrer" style={{ borderBottom: '1px solid var(--line-dark)' }}>在 B 站打开 ↗</a>
              </div>
            </article>
          ))}
        </div>
        <p className="video-note">
          为什么默认不加载播放器：B 站播放器会带上脚本、样式和若干请求，没人点也照样加载。现在只有点击封面之后才创建 iframe，并把
          <code> referrerpolicy </code>设为 <code>strict-origin-when-cross-origin</code>。视频本身是公开内容，但你的观看不会在打开页面的瞬间就产生一次第三方请求。
        </p>
      </section>
    </>
  );
}
