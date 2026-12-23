import { Link, useParams } from 'react-router-dom';
import { getProject, projects, renderMarkdown } from '../lib/content';
import ProjectViz from '../components/ProjectViz';
import NotFound from './NotFound';
import { usePageTitle } from '../lib/usePageTitle';

export default function ProjectDetail() {
  const { slug } = useParams();
  const project = getProject(slug);
  usePageTitle(project?.title || '项目');
  if (!project) return <NotFound />;

  const idx = projects.findIndex((p) => p.slug === project.slug);
  const prev = projects[idx - 1];
  const next = projects[idx + 1];

  return (
    <article className="wrap detail">
      <div className="crumbs">
        <Link to="/">首页</Link> / <Link to="/projects">项目</Link> / {String(idx + 1).padStart(2, '0')}
      </div>
      <div className="detail-top">
        <div>
          <h1 className="detail-title">{project.title}</h1>
          <p className="detail-lead">{project.blurb}</p>
        </div>
        <dl className="detail-facts">
          <div><dt>ROLE</dt><dd>{project.role}</dd></div>
          <div><dt>YEAR</dt><dd>{project.year}</dd></div>
          <div><dt>STATUS</dt><dd>{project.status}</dd></div>
        </dl>
      </div>

      <div className="detail-viz">
        <div className="viz-box">
          <ProjectViz kind={project.viz} />
        </div>
      </div>

      <div className="detail-body">
        <aside className="side">
          <span>STACK</span>
          <div className="stack">
            {project.stack.map((s) => <span key={s}>{s}</span>)}
          </div>
        </aside>
        <div>
          {project.sections.map((sec) => (
            <section className="detail-section" key={sec.heading}>
              <h2>{sec.heading}</h2>
              <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(sec.body) }} />
            </section>
          ))}
          <div className="detail-end">
            <Link className="sec-link" to="/projects">← 返回全部项目</Link>
            <div style={{ display: 'flex', gap: 18 }}>
              {prev && <Link className="sec-link" to={`/projects/${prev.slug}`}>上一项：{prev.title}</Link>}
              {next && <Link className="sec-link" to={`/projects/${next.slug}`}>下一项：{next.title}</Link>}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
