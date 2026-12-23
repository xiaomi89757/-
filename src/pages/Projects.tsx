import { Link } from 'react-router-dom';
import { projects } from '../lib/content';
import ProjectViz from '../components/ProjectViz';
import { usePageTitle } from '../lib/usePageTitle';

export default function Projects() {
  usePageTitle('项目');
  return (
    <>
      <header className="wrap page-head">
        <div className="crumbs"><Link to="/">首页</Link> / 项目</div>
        <h1>项目</h1>
        <p className="lead">
          五个还在维护或已经退役的项目：安全综合管理平台、写稿流水线、知识库、家庭 NAS 和直播源体检工具。
          每个案例都按“背景 → 做法 → 结果 → 复盘”来写，配图全部是抽象示意，不放真实界面截图。
        </p>
      </header>
      <section className="wrap block" style={{ borderBottom: 0 }}>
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
    </>
  );
}
