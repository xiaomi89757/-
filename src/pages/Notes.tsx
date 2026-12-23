import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { posts, allTags } from '../lib/content';
import { usePageTitle } from '../lib/usePageTitle';

export default function Notes() {
  usePageTitle('笔记');
  const [tag, setTag] = useState('全部');
  const tags = useMemo(() => allTags(), []);
  const filtered = tag === '全部' ? posts : posts.filter((p) => p.tags.includes(tag));

  const years = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const p of filtered) {
      const y = p.date.slice(0, 4) || '未标注';
      if (!map.has(y)) map.set(y, []);
      map.get(y)!.push(p);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <>
      <header className="wrap page-head">
        <div className="crumbs"><Link to="/">首页</Link> / 笔记</div>
        <h1>笔记</h1>
        <p className="lead">写过程、踩坑和能直接复用的清单。不追热点，一次把一件事写清楚。</p>
        <div className="tabs">
          <span className="tab active">文章</span>
          <Link className="tab" to="/videos">视频</Link>
        </div>
      </header>

      <section className="wrap archive">
        {posts.length === 0 ? (
          <p className="muted">还没有文章。</p>
        ) : (
          <>
            <div className="filter-row" aria-label="按标签筛选">
              <button type="button" className={`chip${tag === '全部' ? ' active' : ''}`} onClick={() => setTag('全部')}>
                全部 {posts.length}
              </button>
              {tags.map((t) => (
                <button type="button" key={t.tag} className={`chip${tag === t.tag ? ' active' : ''}`} onClick={() => setTag(t.tag)}>
                  {t.tag} {t.count}
                </button>
              ))}
            </div>

            {years.map(([year, list]) => (
              <div className="archive-year" key={year}>
                <h2>{year} / {list.length} 篇</h2>
                {list.map((p) => (
                  <article className="archive-row" key={p.slug}>
                    <span className="date">{p.date.replace(/-/g, '.')} · {p.readingMinutes} 分钟</span>
                    <div>
                      <h3><Link to={`/notes/${p.slug}`}>{p.title}</Link></h3>
                      <p>{p.summary}</p>
                      <div className="inline-tags">
                        {p.tags.map((t) => <span key={t}>{t}</span>)}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </>
        )}
      </section>
    </>
  );
}
