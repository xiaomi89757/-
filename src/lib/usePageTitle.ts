import { useEffect } from 'react';
import { site } from './content';

export function usePageTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} · ${site.name}` : `${site.name}｜安全宣传 · 自动化工具 · 家庭 NAS`;
  }, [page]);
}
