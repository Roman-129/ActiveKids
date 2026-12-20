import type { ReactNode } from 'react';
import { site } from '../../lib/content';
import '../../blog/blog.css';

export default function BlogLayout({ children }: { children: ReactNode }) {
  return <div className="blog-page wrap">
    <header className="blog-header"><a className="brand" href="/">{site.brand}</a>
      <nav aria-label="Основная навигация"><a href="/catalog">Секции</a><a href="/blog">Блог</a></nav>
    </header>
    <main>{children}</main>
    <footer className="blog-footer"><span>{site.brand} · {site.city}</span><a className="up" href="#top">Наверх ↑</a></footer>
  </div>;
}
