import type { ReactNode } from 'react';
import { publicMode, site } from '../../lib/content';
import { pagePath } from '../../lib/site-paths';

export function Brand({ href = '/' }: { href?: string }) {
  return <a className="brand" href={pagePath(href)}>
    <svg aria-hidden="true" viewBox="0 0 50 50">
      <g fill="var(--accent)">{[0, 72, 144, 216, 288].map((angle) => <circle key={angle} cx="25" cy="12" r="12" transform={`rotate(${angle} 25 25)`} />)}
        <circle cx="25" cy="25" r="13" /></g>
      <g fill="none" stroke="white" strokeLinecap="round"><path d="M18 28Q25 36 32 28" strokeWidth="2.5" />
        <path d="M19 20v2.7M31 20v2.7" strokeWidth="3.7" /></g>
    </svg>{site.brand}
  </a>;
}

export function Frame({ children, home = false }: { children: ReactNode; home?: boolean }) {
  return <div className={home ? 'home-shell' : 'wrap'}>
    <header className="top"><Brand href={home ? '#top' : '/'} /><div className="pin">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M12 22C8 18 3.7 13 3.7 9a8.3 8.3 0 1 1 16.6 0c0 4-4.3 9-8.3 13Z" /><circle cx="12" cy="9.2" r="3" />
      </svg>{site.city}
    </div></header>
    {children}
    <footer><Brand href={home ? '#top' : '/'} /><span>{publicMode ? 'Секции и кружки в Йошкар-Оле' : 'Демонстрационный макет. Все данные секций вымышлены.'}</span>
      <a href="#top" className="up">Наверх ↑</a></footer>
  </div>;
}
