// 项目卡片的抽象示意图：全部用 CSS 画出来，不放真实截图，避免泄露内部界面。
export default function ProjectViz({ kind }: { kind: string }) {
  if (kind === 'screen') {
    return (
      <div className="viz">
        <div className="screen" aria-hidden="true">
          <div className="screen-bar"><i /><i /><i /></div>
          <div className="screen-body">
            <div className="screen-side"><b /><span /><span /><span /><span /><span /></div>
            <div className="screen-main">
              <div className="big">规程 · 预案</div>
              <div className="row"><i /><i /><i /></div>
              <div className="line" />
              <div className="line short" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (kind === 'pipe') {
    return (
      <div className="viz">
        <div className="pipe" aria-hidden="true">
          <span>挖立意</span><em>→</em>
          <span>建卡</span><em>→</em>
          <span className="hl">撰写</span><em>→</em>
          <span>质检</span><em>→</em>
          <span>docx</span><em>→</em>
          <span>投稿</span>
        </div>
      </div>
    );
  }
  if (kind === 'count') {
    return (
      <div className="viz">
        <div className="count" aria-hidden="true">
          <b>40,000+</b><small>FILES</small>
          <div className="bars"><i style={{ height: '35%' }} /><i /><i /><i /><i /></div>
        </div>
      </div>
    );
  }
  if (kind === 'nodes') {
    return (
      <div className="viz">
        <div className="nodes" aria-hidden="true">
          <span className="node">光猫</span><span className="conn" />
          <span className="node">路由</span><span className="conn" />
          <span className="node core">fnOS</span><span className="conn" />
          <span className="node">客厅电视</span>
        </div>
      </div>
    );
  }
  if (kind === 'term') {
    return (
      <div className="viz">
        <div className="term" aria-hidden="true">
          <div className="dim">$ check-sources --report</div>
          <div className="ok">[ok] 128 sources reachable</div>
          <div className="warn">[warn] 3 dead / 2 slow</div>
          <div className="dim">report saved · local only</div>
        </div>
      </div>
    );
  }
  return null;
}
