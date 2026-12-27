import { notFound } from 'next/navigation';
import { catalogCategories, catalogSelection, categoryPath, legacySubcategories } from '../../../lib/catalog-format';
import { liveCatalog, pageMetadata } from '../../../lib/seo';
import { Catalog } from '../Catalog';
import { catalogRows } from '../catalog-rows';

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [...catalogCategories.map(({ slug }) => slug), ...Object.keys(legacySubcategories)].map((category) => ({ category }));
}

async function load(params: Props['params']) {
  const { category: slug } = await params;
  const selection = catalogSelection(slug);
  const category = catalogCategories.find((item) => item.slug === selection.category);
  if (!category) notFound();
  return { slug, selection, category };
}

export async function generateMetadata({ params }: Props) {
  const { category, selection, slug } = await load(params);
  const name = category.subcategories.find((sub) => sub.slug === selection.subcategory)?.name ?? category.name;
  return pageMetadata({ path: categoryPath(slug), title: `${name} для детей в Йошкар-Оле · АктивКидс`,
    description: `${name} для детей в Йошкар-Оле. Список занятий с адресами, возрастом и ссылками на источники.`,
    index: liveCatalog && !selection.subcategory && catalogRows.some((row) => Object.hasOwn(row.listing, category.slug)) });
}

export default async function CategoryPage({ params }: Props) {
  const { selection } = await load(params);
  return <Catalog rows={catalogRows} initial={selection} />;
}
