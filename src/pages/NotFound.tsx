import { Link } from 'react-router-dom';
import { usePageTitle } from '../lib/usePageTitle';

export default function NotFound() {
  usePageTitle('404');
  return (
    <section className="wrap not-found">
      <p className="big">404</p>
      <p>这一页不在实验室里。可能是旧链接已经退役，或者地址写错了。</p>
      <Link className="btn btn-dark" to="/">回首页 <span className="arrow">→</span></Link>
    </section>
  );
}
