import { Link, useParams } from 'react-router-dom';
import { getPost, posts, formatDate } from '../lib/content';
import NotFound from './NotFound';
import { usePageTitle } from '../lib/usePageTitle';

export default function NoteDetail() {
  const { slug } = useParams();
  const post = getPost(slug);
  usePageTitle(post?.title || '笔记');
  if (!post) return <NotFound />;

  const idx = posts.findIndex((p) => p.slug === post.slug);
  const newer = posts[idx - 1];
  const older = posts[idx + 1];

  return (
    <article className="wrap article">
      <div className="article-inner">
        <div className="crumbs">
          <Link to="/">首页</Link> / <Link to="/notes">笔记</Link> / {post.date.slice(0, 4)}
        </div>
        <header className="article-head">
          <h1>{post.title}</h1>
          <div className="article-meta">
            <span>{formatDate(post.date)}</span>
            <span className="dot">●</span>
            <span>{post.readingMinutes} 分钟读完</span>
            <span className="dot">●</span>
            <span>{post.tags.join(' / ')}</span>
          </div>
          <p className="article-summary">{post.summary}</p>
        </header>

        <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />

        <footer className="article-footer">
          <div className="inline-tags">
            {post.tags.map((t) => <span key={t}># {t}</span>)}
          </div>
          <nav className="article-nav" aria-label="文章导航">
            {newer ? (
              <Link to={`/notes/${newer.slug}`}>
                <span className="dir">← 上一篇 · 更新</span>
                <span className="ttl">{newer.title}</span>
              </Link>
            ) : <span />}
            {older ? (
              <Link className="next" to={`/notes/${older.slug}`}>
                <span className="dir">下一篇 · 更早 →</span>
                <span className="ttl">{older.title}</span>
              </Link>
            ) : <span />}
          </nav>
          <p style={{ marginTop: 26 }}>
            <Link className="sec-link" to="/notes">← 返回全部笔记</Link>
          </p>
        </footer>
      </div>
    </article>
  );
}
