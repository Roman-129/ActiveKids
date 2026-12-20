import { notFound } from 'next/navigation';
import { categoryBySlug, categoryPath, organizations, site } from '../../../lib/content';
import { liveCatalog, pageMetadata } from '../../../lib/seo';
import { Catalog } from '../Catalog';
import { catalogRows } from '../catalog-rows';

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return site.categories.map((category) => ({ category: category.slug })); }

async function load(params: Props['params']) {
  const category = categoryBySlug((await params).category);
  if (!category) notFound();
  return category;
}

export async function generateMetadata({ params }: Props) {
  const category = await load(params);
  return pageMetadata({ path: categoryPath(category.slug), title: `${category.name} для детей в Йошкар-Оле · АктивКидс`,
    description: `${category.name} для детей в Йошкар-Оле. Сравните возраст приёма, цены, расписание и условия пробного занятия.`,
    photo: category.image, photoAlt: category.imageAlt, index: liveCatalog && organizations.some((section) => section.category === category.slug) });
}

export default async function CategoryPage({ params }: Props) {
  return <Catalog categories={site.categories} rows={catalogRows} initialCategory={(await load(params)).slug} />;
}
