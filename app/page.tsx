import { ageLabel, categoryBySlug, guides, guidePath, matchesAge, organizations, site } from '../lib/content';
import { ageOptions } from '../lib/catalog-format';
import { liveBlog, liveCatalog, pageMetadata } from '../lib/seo';
import { pagePath } from '../lib/site-paths';
import { Frame } from './components/Frame';
import { categoryIcons } from './components/HomeArt';
import { HomeCarousel, HomeSearch } from './components/HomeControls';
import { Icon } from './components/Icons';
import { Picture } from './components/Picture';

export const metadata = pageMetadata({ path: '/', title: 'Кружки и секции для детей в Йошкар-Оле · АктивКидс',
  description: 'Подберите занятия для ребёнка от 2 до 10 лет в Йошкар-Оле. Сравните кружки и секции по цене, возрасту, адресу и расписанию.',
  index: liveCatalog || liveBlog });

export default function HomePage() {
  const tiles = site.categories.map((category) => ({ slug: category.slug, label: category.name,
    aliases: category.aliases, countForms: category.countForms, icon: categoryIcons[category.slug] || <Icon name="users" className="cat-icon" />,
    counts: [0, ...ageOptions].map((age) => organizations.filter((organization) => organization.category === category.slug && matchesAge(organization, age)).length),
  }));
  return <Frame home><main>
    <HomeSearch tiles={tiles} />
    {!!guides.length && <section className="section" aria-labelledby="title-g">
      <div className="row"><h2 id="title-g">Подборки</h2><a href={pagePath('/blog')} className="blog-entry">Весь блог <span aria-hidden="true">→</span></a></div>
      <HomeCarousel legacyPaths={Object.fromEntries(guides.map((guide) => [guide.slug, guidePath(guide)]))}>
        {guides.map((guide) => {
          const tag = categoryBySlug(guide.topic)?.name || ageLabel(guide.minAge, guide.maxAge);
          return <a className="story" href={pagePath(guidePath(guide))} key={guide.slug} draggable={false}>
            <div className="story-surface"><div className="cover"><Picture source={guide.cover} alt={guide.coverAlt} sizes="(max-width: 600px) 100vw, 33vw" /></div>
              <div className="body">{tag && <span className="tag">{tag}{guide.topic && guide.demo ? ' · Пример' : ''}</span>}
                <h3>{guide.cardTitle}</h3><p>{guide.excerpt}</p><span className="read">Читать <Icon name="arrow" className="icon" /></span></div>
            </div>
          </a>;
        })}
      </HomeCarousel>
    </section>}
    <section className="help"><h2>Как выбрать занятие</h2><div className="steps">
      <section><span className="num">1</span><h3>Укажите возраст</h3><p>Посмотрите, какие занятия подходят ребёнку.</p></section>
      <section><span className="num">2</span><h3>Сравните варианты</h3><p>Проверьте расписание, дорогу и стоимость абонемента.</p></section>
      <section><span className="num">3</span><h3>Свяжитесь с секцией</h3><p>Уточните, есть ли места и можно ли прийти на пробное занятие.</p></section>
    </div></section>
  </main></Frame>;
}
