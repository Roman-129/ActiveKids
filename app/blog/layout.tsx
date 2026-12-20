import type { ReactNode } from 'react';
import { site } from '../../lib/content';
import { pagePath } from '../../lib/site-paths';
import '../../blog/blog.css';

export default function BlogLayout({ children }: { children: ReactNode }) {
  return <div className="blog-page wrap">
    <header className="blog-header"><a className="brand" href={pagePath('/')}>{site.brand}</a>
      <nav aria-label="Основная навигация"><a href={pagePath('/catalog')}>Секции</a><a href={pagePath('/blog')}>Блог</a></nav>
    </header>
    <main>{children}</main>
    <footer className="blog-footer"><span>{site.brand} · {site.city}</span><a className="up" href="#top">Наверх ↑</a></footer>
  </div>;
}
