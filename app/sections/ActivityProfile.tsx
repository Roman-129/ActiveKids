import { activities, type Activity } from '../../lib/catalog-data';
import { locality, addressLabel } from '../../lib/catalog-address';
import { activityAgeText, catalogCategories, categoryPath, sectionPath } from '../../lib/catalog-format';
import { Breadcrumbs } from '../../lib/seo';
import { pagePath } from '../../lib/site-paths';
import { Icon } from '../components/Icons';
import { ReturnLink, OrganizationLink } from './ReturnLink';
import { organizationId } from '../../lib/organization-links';
import { activityCover } from '../../lib/catalog-covers';
import { CatalogCover } from '../components/CatalogCover';

export function ActivityProfile({ entry }: { entry: Activity }) {
  const cover = activityCover(entry);
  const id = organizationId(entry);
  const category = catalogCategories.find((item) => Object.hasOwn(entry.listing, item.slug));
  if (!category) return null;
  const tags = entry.listing[category.slug] ?? [];
  const subcategories = category.subcategories.filter((item) => tags.includes(item.slug));
  const sameDirection = (item: Activity) => Number(item.listing[category.slug]?.some((sub) => tags.includes(sub)) ?? false);
  const related = activities.filter((item) => item.slug !== entry.slug && item.activity !== entry.activity && Object.hasOwn(item.listing, category.slug))
    .sort((a, b) => sameDirection(b) - sameDirection(a))
    .slice(0, 3);
  return <main id="profile" className="activity-profile">
    <ReturnLink slug={entry.slug} category={category.slug} guideLinks={{}} />
    <Breadcrumbs items={[{ name: 'Каталог', path: '/catalog' }, { name: category.name, path: categoryPath(category.slug) },
      { name: entry.activity, path: sectionPath(entry.slug) }]} />
    <div className={cover ? 'activity-intro' : undefined}>
      {cover && <figure className="activity-cover"><CatalogCover cover={cover} priority detail /></figure>}
      <section className="summary" aria-labelledby="org-title">
      <div className="summary-top"><a id="category-link" href={pagePath(categoryPath(category.slug))}>{category.name}</a></div>
      <h1 id="org-title">{entry.activity}</h1>
      <p id="focus">{id ? <OrganizationLink id={id} slug={entry.slug} name={entry.name} /> : entry.name}</p>
      {!!subcategories.length && <div className="activity-subcategories" aria-label="Подкатегории">
        {subcategories.map(({ slug, name }) => <a href={pagePath(categoryPath(category.slug) + '#subcategory=' + slug)} key={slug}>{name}</a>)}
      </div>}
      <div className="facts"><span><Icon name="users" /><span id="age-range">{activityAgeText(entry)}</span></span></div>
      {entry.website && <a className="btn jump" href={entry.website}>На сайт организатора <Icon name="diagonal" /></a>}
      </section>
    </div>
    <div className="profile-columns">
      <section className="program panel"><h2>О занятии</h2>
        {entry.description && <p id="description">{entry.description}</p>}
        {entry.note && <p>{entry.note}</p>}
        <ul className="activity-sources">{entry.sources.map((source, index) => <li key={source}>
          <a href={source}>Источник сведений{entry.sources.length > 1 ? ` ${index + 1}` : ''} <Icon name="diagonal" /></a>
        </li>)}</ul>
      </section>
      <div id="visit">
        <section className="panel"><h2><Icon name="pin" /> Местоположение</h2>
          <p id="area">{locality(entry.address)}</p><strong id="address">{addressLabel(entry.address) || 'Адрес уточняйте'}</strong>
        </section>
        <section className="panel"><h2><Icon name="time" /> Цена и расписание</h2>
          <p>Уточняйте у организатора.</p>
        </section>
      </div>
    </div>
    {!!related.length && <section className="related"><h2>Похожие занятия</h2><div id="alternatives">
      {related.map((item) => <a className="alternative activity-alternative" href={pagePath(sectionPath(item.slug))} key={item.slug}>
        <div><h3>{item.activity}</h3><p>{item.name}</p><p>{item.address}</p></div>
      </a>)}
    </div></section>}
  </main>;
}
