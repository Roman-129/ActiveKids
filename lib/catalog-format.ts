import type { AgeRange } from './content';
import type { Activity, CatalogCategory } from './catalog-data';
import categoryData from './catalog-categories.json';

export const catalogCategories: CatalogCategory[] = categoryData;
export const legacySubcategories = {
  futbol: 'futbol', shakhmaty: 'shakhmaty', penie: 'vokal', robototekhnika: 'robototekhnika',
};

export const ageOptions = Array.from({ length: 9 }, (_, i) => i + 2);
export const matchesAge = ({ minAge, maxAge }: AgeRange, age: number) => !age ||
  (minAge != null && maxAge != null && minAge <= age && age <= maxAge);
export const ageLabel = (min?: number, max = min) => min == null || max == null ? '' :
  (min === max ? min : `${min}–${max}`) + (max < 5 ? ' года' : ' лет');
export const normalize = (value: string) => value.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
export const categoryPath = (category: string) => `/catalog/${category}`;
export const sectionPath = (organization: string) => `/sections/${organization}`;
export const filterKeys = ['category', 'subcategory', 'age', 'q'] as const;
export type Filters = Partial<Record<(typeof filterKeys)[number], string>>;
export type ActivityRow = Pick<Activity, 'slug' | 'name' | 'activity' | 'address' | 'listing' | 'ages' | 'ageTexts'> & { venue?: { id: string; point: [number, number] } };

export function catalogSelection(slug: string): Filters {
  if (catalogCategories.some((item) => item.slug === slug)) return { category: slug };
  const subcategory = legacySubcategories[slug as keyof typeof legacySubcategories];
  const parent = catalogCategories.find((item) => item.subcategories.some((sub) => sub.slug === subcategory));
  return parent ? { category: parent.slug, subcategory } : {};
}

export function lookupInterest(query: string): Filters {
  if (!query) return {};
  const term = normalize(query);
  for (const category of catalogCategories) {
    if ([category.name, ...category.aliases].some((alias) => normalize(alias) === term)) return { category: category.slug };
    const sub = category.subcategories.find((item) => [item.name, ...item.aliases].some((alias) => normalize(alias) === term));
    if (sub) return { category: category.slug, subcategory: sub.slug };
  }
  return {};
}

export function parseFilters(params: URLSearchParams, initial: Filters): Filters {
  const requested = params.get('category');
  const selection = requested === null ? initial : catalogSelection(requested);
  const category = catalogCategories.find((item) => item.slug === selection.category);
  const subcategories = (params.get('subcategory') ?? selection.subcategory ?? '').split(',');
  const validSubcategories = category?.subcategories.filter((sub) => subcategories.includes(sub.slug)) ?? [];
  const age = params.get('age') || '';
  return {
    category: selection.category, subcategory: validSubcategories.map((sub) => sub.slug).join(','),
    age: ageOptions.includes(Number(age)) ? age : '', q: (params.get('q') || '').slice(0, 120),
  };
}

export function filterParams(filters: Filters) {
  const params = new URLSearchParams();
  for (const key of filterKeys) if (filters[key]) params.set(key, filters[key]);
  return params;
}

export function activityMatchesAge({ ages }: Pick<Activity, 'ages'>, age: number) {
  return !age || !ages.length || ages.some(([min, max]) => min <= age && (max === null || age <= max));
}

export function activityAgeText({ ages, ageTexts }: Pick<Activity, 'ages' | 'ageTexts'>) {
  return ages.length ? ageTexts.join(' · ') : 'Возраст уточняйте';
}

export function getCatalogResults(filters: Filters, rows: ActivityRow[]) {
  const age = Number(filters.age);
  const term = normalize(filters.q || '');
  const exact = lookupInterest(term);
  const words = term.split(' ').filter(Boolean);
  const relevant = rows.filter((row) => {
    if (!activityMatchesAge(row, age)) return false;
    if (filters.category && !Object.hasOwn(row.listing, filters.category)) return false;
    if (!words.length) return true;
    if (exact.category) {
      const subcategories = row.listing[exact.category];
      return !!subcategories && (!exact.subcategory || subcategories.includes(exact.subcategory));
    }
    const labels = catalogCategories.flatMap((category) => {
      const subcategories = row.listing[category.slug];
      if (!subcategories) return [];
      return [category.name, ...category.aliases, ...category.subcategories
        .filter((sub) => subcategories.includes(sub.slug)).flatMap((sub) => [sub.name, ...sub.aliases])];
    });
    const haystack = normalize([row.name, row.activity, row.address, ...labels].join(' '));
    return words.every((word) => haystack.includes(word));
  });

  // Подсчёт учитывает возраст и поиск, но позволяет сравнить все подкатегории.
  const category = catalogCategories.find((item) => item.slug === filters.category);
  const counts = Object.fromEntries(category?.subcategories.map(({ slug }) =>
    [slug, relevant.filter((row) => row.listing[category.slug]?.includes(slug)).length]) ?? []);
  const selected = filters.subcategory?.split(',').filter(Boolean) ?? [];
  const visible = selected.length && category ? relevant.filter((row) =>
    row.listing[category.slug]?.some((slug) => selected.includes(slug))) : relevant;

  return { counts, visible: visible.sort((a, b) => Number(!a.ages.length) - Number(!b.ages.length)) };
}

export const price = (amount: number) => amount ? `${amount.toLocaleString('ru-RU')} ₽/мес.` : 'Бесплатно';
const plural = new Intl.PluralRules('ru');
export function countLabel(count: number, forms: string[]) {
  const form = plural.select(count);
  return `${count} ${forms[form === 'one' ? 0 : form === 'few' ? 1 : 2]}`;
}
