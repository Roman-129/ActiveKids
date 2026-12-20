import type { AgeRange, Category, Organization } from './content';

export const ageOptions = Array.from({ length: 9 }, (_, i) => i + 2);
export const matchesAge = ({ minAge, maxAge }: AgeRange, age: number) => !age ||
  (minAge != null && maxAge != null && minAge <= age && age <= maxAge);
export const ageLabel = (min?: number, max = min) => min == null || max == null ? '' :
  (min === max ? min : `${min}–${max}`) + (max < 5 ? ' года' : ' лет');
export const normalize = (value: string) => value.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
export const categoryPath = (category: string) => `/catalog/${category}`;
export const sectionPath = (organization: string) => `/sections/${organization}`;
export const filterKeys = ['category', 'age', 'q', 'min', 'max', 'trial', 'sort'] as const;
export type Filters = Partial<Record<(typeof filterKeys)[number], string>>;

function validPrice(value: string | null) {
  return value && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? value : '';
}

export function parseFilters(params: URLSearchParams, categories: Category[], fallbackCategory = ''): Filters {
  const category = params.get('category') ?? fallbackCategory;
  const age = params.get('age') || '';
  const trial = params.get('trial') || '';
  const sort = params.get('sort') || '';
  return {
    category: categories.some((item) => item.slug === category) ? category : '',
    age: ageOptions.includes(Number(age)) ? age : '', q: (params.get('q') || '').slice(0, 120),
    min: validPrice(params.get('min')), max: validPrice(params.get('max')),
    trial: ['yes', 'no'].includes(trial) ? trial : '', sort: ['low', 'high', 'popular', 'rating'].includes(sort) ? sort : '',
  };
}

export function filterParams(filters: Filters) {
  const params = new URLSearchParams();
  for (const key of filterKeys) if (filters[key]) params.set(key, filters[key]);
  return params;
}

export function getResults<T extends Pick<Organization, 'name' | 'district' | 'category' | 'minAge' | 'maxAge' | 'monthlyPriceRub' | 'freeTrial'> &
  { reviewCount: number; ratingValue: number }>(
  filters: Filters, rows: T[], categories: Category[],
) {
  const query = normalize(filters.q || '');
  const exact = categories.find((category) => category.aliases.includes(query));
  const results = rows.filter((organization) => {
    const category = categories.find((entry) => entry.slug === organization.category);
    const matchesQuery = !query || (exact ? exact.slug === organization.category : query.split(' ').every((word) =>
      normalize([organization.name, organization.district, ...(category?.aliases || [])].join(' ')).includes(word)));
    return matchesQuery && matchesAge(organization, Number(filters.age) || 0) &&
      (!filters.category || filters.category === organization.category) &&
      (!filters.min || organization.monthlyPriceRub >= Number(filters.min)) &&
      (!filters.max || organization.monthlyPriceRub <= Number(filters.max)) &&
      (!filters.trial || organization.freeTrial === (filters.trial === 'yes'));
  });
  if (filters.sort === 'low') results.sort((a, b) => a.monthlyPriceRub - b.monthlyPriceRub);
  if (filters.sort === 'high') results.sort((a, b) => b.monthlyPriceRub - a.monthlyPriceRub);
  if (filters.sort === 'popular') results.sort((a, b) => b.reviewCount - a.reviewCount);
  if (filters.sort === 'rating') results.sort((a, b) => b.ratingValue - a.ratingValue || b.reviewCount - a.reviewCount);
  return results;
}

export const price = (amount: number) => amount ? `${amount.toLocaleString('ru-RU')} ₽/мес.` : 'Бесплатно';
const plural = new Intl.PluralRules('ru');
export function countLabel(count: number, forms: string[]) {
  const form = plural.select(count);
  return `${count} ${forms[form === 'one' ? 0 : form === 'few' ? 1 : 2]}`;
}
