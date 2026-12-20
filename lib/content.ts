import data from '../data.js';
import { ageOptions } from './catalog-format';
export { ageOptions, ageLabel, matchesAge, categoryPath, sectionPath, countLabel, price } from './catalog-format';

type Publication = { demo: boolean; published: boolean; publishedAt?: string; updatedAt?: string };
export type AgeRange = { minAge?: number; maxAge?: number };
export type Category = { slug: string; name: string; aliases: string[]; countForms: string[]; image: string; imageAlt: string };
export type Organization = Publication & Required<AgeRange> & {
  slug: string; name: string; category: string; focus: string; district: string; address: string;
  monthlyPriceRub: number; freeTrial: boolean; photo?: string; photoAlt?: string; schedule: string;
  scheduleNote?: string; description: string; program: string; skills: string; included: string[];
  level: string; groupSize: number; firstVisit: string; reviews: { author: string; score: number; text: string }[];
  phoneE164: string | null; phoneDisplay: string;
};
export type Guide = Publication & AgeRange & {
  slug: string; topic?: string; title: string; cardTitle: string; cover: string; coverAlt: string; popular?: boolean;
  intro: string; excerpt: string; text: string; tip: string; question: string; answer: string; members: string[];
};

export const site = data as {
  brand: string; city: string; demo: boolean; categories: Category[]; organizations: Organization[]; guides: Guide[];
  blogTopics: { slug: string; heading: string; intro: string }[];
};

export const categoryBySlug = (slug?: string) => site.categories.find((category) => category.slug === slug);
const publicationReady = (item: Publication) => item.published && !item.demo;
export const sourceOrigin = (() => {
  if (!process.env.SITE_URL) return null;
  const url = new URL(process.env.SITE_URL);
  if (url.protocol !== 'https:' || url.href !== url.origin + '/') throw new Error('SITE_URL должен содержать HTTPS-адрес без пути.');
  return url.origin;
})();
export const publicMode = !!sourceOrigin && !site.demo;

export const organizations = publicMode ? site.organizations.filter(publicationReady) : site.organizations;
export const guides = publicMode ? site.guides.filter((guide) => publicationReady(guide) && !!guide.publishedAt &&
  guide.members.every((slug) => organizations.some((organization) => organization.slug === slug))) : site.guides;
export const topics = site.categories.filter((category) => guides.some((guide) => guide.topic === category.slug))
  .map((category) => {
    const editorial = site.blogTopics.find((topic) => topic.slug === category.slug);
    return { ...category, heading: editorial?.heading ?? `${category.name} для детей в Йошкар-Оле`,
      intro: editorial?.intro ?? `Статьи и подборки по теме «${category.name}» для родителей в Йошкар-Оле.` };
  });

export function validateContent() {
  const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const date = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value);
  for (const group of [site.categories, site.organizations, site.guides]) {
    const slugs = group.map((item) => item.slug);
    if (slugs.some((value) => !slug.test(value)) || new Set(slugs).size !== slugs.length) throw new Error('Проверьте адреса материалов в data.js.');
  }
  for (const guide of site.guides) {
    if (guide.topic ? !categoryBySlug(guide.topic) : !!categoryBySlug(guide.slug)) throw new Error(`Проверьте рубрику или адрес статьи ${guide.slug}.`);
    if (guide.minAge !== undefined || guide.maxAge !== undefined) {
      if (!ageOptions.includes(guide.minAge ?? 0) || !ageOptions.includes(guide.maxAge ?? 0) || guide.minAge! > guide.maxAge!) {
        throw new Error(`Проверьте возраст статьи ${guide.slug}.`);
      }
    }
    if ((guide.publishedAt && !date(guide.publishedAt)) || (guide.updatedAt && !date(guide.updatedAt)) ||
        (guide.updatedAt && guide.publishedAt && guide.updatedAt < guide.publishedAt) ||
        (publicationReady(guide) && !guide.publishedAt)) throw new Error(`Проверьте даты статьи ${guide.slug}.`);
    if (!guide.members.every((id) => site.organizations.some((organization) => organization.slug === id))) {
      throw new Error(`Статья ${guide.slug} ссылается на неизвестную секцию.`);
    }
  }
}

export const guidePath = (guide: Pick<Guide, 'topic' | 'slug'>) => `/blog/${guide.topic ? guide.topic + '/' : ''}${guide.slug}`;
export const topicFilterPath = (topic: string) => `/blog#topic=${encodeURIComponent(topic)}`;
export const topicPath = (topic: string) => `/blog/${topic}`;
export function organizationPhoto(organization: Organization) {
  const category = categoryBySlug(organization.category);
  return { source: organization.photo || category?.image || 'photos/hero.jpg',
    alt: organization.photoAlt || category?.imageAlt || organization.name };
}

export function averageRating({ reviews }: Pick<Organization, 'reviews'>) {
  return reviews.length ? reviews.reduce((sum, review) => sum + review.score, 0) / reviews.length : 0;
}

export function rating(organization: Organization) {
  return organization.reviews.length ?
    averageRating(organization).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '';
}
