import { countLabel, guides, topicPath, topics } from '../../lib/content';
import { liveBlog, pageMetadata } from '../../lib/seo';
import { pagePath } from '../../lib/site-paths';
import { ArticleFilter } from './ArticleFilter';
import { GuideLink, guideCards } from './Guide';

const title = 'Блог о детских занятиях';
const description = 'Подборки кружков и секций в Йошкар-Оле. Выбирайте по теме и возрасту ребёнка.';
export const metadata = pageMetadata({ path: '/blog', title: `${title} · АктивКидс`, description, index: liveBlog });

export default function BlogPage() {
  const popular = guides.filter((guide) => guide.popular).slice(0, 3);
  return <>
    <section className="blog-banner"><h1>{title}</h1><p>{description}</p></section>
    <ArticleFilter categories={topics.map(({ slug, name }) => ({ slug, name }))} items={guideCards(guides)} extras={<>
      {!!popular.length && <section className="blog-section" aria-labelledby="popular-title">
        <div className="blog-section-head"><h2 id="popular-title">Популярные</h2><p>Выбор редакции</p></div>
        <div className="blog-grid">{popular.map((guide) => <article className="blog-card" key={guide.slug}><GuideLink guide={guide} /></article>)}</div>
      </section>}
      {!!topics.length && <nav className="blog-section" aria-labelledby="topics-title"><h2 id="topics-title">Рубрики</h2><ul className="topic-links">
        {topics.map((topic) => <li key={topic.slug}><a href={pagePath(topicPath(topic.slug))}><strong>{topic.name}</strong>
          <span>{countLabel(guides.filter((guide) => guide.topic === topic.slug).length, ['статья', 'статьи', 'статей'])}</span>
          <span className="topic-arrow" aria-hidden="true">→</span></a></li>)}
      </ul></nav>}
    </>} />
  </>;
}
