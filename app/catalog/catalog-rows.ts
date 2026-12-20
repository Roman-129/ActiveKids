import { averageRating, organizationPhoto, organizations, rating } from '../../lib/content';
import type { CatalogRow } from './Catalog';

export const catalogRows: CatalogRow[] = organizations.map((organization) => {
  const { slug, name, category, minAge, maxAge, focus, district, address, monthlyPriceRub, freeTrial, schedule, demo } = organization;
  return { slug, name, category, minAge, maxAge, focus, district, address, monthlyPriceRub, freeTrial, schedule, demo,
    ...organizationPhoto(organization), score: rating(organization),
    ratingValue: averageRating(organization), reviewCount: organization.reviews.length };
});
