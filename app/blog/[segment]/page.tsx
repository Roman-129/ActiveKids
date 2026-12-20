import { notFound } from 'next/navigation';
import { pagePath } from '../../../lib/site-paths';
import { guides, topicFilterPath, topicPath, topics } from '../../../lib/content';
import { Breadcrumbs, pageMetadata } from '../../../lib/seo';
import { ArticleFilter } from '../ArticleFilter';
import { articleMetadata, GuideArticle, guideCards } from '../Guide';

type Props = { params: Promise<{ segment: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [...topics.map((topic) => ({ segment: topic.slug })),
    ...guides.filter((guide) => !guide.topic).map((guide) => ({ segment: guide.slug }))];
}

async function load(params: Props['params']) {
  const { segment } = await params;
  const topic = topics.find((item) => item.slug === segment);
  if (topic) return { topic, articles: guides.filter((guide) => guide.topic === segment) };
  const guide = guides.find((item) => item.slug === segment && !item.topic);
  if (!guide) notFound();
  return { guide };
}

export async function generateMetadata({ params }: Props) {
  const { guide, topic, articles } = await load(params);
  if (guide) return articleMetadata(guide);
  return pageMetadata({ path: topicPath(topic.slug), title: `${topic.heading} — статьи и подборки · АктивКидс`,
    description: topic.intro, photo: articles[0]?.cover, photoAlt: articles[0]?.coverAlt });
}

export default async function BlogEntry({ params }: Props) {
  const { guide, topic, articles } = await load(params);
  if (guide) return <GuideArticle guide={guide} />;
  return <>
    <Breadcrumbs items={[{ name: 'Блог', path: '/blog' }, { name: topic.name, path: topicPath(topic.slug) }]} />
    <section className="blog-banner topic-banner"><h1>{topic.heading}</h1><p>{topic.intro}</p>
      <a className="blog-back" href={pagePath(topicFilterPath(topic.slug))}>Открыть фильтры блога →</a>
    </section>
    <ArticleFilter items={guideCards(articles)} topicPage />
  </>;
}
