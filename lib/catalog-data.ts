import activitiesData from './catalog-activities.json';

export type Subcategory = { slug: string; name: string; aliases: string[] };
export type CatalogCategory = Subcategory & { icon: string; subcategories: Subcategory[] };
export type Activity = {
  slug: string;
  name: string;
  activity: string;
  address: string;
  description: string;
  listing: Partial<Record<string, string[]>>;
  ages: [number, number | null][];
  ageTexts: string[];
  website: string;
  sources: string[];
  note?: string;
};

export const activities: Activity[] = activitiesData.map(({ ages, ...row }) => ({
  ...row, ages: ages.flatMap(([min, max]) => typeof min === 'number' ? [[min, max ?? null]] : []),
}));
