import { activities } from '../../lib/catalog-data';
import type { ActivityRow } from '../../lib/catalog-format';

export const catalogRows: ActivityRow[] = activities.map(({ slug, name, activity, address, listing, ages, ageTexts }) =>
  ({ slug, name, activity, address, listing, ages, ageTexts }));
