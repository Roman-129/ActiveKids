import { notFound } from 'next/navigation';
import { ageLabel, categoryBySlug, categoryPath, countLabel, guidePath, guides, organizationPhoto, organizations,
  price, rating, sectionPath, site } from '../../../lib/content';
import { Breadcrumbs, liveCatalog, pageMetadata } from '../../../lib/seo';
import { activities } from '../../../lib/catalog-data';
import { pagePath } from '../../../lib/site-paths';
import { Icon } from '../../components/Icons';
import { Picture } from '../../components/Picture';
import { ReturnLink } from '../ReturnLink';
import { ActivityProfile } from '../ActivityProfile';
import { activityCover } from '../../../lib/catalog-covers';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return [...activities, ...organizations].map(({ slug }) => ({ slug })); }

function loadDemo(slug: string) {
  const organization = organizations.find((entry) => entry.slug === slug);
  if (!organization) notFound();
  return organization;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const entry = activities.find((item) => item.slug === slug);
  const cover = entry && activityCover(entry);
  if (entry) return pageMetadata({ path: sectionPath(entry.slug),
    ...(cover && { photo: cover.source, photoAlt: cover.alt }),
    title: `${entry.activity} · ${entry.name} · ${entry.address} · АктивКидс`,
    description: [entry.description, entry.name, entry.address, ...entry.ageTexts].filter(Boolean).join(' '), index: false });
  const organization = loadDemo(slug);
  const photo = organizationPhoto(organization);
  return pageMetadata({ path: sectionPath(organization.slug), title: `${organization.name} — ${organization.focus} в Йошкар-Оле · АктивКидс`,
    description: `${organization.description} ${organization.district}, ${organization.schedule}. ${price(organization.monthlyPriceRub)}`,
    photo: photo.source, photoAlt: photo.alt, index: liveCatalog && organization.published && !organization.demo });
}

export default async function SectionPage({ params }: Props) {
  const { slug } = await params;
  const entry = activities.find((item) => item.slug === slug);
  if (entry) return <ActivityProfile entry={entry} />;
  const organization = loadDemo(slug);
  const category = categoryBySlug(organization.category);
  if (!category) notFound();
  const score = rating(organization);
  const scheduleSplit = organization.schedule.lastIndexOf(', ');
  const days = scheduleSplit < 0 ? organization.schedule : organization.schedule.slice(0, scheduleSplit);
  const hours = scheduleSplit < 0 ? '' : organization.schedule.slice(scheduleSplit + 2);

  return <main id="profile">
    <ReturnLink slug={organization.slug} category={category.slug} guideLinks={Object.fromEntries(guides
      .filter((guide) => guide.members.includes(organization.slug)).map((guide) => [guide.slug, guidePath(guide)]))} />
    <Breadcrumbs items={[{ name: 'Каталог', path: '/catalog' }, { name: category.name, path: categoryPath(category.slug) },
      { name: organization.name, path: sectionPath(organization.slug) }]} />
    <div id="details">
      <section className="intro" aria-labelledby="org-title">
        <div id="photo"><Picture {...organizationPhoto(organization)} sizes="(max-width: 800px) 100vw, 60vw" priority /></div>
        <div className="summary">
          <div className="summary-top"><a id="category-link" href={pagePath(categoryPath(category.slug))}>{category.name}</a>
            {score && <a className="score" href="#reviews"><span className="star" aria-hidden="true">★</span><strong id="score">{score}</strong>
              <span id="review-count">{countLabel(organization.reviews.length, ['отзыв', 'отзыва', 'отзывов'])}</span></a>}
          </div>
          <h1 id="org-title">{organization.name}</h1><p id="focus">{organization.focus}</p>
          {organization.demo && <p className="demo">Демонстрационная карточка. Сведения приведены для примера.</p>}
          <div className="facts"><span><Icon name="users" /><span id="age-range">{ageLabel(organization.minAge, organization.maxAge)}</span></span>
            <span><Icon name="pin" /><span id="district">{organization.district}</span></span></div>
          <div className="fee"><strong id="monthly">{price(organization.monthlyPriceRub)}</strong>
            <span id="trial" className={organization.freeTrial ? 'available' : undefined}>
              {organization.freeTrial ? 'Пробное занятие бесплатно' : 'Бесплатного пробного занятия нет'}</span></div>
          <a className="btn jump" href="#visit">Расписание и адрес <Icon name="down" /></a>
        </div>
      </section>
      <div className="profile-columns">
        <section className="program panel"><h2>О занятиях</h2><p id="description">{organization.description}</p><p id="program">{organization.program}</p>
          <h3>Чему научится ребёнок</h3><p id="skills">{organization.skills}</p>
          <h3>Что входит в занятия</h3><ul id="included">{organization.included.map((item) => <li key={item}>{item}</li>)}</ul>
          <h3>Частые вопросы</h3><details><summary>Нужна ли подготовка?</summary><p id="level">{organization.level}</p></details>
          <details><summary>Сколько детей в группе?</summary><p id="group-size">В группе до {organization.groupSize} детей.</p></details>
        </section>
        <div id="visit">
          <section className="panel"><h2><Icon name="time" /> Расписание</h2><p id="days">{days}</p>
            {hours && <strong id="hours">{hours}</strong>}{organization.scheduleNote && <p id="group-note">{organization.scheduleNote}</p>}
          </section>
          <section className="panel"><h2><Icon name="pin" /> Местоположение</h2><p id="area">{site.city} · {organization.district}</p>
            <strong id="address">{organization.address}</strong>
            {organization.published && !organization.demo && organization.phoneE164 && /^\+\d{8,15}$/.test(organization.phoneE164) &&
              <p><a href={`tel:${organization.phoneE164}`}>{organization.phoneDisplay || organization.phoneE164}</a></p>}
          </section>
          <section className="panel prepare"><h2>На первое занятие</h2><p id="bring">{organization.firstVisit}</p></section>
        </div>
      </div>
      {!!organization.reviews.length && <section id="reviews" aria-labelledby="reviews-title">
        <div className="reviews-heading"><h2 id="reviews-title">Отзывы родителей</h2><span id="average">{score} из 5</span></div>
        {organization.demo && <p className="demo">Примеры отзывов для макета. Имена и оценки вымышлены.</p>}
        <div id="comments">{organization.reviews.map((review) => <article className="panel review" key={`${review.author}:${review.text}`}>
          <div className="review-header"><span className="avatar" aria-hidden="true">{review.author[0]}</span><strong>{review.author}</strong>
            <span className="stars" role="img" aria-label={`${review.score} из 5`}>{'★'.repeat(review.score)}{'☆'.repeat(5 - review.score)}</span></div>
          <p>{review.text}</p>
        </article>)}</div>
      </section>}
    </div>
  </main>;
}
